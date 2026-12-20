#!/usr/bin/env node
// One picture per scene, for approving the look before any animation work. Needs no narration.
// usage: node stills.mjs <project> [--at seconds,seconds] [--only 2,3]   (--only: chapters of a long video)
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { run, args, hf } from "./lib/hf.mjs"; import { loadProject, isFilm, loadFilm, pick } from "./lib/project.mjs"; import { buildProject } from "./build.mjs"; import { checkLooks, checkFilm, show } from "./check.mjs";
function stills(dir, a) {
  const { root } = loadProject(dir), b = buildProject(root), out = path.join(root, a.at ? "frames" : "stills");
  const at = a.at ? String(a.at).split(",").map(Number) : b.plan.map((s) => Math.max(s.start + 0.5, s.rest - 0.05)); fs.rmSync(out, { recursive: true, force: true });
  hf(["snapshot", root, "--at", at.map((t) => t.toFixed(3)).join(","), "--no-end", "--output", out], { cwd: root });
  const shots = fs.readdirSync(out).filter((f) => /\.png$/.test(f) && !/sheet/.test(f)).sort((x, y) => x.localeCompare(y, "en", { numeric: true }));
  console.log(`${shots.length} pictures in ${out}`); if (shots.length !== at.length) throw new Error(`Expected ${at.length} pictures`);
  if (!a.at) { const r = checkLooks(JSON.parse(fs.readFileSync(path.join(root, "build.json"), "utf8"))); for (const e of r.errors) console.log("ERROR   " + e); for (const w of r.warnings) console.log("warning " + w); }
  const cols = Math.min(shots.length, b.plan.length && fs.readFileSync(path.join(root, "index.html"), "utf8").includes('data-width="1920"') ? 4 : 6), rows = Math.ceil(shots.length / cols), w = cols === 4 ? 480 : 320;
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", ...shots.flatMap((f) => ["-i", path.join(out, f)]), "-filter_complex", shots.map((_, i) => `[${i}]scale=${w}:-2,pad=iw+12:ih+12:6:6:gray[s${i}];`).join("") + (shots.length > 1 ? shots.map((_, i) => `[s${i}]`).join("") + `xstack=inputs=${shots.length}:fill=gray:layout=${shots.map((_, i) => { const c = i % cols, y = (i / cols) | 0; return `${c ? Array(c).fill("w0").join("+") : 0}_${y ? Array(y).fill("h0").join("+") : 0}`; }).join("|")}` : "[s0]null"), "-frames:v", "1", path.join(out, "sheet.png")], { encoding: "utf8" });
  if (r.status) console.log("No contact sheet: " + r.stderr.slice(0, 300)); else console.log(`All on one sheet: ${path.join(out, "sheet.png")}`);
}
run(() => {
  const a = args(), d = a._[0]; if (!isFilm(d)) { stills(d, a); const up = path.resolve(d ?? ".", "../.."); if (!a.at && isFilm(up)) { console.log("\nThe whole video so far:"); show(checkFilm(loadFilm(up))); } return; } if (a.at) throw new Error("--at needs one chapter: give the chapter's own folder");
  const f = loadFilm(d); for (const c of pick(f, a.only)) { console.log(`\nChapter ${c.n} of ${f.chapters.length}: ${c.own.title}`); stills(c.root, a); }
  console.log("\nThe whole video:"); show(checkFilm(f));
});
