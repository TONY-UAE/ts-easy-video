# Looking before delivering

The scripts catch what can be measured. You have to look for the rest.

## The stills (step 5)

Open `stills/sheet.png`, then any single picture that looks doubtful. Check:

- Does each scene say one thing, readable in two seconds at phone size?
- Is any headline a lonely word on its last line, or much smaller than its neighbours? Shorten it.
- Do the pictures show what the words say? Is anything wrong about them, such as a clock with odd hands?
- Do neighbouring scenes look different from each other?
- Is every number, name and address exactly right, letter by letter?
- 9:16: would it still make sense with the bottom third covered by an app's buttons?

## The movement (step 7)

Use `stills.mjs --at` on three or four moments around anything risky: a chart growing, a long list, the last scene. Check that each item arrives with its words and that nothing important is covered by a caption.

## The finished file (step 8)

`render` already measured size, length, loudness and sync. Make a sheet of the real video and look through every scene:

```
ffmpeg -y -i video.mp4 -vf "fps=1,scale=240:-1,tile=10x9" -frames:v 1 frames.png
```

For a long video, make one sheet per chapter from the chapter's own MP4, and look at the joins in the whole one: the second before and after each time in `...-chapters.txt`.

Look for: an empty frame, half-drawn text at rest, a caption on top of something, two scenes mixed together, a last frame that doesn't hold.

Fix problems in `video.json`, then build, check and render again.

## The handover note

Keep it short:

- Where the MP4 is, with its length and shape.
- Where the project folder is, and that `video.json` is the file to change.
- Any words the check heard differently, with the scene. Ask the person to listen once.
- Any fact you could not check, and any example figure.
- Anything they supplied that needs a licence (music, font, photos).
