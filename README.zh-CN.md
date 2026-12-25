# Fork Tab for Herdr

[English](README.md) | 中文

在 Herdr 里把鼠标移到 Antigravity（`agy`）、omp、pi、OpenCode、Codex 或 Claude Code 的 pane header 上，split、zoom、close 旁会出现 **Fork** 按钮。点击后，Herdr 在同一 space 的新标签页里运行该 agent 会话的 fork。

| Agent | 新标签页运行 |
|---|---|
| Antigravity (`agy`) | `agy --conversation <new-id>`（通过本地 server API fork） |
| omp | `omp --fork <id>` |
| pi | `pi --fork <id>` |
| OpenCode | `opencode --session <new-id>`（通过本地 server API fork） |
| Codex | `codex fork <id>` |
| Claude Code | `claude --resume <id> --fork-session` |

查找返回 `{ id, folder, argv }`，再通过 `tab.new { folder, argv }` 开标签页。

## 安装

让你的 agent 执行：

> 给 Herdr 安装这个 mod：https://github.com/DBinK/herdr-fork-tab

它会按 [RECIPE.zh-CN.md](RECIPE.zh-CN.md) 操作。

## 许可证

MIT + NO CLAUDE License (MITNC-1.0)，见 [LICENSE](LICENSE)。
