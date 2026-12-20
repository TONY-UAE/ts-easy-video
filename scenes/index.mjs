import * as hook from "./hook.mjs"; import * as picture from "./picture.mjs"; import * as steps from "./steps.mjs"; import * as compare from "./compare.mjs";
import * as stat from "./stat.mjs"; import * as screen from "./screen.mjs"; import * as quote from "./quote.mjs"; import * as cta from "./cta.mjs"; import * as chapter from "./chapter.mjs";
import { layout, fieldVars } from "./lib.mjs"; import { mover } from "./motion.mjs";

export const TYPES = { hook, picture, steps, compare, stat, screen, quote, cta, chapter };

/** The closing wipe of a chapter: 0.4 s, done two frames before the end. */
export const EXIT = 0.4 + 2 / 30;
/**
 * Draws one scene. Returns { css, html, moves, script, warnings }, with names made unique by the scene id.
 * cues(items, options) gives the second, within the scene, at which each item appears.
 * first: its opening frame already shows the words. wipe: it comes in over the scene before it.
 * exit: { bg, line } closes the scene with a wipe to the colour the next chapter opens on.
 */
export function drawScene(scene, { shape, theme, captions = false, brand, dur = 5, first = false, wipe = !first, exit = null, cues = (items) => items.map((_, i) => 0.5 + i * 0.5) }) {
  const look = TYPES[scene.type]?.looks[scene.look];
  if (!look) throw new Error(`Unknown scene "${scene.type}" look "${scene.look}"`);
  const L = layout(shape, captions), warnings = [], cueLog = [], f = theme.fields[look.field], M = mover(first); let script = "";
  const ctx = { L, M, dur, T: { display: theme.display, text: theme.text }, fields: theme.fields, brand, script: (s) => { script += s; },
    cues: (items, o) => { const t = cues(items, o); items.forEach((text, i) => text && cueLog.push({ text, at: t[i] })); return t; }, warn: (m) => { if (!warnings.includes(m)) warnings.push(m); } };
  const r = look.draw(scene, ctx), name = (s) => s.replace(/~/g, `${scene.id}-`);
  // Scenes wipe in from the right, behind a bar in the colour of the line.
  const stage = `.~stage{position:absolute;inset:0;overflow:hidden;background:${f.bg};color:${f.ink};${fieldVars(f)}}.~edge{position:absolute;left:0;top:0;width:${L.line}px;height:100%;background:var(--line);z-index:9}`;
  if (wipe) { M.list.push({ q: ".~stage", a: { clipPath: "inset(0 0 0 100%)" }, b: { clipPath: "inset(0 0 0 0%)" }, at: 0, d: 0.4, e: "io" }, { q: ".~edge", a: { translate: `${L.w}px 0` }, b: { translate: `${-L.line}px 0` }, at: 0, d: 0.4, e: "io" }); }
  // A chapter ends covered in the next one's colour, so the two files meet on the same picture.
  const out = exit ? `.~exit{position:absolute;inset:0;background:${exit.bg};z-index:8}.~edge2{position:absolute;left:0;top:0;width:${L.line}px;height:100%;background:${exit.line};z-index:9}` : "", t0 = dur - EXIT;
  if (exit) M.list.push({ q: ".~exit", a: { clipPath: "inset(0 0 0 100%)" }, b: { clipPath: "inset(0 0 0 0%)" }, at: t0, d: 0.4, e: "io" }, { q: ".~edge2", a: { translate: `${L.w}px 0` }, b: { translate: `${-L.line}px 0` }, at: t0, d: 0.4, e: "io" });
  return { css: "#root{position:absolute;inset:0;overflow:hidden}" + name(stage + out + r.css), html: name(r.html + (wipe ? `\n<div class="~edge"></div>` : "") + (exit ? `\n<div class="~exit"></div><div class="~edge2"></div>` : "")), moves: M.list.map((m) => ({ ...m, q: name(m.q) })), script: name(script), ground: look.ground?.(L) ?? look.field, warnings, cueLog, L };
}
