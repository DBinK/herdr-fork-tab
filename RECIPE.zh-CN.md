# Fork Tab — 安装说明

[English](RECIPE.md) | 中文

## 功能

Herdr 的 pane header mod。它绘制整个 pane header（程序图标、名称、目录、状态、split/zoom/close 按钮）；在支持的 agent 上 hover 时，这些按钮旁会出现 **Fork** 按钮，点击即可在同一 space 的新标签页里启动该 pane 的 agent 会话 fork。

## 安装

1. 把 `mods/fork-tab/` 复制到 `~/.config/herdr-app/mods/`。
2. 克隆一个你自己的布局（`main` 只读），把它的 active pane header 设为：

   ```json
   "pane": { "header": { "content": { "mod": "fork-tab" }, "height": 30, "position": "top", "reveal": "always" } }
   ```

3. 运行 `herdr-app check ~/.config/herdr-app/mods/fork-tab`，然后切换到该布局。

## 支持的 Agent

| Agent | 查找 | 新标签页 |
|---|---|---|
| Antigravity (`agy`) | `~/.gemini/antigravity-cli/daemon/*.json` + `presence/*.lock` + 本地 `ForkConversation` RPC | `agy --conversation <new-id>` |
| omp | `~/.omp/agent/sessions/*/*.jsonl` | `omp --fork <id>` |
| pi | `~/.pi/agent/sessions/*/*.jsonl` | `pi --fork <id>` |
| OpenCode | `opencode.db` session + `opencode api session.fork` | `opencode --session <new-id>` |
| Codex | `~/.codex/state_*.sqlite` threads | `codex fork <id>` |
| Claude Code | `~/.claude/sessions/<pid>.json` | `claude --resume <id> --fork-session` |

Antigravity 优先通过进程持有的 `presence/*.lock` 定位会话（兜底解析 `--resume`/`--conversation` 参数或 `ListConversations` 标题匹配），并通过本地 `ForkConversation` RPC 创建分支（若会话调用过 subagent，则走 side-question 兜底）；omp 按标题 → cwd → 最新；pi 按 cwd → 最新；OpenCode 要求标题或目录匹配；Codex 按终端标题，其次取最新线程（Windows 上直接取最新线程）。执行前在 toast 里核对 ID。

## 注意

- Fork 按钮出现在 Antigravity（`agy`）、omp、pi、OpenCode、Codex、Claude Code 且带 terminal 的 pane 上。
