# Where your data comes from

yearincode reads logs that coding tools keep on your computer. Run `yearincode sources` to see what it finds.

| Source | Default folder | Move it with |
| --- | --- | --- |
| Claude Code | `~/.claude/projects` (Windows: `%USERPROFILE%\\.claude\\projects`) | `CLAUDE_CONFIG_DIR` or `--path claude-code=<folder>` |
| pi | `~/.pi/agent/sessions` | `PI_CODING_AGENT_DIR` or `--path pi=<folder>` |

## Claude Code

This covers every way Claude Code runs on your computer: the terminal, the VS Code and JetBrains extensions, the Code tab in the Claude desktop app, and other apps that run Claude Code for you. Sessions started by other apps are counted separately and show up as "other apps" on the summary slide.

Claude Code removes old session logs after a while (the `cleanupPeriodDays` setting controls how long it keeps them), so older months may be missing.

## pi

Only messages sent to Claude models are counted. Sessions with other providers are skipped.

## Not available locally

- Chats in the Claude app on the web, desktop or phone are stored by Anthropic, not on your computer.
- Claude Code sessions in the cloud (claude.ai/code) run remotely.

## Data on another disk or computer

Point a source at any folder:

```bash
yearincode export --path claude-code=/Volumes/Backup/.claude/projects
```
