#!/usr/bin/env node
// Renders the video, then measures the file. A long video is rendered chapter by chapter and joined; run it again after a stop and it carries on.
// usage: node render.mjs <project> [--draft] [--next] [--only 1,2] [--again]   (the last three are for long videos)
// --next renders one unfinished chapter and stops; when none is left it joins them. --again renders even finished chapters.
import fs from "node:fs"; import path from "node:path"; import { run, args, hf } from "./lib/hf.mjs"; import { loadProject, readJson, writeJson, isFilm, loadFilm, pick, slug, clock } from "./lib/project.mjs"; import { buildProject } from "./build.mjs"; import { checkFile, checkFilm, checkJoined, show } from "./check.mjs"; import { fingerprint, joinFilm, chapterList } from "./lib/film.mjs"; import { probe } from "./lib/audio.mjs";
const nameOf = (title, shape, a) => `${slug(title)}-${shape.replace(":", "x")}${a.draft ? "-draft" : ""}`;

function render(dir, a, { resume = false } = {}) {
  const { root, v } = loadProject(dir), b = buildProject(root, { quiet: true }); if (b.estimated) throw new Error(`There is no narration for this script yet${resume ? ` (${path.basename(root)})` : ""}. Run voice.mjs first.`);
  const out = path.join(root, "renders", nameOf(v.title, v.shape, a) + ".mp4"), done = path.join(root, "renders", a.draft ? "done-draft.json" : "done.json"), key = fingerprint(root), old = readJson(done); fs.mkdirSync(path.dirname(out), { recursive: true });
  if (resume && !a.again && old?.key === key && old.file === path.basename(out) && fs.existsSync(out) && fs.statSync(out).size === old.bytes) { console.log(`Already rendered: ${out}`); return { out, took: 0, seconds: b.total, errors: 0 }; }
  console.log(`Rendering ${b.total.toFixed(1)} s of video...`); const t = Date.now(), tmp = out.replace(/mp4$/, "part.mp4"); fs.rmSync(done, { force: true });
  for (const f of fs.readdirSync(path.dirname(tmp))) if (f.startsWith(`.${path.basename(tmp, ".mp4")}.hf-transaction-`)) fs.rmSync(path.join(path.dirname(tmp), f), { recursive: true, force: true }); // left by a render that was stopped
  // One worker keeps memory low enough for an 8 GB computer.
  hf(["render", root, "--output", tmp, "--workers", String(a.workers ?? 1), "--quality", a.draft ? "draft" : "delivery", "--quiet"], { cwd: root }); fs.renameSync(tmp, out);
  const took = (Date.now() - t) / 1000; console.log(`Rendered in ${Math.round(took)} s: ${out}`);
  const r = checkFile(root, out, readJson(path.join(root, "build.json"))); show(r); if (!r.errors.length) writeJson(done, { key, file: path.basename(out), bytes: fs.statSync(out).size });
  return { out, took, seconds: b.total, errors: r.errors.length };
}

function film(dir, a) {
  const f = loadFilm(dir), list = pick(f, a.only), done = [];
  for (const c of list) if (buildProject(c.root, { quiet: true }).estimated) throw new Error(`Chapter ${c.n} (${c.id}) has no narration for its script yet. Run voice.mjs first.`); // before any slow work
  const plan = checkFilm(f); if (plan.errors.length) { show(plan); process.exitCode = 1; return; }
  if (f.music?.file && !fs.existsSync(path.resolve(f.root, f.music.file))) throw new Error(`Music not found: ${f.music.file}`);
  const free = fs.statfsSync(f.root), gb = free.bavail * free.bsize / 1e9; if (gb < 3) throw new Error(`Only ${gb.toFixed(1)} GB of disk space is free. Free up at least 3 GB first.`);
  for (const [i, c] of list.entries()) {
    console.log(`\nChapter ${c.n} of ${f.chapters.length}: ${c.own.title}`); const r = render(c.root, a, { resume: true }); if (r.errors) throw new Error(`Chapter ${c.n} has a problem. Fix it and run this again; finished chapters are kept.`); done.push({ ...r, title: c.own.title, voice: path.join(c.root, "assets/voice.wav") });
    if (a.next && r.took && i < list.length - 1) { console.log(`\nStopped after one chapter, as asked. ${list.length - i - 1} to go at most: run the same command again.`); return; }
    const ran = done.filter((d) => d.took), left = list.slice(i + 1).reduce((n, x) => n + readJson(path.join(x.root, "build.json")).duration, 0); if (ran.length && left) console.log(`About ${Math.ceil(left * ran.reduce((n, d) => n + d.took, 0) / ran.reduce((n, d) => n + d.seconds, 0) / 60)} minutes of rendering left, or less if some chapters are already done.`);
  }
  if (a.only !== undefined) { console.log("\nThe chapters you asked for are ready. Leave out --only to join the whole video."); return; }
  const base = path.join(f.root, "renders", nameOf(f.title, f.shape, a)), out = base + ".mp4", work = path.join(f.root, "renders/parts"); console.log("\nJoining the chapters...");
  const laid = joinFilm({ title: f.title ?? "Video", parts: done.map(({ title, out: file, voice }) => ({ title, file, voice })), music: f.music?.file ? { file: path.resolve(f.root, f.music.file), volume: Math.max(0, Math.min(1, Number(f.music.volume ?? 0.12))) } : null, out, work });
  fs.writeFileSync(base + "-chapters.txt", chapterList(laid)); const r = checkJoined(out, path.join(work, "voice.wav"), laid, probe(done[0].out)); show(r); fs.rmSync(work, { recursive: true, force: true });
  console.log(`\nThe whole video, ${clock(laid.at(-1).start + laid.at(-1).seconds)}: ${out}\nChapter times for a YouTube description: ${base}-chapters.txt`); if (r.errors.length) process.exitCode = 1;
}
run(() => { const a = args(), d = a._[0]; if (isFilm(d)) film(d, a); else if (render(d, a, { resume: fs.existsSync(path.join(path.resolve(d ?? "."), "../../film.json")) }).errors) process.exitCode = 1; });
