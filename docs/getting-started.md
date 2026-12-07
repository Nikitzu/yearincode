---
title: Getting started
order: 1
group: Start
---

# Getting started

## Requirements

- Node 20 or newer
- ffmpeg on your PATH
  - macOS: `brew install ffmpeg`
  - Debian or Ubuntu: `sudo apt install ffmpeg`
  - Fedora: `sudo dnf install ffmpeg`
  - Windows: `winget install --id Gyan.FFmpeg`

## Make your video

```bash
npx yearincode
```

1. The first run asks: one computer, or several. Pick one; `yearincode setup` changes it later.
2. yearincode reads your session logs and adds them up. This takes from a few seconds to about a minute.
3. The first render downloads chrome-headless-shell (about 100 MB) into your cache folder. Use `--chrome <path>` to use a Chrome you already have.
4. The video is written to `year-in-code-<year>.mp4` in the current folder. Use `--out` to choose another file.

## Useful options

| Option | Example | Meaning |
| --- | --- | --- |
| `--theme` | `--theme glass` | editorial, duotone, glass, phosphor, paper, or a path to your theme file |
| `--year` | `--year 2025` | Which year to wrap. Default: this year |
| `--out` | `--out ~/Desktop/me.mp4` | Where to write the video |
| `--demo` | | Use made-up data |
| `--name` | `--name work-laptop` | The computer's name in its stats file |

If yearincode finds no prompts for the year, it tells you which years have data.

## The slides

1. Intro
2. Prompts you sent
3. Your year, month by month
4. Lines of code Claude wrote
5. Your peak hour
6. Longest streak and biggest day
7. Your models
8. Tokens
9. Your top tools
10. Moments: first prompt, latest night, longest break
11. Your persona and a summary card
