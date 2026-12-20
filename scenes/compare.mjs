import { block, art, line, picture, area, px, type, rich } from "./lib.mjs";

// Before and after. Fields: before{label,text,picture}, after{label,text,picture}
const tag = (ctx, name, text, x, y, f, size) => ({ css: `.~${name}{position:absolute;left:${px(x)};top:${px(y)};color:${f.line};${type(ctx.T.text, size, 1.1)}white-space:nowrap}`, html: `<div class="~${name}">${text}</div>` });
export const looks = {
  // Two colour halves, divided by the line.
  a: { field: "base", draw(c, ctx) {
    const { L, T, fields } = ctx, A = fields.base, B = fields.deep, ls = L.body + 4;
    const half = (k, f, x, y, w, h) => { const s = c[k], pw = L.wide ? w : w * 0.4;
      const t = tag(ctx, k + "l", s.label ?? (k === "before" ? "Before" : "After"), x, y, f, ls);
      const ty = y + ls * 1.5;
      let tw = w, th = h - ls * 1.5, im = { css: "", html: "" };
      if (s.picture && L.wide) { th = h * 0.3; im = picture(ctx, s.picture, k + "p", x, ty + th + 30, w, h - ls * 1.5 - th - 30, "contain", f); }
      else if (s.picture) { tw = w - pw - 30; im = picture(ctx, s.picture, k + "p", x + w - pw, y, pw, h, "contain", f); }
      const bare = !c.before.picture && !c.after.picture;
      const b = block(ctx, k + "t", T.display, s.text, x, bare && L.wide ? ty + 30 : ty, tw, bare && L.wide ? th - 30 : th, { max: bare ? (L.wide ? 150 : L.head * 1.15) : L.wide ? 92 : L.head * 0.84, color: f.ink, leading: 1.03 });
      return { css: t.css + b.css + im.css, html: `<div class="~${k}">${t.html}${b.html}${im.html}</div>` }; };
    let one, two, css, d; const { M } = ctx, at = ctx.cues([c.after.text], { offset: 1, min: 1 })[0];
    M.rise("~before", 0.1); if (c.before.picture?.svg) M.parts("~beforep", 0.35);
    M.push("~panel", 0.25, L.wide ? L.w / 2 + 20 : 0, L.wide ? 0 : L.h * 0.7, 0.7); M.draw("~line", 0.3, 0.8); M.fade("~afterl", 0.75); M.rise("~aftert", at); if (c.after.picture) { if (c.after.picture.svg) M.parts("~afterp", at + 0.15); else M.rise("~afterp", at + 0.15); }
    if (L.wide) { const m = L.w / 2, w = m - L.x - 80;
      one = half("before", A, L.x, L.y + 10, w, L.H - 10); two = half("after", B, m + 80, L.y + 10, w, L.H - 10);
      css = area("panel", B, m, 0, m, L.h); d = `M${m} -40V${L.h + 40}`;
    } else { const m = L.phone ? L.y + L.H * 0.5 : (L.b + L.y) / 2, g = L.phone ? 34 : 56;
      one = half("before", A, L.x, L.y, L.W, m - g - L.y); two = half("after", B, L.x, m + g + 6, L.phone ? L.low + 40 : L.W, L.b - m - g - 6);
      css = area("panel", B, 0, m, L.w, L.h - m); d = `M-40 ${m}H${L.w + 40}`; }
    return { css: css + one.css + two.css, html: `<div class="~panel"></div>` + one.html + two.html + art(L, line(d, "line", { width: L.line + 2, cap: "butt" })) };
  } },
  // The old way is struck out, and the line carries on to the new way.
  b: { field: "base", draw(c, ctx) {
    const { L, T, fields } = ctx, P = fields.pop, ls = L.body, pad = L.wide ? 56 : 44;
    const bh = L.wide ? L.H : 0, pt = pad * 0.8, lab = ls * 1.4;
    // The old card is only as tall as its words.
    const old = (x, w, h, max) => { const t = block(ctx, "beforet", T.display, c.before.text, x + pad, 0, w - pad * 2, h - pt - lab - pad, { max, leading: 1.06, color: "var(--ink)", raw: `<span class="~strike">${rich(c.before.text, (t) => t)}</span>` }); return { t, h: pt + lab + t.height + pad }; };
    const now = (x, y, w, h, tw, max) => { const s = c.after, ty = y + pt + lab, vis = L.b - ty, ih = s.picture ? vis * (L.wide ? 0.56 : 0.5) : 0;
      const t = block(ctx, "aftert", T.display, s.text, x + pad, ty, tw, vis - ih - pad * 0.7, { max, leading: 1.04, color: P.ink });
      const im = ih ? picture(ctx, s.picture, "afterp", x + pad, t.bottom + 24, w - pad * 2, L.b - t.bottom - 24 - pad * 0.6, "contain", P) : { css: "", html: "" };
      if (!s.picture && !(L.phone && !L.wide)) { const hh = pt + lab + t.height + pad, top = L.wide ? y + (h - hh) / 2 : y; t.css = t.css.replace(/top:[^;]+/, `top:${px(top + pt + lab)}`); y = top; h = hh; }
      const g = tag(ctx, "afterl", s.label ?? "After", x + pad, y + pt, P, ls);
      return { css: `.~afterc{position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};border-radius:${L.wide ? 44 : 36}px;background:${P.bg}}` + g.css + t.css + im.css, html: `<div class="~after"><div class="~afterc" data-layout-allow-overflow></div>${g.html}${t.html}${im.html}</div>` }; };
    const oldCard = (o, x, y, w) => { const g = tag(ctx, "beforel", c.before.label ?? "Before", x + pad, y + pt, { line: "var(--ink)" }, ls);
      return { css: `.~beforec{position:absolute;left:${px(x)};top:${px(y)};width:${px(w)};height:${px(o.h)};border-radius:${L.wide ? 44 : 36}px;background:var(--soft)}` + g.css + o.t.css.replace(/top:[^;]+/, `top:${px(y + pt + lab)}`) + `.~strike{background:linear-gradient(var(--line),var(--line)) 0 56%/100% ${L.wide ? 10 : 9}px no-repeat}`, html: `<div class="~before"><div class="~beforec"></div>${g.html}${o.t.html}</div>` }; };
    let one, two, d, hd; const { M } = ctx, at = ctx.cues([c.after.text], { offset: 1, min: 1.5 })[0], sw = L.wide ? 10 : 9;
    M.rise("~before", 0.1); M.add("~strike", { backgroundSize: `0% ${sw}px` }, { backgroundSize: `100% ${sw}px` }, at - 0.95, 0.5, "io");
    M.draw("~line", at - 0.45, 0.4); M.draw("~head", at - 0.1, 0.2); M.rise("~after", at, L.phone ? 500 : 160, 0.6); if (c.after.picture?.svg) M.parts("~afterp", at + 0.25);
    if (L.wide) { const w = 640, o = old(L.x, w, L.H * 0.7, 88), y = L.y + (bh - o.h) / 2, bx = L.x + 830, my = y + o.h / 2, sx = L.x + w + 26, ex = bx - 26;
      one = oldCard(o, L.x, y, w); two = now(bx, L.y, L.r - bx, bh, L.r - bx - pad * 2, c.after.picture ? 130 : 150);
      d = `M${sx} ${my - 10}C${sx + 40} ${my - 74} ${ex - 50} ${my - 60} ${ex} ${my + 16}`; hd = `M${ex - 58} ${my}L${ex} ${my + 16}L${ex + 4} ${my - 46}`;
    } else { const w = L.W * 0.8, o = old(L.x, w, L.H * 0.36, L.head * 0.74), y2 = L.y + o.h + L.gap * 2.4, x = L.x + L.W * 0.84, sx = L.x + w + 22, y0 = L.y + o.h * 0.5, ey = y2 - 24;
      one = oldCard(o, L.x, L.y, w); two = now(L.x, y2, L.W, L.phone ? L.h - y2 + 60 : L.b - y2, Math.min(L.W - pad * 2, L.phone ? L.low - pad : 9999), L.head);
      d = `M${sx} ${y0}C${x + 90} ${y0} ${x + 60} ${ey - 70} ${x} ${ey}`; hd = `M${x + 2} ${ey - 56}L${x} ${ey}L${x + 56} ${ey - 10}`; }
    return { css: one.css + two.css, html: one.html + two.html + art(L, line(d, "line", { width: L.line - 2 }) + line(hd, "head", { width: L.line - 2 })) };
  } },
};
