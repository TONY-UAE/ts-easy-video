# `video.json`: scenes, shapes and brand

```json
{
  "title": "Why bread goes stale",
  "shape": "9:16",
  "language": "en",
  "captions": true,
  "theme": "daylight",
  "voice": { "source": "kokoro", "name": "bf_emma", "speed": 0.72 },
  "say": { "loafkeeper.example": "loaf keeper dot example" },
  "scenes": [
    { "id": "hook", "type": "hook", "look": "a", "say": "Your fridge is ruining your bread.", "text": "Your fridge is *ruining* your bread" }
  ]
}
```

Every scene has `id` (lower-case, unique), `type`, `look` (`a` or `b`) and `say` (the spoken words). `*Stars*` mark the words to stress: use them in `hook` and `quote`, on one to three words.

## The scene types

| Type | Fields | Look a | Look b |
|---|---|---|---|
| `hook` | `text`, `sub` (a only, or short in b) | Big line sitting on the looping line | Centred, stressed word ringed |
| `picture` | `title`, `text`, `picture` | Colour panel with the picture | Picture on a large disc |
| `steps` | `title`, `steps` (2 to 5 short strings) | A route with numbered stops | Stairs, or lengthening bars |
| `compare` | `before` and `after`, each with `label`, `text`, `picture` | Two halves | Old way struck out, arrow to the new way |
| `stat` | a: `number`, `label`, `share` (0 to 1), `source`. b: `title`, `bars` (2 to 5 of `label`, `value`, `text`, `highlight`), `source` | One huge number, with a meter if `share` is given | Bar chart |
| `screen` | `title`, `text` (16:9 look a only), `tap`, `address` (b), and `app` or `picture` | Phone | Web page |
| `quote` | `text`, `by` | Speech bubble | Stressed words highlighted |
| `cta` | `text`, `address`, `recap` (b, up to 3) | Arrow to the address | Ticked recap, then the address |
| `chapter` (long videos only) | `text` (the chapter's title if left out) | Very large number beside the title | Number in a disc above the title |

- `chapter` fills in its own number, and a line showing how far the video has come.
- `app` draws a simple screen: `{ "heading": "...", "rows": [{ "text": "...", "note": "..." }], "button": "..." }`. Use at most 3 rows; in 9:16 only 2 fit above the captions. `tap` rings a row (0 is the first) or `"button"`. Don't draw an imaginary screen for a real product: use a screenshot of it in `picture`.
- `compare` works without pictures, but looks best with one on the "after" side or on both.
- `share` must be the same amount as `number`. "1 in 3" is 0.33.
- Bars always start at zero. `text` overrides the printed value, such as `"4 min"`. Highlight one bar.

## Choosing looks

- Never the same look twice in a row. Over a whole video, aim for no look being more than a quarter of the scenes.
- Pick the type that matches the idea: an order is `steps`, a difference is `compare`, an amount is `stat`, a thing is `picture`.
- Neighbouring scenes should differ in colour; the check warns when they don't. Grounds: light for `picture a`, `steps a`, `compare a` and `b`, `stat b`, `quote a`; dark for `chapter a`, `hook a`, `picture b`, `stat a`, `screen b`; bright for `hook b`, `steps b`, `screen a`, `cta b`; strong for `quote b`, `cta a`, `chapter b`. In 9:16, 1:1 and 4:5, `picture a` is mostly bright, so keep it away from the bright ones. (In the Evening theme, light and dark swap.)

## Text that fits

The text is sized for you, and `build` names any that is too long. Shorten the words rather than fighting it.

| | 16:9 | 9:16, 1:1, 4:5 |
|---|---|---|
| Hook, quote | up to 9 words | up to 7 words |
| Title | up to 7 words | up to 5 words |
| A step | up to 4 words | up to 4 words |
| Supporting line | up to 10 words | up to 8 words |

## The shapes

| Shape | Size | Layout |
|---|---|---|
| 16:9 | 1920 x 1080 | Words beside the picture |
| 9:16 | 1080 x 1920 | Everything that matters between y 288 and 1248, clear of the apps' own buttons. The space below is left to colour and the line |
| 1:1 | 1080 x 1080 | One subject, short words |
| 4:5 | 1080 x 1350 | Like 9:16, using the full height |

## Pictures

Paths are inside the project: `"picture": "assets/loaf.svg"`. SVG, PNG and JPG work.

Draw your own SVG when there is no photo. They look right when they:
- use flat shapes in 4 to 6 colours, with no text and no scripts
- fill their `viewBox`, with little empty edge
- put each part in its own top-level `<g>`, in the order the parts should appear: the scene brings them in one after another
- stay readable on both a light and a dark ground

You can use the scene's colours: `var(--ink)`, `var(--line)`, `var(--soft)`, `var(--card)`, `var(--bg)`.

## Brand

```json
"brand": {
  "colors": { "background": "#FFFFFF", "text": "#0E1726", "accent": "#0B5FFF", "highlight": "#FFD166" },
  "fonts": { "display": { "family": "My Brand", "file": "assets/brand.ttf", "weight": 800 } },
  "logo": "assets/logo.svg"
}
```

`accent` is the line and the strong ground; `highlight` is the bright ground. Colours too close to read are adjusted or refused. Fonts: `.ttf` or `.otf`, for `display` and, if you like, `text`. Check the font's licence allows it. The logo appears in the last scene (`cta`).

## Voice, spelling and music

- Keep `speed` at 0.72 unless the person asks for a faster voice. 0.85 is brisk; 1.0 is fast, and needs about 40% more words for the same length. Other English voices: `af_heart`, `af_nova`, `am_michael`, `bm_george`, `bf_isabella`.
- `say` is a list of spellings for the voice only: `"c.v.": "C V"`. The screen and captions keep the normal spelling.
- Own recording: `"voice": { "source": "file", "file": "assets/me.m4a" }`. The `say` text of the scenes must match the words in the recording.
- Music, if the person gives a licensed track: `"music": { "file": "assets/track.mp3", "volume": 0.12 }`. It must be at least as long as the video. (In a long video it goes in `film.json` and is repeated as needed.)
