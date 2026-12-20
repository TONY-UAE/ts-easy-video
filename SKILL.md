---
name: ts-easy-video
description: Makes a narrated, animated explainer video of 30 seconds to 30 minutes (16:9, 9:16, 1:1 or 4:5) from a topic, script, document or web page. Writes the script, shows stills for approval, then adds a free local voice, word-timed animation and captions, and delivers an MP4 plus an editable HyperFrames project. Use when someone asks for an explainer, a how-it-works or how-to video, a short social video or a long chaptered one with a voice-over, or to turn text into a video.
---

# T's Easy Video

You write one settings file, `video.json`. The scripts turn it into a video. You never write scene code by hand.

`SKILL` below means the folder that holds this file. Run every command with its full path, such as `node "SKILL/scripts/build.mjs" "my-video"`.

**Over 3 minutes, read `references/long-videos.md` first.** The steps are the same, but the video is written and made in chapters, and some stops are added.

## The steps

**1. Tools.** Run `node "SKILL/scripts/setup.mjs"`. If something is missing, tell the person what it is and what it installs, and run it with `--install` once they agree.

**2. Brief.** Read `references/brief.md`. Ask its questions in one go, shape first. Never ask about something already said.

**3. Script.** Read `references/script-writing.md`. Write the script as a numbered list: what is said, and what is shown. **Stop and get a yes before making anything else.** If the source is a document or page, use only facts that are in it.

**4. Project.** `node "SKILL/scripts/new_project.mjs" "<folder>" --shape 9:16 --title "..."`, then fill in `video.json` from `references/layouts.md`. Put pictures in the project's `assets/` folder.

**5. Stills.** `node "SKILL/scripts/stills.mjs" "<folder>"` makes one picture per scene and a contact sheet, with no voice needed. Fix every ERROR it prints, and the warnings about colour and repetition. Then look at the sheet yourself and fix what `references/review.md` lists. Then show it to the person. **Stop and get a yes on the look.** Changes are cheapest here.

**6. Voice.** `node "SKILL/scripts/voice.mjs" "<folder>"`. It prints every word that was heard differently from the script. A wrong name or web address goes in the `say` list (see `layouts.md`); then run it again. Only changed lines are spoken again. Compare the length it prints with the length asked for: if it is more than 15% off, change the words, not the speed.

**7. Check.** `node "SKILL/scripts/check.mjs" "<folder>"`. Fix every ERROR. Read every warning and fix it or be able to say why it is fine. Then look at movement: `node "SKILL/scripts/stills.mjs" "<folder>" --at 3.1,3.3,3.6` shows any moments you name.

**8. Render.** `node "SKILL/scripts/render.mjs" "<folder>"`. It takes about twice the length of the video, and it measures the finished file: size, length, sound level and sync. Add `--draft` for a quick look. Allow the command 10 minutes or more; render a long video with `--next`, one chapter per command.

**9. Deliver.** Follow the last part of `references/review.md`: look through the finished frames, then hand over the MP4, the project folder, and a short note on anything you could not verify.

## Rules

- **Two stops, always:** the script, then the stills. Skip one only if the person said to.
- **Change `video.json`, not the files in `compositions/`.** Every build rewrites those. If the person wants to fine-tune by hand in HyperFrames, tell them to do it last, on a copy of the project.
- **30 seconds to 30 minutes.** Up to 3 minutes is one project; more is made of chapters. Don't stretch a topic to reach a length: say so if it is too thin.
- **Never invent facts, figures, quotes, reviews or customers.** A number on screen needs a source the person can check. If it is an example, say so on screen with `source`.
- **Only use pictures, logos, music and recordings the person has the right to use.** Draw simple SVG pictures yourself where none exist.
- **Never copy a real person's voice, or make it look as if a real person said something they didn't.**
- **Never use the same look twice in a row.** The check refuses it.
- You cannot hear. Say so, and ask the person to listen once, above all to names.

## Reading list

| When | Read |
|---|---|
| Asking the questions | `references/brief.md` |
| Anything over 3 minutes | `references/long-videos.md` |
| Writing the words | `references/script-writing.md` |
| Filling in `video.json`, choosing scenes | `references/layouts.md` |
| Changing when things appear | `references/motion.md` |
| Looking at stills and frames, delivering | `references/review.md` |
