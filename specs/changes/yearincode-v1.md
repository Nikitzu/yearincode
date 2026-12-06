---
area: yearincode
---

# Change: yearincode-v1

## Why
People who code with Claude want a shareable recap of their year, but existing "wrapped" tools are terminal-only, read one app on one machine, and look the way their author likes. yearincode makes a 9:16 MP4 locally, from every Claude client that keeps local logs, across several machines, in a theme the user picks or makes.

## Objective
A public, MIT-licensed Node CLI, published to npm as `yearincode`, that friends run with `npx yearincode`. It reads local session logs, reduces them to a numbers-only stats file per machine, merges one or more of those files, and renders one 1080x1920 MP4 of about 51.5 s in a chosen theme. Nothing is uploaded and no telemetry is sent. Success: a friend with Node and ffmpeg installed gets a correct video of their year in under 5 minutes, and a two-machine user gets one video covering both machines.

## Tech Stack
- TypeScript (strict), ESM, built with tsup to `dist/`; Node >= 20; pnpm.
- `puppeteer-core` and `@puppeteer/browsers` (chrome-headless-shell, downloaded on first render, or `--chrome <path>`).
- System `ffmpeg` for encoding.
- One small zip reader for the Claude app export; argument parsing with `node:util` `parseArgs`.
- Bundled fonts under the SIL Open Font License: Inter, EB Garamond, JetBrains Mono.
- No GSAP or animation library: every slide computes its frame from `t`.

## Commands
```bash
pnpm install
pnpm build                     # tsup -> dist/
pnpm test                      # node --test on dist-tests (unit + privacy + merge)
pnpm test:render               # demo render, ffprobe checks, reference frames
node dist/cli.js --demo        # render a demo video locally

# User-facing
npx yearincode                          # first run asks: this machine or several
npx yearincode sources                  # where each source is looked for, found or not
npx yearincode export [--to <folder>]   # write <machine>.yic.json
npx yearincode render [files or folder] [--theme <name|path>] [--year 2026] [--out <file>]
npx yearincode collect                  # receive stats over the local network, shows a code
npx yearincode send <code>              # send this machine's stats to a collector
npx yearincode theme new <name> --from <theme>
npx yearincode theme preview <name|path>
```

## Project Structure
```
src/cli.ts                 command routing and the first-run question
src/collect/<source>.ts    one reader per source: claude-code, pi, claude-export, cowork
src/collect/paths.ts       per-OS default locations and overrides
src/events.ts              the shared event shape every reader emits
src/stats/                 aggregate events -> MachineStats; schema + version; hashing
src/merge.ts               merge several MachineStats, dedupe sessions
src/story.ts               merged stats -> slide data (peaks, streaks, persona, moments)
src/sync/folder.ts         collection folder: detect synced folders, read/write machine files
src/sync/lan.ts            collect/send over the local network
src/themes/                theme schema, validation, contrast check, 5 built-in theme files
src/slides/                11 slide templates (HTML + seek(t))
src/render/                Chrome launch, frame capture, ffmpeg pipe
fonts/                     bundled .woff2 files and their licences
test/fixtures/<source>/    synthetic logs per source
test/                      node:test files
docs/                      user docs in markdown (read by the tools hub)
.github/workflows/         ci.yml, publish.yml (same pattern as metalmind)
```

## Code Style
Small pure functions; readers are generators of events; no classes unless state demands it.
```ts
export interface Event {
  source: "claude-code" | "claude-code-sdk" | "pi" | "claude-app" | "cowork";
  session: string;          // already hashed
  at: Date;
  kind: "prompt" | "reply";
  model?: string;
  tokens?: { input: number; output: number; cacheRead: number; cacheWrite: number };
  tools?: string[];
  lines?: { added: number; removed: number };
}

export async function* readPi(dir: string): AsyncGenerator<Event> {
  for await (const line of jsonlLines(dir)) {
    if (line.provider !== "anthropic") continue;
    yield toEvent(line);
  }
}
```
Naming: kebab-case files, camelCase functions, no default exports. User-facing text: short, plain, no em or en dashes.

## Testing Strategy
- `node:test` against built output. Synthetic fixtures for every source, never real user logs.
- Unit: each reader, aggregation, merge and dedupe, story selection, theme validation and contrast, folder detection, LAN encryption round trip.
- Privacy: a test plants marker strings (prompt text, paths, project names, usernames) in every fixture and fails if any appears in a stats file or slide data.
- Render: `--demo` render checked with ffprobe (1080x1920, 30 fps, 51.4 to 51.6 s, no audio), plus one reference frame per built-in theme compared within a tolerance.
- CI on macOS, Linux and Windows (Node 20 and 22).

