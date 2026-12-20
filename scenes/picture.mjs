import { block, art, line, picture, area } from "./lib.mjs";

// SVG pictures arrive one top-level group at a time; photos slide in whole. Both keep a slow drift.
const pictureMoves = ({ M, dur }, c, at) => { if (c.picture.svg) M.parts("~pic", at); else M.rise("~pic", at, 70, 0.7); M.drift("~pic", dur); };

// Title and picture. Fields: title, text (optional), picture
export const looks = {
  // Words on the plain ground; the line leads from the words into a full-height colour panel.
  a: { field: "base", ground: (L) => (L.wide ? "base" : "pop"), draw(c, ctx) {
    const { L, T, fields } = ctx, P = fields.pop;
    if (L.wide) {
      const px0 = 980, tw = px0 - L.x - 90;
      const h = block(ctx, "h", T.display, c.title, L.x, L.y, tw, L.H * 0.6, { max: L.head, va: "center" });
      const p = block(ctx, "p", T.text, c.text, L.x, 0, tw, L.H * 0.28, { max: L.body });
      const total = h.height + 92 + p.height, y = L.y + (L.H - total) / 2, ly = y + h.height + 44;
      const im = picture(ctx, c.picture, "pic", px0 + 70, L.y, L.w - px0 - 140, L.H, "contain", P);
      const { M } = ctx; M.push("~panel", 0, L.w - px0, 0, 0.7); M.rise("~h", 0.15); M.draw("~line", 0.45, 0.8); M.rise("~p", ctx.cues([c.text ?? ""], { min: 0.6 })[0]); pictureMoves(ctx, c, 0.4);
      const at = (b, yy) => b.css.replace(/top:[^;]+/, `top:${yy}px`);
      return { css: area("panel", P, px0, 0, L.w - px0, L.h) + at(h, y) + (c.text ? at(p, y + h.height + 92) : "") + im.css,
        html: `<div class="~panel"></div>` + art(L, line(`M${L.x + 9} ${ly}H${px0 + 64}`, "line", { width: L.line })) + `<div class="~words">${h.html}${p.html}</div>` + im.html };
    }
    const h = block(ctx, "h", T.display, c.title, L.x, L.y, L.W, L.H * (L.square ? 0.24 : 0.28), { max: L.head, lines: 3 });
    const p = block(ctx, "p", T.text, c.text, L.x, h.bottom + 18, L.W, L.H * 0.14, { max: L.body, lines: 2 });
    const top = (c.text ? p.bottom : h.bottom) + L.gap * 1.3;
    const im = picture(ctx, c.picture, "pic", 60, top + 34, L.w - 120, L.b - top - 34, "contain", P);
    const { M } = ctx; M.push("~panel", 0, 0, L.h - top, 0.7); M.rise("~h", 0.15); M.rise("~p", ctx.cues([c.text ?? ""], { min: 0.5 })[0]); pictureMoves(ctx, c, 0.35);
    return { css: area("panel", P, 0, top, L.w, L.h - top) + h.css + p.css + im.css, html: `<div class="~panel"></div><div class="~words">${h.html}${p.html}</div>` + im.html };
  } },
  // The picture bursts out of a disc that runs off the edge; the words answer it.
  b: { field: "deep", draw(c, ctx) {
    const { L, T, fields } = ctx;
    let cx, cy, r, pic, tx, ty, tw, th;
    if (L.wide) { cx = 430; cy = 520; r = 590; pic = [120, L.y + 20, 800, L.H - 40]; tx = 1110; ty = L.y; tw = L.r - 1110; th = L.H; }
    else { const top = L.phone ? L.y : 40, ph = (L.b - top) * (L.phone ? 0.5 : L.square ? 0.54 : 0.58);
      cx = L.w / 2; r = L.phone ? 560 : 470; cy = top + ph * 0.94 - r; pic = [L.phone ? 120 : 130, top, L.w - (L.phone ? 240 : 260), ph]; tx = L.x; ty = top + ph + L.gap * 1.5; tw = L.phone ? L.low + 20 : L.W; th = L.b - ty; }
    const im = picture(ctx, c.picture, "pic", ...pic, "contain", fields.base);
    const mk = (y0) => { const h = block(ctx, "h", T.display, c.title, tx, y0, tw, th * (c.text ? 0.66 : 1), { max: L.head, va: "top" });
      const p = block(ctx, "p", T.text, c.text, tx, h.bottom + L.gap * 0.7, tw, th * 0.32, { max: L.body }); return [h, p, (c.text ? p.bottom : h.bottom) - y0]; };
    let [h, p, used] = mk(ty); if (L.wide) [h, p] = mk(ty + (th - used) / 2);
    const R = r + L.line * 2.4, { M } = ctx; M.pop("~disc", 0, 0.7, 0.75); M.draw("~line", 0.25, 1.1); M.rise("~h", 0.3); M.rise("~p", ctx.cues([c.text ?? ""], { min: 0.7 })[0]); pictureMoves(ctx, c, 0.3);
    return { css: `.~disc{position:absolute;left:${cx - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:${fields.base.bg}}` + h.css + p.css + im.css,
      html: `<div class="~disc" data-layout-allow-overflow></div>` + art(L, line(L.wide ? `M${cx + R * 0.17} ${cy - R * 0.985}A${R} ${R} 0 0 1 ${cx + R * 0.17} ${cy + R * 0.985}` : `M${cx - R * 0.985} ${cy + R * 0.17}A${R} ${R} 0 0 0 ${cx + R * 0.985} ${cy + R * 0.17}`, "line", { width: L.line })) + im.html + `<div class="~words">${h.html}${p.html}</div>` };
  } },
};
