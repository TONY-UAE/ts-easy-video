# Videos from 3 to 30 minutes

A long video is a set of chapters. Each chapter is an ordinary project of up to 3 minutes. The scripts render them one at a time and join them, so a mistake costs one chapter, not the whole video.

| Video | Chapters | Words | Scenes |
|---|---|---|---|
| 3 to 5 min | 3 | 390 to 650 | 35 to 55 |
| 8 min | 4 to 5 | 1,050 | 85 to 95 |
| 15 min | 6 to 8 | 1,950 | 160 to 180 |
| 30 min | 11 to 13 | 3,900 | 320 to 350 |

Aim for chapters of 1.5 to 2.5 minutes. More than 15 chapters is not possible.

## What is different from a short video

**1. Outline first.** Before writing any script, show the person the chapters: a title of 2 to 5 words for each, what the viewer understands at the end of it, and its length. Get a yes.

**2. Then the script,** chapter by chapter, and a yes on all of it. Over about 10 minutes, send it in parts if they prefer.

**3. Create it:**

```
node "SKILL/scripts/new_project.mjs" "<folder>" --shape 16:9 --title "..." --chapters "First title | Second title | Third title"
```

```
<folder>/
  film.json                     shared: shape, theme, brand, voice, say, captions, music, and the order of the chapters
  assets/                       shared: logo, fonts, pictures used in several chapters
  chapters/<name>/video.json    one chapter: title and scenes
  chapters/<name>/assets/       its own pictures
```

A chapter's `video.json` only needs `title` and `scenes`. It may set its own `theme`, `voice` or `say` entries. Shape, brand and music belong in `film.json`. A file in the shared `assets/` folder wins over one of the same path in a chapter.

Write one chapter's `video.json` at a time, and run `stills.mjs` on that chapter's folder before writing the next. It also checks the whole video so far: the likely total length, the joins, and looks that repeat from chapter to chapter. Fix those before going on, because they are slow to untangle at the end.

**4. The same commands** work on the whole folder, or on one chapter's folder:

```
node "SKILL/scripts/stills.mjs" "<folder>"              every chapter, then checks across chapters
node "SKILL/scripts/voice.mjs"  "<folder>" --only 2,5   only these chapters
```

**5. Over 10 minutes: a third stop.** Voice, check and render the first chapter (`--only 1`) and show the person the finished MP4. Go on after a yes. A change of voice, pace or colour is cheap now and expensive later.

**6. Render.** It takes about twice the length of the video, so about an hour for 30 minutes. Do it one chapter per command, in the foreground, with a time limit of 10 minutes:

```
node "SKILL/scripts/render.mjs" "<folder>" --next
```

Run the same command again until it says the whole video is ready. Each run renders one unfinished chapter, and the last one also joins them. Finished chapters are kept, so after any stop you just carry on; a chapter is rendered again only if something in it changed. Without `--next` it does everything in one go, which suits a person's own terminal. (A long command in the background can be stopped by Claude Code when memory runs low.)

**7. Deliver** also `renders/...-chapters.txt`: the chapter times, ready to paste into a YouTube description. The MP4 carries the same chapter marks.

## Writing that holds for 30 minutes

- **Chapter 1 opens with the hook,** then says in one scene what the viewer will be able to do by the end. It needs no chapter card.
- **Every other chapter opens with a `chapter` card.** Its spoken line links back and forward: "That's why it leaks. Now let's stop it."
- **Every chapter asks a question early and answers it before it ends.** Its last scene makes the next chapter necessary. No summary of what was just said.
- **One running example** through the whole video beats ten unrelated ones.
- **Change the rhythm.** Let one chapter be mostly steps, another a comparison, another built round one number or one story.
- **Recap once,** near the end: the three things worth remembering. Only the last chapter has a `cta`.
- Say each thing once. If two chapters make the same point, cut one.

## Looks that hold for 30 minutes

- Give every chapter its own order of looks. The check names two chapters with the same run of looks.
- At most a third of a chapter's scenes may be words alone (`hook`, `quote`). The longer the video, the more it needs to be seen: draw the part, show the order, compare the two.
- Draw new pictures for each chapter. Seeing the same drawing twice should mean something.
- `"theme": "evening"` on one or two chapters sets them apart, such as a case study. Not with brand colours, and not on every other chapter.
- Use one look for the `chapter` cards throughout (`a` is dark, `b` is strong). They are signposts, so here sameness helps. Don't end the chapter before it in that colour.

## A film's own recording

Each chapter takes its own sound file: `"voice": { "source": "file", "file": "assets/chapter-2.m4a" }` in its `video.json`.

## Music

In `film.json`. It is laid under the whole video after joining, repeated if it is shorter, and faded at both ends. A single chapter's MP4 has no music.
