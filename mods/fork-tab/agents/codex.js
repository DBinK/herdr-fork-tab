// Codex：会话存在最新的 ~/.codex/state_*.sqlite 的 `threads` 表里。先按终端标题（"<thread title> | <folder>"）匹配，否则取进程启动后最新的线程。fork 命令：`codex fork <thread-id>`。Windows 上直接取数据库里最新线程。
import { exec } from "herdr";
import { homeOf, listNewest } from "../lib/io.js";
import { sql } from "../lib/text.js";

function seconds(etime) {
  const [d, rest] = etime.trim().includes("-") ? etime.trim().split("-") : [0, etime.trim()];
  return Number(d) * 86400 + rest.split(":").reduce((a, n) => a * 60 + Number(n), 0);
}

export const id = "codex";
export const apps = ["codex"];
export const bins = ["codex"];

export async function find({ fg, title, on }) {
  const dir = await homeOf(on);
  if (!dir) return null;
  const db = (await listNewest(`${dir}/.codex`, on))
    .map((e) => ({ name: e.name, n: Number((e.name.match(/^state_(\d+)\.sqlite$/) ?? [])[1]) }))
    .filter((e) => Number.isFinite(e.n))
    .sort((a, b) => b.n - a.n)[0];
  if (!db) return null;
  const age = await exec("ps", ["-o", "etime=", "-p", String(fg.pid)], { on });
  const started = age.code === 0 ? Math.floor(Date.now() / 1000) - seconds(age.stdout) - 5 : 0;
  const query = `select id, title, name, created_at from threads where cwd = ${sql(fg.cwd)} and archived = 0 order by updated_at desc limit 50`;
  const r = await exec("sqlite3", ["-json", `${dir}/.codex/${db.name}`, query], { on });
  if (r.code !== 0 || !r.stdout.trim()) return null;
  let rows;
  try { rows = JSON.parse(r.stdout); } catch { return null; }
  const want = (title ?? "").split(" | ")[0].trim().toLowerCase();
  const hit = (want && rows.find((t) => [t.name, t.title].some((s) => s && s.trim().toLowerCase() === want)))
    || rows.find((t) => t.created_at >= started);
  if (!hit) return null;
  return { id: hit.id, folder: fg.cwd, argv: ["codex", "fork", hit.id] };
}
