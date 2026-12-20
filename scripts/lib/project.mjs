// Reading and checking video.json, the one settings file of a video.
import fs from "node:fs"; import path from "node:path"; import { SHAPES } from "../../scenes/lib.mjs"; import { TYPES } from "../../scenes/index.mjs"; import { parseSay } from "./text.mjs";

export const FPS = 30, MIN = 30, MAX = 180, MAX_FILM = 1800, MAX_CHAPTERS = 15, HF = "hyperframes@0.10.52";
const need = { hook: ["text"], picture: ["title", "picture"], steps: ["steps"], compare: ["before", "after"], stat: [], screen: ["title"], quote: ["text"], cta: ["text"], chapter: [] };

export function validate(v, part = null) {
  const e = [], s = v.scenes;
  if (!SHAPES[v.shape]) e.push(`shape must be one of ${Object.keys(SHAPES).join(", ")}`);
  if (!Array.isArray(s) || !s.length) e.push("scenes must be a list with at least one scene");
  const ids = new Set();
  (Array.isArray(s) ? s : []).forEach((c, i) => {
    const at = `scene ${i + 1}${c.id ? ` (${c.id})` : ""}`;
    if (!/^[a-z][a-z0-9-]*$/.test(c.id ?? "")) e.push(`${at}: id must be lower-case letters, numbers and dashes, starting with a letter`);
    if (ids.has(c.id)) e.push(`${at}: the id "${c.id}" is used twice`); ids.add(c.id);
    if (["main", "root", "captions", "voice"].includes(c.id)) e.push(`${at}: "${c.id}" is a reserved id`);
    if (!TYPES[c.type]) { e.push(`${at}: type must be one of ${Object.keys(TYPES).join(", ")}`); return; }
    if (!TYPES[c.type].looks[c.look]) e.push(`${at}: look must be a or b`);
    for (const k of need[c.type]) if (!c[k]) e.push(`${at}: "${k}" is missing`);
    if (c.type === "steps" && Array.isArray(c.steps) && (c.steps.length < 2 || c.steps.length > 5)) e.push(`${at}: use 2 to 5 steps`);
    if (c.type === "stat" && c.look === "a" && (!c.number || !c.label)) e.push(`${at}: look a needs "number" and "label"`);
    if (c.type === "stat" && c.look === "b" && (!c.title || !Array.isArray(c.bars) || c.bars.length < 2 || c.bars.length > 5)) e.push(`${at}: look b needs "title" and 2 to 5 "bars"`);
    if (c.type === "stat" && c.look === "b") for (const b of c.bars ?? []) if (!(typeof b.value === "number" && b.value >= 0) || !b.label) e.push(`${at}: every bar needs a label and a value of 0 or more`);
    if (c.type === "compare") for (const k of ["before", "after"]) if (c[k] && !c[k].text) e.push(`${at}: "${k}" needs "text"`);
    if (c.type === "screen" && !c.app && !c.picture) e.push(`${at}: needs "app" or "picture"`);
    if (c.type === "chapter" && !part) e.push(`${at}: chapter cards only work inside a long video, one with a film.json`);
    if (c.type === "cta" && (c.recap?.length ?? 0) > 3) e.push(`${at}: recap takes up to 3 lines`);
    if (!parseSay(c.say).words.length) e.push(`${at}: "say" is empty; every scene needs a spoken line`);
  });
  return e;
}

export function loadProject(dir) {
  const root = path.resolve(dir ?? "."), file = path.join(root, "video.json");
  if (!fs.existsSync(file)) throw new Error(`No video.json in ${root}`);
  const own = parse(file), film = filmAround(root), v = film ? asChapter(film, path.basename(root), own) : own;
  const errors = [...(film && own.shape && own.shape !== film.shape ? ["shape is set for the whole video, in film.json"] : []), ...validate(v, v.part)]; if (errors.length) throw new Error(`${film ? `chapters/${path.basename(root)}/` : ""}video.json needs fixing:\n- ` + errors.join("\n- "));
  v.captions ??= v.shape === "9:16"; v.language ??= "en"; v.theme ??= "daylight"; v.voice = { source: "kokoro", name: "bf_emma", speed: 0.72, ...v.voice };
  if (film) shareFiles(film, root, v);
  return { root, v };
}

// ---------- long videos: film.json, and one normal project per chapter in chapters/<name>/ ----------
const parse = (file) => { try { return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\ufeff/, "")); } catch (x) { throw new Error(`${path.basename(file)} is not valid JSON: ${x.message}`); } };
export const isFilm = (dir) => fs.existsSync(path.join(path.resolve(dir ?? "."), "film.json"));
const filmAround = (root) => { const up = path.resolve(root, "../.."); return path.basename(path.dirname(root)) === "chapters" && isFilm(up) ? loadFilm(up) : null; };

