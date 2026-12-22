// Claude Code：进程对应的 session id 存在 ~/.claude/sessions/<pid>.json。fork 命令：`claude --resume <id> --fork-session`。
import { homeOf, readText } from "../lib/io.js";

export const id = "claude-code";
export const apps = ["claude-code"];
export const bins = ["claude"];

export async function find({ fg, on }) {
  const dir = await homeOf(on);
  if (!dir) return null;
  const text = await readText(`${dir}/.claude/sessions/${fg.pid}.json`, on);
  if (!text) return null;
  let sessionId;
  try { sessionId = JSON.parse(text).sessionId; } catch { return null; }
  if (!sessionId) return null;
  return {
    id: sessionId,
    folder: fg.cwd,
    argv: ["claude", "--resume", sessionId, "--fork-session"],
  };
}
