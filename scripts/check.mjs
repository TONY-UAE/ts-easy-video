#!/usr/bin/env node
// Every automatic check. usage: node check.mjs <project> [video.mp4] [--only 2,3]   (--only: chapters of a long video)
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { run, args, hf } from "./lib/hf.mjs"; import { loadProject, readJson, writeJson, isFilm, loadFilm, pick, clock, FPS, MIN, MAX, MAX_FILM } from "./lib/project.mjs"; import { loudness, probe, TARGET } from "./lib/audio.mjs"; import { buildProject } from "./build.mjs"; import { worthHearing } from "./lib/text.mjs"; import { fingerprint, frameTimes } from "./lib/film.mjs";

/** Length, repetition and colour. Needs no narration, so the stills step shows it too. */
export function checkLooks(b) {
  const errors = [...b.warnings], warnings = [], use = {}, what = b.chapter ? "chapter" : "video", min = b.chapter ? 15 : MIN;
  if (b.duration > MAX + 1) errors.push(b.chapter ? `The chapter is ${b.duration.toFixed(0)} s. The limit is ${MAX} s; split it into two chapters.` : `The video is ${b.duration.toFixed(0)} s. The limit is ${MAX} s; for a longer one, divide it into chapters.`); else if (b.duration < min - 1) warnings.push(`The ${what} is ${b.duration.toFixed(0)} s, under the usual ${min} s.`);
  b.scenes.forEach((s, i) => {
    const k = s.type + s.look, p = b.scenes[i - 1], d = s.end - s.start; use[k] = (use[k] ?? 0) + 1;
    if (p && p.type + p.look === k) errors.push(`Scenes "${p.id}" and "${s.id}" use the same look (${s.type} ${s.look}) one after the other.`);
    else if (p && p.ground && p.ground === s.ground) warnings.push(`Scenes "${p.id}" and "${s.id}" have the same background colour, so the change between them is weak. Try the other look for one of them.`);
    if (d > 11 && i < b.scenes.length - 1) warnings.push(`Scene "${s.id}" stays up for ${d.toFixed(1)} s. Split it, or cut its words.`);
    if (d < 1.6) warnings.push(`Scene "${s.id}" is only ${d.toFixed(1)} s long.`);
  });
  for (const [k, n] of Object.entries(use)) if (n >= 3 && n / b.scenes.length > 0.25) warnings.push(`The look ${k.slice(0, -1)} ${k.slice(-1)} is used ${n} times in ${b.scenes.length} scenes.`);
  const words = b.scenes.filter((s) => s.type === "hook" || s.type === "quote").length; if (b.scenes.length >= 10 && words / b.scenes.length > 0.35) warnings.push(`${words} of ${b.scenes.length} scenes show only words. Turn some into a picture, steps, a comparison or a number.`);
  return { errors, warnings };
}

/** What only shows when the chapters are seen together: the length, the joins between them, and the same run of looks coming back. Needs no narration. Chapters that aren't written yet are left out. */
export function checkFilm(f) {
  const errors = [], warnings = [], notes = [], all = f.chapters.map((c, i) => ({ ...c, i, b: c.own.scenes?.length ? readJson(path.join(c.root, "build.json")) : null })), bs = all.filter((c) => c.b), missing = all.length - bs.length;
  const total = bs.reduce((n, c) => n + c.b.duration, 0), use = {}, look = (s) => s.type + s.look; let n = 0;
  notes.push(`${missing ? `${bs.length} of ${all.length}` : bs.length} chapters, ${clock(total)}${missing && bs.length ? `; at this rate the whole video will be ${clock(total / bs.length * all.length)}` : ""}${bs.some((c) => c.b.estimated) ? " (estimated)" : ""}`); if (missing && bs.length && total / bs.length * all.length > MAX_FILM) warnings.push(`At this rate the whole video will pass the limit of ${MAX_FILM / 60} minutes.`);
  if (total > MAX_FILM + 5) errors.push(`The whole video is ${clock(total)}. The limit is ${MAX_FILM / 60} minutes.`); else if (!missing && total <= MAX) warnings.push(`The whole video is ${clock(total)}. Under 3 minutes, an ordinary video without chapters is simpler.`);
  bs.forEach((c) => { const i = c.i, s = c.b.scenes, p = all[i - 1], name = `"${c.id}"`;
    for (const x of s) if (x.type !== "chapter") { use[look(x)] = (use[look(x)] ?? 0) + 1; n++; }
    if (i && s[0].type !== "chapter") warnings.push(`Chapter ${name} doesn't open with a chapter card, so viewers may not notice that a new part has begun.`);
    if (i < all.length - 1 && s.some((x) => x.type === "cta")) warnings.push(`Chapter ${name} has a closing call to action. Keep that for the last chapter.`);
    if (!p?.b) return; const z = p.b.scenes.at(-1); if (look(z) === look(s[0])) errors.push(`Chapter "${p.id}" ends and ${name} begins with the same look (${s[0].type} ${s[0].look}).`); else if (z.ground === s[0].ground && (p.own.theme ?? f.theme) === (c.own.theme ?? f.theme)) warnings.push(`Chapter "${p.id}" ends in the colour ${name} opens with, so the change between them is weak.`); });
  for (const [k, m] of Object.entries(use)) if (n >= 20 && m / n > 0.2) warnings.push(`Over the whole video, the look ${k.slice(0, -1)} ${k.slice(-1)} is used for ${Math.round(m / n * 100)}% of the scenes.`);
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const A = bs[i].b.scenes.map(look), B = bs[j].b.scenes.map(look); let best = 0; for (let a = 0; a < A.length; a++) for (let d = 0; d < B.length; d++) { let k = 0; while (A[a + k] && A[a + k] === B[d + k]) k++; best = Math.max(best, k); } if (best >= 6) warnings.push(`Chapters "${bs[i].id}" and "${bs[j].id}" use the same ${best} looks in the same order. Change one or two.`); }
  return { errors, warnings, notes };
}

