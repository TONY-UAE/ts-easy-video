#!/usr/bin/env node
// Creates a project folder with a starter video.json. With --chapters, creates a long video: film.json and a project for each chapter.
// usage: node new_project.mjs <folder> --shape 9:16 [--theme daylight|evening] [--title "..."] [--chapters "First title | Second title | Third title"]
import fs from "node:fs"; import path from "node:path"; import { run, args } from "./lib/hf.mjs"; import { writeJson, slug, MAX_CHAPTERS } from "./lib/project.mjs"; import { SHAPES } from "../scenes/lib.mjs";
run(() => {
  const a = args(), dir = path.resolve(a._[0] ?? ""); if (!a._[0]) throw new Error("Say where to create the project: node new_project.mjs <folder> --shape 9:16");
  if (!SHAPES[a.shape]) throw new Error(`--shape must be one of ${Object.keys(SHAPES).join(", ")}`);
  for (const f of ["video.json", "film.json"]) if (fs.existsSync(path.join(dir, f))) throw new Error(`${dir} already has a ${f}. Choose another folder.`);
  const titles = a.chapters === undefined ? null : String(a.chapters).split("|").map((t) => t.trim()).filter(Boolean); if (titles && (titles.length < 2 || titles.length > MAX_CHAPTERS)) throw new Error(`Give 2 to ${MAX_CHAPTERS} chapter titles, with | between them`);
  const shared = { title: a.title === true || !a.title ? "Untitled" : a.title, shape: a.shape, language: "en", captions: a.shape === "9:16", theme: a.theme ?? "daylight", voice: { source: "kokoro", name: "bf_emma", speed: 0.72 }, say: {} };
  fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
  if (!titles) writeJson(path.join(dir, "video.json"), { ...shared, scenes: [] });
  else {
    const ids = titles.map((t, i) => { const s = slug(t).slice(0, 40).replace(/-+$/, ""); return titles.slice(0, i).some((x) => slug(x).slice(0, 40).replace(/-+$/, "") === s) ? `${s}-${i + 1}` : s; });
    ids.forEach((id, i) => { fs.mkdirSync(path.join(dir, "chapters", id, "assets"), { recursive: true }); writeJson(path.join(dir, "chapters", id, "video.json"), { title: titles[i], scenes: [] }); }); writeJson(path.join(dir, "film.json"), { ...shared, chapters: ids });
  }
  console.log(`Created ${dir}\nNext: write the scenes in ${titles ? "the video.json of each chapter" : "video.json"}.`);
});
