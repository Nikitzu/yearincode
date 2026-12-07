---
title: Where your data comes from
order: 2
group: Guides
---

# Where your data comes from

yearincode reads logs that coding tools keep on your computer. Run `yearincode sources` to see what it finds.

| Source | Default folder | Move it with |
| --- | --- | --- |
| Claude Code | `~/.claude/projects` (Windows: `%USERPROFILE%\\.claude\\projects`) | `CLAUDE_CONFIG_DIR` or `--path claude-code=<folder>` |
| pi | `~/.pi/agent/sessions` | `PI_CODING_AGENT_DIR` or `--path pi=<folder>` |
| Cowork | macOS: `~/Library/Application Support/Claude/local-agent-mode-sessions`, Windows: `%APPDATA%\\Claude\\local-agent-mode-sessions`, Linux: `~/.config/Claude/local-agent-mode-sessions` | `--path cowork=<folder>` |
| Codex | `~/.codex/sessions` | `CODEX_HOME` or `--path codex=<folder>` |
| OpenCode | `~/.local/share/opencode` (the folder with `opencode.db`) | `XDG_DATA_HOME` or `--path opencode=<folder>` |
| Cursor | macOS: `~/Library/Application Support/Cursor/User/globalStorage`, Windows: `%APPDATA%\\Cursor\\User\\globalStorage`, Linux: `~/.config/Cursor/User/globalStorage` | `--path cursor=<folder>` |
| Gemini CLI | `~/.gemini/tmp` | `--path gemini-cli=<folder>` |
| Claude app chats | a data export you download | `--claude-export <zip>` |

## Claude Code

This covers every way Claude Code runs on your computer: the terminal, the VS Code and JetBrains extensions, the Code tab in the Claude desktop app, and other apps that run Claude Code for you. Sessions started by other apps count as Claude Code too.

Claude Code removes old session logs after a while (the `cleanupPeriodDays` setting controls how long it keeps them), so older months may be missing.

## pi

Messages to every model and provider are counted, local models included.

## Cowork

Cowork sessions in the Claude desktop app are counted when their logs are on your computer, in the folder above. Some setups keep them inside the desktop app's sandbox or online instead; `yearincode sources` tells you whether it found any.

## Codex

Codex keeps one log per session. yearincode counts your messages, replies, tokens, the model per turn, tool calls, and lines from the patches Codex applies.

## OpenCode

OpenCode keeps everything in one SQLite database, `opencode.db`. yearincode opens it read-only and counts sessions, messages, models with their providers, tokens and lines changed.

## Cursor

Read on a best-effort basis: Cursor's database format is not documented and changes between versions. yearincode opens `state.vscdb` read-only and counts chats, your messages and replies, the chat's model and lines changed. Cursor does not keep token counts there, and when a message has no time of its own it counts on the day the chat started.

## Gemini CLI

Gemini CLI keeps chat logs in `~/.gemini/tmp/<project>/chats`. yearincode reads both the older `.json` files and the newer `.jsonl` logs: your messages, replies, tokens, models and tool calls. This reader follows Gemini CLI's documented format and has not yet been checked against real logs.

## Claude app chats

Chats in the Claude app (web, desktop, phone) are stored by Anthropic, not on your computer. To include them, download your data: in the Claude app open Settings → Privacy → Export data. You get a zip by email. Then:

```bash
yearincode --claude-export ~/Downloads/data-2026-12-06.zip
```

yearincode reads only the dates and who sent each message. The text stays in the zip.

## Not available locally

- Claude Code sessions in the cloud (claude.ai/code) run remotely.

## Data on another disk or computer

Point a source at any folder:

```bash
yearincode export --path claude-code=/Volumes/Backup/.claude/projects
```