## Boundaries
- Always: keep everything local; validate every stats file and theme before use; write user docs in `docs/`; run `pnpm test` before each commit.
- Ask first: adding a dependency; changing the stats file schema version; any network feature beyond `collect`/`send`; publishing to npm; making the GitHub repo or changing its visibility.
- Never: send telemetry or any data off the machine (except `send` to a collector on the local network); write prompt text, replies, paths, project names or usernames into a stats file; use "Claude", "Claude Code" or "Anthropic" in the product name, logo or package name; copy code from other "wrapped" tools.

## Added

### Claude Code source
WHEN collecting, THE SYSTEM SHALL read Claude Code session logs from `$CLAUDE_CONFIG_DIR/projects` or `~/.claude/projects`, emitting prompts, replies, models, tokens, tool calls and line changes.

### Other apps running Claude Code
WHEN a Claude Code session's entrypoint is not `cli`, THE SYSTEM SHALL count it under "Claude Code through other apps" instead of the terminal.

### pi source
WHEN collecting, THE SYSTEM SHALL read pi sessions from `$PI_CODING_AGENT_DIR/sessions` or `~/.pi/agent/sessions` and count only messages whose provider is Anthropic.

### Claude app export source
WHERE the user passes `--claude-export <zip>`, THE SYSTEM SHALL count conversations and messages per day from that export.

### Cowork source
WHEN collecting on a machine where Cowork session logs exist on disk, THE SYSTEM SHALL count Cowork sessions and messages.

### Source overrides
WHERE the user passes `--path <source>=<folder>`, THE SYSTEM SHALL read that source from the given folder instead of its default.

### Sources report
WHEN the user runs `yearincode sources`, THE SYSTEM SHALL list every source with the paths it checked on this OS, whether data was found, its session count and date range, and how to override or provide it.

### Unreadable lines
IF a log line cannot be parsed, THEN THE SYSTEM SHALL skip it and report the number skipped per source.

### Numbers-only stats file
WHEN exporting, THE SYSTEM SHALL write `<machine>.yic.json` containing only counts by day, hour, model, tool and source, totals, the project count and top project share, the machine name, the year, hashed session ids and a schema version.

### No private text in stats
THE SYSTEM SHALL never write prompt text, replies, file paths, project names or usernames into a stats file or slide data.

### Stats schema version
IF a stats file has an unknown schema version or fails validation, THEN THE SYSTEM SHALL refuse it and name the file and the problem.

### First-run choice
WHEN `yearincode` runs without a saved choice, THE SYSTEM SHALL ask whether to use this machine only or several machines, and remember the answer.

### Collection folder
WHILE in several-machines mode THE SYSTEM SHALL export into the chosen collection folder, overwriting this machine's own file, and suggest iCloud Drive, Dropbox, Google Drive, OneDrive or Syncthing folders it detects.

### Merge machines
WHEN rendering several stats files THE SYSTEM SHALL sum them into one set of stats, counting a session that appears in more than one file once.

### LAN collect
WHEN the user runs `yearincode collect` THE SYSTEM SHALL listen on the local network, show a short code, accept only valid stats files up to 8 MB encrypted with a key derived from that code, and stop after 10 minutes or 20 failed attempts.

### LAN send
WHEN the user runs `yearincode send <code>` THE SYSTEM SHALL find the collector on the local network and send this machine's stats file encrypted with the key derived from the code.

### Video output
WHEN rendering THE SYSTEM SHALL write one silent MP4 at 1080x1920, 30 fps, 51.5 s +/-0.1 s.

### Slide sequence
THE SYSTEM SHALL show 11 slides in order (intro, prompts, months, lines of code, hours, streak, models, tokens, tools, moments, persona and summary), each 4.5 s with a 0.4 s fade, the last held for 6.5 s.

### Sources on screen
WHERE more than one source or machine contributed THE SYSTEM SHALL show the share per source and the machine count on the summary slide.

### Deterministic frames
THE SYSTEM SHALL draw every frame as a pure function of the time and the slide data, so two renders of the same input are identical.

### Readable text
THE SYSTEM SHALL draw all text at 28 px or larger, inside x 120 to 780 px and y 288 to 1248 px.

