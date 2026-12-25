# Fork Tab — install recipe

English | [中文](RECIPE.zh-CN.md)

## What it does

Pane header mod for Herdr. It draws the pane header (program icon, name, folder, status, split/zoom/close buttons). On supported agents a hover **Fork** button appears next to them; clicking it starts the pane's agent session fork in a new tab of the same space.

## Install

1. Copy `mods/fork-tab/` into `~/.config/herdr-app/mods/`.
2. Clone a layout you own (`main` is read-only) and set its active pane header:

   ```json
   "pane": { "header": { "content": { "mod": "fork-tab" }, "height": 30, "position": "top", "reveal": "always" } }
   ```

3. Run `herdr-app check ~/.config/herdr-app/mods/fork-tab`, then switch to the layout.

## Agents

| Agent | Lookup | New tab |
|---|---|---|
| Antigravity (`agy`) | `~/.gemini/antigravity-cli/daemon/*.json` + `presence/*.lock` + local `ForkConversation` RPC | `agy --conversation <new-id>` |
| omp | `~/.omp/agent/sessions/*/*.jsonl` | `omp --fork <id>` |
| pi | `~/.pi/agent/sessions/*/*.jsonl` | `pi --fork <id>` |
| OpenCode | `opencode.db` session + `opencode api session.fork` | `opencode --session <new-id>` |
| Codex | `~/.codex/state_*.sqlite` threads | `codex fork <id>` |
| Claude Code | `~/.claude/sessions/<pid>.json` | `claude --resume <id> --fork-session` |

Antigravity resolves the active conversation via the process's `presence/*.lock` (falling back to `--resume`/`--conversation` argv or `ListConversations` title match) and forks via the local `ForkConversation` RPC (with a side-question fallback for sessions that invoked subagents); omp matches title, then cwd, then newest; pi matches cwd, then newest; OpenCode requires a title or directory match; Codex matches terminal title, then the newest thread (on Windows, the newest thread). Verify the ID in the toast.

## Notes

- The fork button appears on Antigravity (`agy`), omp, pi, OpenCode, Codex and Claude Code panes that have a terminal.
