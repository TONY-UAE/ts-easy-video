// Shared layout helpers. Everything a scene draws is sized here, in real pixels of the chosen shape.

export const SHAPES = {
  "16:9": { w: 1920, h: 1080, box: [120, 96, 1680, 888], min: 36, line: 18, big: 250, head: 124, body: 52, gap: 44 },
  "9:16": { w: 1080, h: 1920, box: [126, 312, 748, 928], low: 644, min: 40, line: 18, big: 200, head: 104, body: 48, gap: 36 },
  "1:1": { w: 1080, h: 1080, box: [84, 84, 912, 912], min: 38, line: 16, big: 190, head: 92, body: 44, gap: 32 },
  "4:5": { w: 1080, h: 1350, box: [84, 90, 912, 1170], min: 38, line: 16, big: 200, head: 104, body: 46, gap: 36 },
};

// Room the captions need at the bottom of the content box.
export const CAPTION = { "16:9": 130, "9:16": 160, "1:1": 136, "4:5": 140 };

/** The area a scene may use. `low` is the usable text width in the lower part of 9:16, beside the app buttons. */
export function layout(shape, captions = false) {
  const s = SHAPES[shape];
  if (!s) throw new Error(`Unknown shape "${shape}". Use one of: ${Object.keys(SHAPES).join(", ")}`);
  const [x, y, W, H0] = s.box;
  const H = H0 - (captions ? CAPTION[shape] : 0);
  return { ...s, shape, x, y, W, H, r: x + W, b: y + H, low: s.low ?? W, wide: shape === "16:9", tall: s.h > s.w, square: s.h === s.w, phone: shape === "9:16", captions,
    cap: captions ? { x, y: y + H + 14, w: s.low ?? W, h: CAPTION[shape] - 14 } : null };
}

