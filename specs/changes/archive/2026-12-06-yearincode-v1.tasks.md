# yearincode-v1: tasks

Change: `specs/changes/yearincode-v1.md`. Build one thin path first (Claude Code logs to a 2-slide MP4), then widen: all slides, themes, more sources, several machines, release.

## Contracts

```ts
// src/events.ts
export type Source = "claude-code" | "claude-code-sdk" | "pi" | "claude-app" | "cowork";
export interface Event {
  source: Source; session: string /* sha256 hex of the raw id */; at: Date;
  kind: "prompt" | "reply"; model?: string;
  tokens?: { input: number; output: number; cacheRead: number; cacheWrite: number };
  tools?: string[]; lines?: { added: number; removed: number };
  project?: string /* hashed project key, only used to count projects */;
}
export interface Reader { source: Source; defaultPaths(os: NodeJS.Platform, env: NodeJS.ProcessEnv): string[];
  read(dir: string, report: ReadReport): AsyncGenerator<Event>; }
export interface ReadReport { skippedLines: number; files: number; }

// src/stats/schema.ts  (file: <machine>.yic.json). Per-session counts so merge can dedupe exactly;
// totals are derived at render time by src/stats/summarize.ts.
export interface SessionStats {
  id: string /* sha256 of source + raw id, hex */; source: Source; project: string /* 12-char hash */;
  days: Record<string /* YYYY-MM-DD local */, [prompts: number, replies: number]>;
  hours: Record<string /* "0".."23" */, number /* prompts */>;
  models: Record<string, number /* tokens */>; tools: Record<string, number>;
  tokens: [input: number, output: number, cacheRead: number, cacheWrite: number];
  lines: [added: number, removed: number]; prs: number;
  first: string /* local "YYYY-MM-DDTHH:MM" of the first prompt */;
  night?: string /* latest prompt between 00:00 and 04:59, same format */;
}
export interface MachineStats { schema: 1; tool: "yearincode"; machine: string; year: number;
  generatedAt: string; sessions: SessionStats[]; }

// src/story.ts
export interface SlideData { year: number; machines: number; /* every on-screen value, formatted-ready numbers */ }

// src/slides/types.ts
export interface Slide { id: string; seconds: number; html(d: SlideData, t: Theme): string;
  seekScript: string /* browser code defining window.__seek(t: number): void */; }

// src/themes/schema.ts
export interface Theme { name: string; extends?: string;
  colors: { background: string; backgroundAlt: string; text: string; textAlt: string; accent: string; muted: string };
  fonts: { display: string; body: string; numbers: string };
  background: { style: "flat" | "gradient" | "glow" | "grain"; colors?: string[] };
  shapes: "none" | "circles" | "grid"; radius: number; motion: "calm" | "normal" | "lively"; alternate: boolean; }
```

Render protocol: the renderer loads one page holding all slides, calls `window.__seek(t)` for t = frame / 30, screenshots 1080x1920 PNG, and pipes it to `ffmpeg -f image2pipe -framerate 30 -i - -c:v libx264 -pix_fmt yuv420p -an`.

Slide timing: slide n starts at (n-1)*4.5 s, fades in over 0.4 s; slide 11 runs 45 to 51.5 s.

## Phase 1: thin path

- [x] **1. Project scaffold**
  - Covers: Product naming
  - Acceptance: `pnpm build` produces `dist/cli.js` runnable as `yearincode --version`; package.json has name `yearincode`, type module, bin, files, engines node >= 20, repository `git+https://github.com/Nikitzu/yearincode.git`, MIT license; LICENSE (MIT, Nikitzu); ci.yml runs build and test on macOS, Linux, Windows with Node 20 and 22; nothing named Claude or Anthropic in package name or bin.
  - Verify: `pnpm install && pnpm build && node dist/cli.js --version && pnpm test`
  - Files: `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `tsup.config.ts`, `src/cli.ts`, `LICENSE`, `.github/workflows/ci.yml`, `test/smoke.test.ts`

- [x] **2. Claude Code logs to a stats file**
  - Covers: Claude Code source, Other apps running Claude Code, Unreadable lines, Numbers-only stats file, No private text in stats, Stats schema version
  - Acceptance: `yearincode export --path claude-code=test/fixtures/claude-code --to out/` writes `out/<machine>.yic.json` matching MachineStats v1; sessions with entrypoint other than `cli` count under `claude-code-sdk`; a broken line is skipped and reported; a stats file with `schema: 2` or a missing field is refused naming the file and field; the privacy test finds none of the fixture's planted markers (prompt text, path, project name, username) in the output.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="claude-code|stats|privacy"`
  - Files: `src/events.ts`, `src/collect/claude-code.ts`, `src/collect/paths.ts`, `src/stats/schema.ts`, `src/stats/aggregate.ts`, `src/stats/hash.ts`, `src/cli.ts`, `test/fixtures/claude-code/**`, `test/claude-code.test.ts`, `test/privacy.test.ts`

