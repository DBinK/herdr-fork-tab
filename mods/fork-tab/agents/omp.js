// omp：活跃会话由 omp 自己写在 ~/.omp/agent/terminal-sessions/<tty>（第 2 行是当前会话 JSONL 路径）。
// 进程启动时的 `--restore` argv 只是启动会话，进程中途可能切换会话，不能当当前会话。
// 拿不到 tty 记录时返回 null（Session not found），不按标题/cwd 猜选：同一 cwd 可有多个活跃 omp，标题也可重复。
// fork 命令：`omp --fork <id>`。
import { exec } from "herdr";
import { homeOf, readHead } from "../lib/io.js";
import { parseSession } from "../lib/jsonl.js";

export const id = "omp";
export const apps = ["omp"];
export const bins = ["omp"];

// foreground pid 的 tty（ps 的 tt 列是 s000 这类缩写，tty 列是 ttys000）。
async function ttyOf(pid, on) {
  const r = await exec("ps", ["-o", "tty=", "-p", String(pid)], { on });
  if (r.code !== 0) return null;
  const tty = r.stdout.trim().split(/\s+/).pop();
  return tty && tty !== "?" && tty !== "??" ? tty : null;
}

// foreground 进程所在 tty 的当前会话文件。
async function currentSessionFile(fg, dir, on) {
  if (!fg?.pid) return null;
  const tty = await ttyOf(fg.pid, on);
  if (!tty) return null;
  const text = await readHead(`${dir}/.omp/agent/terminal-sessions/${tty}`, on).catch(() => null);
  if (!text) return null;
  const path = text.split(/\r?\n/)[1]?.trim();
  return path && path.endsWith(".jsonl") ? path : null;
}

export async function find({ fg, on }) {
  const dir = await homeOf(on);
  if (!dir) return null;
  const path = await currentSessionFile(fg, dir, on);
  if (!path) return null;
  const text = await readHead(path, on).catch(() => null);
  const rec = text && parseSession(text);
  if (rec?.session?.id) {
    return { id: rec.session.id, folder: rec.session.cwd || fg.cwd, argv: ["omp", "--fork", rec.session.id] };
  }
  // 文件读不到时退回文件名里的 id（<时间戳>_<id>.jsonl）。
  const m = path.split(/[\\/]/).pop().match(/^[^_]+_([0-9a-f-]+)\.jsonl$/i);
  if (!m) return null;
  return { id: m[1], folder: fg.cwd, argv: ["omp", "--fork", m[1]] };
}
