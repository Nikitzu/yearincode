# yearincode

Your year of coding with Claude, as a 50-second vertical video you can post.

yearincode reads the session logs Claude Code and pi keep on your computer, turns them into numbers (prompts, busiest month, peak hour, streaks, models, tools, lines of code), and renders a 1080x1920 MP4 in a theme you pick or make yourself. It can combine several computers into one video.

Everything runs on your machine. Nothing is uploaded and there is no telemetry.

yearincode is an independent project. It is not made by or affiliated with Anthropic.

## Install

You need Node 20 or newer and ffmpeg (`brew install ffmpeg`, `sudo apt install ffmpeg` or `winget install --id Gyan.FFmpeg`).

Run it without installing:

```bash
npx yearincode
```

Or install it once and use the `yearincode` command:

```bash
npm install -g yearincode
yearincode
```

With pnpm: `pnpm dlx yearincode`, or `pnpm add -g yearincode`. If you didn't install it, write `npx yearincode` wherever the commands below say `yearincode`.

## Quick start

```bash
npx yearincode
```

The first run asks whether you use Claude on one computer or several, then writes `year-in-code-2026.mp4`. The first render also downloads a headless Chrome (about 100 MB) once.

Try it without your own data:

```bash
npx yearincode --demo --theme duotone
```

## Commands

| Command | What it does |
| --- | --- |
| `yearincode` | Make your video (this computer, or every computer in your shared folder) |
| `yearincode sources` | Show where session data is looked for and what was found |
| `yearincode export` | Write this computer's stats file (numbers only) |
| `yearincode render <files or folder>` | One video from one or more stats files |
| `yearincode setup` | Choose again: this computer only, or several |
| `yearincode collect` / `yearincode send <code>` | Move stats between computers on your local network |
| `yearincode theme new <name> --from <theme>` | Start your own theme |
| `yearincode theme preview <theme>` | One image per slide, in a second or two |

Common options: `--theme <name or file>`, `--year 2025`, `--out <file>`, `--path <source>=<folder>`, `--chrome <path>`.

## More

- [Getting started](docs/getting-started.md)
- [Where your data comes from](docs/sources.md)
- [Several computers](docs/machines.md)
- [Themes](docs/themes.md)
- [Privacy](docs/privacy.md)

## License

MIT. Bundled fonts (Inter, EB Garamond, JetBrains Mono) are under the SIL Open Font License; see `fonts/`.