- [x] **3. Two slides rendered to MP4**
  - Covers: Video output, Deterministic frames, Readable text, Chrome provisioning, Missing ffmpeg, Demo data
  - Acceptance: `yearincode render out/*.yic.json` and `yearincode --demo` write an MP4 1080x1920, 30 fps, no audio, with the intro and prompts slides in the Warm Editorial look (hard-coded for now); without `--chrome` and no cache it announces and downloads chrome-headless-shell; with ffmpeg missing from PATH it stops before rendering and prints the OS install command; two renders of the same input produce byte-identical frame 60; all text sits inside x 120..780, y 288..1248 and is >= 28 px (checked by a DOM measuring test).
  - Verify: `pnpm build && node dist/cli.js --demo --out out/demo.mp4 && ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate -of json out/demo.mp4 && pnpm test -- --test-name-pattern="render|layout"`
  - Files: `src/story.ts`, `src/demo.ts`, `src/slides/types.ts`, `src/slides/intro.ts`, `src/slides/prompts.ts`, `src/slides/page.ts`, `src/render/chrome.ts`, `src/render/encode.ts`, `src/render/render.ts`, `fonts/*`, `test/render.test.ts`, `test/layout.test.ts`

**Checkpoint 1:** tests pass, and the user watches `out/demo.mp4` and one video from their own Claude Code logs. Commit and push.

## Phase 2: the whole video

- [x] **4. Months, lines, hours and streak slides**
  - Covers: Slide sequence, Deterministic frames, Readable text
  - Acceptance: slides 3 to 6 show month bars with the peak highlighted, lines added and removed with a count-up, a 24-hour chart with peak hour and daypart, longest streak with dots and the biggest day; values come from SlideData computed in `story.ts` with unit tests for peaks, streaks and dayparts.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="story|layout" && node dist/cli.js --demo --out out/demo.mp4`
  - Files: `src/story.ts`, `src/slides/months.ts`, `src/slides/lines.ts`, `src/slides/hours.ts`, `src/slides/streak.ts`, `test/story.test.ts`

- [x] **5. Models, tokens, tools, moments and summary slides**
  - Covers: Slide sequence, Sources on screen, No data for year, Video output
  - Acceptance: all 11 slides play in order and the video is 51.4 to 51.6 s; the summary shows persona, the anonymised projects line, four key numbers, and, when more than one source or machine contributed, the share per source and the machine count; `--year 2019` with no data exits non-zero listing the years that have data.
  - Verify: `pnpm build && pnpm test && pnpm test:render`
  - Files: `src/story.ts`, `src/slides/models.ts`, `src/slides/tokens.ts`, `src/slides/tools.ts`, `src/slides/moments.ts`, `src/slides/summary.ts`, `test/render-full.test.ts`

**Checkpoint 2:** the user approves the full video from their own data. Commit and push.

## Phase 3: themes

- [x] **6. Theme file, validation and Warm Editorial**
  - Covers: Theme file, Theme validation, Theme fonts
  - Acceptance: slides read every color, font, background, shape, radius, motion and alternate value from a Theme; `themes/editorial.json` reproduces the Phase 2 look; `--theme ./x.json` with `extends` fills unset keys; an unknown key, a bad value, a text and background pair under WCAG AA 4.5:1, or a missing `.woff2` is refused naming the field.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="theme"`
  - Files: `src/themes/schema.ts`, `src/themes/load.ts`, `src/themes/contrast.ts`, `themes/editorial.json`, `src/slides/*.ts`, `test/themes.test.ts`

- [x] **7. The other four built-in themes**
  - Covers: Built-in themes
  - Acceptance: `themes/duotone.json`, `themes/glass.json`, `themes/phosphor.json`, `themes/paper.json` pass validation; each renders; a reference frame per theme (t = 6.5 s) is stored and compared within a pixel tolerance.
  - Verify: `pnpm build && pnpm test:render -- --test-name-pattern="reference"`
  - Files: `themes/*.json`, `src/render/background.ts`, `test/reference/*.png`, `test/reference.test.ts`

