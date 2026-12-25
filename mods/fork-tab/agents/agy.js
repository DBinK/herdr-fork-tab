// Antigravity CLI（agy）：本地 language server 的发现信息在 ~/.gemini/antigravity-cli/daemon/
// （cli_*.json 与 cli-server.json，含 pid、httpPort、csrfToken）。
// 会话 ID 优先从进程持有的 presence/*.lock（或 conversations/*.db）经 lsof 精确解析，
// 其次解析 fg.argv 中的 -r/--resume/--conversation，最后按 ListConversations 匹配标题。
// fork 通过本地 ForkConversation RPC 创建分支；若命中 "invoked subagents" 限制，
// 则通过 StartCascade（side question）→ ForkConversation → DeleteCascadeTrajectory 兜底。
// 新标签页启动命令：`agy --conversation <new-id>`。
import { exec } from "herdr";
import { homeOf, listNewest, readText } from "../lib/io.js";
import { normTitle } from "../lib/text.js";

export const id = "antigravity";
export const apps = ["antigravity"];
export const bins = ["agy"];

const LOCK_RE = /^n.*\/\.gemini\/antigravity-cli\/presence\/([0-9a-fA-F-]+)\.lock$/;
const DB_RE = /^n.*\/\.gemini\/antigravity-cli\/conversations\/([0-9a-fA-F-]+)\.db$/;
const SUBAGENT_FORK_RE = /invoked subagents/i;

function uuidV4() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function rpc(daemon, service, method, body, on) {
  const url = `http://127.0.0.1:${daemon.httpPort}/${service}/${method}`;
  const r = await exec(
    "curl",
    [
      "-sS",
      "-X",
      "POST",
      url,
      "-H",
      "Content-Type: application/json",
      "-H",
      "Connect-Protocol-Version: 1",
      "-H",
      `x-antigravity-csrf-token: ${daemon.csrfToken}`,
      "-H",
      `x-codeium-csrf-token: ${daemon.csrfToken}`,
      "-d",
      JSON.stringify(body),
    ],
    { on },
  );
  if (r.code !== 0) {
    throw new Error(r.stderr?.trim() || "curl failed");
  }
  let data;
  try {
    data = JSON.parse(r.stdout);
  } catch {
    throw new Error("Invalid RPC JSON response");
  }
  if (data?.code && data?.message) {
    throw new Error(data.message);
  }
  return data;
}

async function findDaemon(dir, pid, on) {
  const daemonDir = `${dir}/.gemini/antigravity-cli/daemon`;
  const entries = await listNewest(daemonDir, on);
  const files = entries
    .map((e) => e.name)
    .filter((name) => name === "cli-server.json" || /^cli_.*\.json$/.test(name));

  const daemons = [];
  for (const name of files) {
    const text = await readText(`${daemonDir}/${name}`, on);
    if (!text) continue;
    try {
      const info = JSON.parse(text);
      if (info?.httpPort && info?.csrfToken) {
        daemons.push({ name, ...info });
      }
    } catch {
      // 跳过损坏或写入中的发现文件。
    }
  }
  if (daemons.length === 0) return null;

  const exact = daemons.find((d) => Number(d.pid) === Number(pid));
  if (exact) return exact;

  // 回退顺序：共享 cli-server.json 优先，其余按目录顺序逐个探活。
  const ordered = [
    ...daemons.filter((d) => d.name === "cli-server.json"),
    ...daemons.filter((d) => d.name !== "cli-server.json"),
  ];
  for (const d of ordered) {
    try {
      await rpc(d, "product.v1.ConversationService", "ListConversations", { pageSize: 1 }, on);
      return d;
    } catch {
      // 跳过已退出的进程遗留的发现文件。
    }
  }
  return null;
}

async function conversationFromLock(pid, on) {
  const r = await exec("lsof", ["-Fn", "-p", String(pid)], { on });
  if (r.code !== 0 || !r.stdout) return null;
  let dbFallback = null;
  for (const line of r.stdout.split(/\r?\n/)) {
    const lockMatch = line.match(LOCK_RE);
    if (lockMatch) return lockMatch[1];
    if (!dbFallback) {
      const dbMatch = line.match(DB_RE);
      if (dbMatch) dbFallback = dbMatch[1];
    }
  }
  return dbFallback;
}

function conversationFromArgv(argv) {
  if (!Array.isArray(argv)) return null;
  for (let i = 1; i < argv.length; i++) {
    const arg = String(argv[i] ?? "");
    if (arg === "-r" || arg === "--resume" || arg === "--conversation") {
      const next = argv[i + 1];
      if (next && !String(next).startsWith("-")) return String(next);
      continue;
    }
    const eq = arg.match(/^(--resume|--conversation|-r)=(.+)$/);
    if (eq && eq[2]) return eq[2];
  }
  return null;
}

async function conversationFromTitle(daemon, rawTitle, on) {
  const want = normTitle(rawTitle);
  if (!want) return null;
  const data = await rpc(
    daemon,
    "product.v1.ConversationService",
    "ListConversations",
    { pageSize: 50, includeArchived: false },
    on,
  );
  const items = Array.isArray(data?.conversations) ? data.conversations : [];
  const hit = items.find(
    (c) =>
      normTitle(c?.annotations?.title) === want ||
      normTitle(c?.state?.summary) === want,
  );
  return hit?.id ?? null;
}

async function forkViaSideQuestion(daemon, sourceId, on) {
  const sqId = uuidV4();
  let started = false;
  try {
    await rpc(
      daemon,
      "exa.language_server_pb.LanguageServerService",
      "StartCascade",
      {
        cascadeId: sqId,
        trajectoryType: 22,
        source: 1,
        baseTrajectoryIdentifier: { cascadeId: sourceId },
      },
      on,
    );
    started = true;
    return await rpc(
      daemon,
      "exa.language_server_pb.LanguageServerService",
      "ForkConversation",
      {
        sourceCascadeId: sqId,
        forkAtStepIndex: -1,
        targetForkWorkspace: 1,
      },
      on,
    );
  } finally {
    if (started) {
      await rpc(
        daemon,
        "exa.language_server_pb.LanguageServerService",
        "DeleteCascadeTrajectory",
        { cascadeId: sqId },
        on,
      ).catch(() => {});
    }
  }
}

async function forkConversation(daemon, sourceId, on) {
  let res;
  try {
    res = await rpc(
      daemon,
      "exa.language_server_pb.LanguageServerService",
      "ForkConversation",
      {
        sourceCascadeId: sourceId,
        forkAtStepIndex: -1,
        targetForkWorkspace: 1,
      },
      on,
    );
  } catch (e) {
    if (!SUBAGENT_FORK_RE.test(String(e?.message ?? e))) throw e;
    res = await forkViaSideQuestion(daemon, sourceId, on);
  }
  const newId = res?.newCascadeId;
  if (!newId) throw new Error("Antigravity returned no forked conversation");
  return newId;
}

export async function find({ fg, title, statusTitle, on }) {
  const dir = await homeOf(on);
  if (!dir) return null;
  const daemon = await findDaemon(dir, fg.pid, on);
  if (!daemon) return null;
  const sourceId =
    (await conversationFromLock(fg.pid, on)) ||
    conversationFromArgv(fg.argv) ||
    (await conversationFromTitle(daemon, statusTitle || title, on));
  if (!sourceId) return null;
  const newId = await forkConversation(daemon, sourceId, on);
  return {
    id: newId,
    folder: fg.cwd,
    argv: ["agy", "--conversation", newId],
  };
}
