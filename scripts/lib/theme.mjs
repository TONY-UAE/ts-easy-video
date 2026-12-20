// Colours and type: the two built-in themes, and a brand's own colours and fonts laid over them.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const rgb = (h) => { const m = String(h).trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i); if (!m) throw new Error(`"${h}" is not a colour. Write it like #1A2B3C.`); const s = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]; return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)); };
const hex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const best = (bg, ...c) => c.map((x) => [contrast(bg, x), x]).sort((a, b) => b[0] - a[0])[0][1];
/** Nudges a colour toward black or white until it can be seen on the background. */
export function visible(c, bg, min = 3.2) { const to = lum(bg) > 0.18 ? "#000000" : "#FFFFFF"; let x = hex(rgb(c)); for (let i = 1; contrast(x, bg) < min && i <= 20; i++) x = mix(c, to, i / 20); return x; }

/** Brand colours: background, text, accent (the line) and highlight (the bright ground). */
export function brandFields({ background, text, accent, highlight }) {
  background = hex(rgb(background)); text = hex(rgb(text)); accent = hex(rgb(accent)); highlight = highlight ? hex(rgb(highlight)) : mix(accent, background, 0.55);
  if (contrast(background, text) < 4.5) throw new Error(`Brand text ${text} is hard to read on ${background}. Pick colours that differ more.`);
  const light = lum(background) > lum(text), card = light ? mix(background, "#FFFFFF", 0.75) : mix(background, "#FFFFFF", 0.08);
  const onPop = best(highlight, text, background, "#101010", "#FFFFFF"), onHot = best(accent, "#FFFFFF", text, background, "#101010");
  return {
    base: { bg: background, ink: text, line: visible(accent, background), soft: mix(background, text, 0.16), card },
    deep: { bg: text, ink: background, line: visible(highlight, text), soft: mix(text, background, 0.18), card: mix(text, background, 0.09) },
    pop: { bg: highlight, ink: onPop, line: visible(accent, highlight), soft: mix(highlight, "#FFFFFF", 0.4), card: lum(onPop) < 0.3 ? mix(highlight, "#FFFFFF", 0.85) : mix(highlight, "#000000", 0.55) },
    hot: { bg: accent, ink: onHot, line: visible(highlight, accent, 2), soft: mix(accent, "#FFFFFF", 0.2), card: mix(accent, "#000000", 0.18) },
  };
}

/** Letter widths from a .ttf or .otf file, in thousandths of the type size. */
export function fontWidths(file) {
  const b = fs.readFileSync(file), tag = b.toString("latin1", 0, 4);
  if (!["\0\x01\0\0", "OTTO", "true"].includes(tag)) return null;
  const T = {}; for (let i = 0, n = b.readUInt16BE(4); i < n; i++) { const p = 12 + i * 16; T[b.toString("latin1", p, p + 4)] = b.readUInt32BE(p + 8); }
  if (!T.cmap || !T.hmtx) return null;
  const upm = b.readUInt16BE(T.head + 18), nh = b.readUInt16BE(T.hhea + 34), adv = (g) => b.readUInt16BE(T.hmtx + 4 * Math.min(g, nh - 1));
  let sub = null; for (let i = 0, n = b.readUInt16BE(T.cmap + 2); i < n; i++) { const o = T.cmap + b.readUInt32BE(T.cmap + 8 + i * 8); if (b.readUInt16BE(o) === 4) sub = o; }
  if (!sub) return null; const seg = b.readUInt16BE(sub + 6) / 2, E = sub + 14, S = E + seg * 2 + 2, Dl = S + seg * 2, R = Dl + seg * 2;
  const glyph = (c) => { for (let i = 0; i < seg; i++) { if (c > b.readUInt16BE(E + i * 2)) continue; const s = b.readUInt16BE(S + i * 2); if (c < s) return 0; const r = b.readUInt16BE(R + i * 2), d = b.readUInt16BE(Dl + i * 2); if (!r) return (c + d) & 0xffff; const g = b.readUInt16BE(R + i * 2 + r + (c - s) * 2); return g ? (g + d) & 0xffff : 0; } return 0; };
  const out = {}; for (const [x, y] of [[32, 126], [160, 591], [0x2010, 0x2030], [0x20ac, 0x20ac], [0x2190, 0x2193], [0x370, 0x52f], [0x600, 0x6ff]]) for (let c = x; c <= y; c++) { const g = glyph(c); if (g) out[String.fromCharCode(c)] = Math.round(adv(g) / upm * 1000); }
  return out;
}

export function loadTheme(name = "daylight", brand = {}, dir = ".") {
  const f = path.join(ROOT, "themes", `${name}.json`);
  if (!/^[\w-]+$/.test(name) || !fs.existsSync(f)) throw new Error(`Unknown theme "${name}". Use daylight or evening.`);
  const t = JSON.parse(fs.readFileSync(f, "utf8")), W = JSON.parse(fs.readFileSync(path.join(ROOT, "themes/widths.json"), "utf8"));
  for (const k of ["display", "text"]) { t[k].widths = W[`${t[k].family} ${t[k].weight}`]; t[k].src = path.join(ROOT, "themes", t[k].file); t[k].licence = t[k].src.replace(/\.ttf$/, "-OFL.txt"); }
  if (brand.colors) t.fields = brandFields(brand.colors);
  for (const k of ["display", "text"]) { const b = brand.fonts?.[k]; if (!b) continue;
    const src = path.resolve(dir, b.file); if (!fs.existsSync(src)) throw new Error(`Brand font not found: ${b.file}`);
    const w = fontWidths(src); t[k] = { family: String(b.family ?? "Brand " + k).replace(/["\\<>]/g, ""), weight: Number(b.weight ?? t[k].weight), tracking: Number(b.tracking ?? 0), leading: Number(b.leading ?? (k === "display" ? 1.05 : 1.25)), src, widths: w ?? t[k].widths, safety: w ? 1.07 : 1.16 }; }
  const dark = lum(t.fields.base.bg) < lum(t.fields.deep.bg) ? t.fields.base : t.fields.deep;
  t.caption = { bg: mix(dark.bg, "#000000", 0.45), ink: "#FFFFFF", now: visible(dark.line, mix(dark.bg, "#000000", 0.45), 4.5) };
  return t;
}