/** The looks, plus the narration: pace, and the spoken words against the script. */
export function checkPlan(v, b, timing) {
  const { errors, warnings } = checkLooks(b), say = (t) => (t === "e" ? errors : warnings);
  if (!timing || b.estimated) say("e").push("There is no narration for this script yet. Run voice.mjs.");
  else { const r = timing.matched / Math.max(1, timing.total), listen = timing.differences.filter(worthHearing), text = listen.slice(0, 12).map((d) => `${d.scene ?? ""}: "${d.word}" heard as "${d.heard}"`).join("; ");
    if (r < 0.9) say("e").push(`Only ${timing.matched} of ${timing.total} words were heard as written. ${text}`); else if (listen.length) say("w").push(`${timing.matched} of ${timing.total} words were heard as written. Listen to: ${text}`);
    const words = timing.scenes.flatMap((s) => s.words), wpm = words.length / (words.at(-1).end - words[0].start) * 60; if (wpm > 190) say("w").push(`The pace is ${Math.round(wpm)} words a minute, which is fast.`); }
  return { errors, warnings };
}

/** HyperFrames' own check, sampled where every scene is at rest and halfway through it. */
export function checkFrames(root, b) {
  const at = b.scenes.flatMap((s) => [s.start + (s.end - s.start) * 0.55, s.rest]).map((t) => t.toFixed(2)).join(",");
  const r = hf(["check", root, "--json", "--at", at, "--max-issues", "200"], { cwd: root, allowFail: true }); let j; try { j = JSON.parse(r.stdout.slice(r.stdout.indexOf("{"))); } catch { return { errors: [`HyperFrames' check did not finish: ${(r.stderr || r.stdout).slice(-400)}`], warnings: [] }; }
  const errors = [], warnings = [], skip = new Set(["timeline_track_too_dense"]);
  for (const part of ["lint", "runtime", "layout", "motion", "contrast", "craft", "audio"]) for (const f of j[part]?.findings ?? []) { if (skip.has(f.code)) continue;
    if (f.code === "outside_safe_zone" && f.times && !f.times.some((t) => b.scenes.some((s) => Math.abs(t - s.rest) < 0.02))) continue; // only passing through
    const t = `${part}: ${f.message ?? f.code}${f.selector ? ` [${f.selector}]` : ""}${f.time !== undefined ? ` at ${f.time} s` : ""}`; if (f.severity === "error") errors.push(t); else if (f.severity === "warning") warnings.push(t); }
  if (!j.ok && !errors.length) errors.push("HyperFrames' check failed without giving a reason"); return { errors, warnings };
}

