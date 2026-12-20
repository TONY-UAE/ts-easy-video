import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync, spawnSync } from "node:child_process"; import { ROOT } from "../scripts/lib/theme.mjs";
import { validate, loadPicture } from "../scripts/lib/project.mjs"; import { buildProject, captionGroups, cueTimes } from "../scripts/build.mjs"; import { timeScenes, scriptKey } from "../scripts/voice.mjs"; import { checkPlan } from "../scripts/check.mjs"; import { readWav, writeWav, trim, join } from "../scripts/lib/audio.mjs"; import { SAMPLE } from "./sample.mjs";
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "tev ")); // a space in the path on purpose
const video = (o = {}) => ({ title: "Tea", shape: "9:16", scenes: [{ id: "open", type: "hook", look: "a", say: "Your kettle is lying to you.", ...SAMPLE.hook }, { id: "how", type: "steps", look: "a", say: "Fill it, boil it, wait a little, then pour it slowly.", ...SAMPLE.steps }, { id: "bye", type: "cta", look: "b", say: "Measure your next cup at tea.example.", ...SAMPLE.cta }], ...o });

test("a good project has no errors", () => assert.deepEqual(validate(video()), []));
test("mistakes are named in plain words", () => {
  const v = video({ shape: "2:1" }); v.scenes[1].id = "open"; v.scenes[1].steps = ["one"]; v.scenes[2].say = ""; const e = validate(v).join("\n"); assert.match(e, /shape must be one of/); assert.match(e, /used twice/); assert.match(e, /2 to 5 steps/); assert.match(e, /"say" is empty/);
});
test("new project, then build without a narration", () => {
  const d = path.join(tmp(), "my video"); execFileSync(process.execPath, [path.join(ROOT, "scripts/new_project.mjs"), d, "--shape", "9:16", "--title", "Tea"]); const v = JSON.parse(fs.readFileSync(path.join(d, "video.json"))); assert.equal(v.captions, true);
  assert.equal(spawnSync(process.execPath, [path.join(ROOT, "scripts/new_project.mjs"), d, "--shape", "9:16"]).status, 1, "must not overwrite"); fs.writeFileSync(path.join(d, "video.json"), JSON.stringify({ ...v, scenes: video().scenes }));
  const b = buildProject(d, { quiet: true }); assert.ok(b.estimated); assert.deepEqual(b.warnings, []); const html = fs.readFileSync(path.join(d, "index.html"), "utf8"); assert.match(html, /data-width="1080" data-height="1920"/); assert.ok(!html.includes("<audio")); for (const f of ["scene-open", "scene-how", "scene-bye", "captions"]) assert.ok(fs.existsSync(path.join(d, "compositions", f + ".html")));
  assert.ok(fs.existsSync(path.join(d, "assets/fonts/Gabarito-OFL.txt")), "the font's licence travels with it");
});
test("pictures must be safe and inside the project", () => { const d = tmp(); fs.writeFileSync(path.join(d, "bad.svg"), '<svg onload="x()"/>'); assert.throws(() => loadPicture(d, "bad.svg", "scene"), /contains scripts/); assert.throws(() => loadPicture(d, "../x.png", "scene"), /inside the project/); assert.throws(() => loadPicture(d, "no.png", "scene"), /not found/); });
test("cues follow marks first, then the spoken words", () => {
  const say = "Fill it, boil it, [3] and wait.", words = say.replace("[3] ", "").split(" ").map((text, i) => ({ text, start: 10 + i, end: 10.5 + i })); const t = cueTimes({ say }, { words }, 10, 18)(["Fill it", "Boil it", "Something"]); assert.deepEqual(t, [0.3, 1.9, 3.9]);
});
test("scene cuts fall between the sentences", () => {
  const parts = [{ id: "a", words: ["One", "two"], spoken: ["One", "two"] }, { id: "b", words: ["Three"], spoken: ["Three"] }], heard = [{ text: "one", start: 0.2, end: 0.5 }, { text: "two", start: 0.5, end: 1 }, { text: "three", start: 0.9, end: 2 }];
  const t = timeScenes(parts, heard, [{ start: 0.2, end: 1 }, { start: 1.4, end: 2 }], 3); assert.ok(t.scenes[1].start >= 1 && t.scenes[1].start <= 1.4); assert.equal(t.scenes[1].words[0].start, 1.44); assert.equal(t.scenes[0].end, t.scenes[1].start); assert.equal(t.scenes[1].end, 3);
  const own = timeScenes(parts, heard, null, 3); assert.ok(own.scenes[1].start > 0.9 - 0.2);
});
test("captions fit, keep every word, and leave none alone", () => { const words = "The old habit was the whole loaf in the fridge.".split(" ").map((text) => ({ text })); const g = captionGroups([{ words }], (t) => t.length <= 34); assert.equal(g.flat().length, words.length); assert.ok(g.every((x) => x.length > 2)); });
test("the plan check catches repetition, length and a missing narration", () => {
  const s = (id, look, start, end) => ({ id, type: "hook", look, start, end }), b = { warnings: [], duration: 200, estimated: true, scenes: [s("a", "a", 0, 4), s("b", "a", 4, 20), { id: "c", type: "cta", look: "a", start: 20, end: 24 }] }, e = checkPlan({}, b, null); assert.equal(e.errors.length, 3); assert.ok(e.warnings.some((w) => /stays up/.test(w)));
});
test("changing the script makes the old narration stale", () => { const a = video(), b = video(); a.voice = b.voice = {}; b.scenes[0].say += " Really."; assert.notEqual(scriptKey(a), scriptKey(b)); b.scenes[0].say = "[1] " + a.scenes[0].say; assert.equal(scriptKey(a), scriptKey(b), "a mark is not a script change"); });
test("sound is trimmed, joined and written back the same", () => { const r = 8000, s = new Int16Array(r); s.fill(5000, 2000, 6000); const t = trim(s, r); assert.ok(t.length < 5400 && t.length >= 4000); const j = join([t, t], r, { lead: 0.5, gap: 0.25, tail: 1 }); assert.ok(Math.abs(j.at[1].start - j.at[0].end - 0.25) < 1e-3); const f = path.join(tmp(), "a.wav"); writeWav(f, j.samples, r); assert.deepEqual(readWav(f).samples, j.samples); });
