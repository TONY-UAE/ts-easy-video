import { block, art, line, px, type, esc, picture } from "./lib.mjs";

// Phone or website. Fields: title, text (optional), and either
//   picture  a screenshot, or
//   app      { name, heading, rows[{text,note}], button, address }, drawn for you
// tap: which row to ring (0 is the first), or "button"
const ring = (x, y, w, h, o) => { const a = w / 2 + o * 1.6, b = h / 2 + o, cx = x + w / 2, cy = y + h / 2;
  return `M${cx + a * 0.55} ${cy - b * 0.93}C${cx - a * 0.35} ${cy - b * 1.25} ${cx - a * 1.02} ${cy - b * 0.8} ${cx - a} ${cy + b * 0.05}C${cx - a * 0.98} ${cy + b * 1.05} ${cx - a * 0.2} ${cy + b * 1.08} ${cx + a * 0.3} ${cy + b * 1.02}C${cx + a * 0.95} ${cy + b * 0.92} ${cx + a * 1.04} ${cy + b * 0.4} ${cx + a} ${cy - b * 0.1}C${cx + a * 0.95} ${cy - b * 0.85} ${cx + a * 0.3} ${cy - b * 1.12} ${cx - a * 0.2} ${cy - b * 1.0}`; };

/** Draws a simple app page inside the box; returns the box of the thing to tap. */
function app(ctx, a, tap, x, y, w, h, { pad, size, f }) {
  const { T } = ctx; let css = "", html = "", spot = null, cy = y;
  const add = (name, face, text, o) => { const b = block(ctx, name, face, text, x + pad, cy, o.w ?? w - pad * 2, 400, { color: f.ink, min: Math.min(size, ctx.L.min) * 0.9, ...o }); css += b.css; html += b.html; return b; };
  if (a.heading) { const b = add("ah", T.display, a.heading, { max: size * 1.55, lines: 2 }); cy = b.bottom + size * 0.8; }
  const room = (bottom, what) => { if (bottom <= ctx.L.b + 8) return true; if (tap === what) ctx.warn(`the tapped item does not fit on the screen; use fewer rows`); return false; };
  (a.rows ?? []).forEach((r, i) => { const rh = size * (r.note ? 3.1 : 2.4); if (!room(cy + rh, i)) { cy += 9999; return; }
    css += `.~r${i}{position:absolute;left:${px(x + pad)};top:${px(cy)};width:${px(w - pad * 2)};height:${px(rh)};background:${f.soft};border-radius:${px(size * 0.5)}}`; html += `<div class="~r${i}"></div>`;
    const keep = cy; cy += r.note ? size * 0.42 : size * 0.58; const inner = { w: w - pad * 2 - size * 1.4, lines: 1 };
    const b = block(ctx, "rt" + i, T.text, r.text, x + pad + size * 0.7, cy, inner.w, size * 1.4, { max: size, min: size * 0.8, lines: 1, color: f.ink, leading: 1.15, label: "a screen row" }); css += b.css; html += b.html;
    if (r.note) { const m = block(ctx, "rn" + i, T.text, r.note, x + pad + size * 0.7, b.bottom + 2, inner.w, size * 1.2, { max: size * 0.82, min: size * 0.7, lines: 1, color: f.ink, leading: 1.15, label: "a screen row" }); css += m.css + `.~rn${i}{opacity:.78}`; html += m.html; }
    cy = keep + rh; if (tap === i) spot = [x + pad, keep, w - pad * 2, rh]; cy += size * 0.42; });
  if (a.button && room(cy + size * 2.5, "button")) { cy += size * 0.3; const bh = size * 2.2; css += `.~bt{position:absolute;left:${px(x + pad)};top:${px(cy)};width:${px(w - pad * 2)};height:${px(bh)};border-radius:${px(bh / 2)};background:${f.ink};color:${f.card};display:flex;align-items:center;justify-content:center;${type(T.display, size * 1.06, 1)}}`; html += `<div class="~bt">${esc(a.button)}</div>`; if (tap === "button") spot = [x + pad, cy, w - pad * 2, bh]; }
  return { css, html, spot };
}

const moves = (ctx, c) => { const { M, L } = ctx; M.rise("~h", 0.1); M.rise("~p", 0.35); M.push("~dev", 0.1, 0, L.h * 0.75, 0.8);
  const t = c.tap === "button" ? c.app?.button : c.app?.rows?.[c.tap]?.text; if (t) M.draw("~line", ctx.cues([t], { min: 1 })[0], 0.8); };

