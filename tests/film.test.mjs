import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync, spawnSync } from "node:child_process"; import { ROOT } from "../scripts/lib/theme.mjs";
import { loadFilm, loadProject, isFilm, pick, clock, writeJson } from "../scripts/lib/project.mjs"; import { buildProject } from "../scripts/build.mjs"; import { checkFilm, checkJoined } from "../scripts/check.mjs"; import { fingerprint, joinFilm, chapterList } from "../scripts/lib/film.mjs"; import { scriptKey } from "../scripts/voice.mjs"; import { writeWav } from "../scripts/lib/audio.mjs"; import { SAMPLE } from "./sample.mjs";
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "tev film ")), read = (f) => JSON.parse(fs.readFileSync(f, "utf8")), long = "This sentence is here to give the scene enough words to last a few seconds on screen.";
const scene = (id, type, look, o = {}) => ({ id, type, look, say: long, ...SAMPLE[type], ...o }); const card = (o = {}) => ({ id: "card", type: "chapter", look: "a", say: "Next, the second part.", ...o });
function film(change = {}) {
  const d = path.join(tmp(), "my film"); execFileSync(process.execPath, [path.join(ROOT, "scripts/new_project.mjs"), d, "--shape", "16:9", "--title", "Tea, slowly", "--chapters", "The leaf | The water: hot | The leaf"]); const ids = read(path.join(d, "film.json")).chapters, put = (i, scenes, o = {}) => writeJson(path.join(d, "chapters", ids[i], "video.json"), { title: ["The leaf", "The water: hot", "The leaf"][i], ...o, scenes });
  const noPic = { picture: "assets/leaf.svg" }; for (const id of ids) fs.writeFileSync(path.join(d, "chapters", id, "assets/leaf.svg"), '<svg viewBox="0 0 1 1"><rect width="1" height="1"/></svg>');
  put(0, [scene("open", "hook", "a"), scene("pic", "picture", "a", noPic), scene("key", "quote", "b")]); put(1, [card(), scene("how", "steps", "a"), scene("num", "stat", "a")], { theme: "evening" }); put(2, [card({ look: "b" }), scene("say", "quote", "a"), scene("bye", "cta", "a")]);
  writeJson(path.join(d, "film.json"), { ...read(path.join(d, "film.json")), ...change }); return { d, ids, put };
}
test("new long video: folders, settings and order", () => {
  const { d, ids } = film(); assert.deepEqual(ids, ["the-leaf", "the-water-hot", "the-leaf-3"]); assert.ok(isFilm(d)); const f = loadFilm(d); assert.deepEqual(pick(f, "3,the-leaf").map((c) => c.n), [3, 1]); assert.throws(() => pick(f, "9"), /no chapter "9"/);
  const { v } = loadProject(path.join(d, "chapters", ids[1])); assert.equal(v.shape, "16:9"); assert.equal(v.theme, "evening"); assert.deepEqual([v.scenes[0].text, v.scenes[0].number, v.scenes[0].count], ["The water: hot", 2, 3]); assert.equal(v.voice.tail, 1.2); assert.equal(loadProject(path.join(d, "chapters", ids[2])).v.voice.tail, undefined);
});
test("mistakes in a long video are named", () => {
  const { d, ids, put } = film(); writeJson(path.join(d, "film.json"), { ...read(path.join(d, "film.json")), chapters: [ids[0], ids[0], "missing"] }); assert.throws(() => loadFilm(d), /listed twice[\s\S]*no file chapters\/missing/);
  const g = film(); g.put(1, [card()], { shape: "1:1" }); assert.throws(() => loadProject(path.join(g.d, "chapters", g.ids[1])), /set for the whole video/);
  const alone = tmp(); writeJson(path.join(alone, "video.json"), { shape: "1:1", scenes: [card()] }); assert.throws(() => loadProject(alone), /only work inside a long video/);
});
test("each chapter ends in the colour the next one opens on", () => {
  const { d, ids } = film(); for (const id of ids) buildProject(path.join(d, "chapters", id), { quiet: true }); const last = (i, s) => fs.readFileSync(path.join(d, "chapters", ids[i], "compositions", `scene-${s}.html`), "utf8");
  const bg = (h, cls) => h.match(new RegExp(`\\.${cls}\\{[^}]*background:(#\\w+)`))[1]; assert.equal(bg(last(0, "key"), "key-exit"), bg(last(1, "card"), "card-stage")); assert.equal(bg(last(1, "num"), "num-exit"), bg(last(2, "card"), "card-stage")); assert.ok(!last(2, "bye").includes("bye-exit"));
  const r = checkFilm(loadFilm(d)); assert.deepEqual(r.errors, []); assert.ok(r.warnings.every((w) => /Under 3 minutes/.test(w)), r.warnings.join("\n"));
});
test("the whole-video check sees what single chapters can't", () => {
  const { d, ids, put } = film(), run = ["hook a", "quote a", "stat a", "quote b", "steps a", "quote a"].map((k, i) => scene("s" + i, ...k.split(" "))); put(0, [...run, scene("bye", "cta", "b")]); put(1, [scene("x", "cta", "b"), ...run]); for (const id of ids) buildProject(path.join(d, "chapters", id), { quiet: true });
  const r = checkFilm(loadFilm(d)), w = r.warnings.join("\n"); assert.match(r.errors.join(), /same look \(cta b\)/); assert.match(w, /doesn't open with a chapter card/); assert.match(w, /Keep that for the last chapter/); assert.match(w, /same 6 looks in the same order/);
});
test("a long video can be checked before all its chapters are written", () => {
  const { d, ids, put } = film(); put(1, []); for (const i of [0, 2]) buildProject(path.join(d, "chapters", ids[i]), { quiet: true }); const r = checkFilm(loadFilm(d)); assert.deepEqual([r.errors, r.warnings], [[], []]); assert.match(r.notes[0], /2 of 3 chapters.*at this rate/);
});
test("a finished chapter is recognised, and any change to it is noticed", () => {
  const { d, ids, put } = film(), c = path.join(d, "chapters", ids[0]), build = () => { buildProject(c, { quiet: true }); return fingerprint(c); }, a = build(); assert.equal(build(), a); put(1, [card({ look: "b" })]); assert.notEqual(build(), a, "the next chapter's opening colour is part of it"); put(1, [card()]); assert.equal(build(), build());
  fs.writeFileSync(path.join(c, "assets/leaf.svg"), '<svg viewBox="0 0 2 2"><rect width="1" height="1"/></svg>'); assert.notEqual(build(), a);
});
test("a new spelling only touches the narration that uses it", () => {
  const { d, ids } = film(), key = (i) => scriptKey(loadProject(path.join(d, "chapters", ids[i])).v), a = [0, 1].map(key); writeJson(path.join(d, "film.json"), { ...read(path.join(d, "film.json")), say: { second: "sekond" } }); assert.equal(key(0), a[0]); assert.notEqual(key(1), a[1]);
});
test("shared files come from beside film.json", () => { const { d, ids } = film({ brand: { logo: "assets/logo.svg" } }); fs.writeFileSync(path.join(d, "assets/logo.svg"), '<svg viewBox="0 0 3 1"/>'); loadProject(path.join(d, "chapters", ids[0])); assert.ok(fs.existsSync(path.join(d, "chapters", ids[0], "assets/logo.svg"))); });
test("times are written the way YouTube reads them", () => { assert.deepEqual([0, 65.4, 3605].map(clock), ["0:00", "1:05", "1:00:05"]); assert.equal(chapterList([{ start: 0, title: "A" }, { start: 92.1, title: "B" }]), "0:00 A\n1:32 B\n"); });
test("joined chapters keep every frame, stay in step and carry chapter marks", { skip: spawnSync("ffmpeg", ["-version"]).error ? "needs ffmpeg" : false }, () => {
  const d = tmp(), rate = 48000, parts = [7.1, 8.3, 6.5].map((s, i) => { const file = path.join(d, `c${i}.mp4`), wav = path.join(d, `m${i}.wav`), voice = path.join(d, `v'${i}.wav`), frames = Math.round(s * 30), n = Math.round((frames / 30 - 0.01) * rate), x = new Int16Array(n); let seed = i + 1, y = 0;
    for (let k = 0; k < n; k++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; y += ((seed / 0x7fffffff - 0.5) * 26000 * (0.6 + 0.4 * Math.sin(k / 9000)) - y) * 0.2; x[k] = y; } writeWav(wav, x, rate); spawnSync("ffmpeg", ["-y", "-v", "error", "-i", wav, "-ac", "2", voice]);
    const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", `testsrc=s=320x180:r=30`, "-i", voice, "-frames:v", String(frames), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", file], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return { title: `Part ${i}; a=b`, file, voice }; });
  const out = path.join(d, "out.mp4"), work = path.join(d, "work"), laid = joinFilm({ title: "All", parts, out, work }), r = checkJoined(out, path.join(work, "voice.wav"), laid, { width: 320, height: 180 }); assert.deepEqual(r.errors, []);
  const ch = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_chapters", "-of", "json", out])).chapters; assert.deepEqual(ch.map((c) => c.tags.title), parts.map((p) => p.title)); assert.ok(Math.abs(Number(ch[1].start_time) - 7.1) < 0.02);
  const m = joinFilm({ title: "All", parts, out, work, music: { file: parts[0].voice, volume: 0.1 } }); assert.deepEqual(checkJoined(out, path.join(work, "voice.wav"), m, { width: 320, height: 180 }).errors, []);
});
