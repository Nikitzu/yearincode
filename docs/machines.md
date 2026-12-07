---
title: Several computers
order: 3
group: Guides
---

# Several computers

If you use Claude on more than one computer, yearincode makes one video for all of them. Each computer writes a small stats file (numbers only), and one computer renders them together. A session found on two computers is counted once.

## Option 1: a synced folder

On every computer:

```bash
yearincode setup --machines several --folder "<a folder every computer can reach>"
yearincode export
```

`yearincode setup` without options asks, and suggests iCloud Drive, Dropbox, Google Drive, OneDrive or Syncthing folders it finds. Each computer writes `<name>.yic.json` there and only ever replaces its own file.

Then on any one of them:

```bash
yearincode
```

It refreshes this computer's file and renders one video from every file in the folder.

## Option 2: over your local network

On the computer that will make the video:

```bash
yearincode collect
```

It shows a code like `maple-lake-wind-86`. On each other computer on the same network:

```bash
yearincode send maple-lake-wind-86
```

The file is encrypted with a key made from the code. The collector accepts only valid stats files up to 8 MB, and stops after 10 minutes or after 20 wrong attempts. If the sender cannot find the collector, add the address `collect` prints: `--to 192.168.1.20:51234`.

When everyone has sent, run `yearincode render <folder>`.

## Option 3: by hand

Run `yearincode export` on each computer, copy the `.yic.json` files anywhere (AirDrop, USB stick, email to yourself), then:

```bash
yearincode render laptop.yic.json work-pc.yic.json
```

All files must be for the same year.
