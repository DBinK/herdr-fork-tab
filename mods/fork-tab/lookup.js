// Herdr 粘合层：pane -> foreground 进程 -> adapter -> fork argv。
//
// 视图只调用这里的接口；adapter 只负责描述单个 agent。

import { hc, panes, spaces } from "herdr";
import { pick, supportsApp } from "./agents/index.js";

export { supportsApp };

// pane 所在 space 的机器（null 表示本机）。
function machineOf(pane) {
  const tab = panes().find((p) => p.pane === pane)?.tab;
  return spaces().find((s) => (s.tabs ?? []).some((c) => c.id === tab))?.machine ?? null;
}

// `pane` 是 PaneInfo；返回 { id, folder, argv } 或 { error }。
export async function lookup(pane) {
  if (!pane?.terminal) return { error: "Not a terminal pane" };
  const r = await hc(["get", pane.terminal, "--json"]);
  if (r.code !== 0) return { error: "Terminal not found" };
  let t;
  try { t = JSON.parse(r.stdout); } catch { return { error: "Terminal lookup failed" }; }
  const fg = t.foreground;
  if (!fg?.pid) return { error: "No agent running here" };
  const app = t.status?.app ?? "";
  const bin = (fg.argv?.[0] ?? "").split(/[\\/]/).pop().replace(/\.exe$/i, "");
  const adapter = pick(app, bin);
  if (!adapter) return { error: `Unsupported agent: ${app || bin || "unknown"}` };
  try {
    const found = await adapter.find({ fg, title: t.title, statusTitle: t.status?.title, on: machineOf(pane.pane) });
    return found ?? { error: "Session not found" };
  } catch (e) {
    return { error: `Lookup failed: ${String(e?.message ?? e)}` };
  }
}
