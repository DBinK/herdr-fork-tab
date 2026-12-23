// omp：会话是 ~/.omp/agent/sessions/*/*.jsonl 下的 JSONL 文件。foreground argv 带 `--restore <会话文件>` 时先按该文件精确匹配（活跃会话可能很旧，排在 scanJsonl 的窗口之外）；否则按终端标题、cwd 匹配。fork 命令：`omp --fork <id>`。
import { parseSession, scanJsonl } from "../lib/jsonl.js";
import { homeOf, readHead } from "../lib/io.js";
import { normPath, normTitle } from "../lib/text.js";

// `--restore <path>` / `--session <path>` 指向的会话。返回 scanJsonl 的 [{ session, title }] 形状，找不到返回 null。
async function fromArgv(argv, on) {
  const i = argv.findIndex((a) => a === "--restore" || a === "--session");
  const path = i >= 0 ? argv[i + 1] : null;
  if (!path) return null;
  const text = await readHead(path, on).catch(() => null);
  const rec = text && parseSession(text);
  if (rec?.session?.id) return rec;
  // 文件读不到时退回文件名里的 id（<时间戳>_<id>.jsonl）。
  const m = path.split(/[\\/]/).pop().match(/^[^_]+_([0-9a-f-]+)\.jsonl$/i);
  return m ? { session: { id: m[1], cwd: "" }, title: "" } : null;
}
export const id = "omp";
export const apps = ["omp"];
export const bins = ["omp"];

export async function find({ fg, title, on }) {
  const dir = await homeOf(on);
  if (!dir) return null;
  const exact = fg?.argv ? await fromArgv(fg.argv, on) : null;
  if (exact) {
    const id = exact.session.id;
    return { id, folder: exact.session.cwd || fg.cwd, argv: ["omp", "--fork", id] };
  }
  const hits = await scanJsonl(`${dir}/.omp/agent/sessions`, on);
  const wantTitle = normTitle(title);
  const wantCwd = normPath(fg.cwd);
  const hit = hits.find((h) =>
    (wantTitle && normTitle(h.title) === wantTitle)
    || (wantCwd && normPath(h.session.cwd) === wantCwd));
  if (!hit) return null;
  return { id: hit.session.id, folder: hit.session.cwd, argv: ["omp", "--fork", hit.session.id] };
}
