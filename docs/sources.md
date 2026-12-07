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
| Claude app chats | a data export you download | `--claude-export <zip>` |

## Claude Code

This covers every way Claude Code runs on your computer: the terminal, the VS Code and JetBrains extensions, the Code tab in the Claude desktop app, and other apps that run Claude Code for you. Sessions started by other apps are counted separately and show up as "other apps" on the summary slide.

Claude Code removes old session logs after a while (the `cleanupPeriodDays` setting controls how long it keeps them), so older months may be missing.

## pi

Only messages sent to Claude models are counted. Sessions with other providers are skipped.

## Cowork

Cowork sessions in the Claude desktop app are counted when their logs are on your computer, in the folder above. Some setups keep them inside the desktop app's sandbox or online instead; `yearincode sources` tells you whether it found any.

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
