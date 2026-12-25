# Fork Tab for Herdr

English | [中文](README.zh-CN.md)

Hover an Antigravity (`agy`), omp, pi, OpenCode, Codex or Claude Code pane header in Herdr and a **Fork** button appears next to split, zoom and close. Click it: Herdr opens a new tab in the same space running that agent's session fork.

| Agent | New tab runs |
|---|---|
| Antigravity (`agy`) | `agy --conversation <new-id>` (forked via the local server API) |
| omp | `omp --fork <id>` |
| pi | `pi --fork <id>` |
| OpenCode | `opencode --session <new-id>` (forked via the local server API) |
| Codex | `codex fork <id>` |
| Claude Code | `claude --resume <id> --fork-session` |

The lookup returns `{ id, folder, argv }` and the tab is opened with `tab.new { folder, argv }`.

## Install

Ask your agent:

> Add the Herdr mod at https://github.com/DBinK/herdr-fork-tab

It follows [RECIPE.md](RECIPE.md).

## License

MIT + NO CLAUDE License (MITNC-1.0), see [LICENSE](LICENSE).
