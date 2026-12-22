// pi（pi.dev）：会话是 ~/.pi/agent/sessions/*/*.jsonl 下的 JSONL 文件，含一行 {"type":"session",...,"cwd":...}。fork 命令：`pi --fork <id>`（在当前目录 fork，所以 `folder` 用会话的 cwd）。按 cwd 匹配，否则取最新会话。
import { scanJsonl } from "../lib/jsonl.js";
import { homeOf } from "../lib/io.js";
import { normPath } from "../lib/text.js";

export const id = "pi";
export const apps = ["pi"];
export const bins = ["pi"];

export async function find({ fg, on }) {
  const dir = await homeOf(on);
  if (!dir) return null;
  const hits = await scanJsonl(`${dir}/.pi/agent/sessions`, on);
  const wantCwd = normPath(fg.cwd);
  const hit = hits.find((h) => wantCwd && normPath(h.session.cwd) === wantCwd) ?? hits[0];
  if (!hit) return null;
  return { id: hit.session.id, folder: hit.session.cwd, argv: ["pi", "--fork", hit.session.id] };
}