/** Reads film.json and looks into every chapter. chapters: [{ id, root, own }] in playing order. */
export function loadFilm(dir) {
  const root = path.resolve(dir ?? "."), film = parse(path.join(root, "film.json")), ids = film.chapters, e = [];
  if (!SHAPES[film.shape]) e.push(`shape must be one of ${Object.keys(SHAPES).join(", ")}`);
  if (!Array.isArray(ids) || ids.length < 2 || ids.length > MAX_CHAPTERS) e.push(`chapters must list 2 to ${MAX_CHAPTERS} folder names`);
  const list = (Array.isArray(ids) ? ids : []).map((id, i) => {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) { e.push(`chapter ${i + 1}: the folder name must be lower-case letters, numbers and dashes`); return null; }
    if (ids.indexOf(id) !== i) e.push(`the chapter "${id}" is listed twice`);
    const r = path.join(root, "chapters", id), f = path.join(r, "video.json"); if (!fs.existsSync(f)) { e.push(`chapter "${id}": no file chapters/${id}/video.json`); return null; }
    const own = parse(f); if (!own.title) e.push(`chapter "${id}": "title" is missing`); return { id, root: r, own };
  });
  if (e.length) throw new Error("film.json needs fixing:\n- " + e.join("\n- "));
  return { ...film, root, chapters: list };
}
/** A chapter's settings: the film's, with the chapter's own on top. */
function asChapter(film, id, own) {
  const { root, chapters, title, music, ...shared } = film, index = chapters.findIndex((c) => c.id === id); if (index < 0) throw new Error(`"${id}" is not in the chapters list of film.json`);
  const last = index === chapters.length - 1, v = { ...shared, ...own, shape: film.shape, voice: { ...(last ? {} : { tail: 1.2 }), ...film.voice, ...own.voice }, say: { ...film.say, ...own.say } }; delete v.music;
  const next = last ? null : chapters[index + 1].own, open = next?.scenes?.[0];
  v.part = { index, count: chapters.length, next: open ? { type: open.type, look: open.look, theme: next.theme ?? film.theme ?? "daylight", colors: (next.brand ?? film.brand)?.colors } : null };
  for (const c of Array.isArray(v.scenes) ? v.scenes : []) if (c.type === "chapter") { c.text ??= own.title; c.number = index + 1; c.count = chapters.length; }
  return v;
}
/** Logos, fonts and pictures kept beside film.json are copied into the chapter that uses them, since a project can only show its own files. */
function shareFiles(film, root, v) {
  for (const p of [v.brand?.logo, ...Object.values(v.brand?.fonts ?? {}).map((f) => f.file), v.voice.file, ...v.scenes.flatMap((c) => [c.picture, c.before?.picture, c.after?.picture])]) {
    if (!p) continue; const from = path.resolve(film.root, p), to = path.resolve(root, p), rel = path.relative(film.root, from); if (rel.startsWith("..") || path.isAbsolute(rel) || !fs.existsSync(from)) continue;
    if (fs.existsSync(to) && fs.readFileSync(to).equals(fs.readFileSync(from))) continue; fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
}
/** The chapters named by --only: numbers or folder names, separated by commas. Everything if there is none. */
export function pick(film, only) {
  const all = film.chapters.map((c, i) => ({ ...c, n: i + 1 })); if (only === undefined) return all;
  return String(only).split(",").map((k) => all.find((c) => c.id === k.trim() || String(c.n) === k.trim()) ?? (() => { throw new Error(`There is no chapter "${k}". Chapters: ${all.map((c) => `${c.n} ${c.id}`).join(", ")}`); })());
}
export const clock = (s) => { s = Math.floor(s + 0.001); const h = (s / 3600) | 0, m = ((s % 3600) / 60) | 0; return (h ? `${h}:${String(m).padStart(2, "0")}` : m) + ":" + String(s % 60).padStart(2, "0"); };
export const slug = (t) => String(t ?? "video").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "video";

/** Turns a picture path into inline SVG, or a path the page can load. Pictures must be inside the project. */
export function loadPicture(root, p, at) {
  const f = path.resolve(root, p), rel = path.relative(root, f).replace(/\\/g, "/");
  if (rel.startsWith("..") || path.isAbsolute(rel)) throw new Error(`${at}: keep pictures inside the project folder (${p})`);
  if (!fs.existsSync(f)) throw new Error(`${at}: picture not found: ${p}`);
  if (!/\.svg$/i.test(f)) return { url: rel };
  const svg = fs.readFileSync(f, "utf8"); if (/<script|\son\w+\s*=|<foreignObject|javascript:/i.test(svg)) throw new Error(`${at}: ${p} contains scripts; export it as a plain SVG`);
  return { svg };
}
export const readJson = (f, d = null) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : d);
export const writeJson = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 2) + "\n"); };
