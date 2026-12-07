---
title: Privacy
order: 5
group: Guides
---

# Privacy

- yearincode runs on your computer. It sends no telemetry and makes no network requests, except the one-time Chrome download and `collect` / `send` on your local network.
- It reads session logs, keeps only counts, and never stores what you typed or what Claude answered.

## What a stats file contains

A `.yic.json` file holds, per session: prompt and reply counts per day, prompts per hour, tokens per model, tool call counts, lines added and removed, and the time of the first prompt and of the latest late-night prompt. Sessions, projects and pull requests appear only as one-way hashes, so they can be told apart without being named.

## What it never contains

- Prompt text or replies
- File paths or project names
- Your username

The computer's name is replaced by its kind and four characters (`mac-7057`) unless you choose one with `--name`. It is plain JSON: open it and check before you share it.

## On the video

The summary slide shows how many projects you worked in and the share of the biggest one, never its name. There are no quotes of anything you typed.
