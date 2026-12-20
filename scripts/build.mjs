#!/usr/bin/env node
// Turns video.json into an editable HyperFrames project. Without a narration yet, timings are estimated.
// usage: node build.mjs <project>
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
import { run, args } from "./lib/hf.mjs"; import { loadProject, loadPicture, readJson, writeJson, FPS, HF } from "./lib/project.mjs"; import { loadTheme } from "./lib/theme.mjs"; import { parseSay, findSpoken } from "./lib/text.mjs"; import { scriptKey } from "./voice.mjs";
import { drawScene, TYPES, EXIT } from "../scenes/index.mjs"; import { esc, type, px } from "../scenes/lib.mjs"; import { RUNTIME } from "../scenes/motion.mjs";

export const WIPE = 0.4;
const snap = (t) => Math.round(t * FPS) / FPS, r3 = (n) => +n.toFixed(4);

export function estimate(v) {
  let t = 0.25; const scenes = v.scenes.map((c, i) => { const start = i ? t - 0.14 : 0, words = parseSay(c.say).words.map((w) => { const d = 0.16 + w.length * 0.045, o = { text: w, start: t, end: t + d }; t += d + 0.03 + (/[.,!?;:]$/.test(w) ? 0.25 : 0); return o; }); t += 0.2; return { id: c.id, start, words }; });
  t += 1.4; scenes.forEach((s, i) => { s.end = scenes[i + 1]?.start ?? t; }); return { duration: t, scenes, estimated: true };
}

/** When the items of a scene appear: at their [n] mark, else where they are spoken, else evenly spread. */
export function cueTimes(scene, timed, start, end, last = false) {
  const { words, marks } = parseSay(scene.say), len = end - start, used = { from: 0, last: -1 };
  const at = (i) => timed.words[Math.min(i, timed.words.length - 1)].start - start;
  return (items, o = {}) => items.map((text, k) => { const n = k + 1 + (o.offset ?? 0); let t, why;
    if (marks[n] !== undefined) { t = at(marks[n]); used.from = marks[n] + 1; why = "mark"; }
    else { const i = findSpoken(words, text, used.from); if (i >= 0) { t = at(i); used.from = i + 1; why = "spoken"; } else { t = Math.max(used.last + 0.4, 0.45 + (len * 0.65) * (k / Math.max(1, items.length))); why = "spread"; } }
    const read = Math.min(Math.max(last ? 2.5 : 0.9, 0.5 + 0.3 * String(text).split(/\s+/).length), last ? 2.5 : len * 0.45); // time left to read it before the scene ends
    t = Math.max(Math.min(o.min ?? 0.3, len * 0.4), used.last + 0.12, Math.min(t - 0.1, len - read));
    used.last = t; return r3(t); });
}

