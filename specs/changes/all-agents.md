---
area: yearincode
---

# Change: all-agents

## Why
People code with more than one AI tool. Counting only Claude makes the video miss part of the year. yearincode becomes "your year in AI coding": it reads Codex, OpenCode, Cursor and Gemini CLI next to Claude Code and pi, counts every model, and shows the share per tool.

## Added

### Codex source
WHEN collecting, THE SYSTEM SHALL read Codex sessions from `$CODEX_HOME/sessions` or `~/.codex/sessions`, counting your messages, replies, tokens, models and tool calls.

### OpenCode source
WHEN collecting, THE SYSTEM SHALL read OpenCode's `opencode.db` read-only from its data folder, counting sessions, messages per day, models with their providers, tokens and lines changed.

### Cursor source
WHEN collecting, THE SYSTEM SHALL read Cursor's `state.vscdb` read-only and count chats and active days, plus messages and models where the database holds them, leaving every other field at zero.

### Gemini CLI source
WHEN collecting, THE SYSTEM SHALL read Gemini CLI chat logs from `~/.gemini/tmp`, counting your messages, replies, tokens and models.

### Read-only tool databases
THE SYSTEM SHALL open every tool database read-only and never write to a tool's files.

### Tools slide
WHEN rendering THE SYSTEM SHALL show, right after the prompts slide, the share of prompts per tool, largest first.

### Models from every provider
THE SYSTEM SHALL show models from every provider on the models slide, with readable names and grouped by model, not by provider.

### Tool personas
WHERE three or more tools each have at least 10% of prompts THE SYSTEM SHALL offer The Polyglot persona, and WHERE one tool has at least 95% of prompts across at least 50 active days THE SYSTEM SHALL offer The Loyalist.

### Node 22 minimum
THE SYSTEM SHALL require Node 22.13 or newer and read SQLite with the built-in node:sqlite module, without printing its experimental warning.

## Modified

### pi source
WHEN collecting, THE SYSTEM SHALL read pi sessions from `$PI_CODING_AGENT_DIR/sessions` or `~/.pi/agent/sessions` and count messages to every provider, recording each model's provider.

### Sources on screen
WHERE more than one machine contributed THE SYSTEM SHALL show the machine count on the summary slide, and the share per tool SHALL appear on the tools slide instead of the summary.

### Video output
WHEN rendering THE SYSTEM SHALL write one silent MP4 at 1080x1920, 30 fps, lasting 56.0 s +/-0.1 s.

### Slide sequence
THE SYSTEM SHALL show 12 slides in order (intro, prompts, tools, months, lines of code, hours, streak, models, tokens, top tools, moments, persona and summary), each 4.5 s with a 0.4 s fade, the last held for 6.5 s.

### Stats schema version
IF a stats file has a schema version other than 1 or 2 or fails validation, THEN THE SYSTEM SHALL refuse it and name the file and the problem, and SHALL read schema 1 files alongside schema 2 files.

### Numbers-only stats file
WHEN exporting, THE SYSTEM SHALL write `<machine>.yic.json` with schema 2, containing only per-session counts by day, hour, model with its provider, tool and source, the machine name, the year and hashed session, project and pull request ids.

## Clarifications
- Scope: all models and all tools (option B). The video title becomes "your year in AI coding"; README and docs drop the Claude-only framing. Codex counts even though it is not Claude.
- Tools: Codex, OpenCode, Cursor (best effort), Gemini CLI. Cursor counts what its database holds and nothing it would have to guess.
- Gemini CLI: no chats on the author's Mac (~/.gemini holds Antigravity), so the reader follows Gemini CLI's documented chat format and stays unverified until someone runs it on real logs.
- SQLite: Node's built-in node:sqlite (unflagged since 22.13.0, still experimental) instead of a WebAssembly library; Node 20 is end of life since 30 April 2026. CI tests Node 22 and 24.
- New "Your tools" slide after prompts: 12 slides, about 56 s.
- Older yearincode versions refuse schema 2 files with their existing unknown-version message.

## Open Questions
None.
