// fork-tab 的 agent 注册表。
//
// 新增一个 agent：在本目录加一个文件，导出
//   { id, apps, bins, async find(ctx) -> { id, folder, argv } | null }
// 然后在下面的 ADAPTERS 里加一行 import 与注册项。`find` 收到
//   ctx = { fg, title, statusTitle, on }
// 其中 `fg` 是终端 foreground 进程信息（argv、pid、cwd），`title` 是终端标题，`on` 是 pane 所在机器（本机为 null）。`argv` 是程序名 + 参数数组，header 用 `tab.new { folder, argv }` 开新标签页。

import * as agy from "./agy.js";
import * as claude from "./claude.js";
import * as codex from "./codex.js";
import * as omp from "./omp.js";
import * as pi from "./pi.js";
import * as opencode from "./opencode.js";

export const ADAPTERS = [agy, claude, codex, omp, pi, opencode];

// 按应用名（Herdr 的 status.app）或可执行文件名查找 adapter。
export function pick(app, bin) {
  return ADAPTERS.find((a) => a.apps.includes(app) || a.bins.includes(bin)) ?? null;
}

// 该应用是否在 header 显示 fork 按钮。
export function supportsApp(app) {
  return ADAPTERS.some((a) => a.apps.includes(app));
}