export const esc = (s) => String(s ?? "").replace(/[&<>"~]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "~": "&#126;" })[c]);
export const plain = (s) => String(s ?? "").replace(/\*/g, "");
const NB = "\u00a0";

/** `*word*` marks the words to stress. Stressed words stay together on one line. */
export function rich(s, wrap = (t) => `<b class="~em">${t}</b>`) {
  return String(s ?? "").split(/(\*[^*]+\*)/).map((p) => /^\*[^*]+\*$/.test(p) ? wrap(esc(p.slice(1, -1)).replace(/ /g, NB)) : esc(p)).join("");
}
/** Stress the last word when the writer marked nothing. */
export const stress = (s) => /\*[^*]+\*/.test(s) ? s : String(s).replace(/(\S+?)([.!?]*)$/, "*$1*$2");

// ---------- text fitting ----------
function widthOf(face, word) {
  const t = face.widths; let n = 0;
  for (const c of word) n += t[c] ?? (c.charCodeAt(0) > 0x2e7f ? 1000 : 620);
  return n / 1000 + face.tracking * word.length;
}
export const textWidth = (face, text, size) => (widthOf(face, text) + (face.wordSpace ?? 0) * (text.split(/[ \u00a0]/).length - 1)) * size;
export function lineCount(face, text, size, w, slack = face.safety ?? 1.02) {
  const tokens = rich(text, (t) => t).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#126;/g, "~").split(/ +/).filter(Boolean);
  const sp = (widthOf(face, " ") + (face.wordSpace ?? 0)) * slack; let lines = 1, x = 0;
  for (const t of tokens) {
    const tw = (widthOf(face, t) + (face.wordSpace ?? 0) * (t.split(NB).length - 1)) * size * slack;
    if (tw > w) return Infinity;
    if (x && x + sp * size + tw > w) { lines++; x = tw; } else x += (x ? sp * size : 0) + tw;
  }
  return lines;
}
/** Largest size, between min and max, at which the text fits the box. */
export function fit(face, text, w, h, { max, min, lines = 99, leading = face.leading }) {
  for (let s = max; s > min; s -= 2) {
    const n = lineCount(face, text, s, w);
    // A size where the text only just wraps could wrap differently when drawn, so skip it.
    if (n !== lineCount(face, text, s, w, 0.965)) continue;
    if (n <= lines && n * s * leading <= h) return { size: s, lines: n, height: Math.ceil(n * s * leading), ok: true };
  }
  const n = lineCount(face, text, min, w);
  return { size: min, lines: n, height: Math.ceil((isFinite(n) ? n : 1) * min * leading), ok: n <= lines && n * min * leading <= h + 1 };
}

/**
 * A text block placed in a box and fitted to it.
 * name: class name; face: T.display or T.text; va: top | center | bottom
 */
export function block(ctx, name, face, text, x, y, w, h, o = {}) {
  if (!text) return { html: "", css: "", size: 0, height: 0, top: y, bottom: y };
  const min = Math.min(o.min ?? ctx.L.min, o.max ?? 999), leading = o.leading ?? face.leading;
  const f = fit(face, text, w, h, { max: o.max, min, lines: o.lines, leading });
  if (!f.ok) ctx.warn(`"${plain(text)}" is too long for ${o.label ?? name}`);
  const top = o.va === "center" ? y + (h - f.height) / 2 : o.va === "bottom" ? y + h - f.height : y;
  return { ...f, top, bottom: top + f.height, x, w,
    css: `.~${name}{position:absolute;left:${px(x)};top:${px(top)};width:${px(w)};text-align:${o.align ?? "left"};color:${o.color ?? "var(--ink)"};${type(face, f.size, leading)}text-wrap:balance}`,
    html: `<div class="~${name}">${o.raw ?? rich(text, o.wrap)}</div>` };
}
export const px = (n) => `${Math.round(n * 10) / 10}px`;
export const type = (face, size, leading = face.leading) => `font-family:"${face.family}",sans-serif;font-weight:${face.weight};font-size:${px(size)};line-height:${leading};letter-spacing:${face.tracking}em;${face.wordSpace ? `word-spacing:${face.wordSpace}em;` : ""}`;

// ---------- the line that runs through every scene ----------
export const line = (d, name, { color = "var(--line)", width, cap = "round" } = {}) =>
  `<path class="~${name}" data-layout-allow-overflow d="${d}" pathLength="1" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
export const art = (L, inner, name = "art") => `<svg class="~${name}" style="position:absolute;left:0;top:0" width="${L.w}" height="${L.h}" viewBox="0 0 ${L.w} ${L.h}">${inner}</svg>`;

/** Runs across the frame and dips into one loop. */
export const loopLine = (x0, y, lx, r, x1) =>
  `M${x0} ${y}C${lx - 2.2 * r} ${y} ${lx + 1.7 * r} ${y - 0.1 * r} ${lx + r} ${y + 1.2 * r}C${lx + 0.55 * r} ${y + 2.15 * r} ${lx - 0.95 * r} ${y + 2.05 * r} ${lx - 0.85 * r} ${y + 1.05 * r}C${lx - 0.72 * r} ${y - 0.1 * r} ${lx + 2.4 * r} ${y} ${x1} ${y}`;

/** A picture: inline SVG text, or an image path. */
export function picture(ctx, src, name, x, y, w, h, fitMode = "contain", ground = null) {
  if (!src) return { html: "", css: "" };
  const css = `.~${name}{position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)}${ground ? ";" + fieldVars(ground) : ""}}`; // a drawing uses the colours of the ground it sits on
  if (src.svg) return { css, html: `<div class="~${name}">${src.svg.replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>|<!--[\s\S]*?-->/gi, "").replace(/\bid="([^"]+)"/g, 'id="~$1"').replace(/url\(#([^)]+)\)/g, "url(#~$1)").replace(/href="#/g, 'href="#~').replace(/<svg\b([^>]*)>/, (_, a) => `<svg${a.replace(/\s(width|height|preserveAspectRatio)="[^"]*"/g, "")} width="100%" height="100%" preserveAspectRatio="${fitMode === "cover" ? "xMidYMid slice" : "xMidYMid meet"}">`)}</div>` };
  return { css: css + `.~${name} img{width:100%;height:100%;object-fit:${fitMode};display:block}`, html: `<div class="~${name}"><img src="${esc(src.url)}" alt=""></div>` };
}

export const fieldVars = (f) => Object.entries(f).map(([k, v]) => `--${k}:${v}`).join(";");
/** A colour area that uses another field's colours for everything inside it. */
export const area = (name, f, x, y, w, h, extra = "") => `.~${name}{position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};background:${f.bg};${extra}}`;
