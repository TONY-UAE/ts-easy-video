# T's Easy Video

A Claude Code skill that turns a topic, script, document or web page into a narrated, animated explainer video of 30 seconds to 30 minutes.

![Six scenes from the example video](examples/preview.png)

- **Four shapes**, each with its own layout: 16:9, 9:16, 1:1 and 4:5
- **A free voice** that runs on your own computer, or your own recording
- **Long videos in chapters**, with chapter cards, YouTube chapter times, and rendering that picks up where it stopped
- **Nine kinds of scene**, two looks each, in two themes or your own colours, font and logo
- **Word-timed**: steps, bars and captions appear as the words are spoken
- **You approve twice**: the script, then the look, before the slow work starts
- **Checked**: cut-off text, safe areas, repetition, sync, loudness, and the spoken words against the script
- You get **an MP4 and an editable [HyperFrames](https://www.npmjs.com/package/hyperframes) project**

Making the video needs no paid service beyond Claude Code itself.

## Install

You need [Claude Code](https://claude.com/claude-code), [Node.js](https://nodejs.org) 22 or newer, [FFmpeg](https://ffmpeg.org) and Python 3.10 to 3.13.

On Windows:

```powershell
winget install OpenJS.NodeJS.LTS Gyan.FFmpeg Python.Python.3.13
git clone https://github.com/TONY-UAE/ts-easy-video "$HOME\.claude\skills\ts-easy-video"
node "$HOME\.claude\skills\ts-easy-video\scripts\setup.mjs" --install
```

On Mac or Linux, install Node.js, FFmpeg and Python 3.13 your usual way (on a Mac, also `brew install whisper-cpp`), then:

```bash
git clone https://github.com/TONY-UAE/ts-easy-video ~/.claude/skills/ts-easy-video
node ~/.claude/skills/ts-easy-video/scripts/setup.mjs --install
```

`setup.mjs` says what is there and what is missing. With `--install` it adds the voice packages, and on Windows whisper.cpp, inside the skill's own folder. The first video also downloads HyperFrames, a browser, the voice and the word finder, about 1.2 GB in all.

## Use it

Start Claude Code in the folder where you want the video, and ask:

> Make a 45-second vertical video about why bread goes stale

or

> /ts-easy-video Turn report.pdf into a 90-second video for our website

or

> Make a 12-minute YouTube video that teaches beginners how sourdough works

It asks for the shape, length, voice and brand, shows you the script, then a picture of every scene. After you say yes to both, it makes the video.

### Try the example

These work in PowerShell and in a Mac or Linux terminal:

```bash
cp -r "$HOME/.claude/skills/ts-easy-video/examples/bread" my-first-video
node "$HOME/.claude/skills/ts-easy-video/scripts/voice.mjs" my-first-video
node "$HOME/.claude/skills/ts-easy-video/scripts/render.mjs" my-first-video
```

### Change something later

Everything about a video is in its `video.json`: the words, scenes, colours and shape. Edit it, or ask Claude to, then run `voice.mjs` (if the words changed) and `render.mjs` again. A long video has one `video.json` per chapter, and only changed chapters are rendered again: see [references/long-videos.md](references/long-videos.md). The fields are described in [references/layouts.md](references/layouts.md).

## Limits

- 30 minutes at most. Over 3 minutes, the video is made in chapters.
- English is the tested language. The voice has others, untested here. Arabic and other right-to-left scripts don't work yet.
- The built-in voice can mispronounce names. There is a spelling list to fix them, but listen once before you publish.
- No filmed footage, talking presenters or posting to social media. You can add your own licensed music.
- **Tested on Windows 11 only**, with HyperFrames 0.10.52. It should work on Mac and Linux, but nobody has tried yet.
- On the test computer (8 GB of memory), rendering takes about twice the length of the video. A 30-minute test video took about 20 minutes to voice, 5 to check and an hour to render, plus the writing.

## Safety of your content

The script, voice and video are made on your computer. Claude Code sends what it reads to Anthropic, as it always does. HyperFrames may collect usage data; see its own documentation.

## Tests

`npm test` runs the automatic tests. They need no downloads.

## Credits and licence

Created by Tony Mukkaden, co-founder, with Claude Opus 5.5.

This is an independent project. It is not made, endorsed or supported by Anthropic or HeyGen.

[MIT](LICENSE) for this project's own work. Fonts and the tools it installs have their own licences: see [THIRD_PARTY.md](THIRD_PARTY.md).
