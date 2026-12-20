import test from "node:test"; import assert from "node:assert/strict"; import path from "node:path";
import { drawScene, TYPES } from "../scenes/index.mjs"; import { SHAPES, layout, fit, lineCount } from "../scenes/lib.mjs"; import { loadTheme, brandFields, contrast, fontWidths, ROOT } from "../scripts/lib/theme.mjs";
import { SAMPLE } from "./sample.mjs";
for (const shape of Object.keys(SHAPES)) test(`all looks draw in ${shape}, in both themes`, () => {
  for (const theme of ["daylight", "evening"].map((n) => loadTheme(n))) for (const [type, t] of Object.entries(TYPES)) for (const look of Object.keys(t.looks)) for (const captions of [true, false]) {
    const r = drawScene({ id: "x1", type, look, ...SAMPLE[type] }, { shape, theme, captions }), all = r.css + r.html + JSON.stringify(r.moves) + r.script, at = `${type} ${look}`;
    assert.deepEqual(r.warnings, [], at); assert.ok(!/~|NaN|undefined|Infinity/.test(all), `${at}: ${all.match(/.{30}(~|NaN|undefined|Infinity).{30}/)?.[0]}`);
    for (const m of r.moves) { const cls = m.q.match(/^\.([\w-]+)/)[1]; if (!/-(sub|by|src|p|logo|h|axis|track)$/.test(cls)) assert.ok(r.html.includes(cls) || cls === "x1-stage", `${at}: nothing is called ${cls}`); }
  }
});
test("text that cannot fit is reported, not squeezed", () => {
  const r = drawScene({ id: "x1", type: "hook", look: "a", text: "This opening line goes on and on ".repeat(12) }, { shape: "1:1", theme: loadTheme() }); assert.equal(r.warnings.length, 1);
});
test("fitted text stays in its box", () => { const f = loadTheme().display, r = fit(f, "A line of some length to fit", 500, 300, { max: 200, min: 30 }); assert.ok(r.ok && lineCount(f, "A line of some length to fit", r.size, 500) === r.lines && r.height <= 300); });
test("9:16 text keeps clear of the app buttons", () => { const L = layout("9:16", true); assert.ok(L.x >= 120 && L.r <= 888 && L.y >= 288 && L.x + L.low <= 780 && L.cap.y + L.cap.h <= 1248); });
test("script from the user is shown as text", () => { const r = drawScene({ id: "x1", type: "quote", look: "b", text: 'Is <b>5</b> > 3 & "~ok"?' }, { shape: "1:1", theme: loadTheme() }); assert.ok(!r.html.includes("<b>5") && r.html.includes("&#126;ok")); });
test("brand colours stay readable", () => {
  for (const c of [{ background: "#fff", text: "#111", accent: "#ffee00", highlight: "#00aaff" }, { background: "#101820", text: "#f2f2f2", accent: "#e4002b" }]) { const f = brandFields(c); for (const [k, v] of Object.entries(f)) { assert.ok(contrast(v.bg, v.ink) >= 4, `${k} text ${contrast(v.bg, v.ink)}`); assert.ok(contrast(v.bg, v.line) >= 2, `${k} line`); } }
  assert.throws(() => brandFields({ background: "#777", text: "#888", accent: "#f00" }), /hard to read/); assert.throws(() => brandFields({ background: "white", text: "#000", accent: "#f00" }), /not a colour/);
});
test("letter widths are read from a font file", () => { const w = fontWidths(path.join(ROOT, "themes/fonts/Figtree.ttf")); assert.ok(w.W > w.i && w.a > 300 && w.a < 800); });
test("a chapter card fits from the first of 2 to the last of 15", () => { for (const shape of Object.keys(SHAPES)) for (const look of ["a", "b"]) for (const [number, count] of [[1, 2], [2, 2], [10, 15], [15, 15]]) { const r = drawScene({ id: "x1", type: "chapter", look, text: "What to do when it still leaks", number, count }, { shape, theme: loadTheme(), captions: true }); assert.deepEqual(r.warnings, [], `${shape} ${look} ${number}/${count}`); assert.ok(!/NaN|undefined/.test(r.html + JSON.stringify(r.moves))); } });
test("a chapter closes fully covered, before its last frame", () => { const r = drawScene({ id: "x1", type: "hook", look: "a", ...SAMPLE.hook }, { shape: "16:9", theme: loadTheme(), dur: 5, wipe: false, exit: { bg: "#123456", line: "#ABCDEF" } }), m = r.moves.find((x) => x.q === ".x1-exit"); assert.ok(m.at + m.d <= 5 - 1 / 30 && m.at > 4.4); assert.ok(r.css.includes("#123456") && !r.html.includes('class="x1-edge"')); });