const pcm = (file, from, secs) => { const r = spawnSync("ffmpeg", ["-v", "error", "-ss", String(from), "-t", String(secs), "-i", file, "-vn", "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], { maxBuffer: 1 << 26 }); return new Int16Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 1); };
/** How far the sound in the video is from the narration, in milliseconds, around time t. */
export function offsetAt(video, voice, t) { const a = pcm(voice, t, 3), b = pcm(video, t, 3); let best = [-Infinity, 0]; for (let lag = -2000; lag <= 2000; lag += 4) { let s = 0; for (let i = 2000; i < Math.min(a.length, b.length) - 2000; i += 3) s += a[i] * b[i + lag]; if (s > best[0]) best = [s, lag]; } return best[1] / 8; }

/** The finished file: size, length, sound level and sync. */
export function checkFile(root, file, b) {
  const errors = [], warnings = [], notes = [], p = probe(file);
  if (p.width !== b.width || p.height !== b.height) errors.push(`The video is ${p.width}x${p.height}; it should be ${b.width}x${b.height}.`);
  if (Math.abs(p.frames - b.duration * FPS) > 2) errors.push(`The video has ${p.frames} frames; it should have about ${Math.round(b.duration * FPS)}.`);
  if (!p.audio) errors.push("The video has no sound."); else { const l = loudness(file); notes.push(`Sound: ${l.lufs} LUFS, peak ${l.peak} dB`); if (Math.abs(l.lufs - TARGET.lufs) > 2) warnings.push(`Sound is ${l.lufs} LUFS; the target is ${TARGET.lufs}.`); if (l.peak > -0.5) warnings.push(`The loudest moment is ${l.peak} dB, close to distorting.`);
    const voice = path.join(root, "assets/voice.wav"); if (fs.existsSync(voice)) { const ts = [0.3, b.duration / 2, Math.max(0.3, b.duration - 5)], off = ts.map((t) => offsetAt(file, voice, t)); notes.push(`Sound offset at start, middle, end: ${off.join(", ")} ms`); if (off.some((o) => Math.abs(o) > 45)) errors.push(`Sound is out of step by ${off.join(", ")} ms.`); } }
  notes.push(`${p.width}x${p.height}, ${p.seconds.toFixed(1)} s, ${(p.bytes / 1e6).toFixed(1)} MB`); return { errors, warnings, notes };
}
/** The joined video: every picture in its place, the sound in step in every chapter, and equally loud. parts come from joinFilm. */
export function checkJoined(file, voice, parts, size) {
  const errors = [], warnings = [], notes = [], p = probe(file), t = frameTimes(file), total = parts.reduce((n, c) => n + Math.round(c.seconds * FPS), 0);
  if (p.width !== size.width || p.height !== size.height) errors.push(`The video is ${p.width}x${p.height}; it should be ${size.width}x${size.height}.`);
  if (t.length !== total) errors.push(`The video has ${t.length} frames; the chapters have ${total}.`); const late = t.findIndex((x, i) => Math.abs(x - i / FPS) > 0.004); if (late >= 0) errors.push(`Frame ${late} is shown at ${t[late].toFixed(3)} s; it should be at ${(late / FPS).toFixed(3)} s.`);
  if (!p.audio) { errors.push("The video has no sound."); return { errors, warnings, notes }; } if (Math.abs(p.audioSeconds - total / FPS) > 0.1) errors.push(`The sound lasts ${p.audioSeconds.toFixed(2)} s and the picture ${(total / FPS).toFixed(2)} s.`);
  const all = loudness(file), each = parts.map((c) => loudness(file, c.start, c.seconds).lufs), off = parts.map((c) => Math.max(...[c.start + 0.3, c.start + c.seconds / 2, c.start + c.seconds - 5].map((x) => Math.abs(offsetAt(file, voice, Math.max(0, x))))));
  notes.push(`Sound: ${all.lufs} LUFS, peak ${all.peak} dB; chapters from ${Math.min(...each)} to ${Math.max(...each)} LUFS`, `Largest sound offset, checked at the start, middle and end of every chapter: ${Math.max(...off)} ms`);
  if (Math.abs(all.lufs - TARGET.lufs) > 2) warnings.push(`Sound is ${all.lufs} LUFS; the target is ${TARGET.lufs}.`); if (all.peak > -0.5) warnings.push(`The loudest moment is ${all.peak} dB, close to distorting.`); if (Math.max(...each) - Math.min(...each) > 1.5) warnings.push(`Some chapters are louder than others: ${each.join(", ")} LUFS.`);
  off.forEach((o, i) => { if (o > 45) errors.push(`Chapter ${i + 1}: sound is out of step by ${o} ms.`); });
  notes.push(`${p.width}x${p.height}, ${clock(p.seconds)}, ${(p.bytes / 1e6).toFixed(1)} MB`); return { errors, warnings, notes };
}
export function show(r) { for (const n of r.notes ?? []) console.log("  " + n); for (const e of r.errors) console.log("ERROR   " + e); for (const w of r.warnings) console.log("warning " + w); console.log(r.errors.length ? `${r.errors.length} to fix.` : `Checks passed${r.warnings.length ? ` with ${r.warnings.length} warnings to look at` : ""}.`); }

/** Checks one project. A chapter that passed and hasn't changed isn't checked again. */
function check(dir, video, { skip = false } = {}) {
  const { root, v } = loadProject(dir), file = path.join(root, "check.json"); buildProject(root, { quiet: true }); const b = readJson(path.join(root, "build.json")), key = fingerprint(root), old = readJson(file);
  if (skip && old?.key === key && !old.errors.length) { console.log("Unchanged since it passed."); show(old); return old; }
  const parts = [checkPlan(v, b, readJson(path.join(root, "voice/timing.json"))), checkFrames(root, b)]; if (video) parts.push(checkFile(root, path.resolve(video), b));
  const r = { key, errors: parts.flatMap((p) => p.errors), warnings: parts.flatMap((p) => p.warnings), notes: parts.flatMap((p) => p.notes ?? []) }; writeJson(file, r); show(r); return r;
}
if (process.argv[1]?.endsWith("check.mjs")) run(() => {
  const a = args(), d = a._[0]; let bad = 0;
  if (!isFilm(d)) bad = check(d, a._[1]).errors.length;
  else { const f = loadFilm(d); for (const c of pick(f, a.only)) { console.log(`\nChapter ${c.n} of ${f.chapters.length}: ${c.own.title}`); bad += check(c.root, null, { skip: true }).errors.length; } console.log("\nThe whole video:"); const r = checkFilm(f); show(r); bad += r.errors.length; }
  if (bad) process.exitCode = 1;
});