### Chrome provisioning
IF no Chrome is given with `--chrome` and none is cached, THEN THE SYSTEM SHALL say it will download chrome-headless-shell (about 100 MB) and download it into the user cache folder.

### Missing ffmpeg
IF ffmpeg is not found, THEN THE SYSTEM SHALL stop before rendering and print the install command for the user's OS.

### No data for year
IF no events fall in the chosen year, THEN THE SYSTEM SHALL say so and list the years that have data.

### Demo data
WHERE the user passes `--demo` THE SYSTEM SHALL render from built-in made-up stats without reading any logs.

### Built-in themes
THE SYSTEM SHALL ship five themes: Warm Editorial, Bold Duotone, Night Glass, Phosphor and Swiss Paper.

### Theme file
WHEN given `--theme <path>` THE SYSTEM SHALL load a JSON theme with optional `extends`, colors, fonts, background style, shapes, radius, motion and alternate, filling unset keys from the extended theme.

### Theme validation
IF a theme has an unknown key, an invalid value or a text and background pair below WCAG AA contrast, THEN THE SYSTEM SHALL refuse it and name the field.

### Theme fonts
WHERE a theme names a font that is not bundled THE SYSTEM SHALL load it from a `.woff2` file next to the theme and refuse the theme if that file is missing.

### Theme scaffold
WHEN the user runs `yearincode theme new <name> --from <theme>` THE SYSTEM SHALL write a complete theme file the user can edit.

### Theme preview
WHEN the user runs `yearincode theme preview <theme>` THE SYSTEM SHALL write one still image per slide, using demo data, without encoding a video.

### No telemetry
THE SYSTEM SHALL not send telemetry or make network requests other than the one-time Chrome download and LAN collect/send.

### Product naming
THE SYSTEM SHALL not use "Claude", "Claude Code" or "Anthropic" in its name, package name or logo, and shall mention Claude Code only in plain text.

## Success Criteria
- `pnpm test` and `pnpm test:render` pass on macOS, Linux and Windows in CI.
- On the author's Mac, `npx yearincode` renders a video whose numbers match `yearincode export` for the same machine.
- Two stats files with one shared session render one video whose totals equal the sum minus that session.
- Each built-in theme renders, and `theme preview` of a custom theme finishes in under 15 s.
- The privacy test finds no planted marker in any stats file or slide data.
- `npm pack --dry-run` lists only `dist/`, `fonts/`, `themes/`, README and LICENSE.

## Clarifications
- Output: an MP4, rendered locally (not a browser page).
- Sources: Claude Code, tools running Claude Code underneath (via entrypoint), pi (Claude only), the Claude app export, Cowork if its logs are on disk. Codex is out (not Claude).
- Multi-machine: per-machine numbers-only files, merged at render; sync via a synced folder by default plus LAN collect/send; first run asks one or several machines.
- Themes: a simple JSON theme file (no custom HTML/CSS); all five built-ins ship.
- Renderer: our own (Chrome + ffmpeg), not HyperFrames.
- Hints: a `sources` command shows where data is looked for and how to override.
- Prompt quotes: none.
- Name: `yearincode`; no Claude or Anthropic in the name or logo, per Anthropic's legal and compliance page.
- Repo: standalone public GitHub repo `Nikitzu/yearincode`, checked out at `~/Documents/yearincode`, with user docs in `docs/` for the tools hub (from metalmind-dev).
- Licence: MIT. No credit to other wrapped tools, and no code copied from them.
- Publishing: like metalmind. Unscoped public npm package, version bumped by hand, tag `v<version>` triggers `publish.yml` (macOS, OIDC trusted publisher, provenance, tag must match package.json, test and build first); `ci.yml` on PRs and main. First publish may need to be manual. Publishing is done by the user, not in this change.
- Language: TypeScript, node:test, no GSAP. Platforms: macOS, Linux, Windows.
- Theme colors may add an optional `accentAlt` used on dark slides (defaults to `accent`), so two-color themes like Bold Duotone stay readable.
- Big text shrinks to fit its line and a slide shrinks its headlines to fit its height, never below 28 px, so long numbers and wide fonts stay inside the safe area.
- LAN transfer limit raised from 1 MB to 8 MB: a real stats file with 537 sessions is 235 KB, so heavy users could pass 1 MB. The collector also stops after 20 failed attempts so a code cannot be guessed.
- The stats file keeps counts per session (not only totals) so merging can count a shared session once; totals are derived at render time.

## Open Questions
None.