export const looks = {
  // A phone that runs off the bottom of the frame.
  a: { field: "pop", draw(c, ctx) {
    moves(ctx, c); const { L, T, fields } = ctx, f = { ...fields.base, bg: fields.base.card };
    let x, y, w, h;
    if (L.wide) { w = 600; x = L.r - w - 90; y = L.y; }
    else { h = block(ctx, "h", T.display, c.title, L.x, L.y, L.W, L.H * (L.square ? 0.2 : 0.24), { max: L.head * 0.9, lines: 2 });
      w = L.phone ? 640 : 680; x = L.phone ? L.x : (L.w - w) / 2; y = h.bottom + L.gap * 1.2; }
    let p = { css: "", html: "" };
    if (L.wide) { const tw = x - L.x - 130; h = block(ctx, "h", T.display, c.title, L.x, L.y, tw, L.H * 0.62, { max: L.head }); p = block(ctx, "p", T.text, c.text, L.x, 0, tw, L.H * 0.3, { max: L.body });
      const tot = h.height + (c.text ? 34 + p.height : 0), y0 = L.y + (L.H - tot) / 2; h.css = h.css.replace(/top:[^;]+/, `top:${px(y0)}`); p.css = p.css.replace(/top:[^;]+/, `top:${px(y0 + h.height + 34)}`); }
    const bz = 18, R = 74, hgt = L.h - y + 60, size = L.wide ? 38 : L.phone ? 46 : 42, A = c.app;
    const css = `.~ph{position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(hgt)};background:${fields.deep.card};border-radius:${R}px ${R}px 0 0}.~sc{position:absolute;left:${px(x + bz)};top:${px(y + bz)};width:${px(w - bz * 2)};height:${px(hgt)};background:${f.bg};border-radius:${R - bz}px ${R - bz}px 0 0;overflow:hidden}.~cam{position:absolute;left:${px(x + w / 2 - 62)};top:${px(y + bz + 18)};width:124px;height:30px;border-radius:15px;background:${fields.deep.card}}`;
    let inn, html = `<div class="~ph" data-layout-allow-overflow></div><div class="~sc" data-layout-allow-overflow></div>`;
    if (c.picture) { inn = picture(ctx, c.picture, "shot", x + bz, y + bz, w - bz * 2, hgt - bz, "cover"); inn.css += `.~shot{overflow:hidden;border-radius:${R - bz}px ${R - bz}px 0 0}.~shot img{object-position:top}`; html += inn.html; }
    else { inn = app(ctx, A, c.tap, x + bz, y + bz + 78, w - bz * 2, 0, { pad: 36, size, f }); html += `<div class="~cam"></div>` + inn.html; }
    const g = inn.spot ? art(L, line(ring(...inn.spot, 16), "line", { width: L.line - 4, color: f.line })) : "";
    return { css: css + h.css + p.css + inn.css, html: `<div class="~words">${h.html}${p.html}</div><div class="~dev">${html}</div>` + g };
  } },
  // A web page, cropped in close so it can be read.
  b: { field: "deep", draw(c, ctx) {
    moves(ctx, c); const { L, T, fields } = ctx, f = { ...fields.base, bg: fields.base.card };
    const h = block(ctx, "h", T.display, c.title, L.x, L.y, L.W, L.H * (L.wide ? 0.16 : 0.22), { max: L.head * 0.9, lines: L.wide ? 1 : 2 });
    const x = L.x, y = h.bottom + L.gap * 1.15, w = L.wide ? L.W : L.w - L.x + 60, bar = L.wide ? 92 : 88, hgt = L.h - y + 50, A = c.app ?? {}, usable = L.wide ? w : (L.phone ? L.low : L.W);
    const css = `.~win{position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(hgt)};background:${f.bg};border-radius:34px 34px 0 0;overflow:hidden}.~bar{position:absolute;left:0;top:0;width:100%;height:${bar}px;background:${f.soft}}.~dot{position:absolute;top:${bar / 2 - 11}px;width:22px;height:22px;border-radius:50%;background:${f.ink};opacity:.35}.~ad{position:absolute;left:150px;top:16px;height:${bar - 32}px;width:${px(Math.min(760, usable - 180))};border-radius:${bar / 2}px;background:${f.bg};color:${f.ink};display:flex;align-items:center;padding:0 32px;white-space:nowrap;overflow:hidden;${type(T.text, 36, 1)}}`;
    let html = `<div class="~win" data-layout-allow-overflow><div class="~bar"></div>${[0, 1, 2].map((i) => `<div class="~dot" style="left:${36 + i * 34}px"></div>`).join("")}<div class="~ad">${esc(c.address ?? A.address ?? "")}</div></div>`, inn, extra = "";
    if (c.picture) { inn = picture(ctx, c.picture, "shot", x, y + bar, w, hgt - bar, "cover"); inn.css += `.~shot{overflow:hidden}.~shot img{object-position:top left}`; html += inn.html; }
    else if (L.wide) { // page text on the left, the list on the right
      const l = block(ctx, "ah", T.display, A.heading, x + 64, y + bar + 56, w * 0.4, 330, { max: 88, color: f.ink }), b = A.button ? { css: `.~bt{position:absolute;left:${px(x + 64)};top:${px(l.bottom + 44)};height:96px;padding:0 52px;border-radius:48px;background:${f.ink};color:${f.card};display:flex;align-items:center;${type(T.display, 44, 1)}}`, html: `<div class="~bt">${esc(A.button)}</div>` } : { css: "", html: "" };
      inn = app(ctx, { rows: A.rows }, c.tap, x + w * 0.5, y + bar + 56, w * 0.5 - 24, 0, { pad: 40, size: 42, f }); extra = l.css + b.css; html += l.html + b.html + inn.html;
      if (c.tap === "button" && A.button) { const bw = [...A.button].length * 24 + 104; inn.spot = [x + 64, l.bottom + 44, bw, 96]; }
    } else { inn = app(ctx, A, c.tap, x, y + bar + 44, usable + 0, 0, { pad: 40, size: L.phone ? 46 : 42, f }); html += inn.html; }
    const g = inn.spot ? art(L, line(ring(...inn.spot, 18), "line", { width: L.line - 4, color: f.line })) : "";
    return { css: css + h.css + inn.css + extra, html: `<div class="~words">${h.html}</div><div class="~dev">${html}</div>` + g };
  } },
};
