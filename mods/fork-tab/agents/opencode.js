// OpenCode：会话存在 ~/.local/share/opencode/opencode.db（`session` 表：id、title、directory）。fork 通过后台 server 的 API（`opencode api session.fork`）创建分支，再用 `opencode --session <new-id>` 在新标签页启动新会话。要求标题或目录精确命中。
import { exec } from "herdr";
import { homeOf } from "../lib/io.js";
import { normPath, normTitle } from "../lib/text.js";

export const id = "opencode";
export const apps = ["opencode"];
export const bins = ["opencode"];

export async function find({ fg, title, on }) {
  const dir = await homeOf(on);
  if (!dir) return null;
  const query = `select id, title, directory from session order by time_updated desc limit 20`;
  const r = await exec("sqlite3", ["-json", `${dir}/.local/share/opencode/opencode.db`, query], { on });
  if (r.code !== 0 || !r.stdout.trim()) return null;
  let rows;
  try { rows = JSON.parse(r.stdout); } catch { return null; }
  const wantTitle = normTitle(title);
  const wantCwd = normPath(fg.cwd);
  const hit = rows.find((t) => wantTitle && normTitle(t.title) === wantTitle)
    || rows.find((t) => wantCwd && normPath(t.directory) === wantCwd);
  // 仅在标题或目录精确命中时才 fork，避免 fork 错会话。
  if (!hit) return null;
  const forked = await exec("opencode", ["api", "session.fork", "--param", `sessionID=${hit.id}`, "--data", "{}"], { on });
  if (forked.code !== 0) return null;
  let newId;
  try { newId = JSON.parse(forked.stdout)?.data?.id; } catch { return null; }
  if (!newId) return null;
  return { id: newId, folder: hit.directory, argv: ["opencode", "--session", newId] };
}
