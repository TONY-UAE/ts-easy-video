#!/usr/bin/env node
// Makes the narration (or takes the user's recording) and finds when each word is spoken.
// usage: node voice.mjs <project> [--only 2,3]   (--only: chapters of a long video)
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { createHash } from "node:crypto"; import { spawnSync } from "node:child_process";
import { hf, run, args, toolEnv } from "./lib/hf.mjs"; import { loadProject, writeJson, readJson, isFilm, loadFilm, pick } from "./lib/project.mjs"; import { parseSay, spoken, align, worthHearing } from "./lib/text.mjs"; import { readWav, writeWav, trim, join, level } from "./lib/audio.mjs";

const round = (n) => Math.round(n * 1000) / 1000;
/** Keeps a scene's words inside its clip. The first word starts where the sound does. */
function settle(words, b) {
  words[0].start = b.start + 0.04;
  let last = words[0].start; for (const w of words) { w.start = Math.min(Math.max(w.start, last), b.end - 0.05); w.end = Math.min(Math.max(w.end, w.start + 0.05), b.end); last = w.start; }
}
/** Gives every scene its words with times, and the moment it cuts to the next one. */
export function timeScenes(parts, heard, bounds, total) {
  const al = align(parts.flatMap((p) => p.spoken), heard); let off = 0;
  const out = parts.map((p, i) => { const words = p.words.map((text, k) => ({ text, start: al.times[off + k].start, end: al.times[off + k].end })); off += p.words.length;
    if (bounds) settle(words, bounds[i]); // we made the clips, so every scene's place is known exactly
    return { id: p.id, words: words.map((w) => ({ ...w, start: round(w.start), end: round(w.end) })) }; });
  const starts = parts.map(((n) => (p) => (n += p.words.length) - p.words.length)(0)), matched = al.matched, count = al.total;
  const differences = al.differences.map((d) => ({ scene: d.index === undefined ? out.findLast((s) => s.words[0].start <= d.at + 0.3)?.id : parts[starts.findLastIndex((s) => s <= d.index)].id, ...d }));
  out.forEach((s, i) => { const a = i ? out[i - 1].words.at(-1).end : 0, b = s.words[0].start; s.start = i ? round(bounds ? Math.max(a, bounds[i].start - 0.14) : a + (b - a) * 0.6) : 0; });
  out.forEach((s, i) => { s.end = i < out.length - 1 ? out[i + 1].start : round(total); });
  return { scenes: out, matched, total: count, differences: differences.map(({ index, ...d }) => d) };
}

/** Speaks all missing lines in one go. HyperFrames has downloaded the model by then. If it can't, it changes nothing, and the slower way still works. */
function speakAll(lines, voice) {
  const py = toolEnv().HYPERFRAMES_PYTHON, home = path.join(os.homedir(), ".cache/hyperframes/tts"), model = path.join(home, "models/kokoro-v1.0.onnx"), voices = path.join(home, "voices/voices-v1.0.bin"), lang = voice.lang ?? { a: "en-us", b: "en-gb" }[voice.name[0]];
  if (lines.length < 2 || !py || !lang || !fs.existsSync(model) || !fs.existsSync(voices)) return;
  const job = path.join(path.dirname(lines[0].out), "jobs.json"); writeJson(job, { model, voices, voice: voice.name, speed: voice.speed, lang, lines });
  spawnSync(py, [path.join(import.meta.dirname, "speak.py"), job], { stdio: ["ignore", "inherit", "ignore"], env: toolEnv() }); fs.rmSync(job, { force: true });
}