/** Splits the narration into captions that fit, breaking at pauses where it can and never leaving a word or two alone. */
export function captionGroups(scenes, fits) {
  const out = [], text = (g) => g.map((x) => x.text).join(" ");
  for (const s of scenes) {
    const parts = [[]]; s.words.forEach((w, i) => { const p = parts.at(-1), left = s.words.length - i - 1; p.push(w); if (left && (/[.!?]["”’')]*$/.test(w.text) || (/[,;:]$/.test(w.text) && p.length >= 3 && left >= 3))) parts.push([]); });
    for (const p of parts) { const gs = [[]]; for (const w of p) { if (gs.at(-1).length && !fits(text([...gs.at(-1), w]))) gs.push([]); gs.at(-1).push(w); }
      for (let i = gs.length - 1; i > 0; i--) while (gs[i].length < gs[i - 1].length - 1 && gs[i].length < 4 && fits(text([gs[i - 1].at(-1), ...gs[i]]))) gs[i].unshift(gs[i - 1].pop());
      out.push(...gs); }
  }
  return out;
}

/** Width over height of a picture, so a logo's plate fits it. */
function ratioOf(f) {
  if (/\.svg$/i.test(f)) { const m = fs.readFileSync(f, "utf8").match(/viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/); return m ? m[1] / m[2] : 3; }
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", f], { encoding: "utf8" }), [w, h] = (r.stdout ?? "").split(",").map(Number); return w > 0 && h > 0 ? w / h : 3;
}

export function buildProject(dir, { quiet = false } = {}) {
  const { root, v } = loadProject(dir), theme = loadTheme(v.theme, v.brand, root), voice = readJson(path.join(root, "voice/timing.json")), fresh = voice && voice.script === scriptKey(v);
  const timing = fresh ? voice : estimate(v), warnings = []; if (voice && !fresh) warnings.push("The script or voice changed after the narration was made. Run voice.mjs again; timings are estimates for now.");
  const cdir = path.join(root, "compositions"); fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true }); fs.mkdirSync(cdir, { recursive: true });
  for (const f of fs.readdirSync(cdir)) if (/^(scene-.*|captions)\.html$/.test(f)) fs.rmSync(path.join(cdir, f));
  const faces = [...new Map([theme.display, theme.text].map((f) => [f.src, f])).values()].map((f) => { const n = path.basename(f.src).replace(/[^\w.-]/g, "_"); fs.copyFileSync(f.src, path.join(root, "assets/fonts", n)); if (f.licence) fs.copyFileSync(f.licence, path.join(root, "assets/fonts", path.basename(f.licence)));
    return `@font-face{font-family:"${f.family}";src:url("assets/fonts/${n}");font-weight:${f.licence ? "100 900" : f.weight}}`; });
  if (theme.display.src === theme.text.src && theme.display.family !== theme.text.family) faces.push(`@font-face{font-family:"${theme.text.family}";src:url("assets/fonts/${path.basename(theme.text.src)}")}`);
  const font = faces.join(""), total = snap(timing.duration), brand = v.brand?.logo ? { logo: { ...loadPicture(root, v.brand.logo, "brand"), ratio: ratioOf(path.resolve(root, v.brand.logo)) } } : {};
  // A chapter that isn't the last ends in the colours the next one opens on.
  const next = v.part?.next, exit = next && TYPES[next.type]?.looks[next.look] ? loadTheme(next.theme, next.colors ? { colors: next.colors } : {}, root).fields[TYPES[next.type].looks[next.look].field] : null, closes = !v.part || v.part.index === v.part.count - 1, opens = !v.part?.index;
  const plan = [], hosts = []; let L;
  v.scenes.forEach((c, i) => {
    const at = `scene ${i + 1} (${c.id})`, t = timing.scenes[i], start = snap(t.start), end = i < v.scenes.length - 1 ? snap(t.end) : total, stay = i < v.scenes.length - 1 ? WIPE : 0, n = v.scenes.length - 1, gone = i === n && exit ? end - EXIT : end;
    const scene = structuredClone(c); if (c.picture) scene.picture = loadPicture(root, c.picture, at); for (const k of ["before", "after"]) if (c[k]?.picture) scene[k].picture = loadPicture(root, c[k].picture, at);
    const s = drawScene(scene, { shape: v.shape, theme, captions: v.captions, brand, cues: cueTimes(c, t, start, gone, i === n && closes), dur: end - start, first: i === 0 && opens, wipe: i > 0, exit: i === n ? exit : null }); L = s.L;
    for (const w of s.warnings) warnings.push(`${at}: ${w}`);
    const sid = `scene-${c.id}`;
    fs.writeFileSync(path.join(cdir, sid + ".html"), `<template><style>${font}\n${s.css}</style>\n<div id="root" data-composition-id="${sid}" data-width="${L.w}" data-height="${L.h}" data-no-timeline>\n<div class="${c.id}-stage">\n${s.html}\n</div></div>\n<script>(()=>{const OFF=${r3(start)};${RUNTIME}\nplay(${JSON.stringify(s.moves)});${s.script ?? ""}})()</script></template>\n`);
    hosts.push(`<div id="${sid}" data-composition-id="${sid}" data-composition-src="compositions/${sid}.html" data-start="${r3(start)}" data-duration="${r3(end - start + stay)}" data-track-index="${1 + (i % 2)}" data-track-kind="graphics" data-width="${L.w}" data-height="${L.h}" style="z-index:${i + 1}"></div>`);
    plan.push({ id: c.id, type: c.type, look: c.look, start: r3(start), end: r3(end), rest: r3(gone - 0.1), ground: s.ground, cues: s.cueLog });
  });
  if (v.captions) captions({ v, theme, timing, total, L, font, cdir, hosts, n: v.scenes.length, warnings });
  const audio = fresh ? `<audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="${r3(Math.min(total, timing.duration))}" data-track-index="5" data-volume="1"></audio>` : "";
  const music = v.music?.file ? (() => { const { url } = loadPicture(root, v.music.file, "music"); return `<audio id="music" class="clip" src="${esc(url)}" data-start="0" data-duration="${r3(total)}" data-track-index="6" data-volume="${Math.max(0, Math.min(1, Number(v.music.volume ?? 0.12)))}"></audio>`; })() : "";
  fs.writeFileSync(path.join(root, "index.html"), `<!doctype html>\n<html lang="${esc(v.language)}"><head><meta charset="UTF-8"><title>${esc(v.title ?? "Video")}</title><meta name="viewport" content="width=${L.w}, height=${L.h}"><style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:${L.w}px;height:${L.h}px;overflow:hidden;background:${theme.fields.base.bg}}</style></head><body>\n<div id="root" data-composition-id="main" data-start="0" data-duration="${r3(total)}" data-width="${L.w}" data-height="${L.h}" data-fps="${FPS}" data-no-timeline>\n${hosts.join("\n")}\n${audio}${music}\n</div></body></html>\n`);
  const name = path.basename(root).toLowerCase().replace(/[^a-z0-9-]+/g, "-") || "video";
  writeJson(path.join(root, "hyperframes.json"), { $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" } });
  writeJson(path.join(root, "package.json"), { name, private: true, type: "module", scripts: { dev: `npx --yes ${HF} preview`, check: `npx --yes ${HF} check`, render: `npx --yes ${HF} render` } });
  if (!fs.existsSync(path.join(root, "meta.json"))) writeJson(path.join(root, "meta.json"), { id: name, name, createdAt: new Date().toISOString() });
  writeJson(path.join(root, "build.json"), { estimated: !fresh, duration: r3(total), width: L.w, height: L.h, ...(v.part ? { chapter: v.part.index + 1 } : {}), warnings, scenes: plan });
  if (!quiet) { console.log(`Built ${v.scenes.length} scenes, ${total.toFixed(1)} s, ${L.w}x${L.h}${fresh ? "" : " (timings are estimates until voice.mjs has run)"}.`); for (const w of warnings) console.log("  Fix: " + w); }
  return { warnings, plan, total, estimated: !fresh };
}

function captions({ v, theme, timing, total, L, font, cdir, hosts, n, warnings }) {
  const size = { "16:9": 46, "9:16": 48, "1:1": 42, "4:5": 44 }[v.shape], lines = L.wide ? 1 : 2, face = theme.text, w = L.cap.w - 48, C = theme.caption;
  const W = (t) => ([...t].reduce((a, c) => a + (face.widths[c] ?? 620), 0) / 1000) * size * 1.05;
  // Where to break a two-line caption so both lines are about as long.
  const split = (ws) => { if (W(ws.join(" ")) <= w) return 0; if (lines < 2) return -1; let best = -1, len = Infinity; for (let i = 1; i < ws.length; i++) { const m = Math.max(W(ws.slice(0, i).join(" ")), W(ws.slice(i).join(" "))); if (m < len) { len = m; best = i; } } return len <= w ? best : -1; };
  const groups = captionGroups(timing.scenes, (t) => split(t.split(" ")) >= 0 && t.split(" ").length <= (L.wide ? 10 : 8)), moves = [];
  for (const g of groups) if (split(g.map((x) => x.text)) < 0) warnings.push(`captions: "${g.map((x) => x.text).join(" ")}" is too long for one line`);
  let id = 0; const html = groups.map((g, i) => { const s = Math.max(0, g[0].start - 0.06), next = groups[i + 1]?.[0].start, e = Math.min(total, next !== undefined && next - g.at(-1).end < 0.9 ? next - 0.06 : g.at(-1).end + 0.5);
    const a = snap(s), br = split(g.map((x) => x.text)), b = Math.max(a + 0.1, snap(e));
    return `<div id="cap-${i}" class="clip cap" data-start="${r3(a)}" data-duration="${r3(b - a)}" data-track-index="0"><span class="cap-t">${g.map((x, k) => { moves.push([`cap-w${id}`, r3(x.start), r3(Math.max(0.12, (g[k + 1]?.start ?? x.end + 0.1) - x.start))]); return `${k && k === br ? "<br>" : k ? " " : ""}<span id="cap-w${id++}">${esc(x.text)}</span>`; }).join("")}</span></div>`; }).join("\n");
  fs.writeFileSync(path.join(cdir, "captions.html"), `<template><style>${font}\n#root{position:absolute;inset:0}.cap{position:absolute;left:${px(L.cap.x)};top:${px(L.cap.y)};width:${px(L.cap.w)};height:${px(L.cap.h)};display:flex;align-items:${L.phone ? "flex-start" : "flex-end"};justify-content:${L.wide || L.square ? "center" : "flex-start"}}.cap-t{display:block;white-space:nowrap;background:${C.bg};color:${C.ink};padding:10px 24px 12px;border-radius:18px;${type(face, size, 1.18)}${L.wide || L.square ? "text-align:center" : ""}}</style>
<div id="root" data-composition-id="captions" data-width="${L.w}" data-height="${L.h}" data-no-timeline>
${html}
</div><script>(()=>{for(const [id,s,d] of ${JSON.stringify(moves)})document.getElementById(id).animate([{color:"${C.now}"},{color:"${C.now}"}],{delay:s*1000,duration:d*1000,fill:"none"}).pause();})()</script></template>\n`);
  hosts.push(`<div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${r3(total)}" data-track-index="4" data-track-kind="captions" data-width="${L.w}" data-height="${L.h}" style="z-index:${n + 2}"></div>`);
}
if (process.argv[1]?.endsWith("build.mjs")) run(() => { buildProject(args()._[0]); });
