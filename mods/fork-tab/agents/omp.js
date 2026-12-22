// omp：会话是 ~/.omp/agent/sessions/*/*.jsonl 下的 JSONL 文件。Herdr 报告的 foreground 是 shell，因此先按终端标题匹配，再按 cwd 匹配，最后取最新会话。fork 命令：`omp --fork <id>`。
import { scanJsonl } from "../lib/jsonl.js";
import { homeOf } from "../lib/io.js";
import { normPath, normTitle } from "../lib/text.js";

export const id = "omp";
export const apps = ["omp"];
export const bins = ["omp"];

export async function find({ fg, title, on }) {
  const dir = await homeOf(on);
  if (!dir) return null;
  const hits = await scanJsonl(`${dir}/.omp/agent/sessions`, on);
  const wantTitle = normTitle(title);
  const wantCwd = normPath(fg.cwd);
  const hit = hits.find((h) =>
    (wantTitle && normTitle(h.title) === wantTitle)
    || (wantCwd && normPath(h.session.cwd) === wantCwd))
    ?? hits[0];
  if (!hit) return null;
  return { id: hit.session.id, folder: hit.session.cwd, argv: ["omp", "--fork", hit.session.id] };
}