- [x] **8. theme new and theme preview**
  - Covers: Theme scaffold, Theme preview
  - Acceptance: `yearincode theme new sunset --from glass` writes a complete valid `sunset.json`; `yearincode theme preview sunset.json` writes 11 PNGs from demo data in under 15 s without calling ffmpeg.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="theme-cli"`
  - Files: `src/themes/cli.ts`, `src/cli.ts`, `test/theme-cli.test.ts`

**Checkpoint 3:** the user picks through all five themes and one custom theme in preview. Commit and push.

## Phase 4: more sources

- [x] **9. pi, overrides and the sources report**
  - Covers: pi source, Source overrides, Sources report
  - Acceptance: pi sessions count only messages with provider `anthropic`; `--path <source>=<dir>` and `CLAUDE_CONFIG_DIR` / `PI_CODING_AGENT_DIR` are honoured; `yearincode sources` prints, for macOS, Linux and Windows path tables, each source with checked paths, found or not, session count, date range, and the hint to provide or override it.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="pi|sources|paths"`
  - Files: `src/collect/pi.ts`, `src/collect/paths.ts`, `src/collect/sources-report.ts`, `src/cli.ts`, `test/fixtures/pi/**`, `test/pi.test.ts`, `test/sources.test.ts`

- [ ] **10. Claude app export**
  - Covers: Claude app export source
  - Acceptance: `--claude-export <zip>` counts conversations and messages per day under `claude-app`; the zip is read without extracting to disk; message text never reaches the stats (privacy test extended to this fixture). The fixture's shape follows a real export the user provides, with all text replaced.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="claude-app|privacy"`
  - Files: `src/collect/claude-export.ts`, `test/fixtures/claude-app/export.zip`, `test/claude-export.test.ts`, `package.json`

- [x] **11. Cowork**
  - Covers: Cowork source
  - Acceptance: either a reader that counts Cowork sessions from where Claude Desktop keeps them (location documented in `docs/sources.md`), with a fixture and test; or, if no readable log exists on disk, the source is listed by `sources` as "not available locally" and the spec gets a change removing the requirement, agreed with the user.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="cowork"`
  - Files: `src/collect/cowork.ts`, `test/fixtures/cowork/**`, `test/cowork.test.ts`, `docs/sources.md`

## Phase 5: several machines

- [x] **12. Merge files into one video**
  - Covers: Merge machines
  - Acceptance: `yearincode render a.yic.json b.yic.json` and `yearincode render <folder>` sum the files; a session present in both is counted once (its days and prompts not doubled); totals equal the sum minus the shared session in a unit test.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="merge"`
  - Files: `src/merge.ts`, `src/cli.ts`, `test/merge.test.ts`

- [x] **13. First-run choice and the collection folder**
  - Covers: First-run choice, Collection folder
  - Acceptance: the first `yearincode` asks this machine or several and saves the answer in the user config folder; in several mode `export` writes `<machine>.yic.json` into the chosen folder, overwriting its own earlier file only; detected iCloud Drive, Dropbox, Google Drive, OneDrive and Syncthing folders are offered; `yearincode` with no arguments in several mode renders everything in the folder.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="first-run|folder"`
  - Files: `src/sync/folder.ts`, `src/config.ts`, `src/cli.ts`, `test/folder.test.ts`

- [x] **14. collect and send over the local network**
  - Covers: LAN collect, LAN send
  - Acceptance: `collect` prints a short code and listens; `send <code>` finds it on the local network and delivers the stats file encrypted with AES-256-GCM under a key derived from the code (scrypt); the collector rejects payloads that fail decryption, exceed 1 MB or fail stats validation, and exits after 10 minutes; a loopback test sends and receives a file.
  - Verify: `pnpm build && pnpm test -- --test-name-pattern="lan"`
  - Files: `src/sync/lan.ts`, `src/sync/code.ts`, `src/cli.ts`, `test/lan.test.ts`

**Checkpoint 4:** the user renders one video from two machines, once through a synced folder and once through collect/send. Commit and push.

## Phase 6: release readiness

- [x] **15. No telemetry, docs and publish workflow**
  - Covers: No telemetry, Product naming, No private text in stats
  - Acceptance: a test runs export and render with outbound network blocked (except loopback) and Chrome already cached, and passes; the privacy test covers every source fixture; `docs/` holds getting-started, sources, machines, themes and privacy pages; README; `publish.yml` follows metalmind's (tag `v*`, workflow_dispatch dry run, macOS, OIDC trusted publishing, tag must equal package.json version, test, build, `npm publish --provenance --access public`); `npm pack --dry-run` lists only dist, fonts, themes, README, LICENSE.
  - Verify: `pnpm build && pnpm test && pnpm test:render && npm pack --dry-run`
  - Files: `test/offline.test.ts`, `test/privacy.test.ts`, `docs/*.md`, `README.md`, `.github/workflows/publish.yml`, `package.json`

**Checkpoint 5:** CI green on all three systems; the user decides when to do the first publish.