export function makeVoice(dir) {
  const { root, v } = loadProject(dir), vd = path.join(root, "voice"); fs.mkdirSync(path.join(vd, "cache"), { recursive: true }); fs.mkdirSync(path.join(root, "assets"), { recursive: true });
  const parts = v.scenes.map((c) => { const { words } = parseSay(c.say); return { id: c.id, words, spoken: spoken(words, v.say) }; });
  const raw = path.join(vd, "raw.wav"), out = path.join(root, "assets/voice.wav"); let bounds = null;
  if (v.voice.source === "file") {
    const src = path.resolve(root, v.voice.file ?? ""); if (!v.voice.file || !fs.existsSync(src)) throw new Error(`Recording not found: ${v.voice.file}`);
    const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", raw], { encoding: "utf8" }); if (r.error || r.status) throw new Error(`Could not read the recording: ${r.stderr ?? "ffmpeg not found"}`);
  } else {
    const clips = []; let rate = 24000;
    const lines = parts.map((p) => { const text = p.spoken.filter(Boolean).join(" "), key = createHash("sha256").update(JSON.stringify([text, v.voice.name, v.voice.speed, v.language])).digest("hex").slice(0, 16); return { id: p.id, text, out: path.join(vd, "cache", key + ".wav") }; });
    const missing = () => [...new Map(lines.filter((l) => !fs.existsSync(l.out)).map((l) => [l.out, l])).values()];
    const one = ({ id, text, out: f }) => { console.log(`Voice: ${id}`); const t = f.replace(/wav$/, "txt"), tmp = f.replace(/wav$/, "part.wav"); fs.writeFileSync(t, text);
      hf(["tts", "--text-file", t, "--voice", v.voice.name, "--speed", String(v.voice.speed), "--output", tmp, ...(v.voice.lang ? ["--lang", v.voice.lang] : [])], { cwd: root }); fs.renameSync(tmp, f); fs.rmSync(t); };
    const todo = missing(); if (todo.length) { one(todo[0]); speakAll(missing().map(({ text, out }) => ({ text, out })), v.voice); missing().forEach(one); }
    for (const l of lines) { const w = readWav(l.out); rate = w.rate; clips.push(trim(w.samples, w.rate)); }
    const j = join(clips, rate, { lead: v.voice.lead ?? 0.25, gap: v.voice.gap ?? 0.35, tail: v.voice.tail ?? 1.6 }); bounds = j.at; writeWav(raw, j.samples, rate);
  }
  const loud = level(raw, out), total = readWav(out).samples.length / 48000;
  console.log("Finding the time of each word...");
  const td = path.join(vd, "heard"); fs.rmSync(td, { recursive: true, force: true }); fs.mkdirSync(td, { recursive: true });
  const en = /^en/.test(v.language);
  hf(["transcribe", out, "--dir", td, "--engine", "whisper", "--model", v.voice.model ?? (en ? "small.en" : "small"), ...(en ? [] : ["--language", v.language])], { cwd: root });
  const heard = readJson(path.join(td, "transcript.json")); if (!heard?.length) throw new Error("No words were heard in the narration");
  const t = timeScenes(parts, heard, bounds, total);
  writeJson(path.join(vd, "timing.json"), { source: v.voice.source, duration: round(total), loudness: loud, ...t, script: scriptKey(v) });
  const spokenFor = t.scenes.at(-1).words.at(-1).end - t.scenes[0].words[0].start, n = parts.reduce((a, p) => a + p.words.length, 0);
  console.log(`Narration ready: ${total.toFixed(1)} s, ${n} words, ${Math.round(n / spokenFor * 60)} words a minute, ${loud.lufs} LUFS.`);
  const listen = t.differences.filter(worthHearing); console.log(`Words heard as written: ${t.matched} of ${t.total}.` + (listen.length ? " Listen to these:" : ""));
  for (const d of listen.slice(0, 30)) console.log(`  ${d.scene ?? ""}: "${d.word}" was heard as "${d.heard}"`);
}
/** Identifies the script the timing was made for, so an old narration is noticed. */
export const scriptKey = (v) => createHash("sha256").update(JSON.stringify([v.scenes.map((s) => { const { words } = parseSay(s.say); return [s.id, words, spoken(words, v.say)]; }), v.voice, v.language])).digest("hex").slice(0, 16);

function film(dir, only) {
  const f = loadFilm(dir), list = pick(f, only); let seconds = 0;
  for (const c of list) {
    const { v } = loadProject(c.root), t = readJson(path.join(c.root, "voice/timing.json")); console.log(`\nChapter ${c.n} of ${f.chapters.length}: ${c.own.title}`);
    if (v.voice.source !== "file" && t?.script === scriptKey(v) && fs.existsSync(path.join(c.root, "assets/voice.wav"))) console.log(`Already done, ${t.duration.toFixed(1)} s.`); else makeVoice(c.root);
    seconds += readJson(path.join(c.root, "voice/timing.json")).duration;
  }
  console.log(`\n${list.length} chapters, ${(seconds / 60).toFixed(1)} minutes of narration.`);
}
if (process.argv[1]?.endsWith("voice.mjs")) run(() => { const a = args(), d = a._[0]; if (isFilm(d)) film(d, a.only); else makeVoice(d); });
