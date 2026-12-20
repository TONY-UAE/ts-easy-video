# Movement and timing

You don't write animation. You decide **when** things appear.

## When items appear

Steps, bars, recap lines, the "after" side, the tapped row, the ringed word and the address each wait for their cue:

1. **A mark in `say`, if there is one.** `[2]` in front of a word brings in item 2 on that word. Marks are never spoken or shown.
   `"say": "First wash it. [2] Then leave it to dry, and [3] only then fold it."`
2. **Otherwise, the moment the item's own words are spoken.** "Freeze it flat" appears at "freeze it flat". This is why screen and script should share key words.
3. **Otherwise, spread evenly** through the scene.

`build.json` lists the time of every cue, in seconds from the scene's start. Add a mark where a cue came at the wrong moment.

Item numbers: steps, bars and recap lines count from 1. In `cta b` the address is the number after the last recap line. In `compare`, the "after" side is 2. Everywhere else the one moving item is 1.

## What the scenes already do

- One thick line runs through every scene: it underlines, links, divides, rings, fills and points. Leave it as the only decoration.
- Scenes change with a fast wipe from the right, 0.4 s, in the pause between sentences.
- The very first frame already shows the hook, because that frame is the preview picture on social apps.
- Pictures drift very slowly, so a still moment doesn't look frozen.

## Pace

- Something should change on screen every 2 to 4 seconds. A long scene with one headline feels stuck: split it, or use a type with cues.
- Leave the last item on screen for about a second before the cut. If the scene ends on it, add a few words after it or let the next scene carry on the thought.
- `"gap"` in `voice` sets the pause between scenes (0.35 s). `"tail"` sets the hold at the end (1.6 s).

## If you edit the animation itself

It uses the browser's own animations, not GSAP. They run on the time of the whole video, so each scene file adds its own start (`OFF`) to every delay, and pauses the animation so HyperFrames can step through it. Moves are listed in `scenes/*.mjs` and named in `scenes/motion.mjs`.
