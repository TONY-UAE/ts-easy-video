import { block, art, line, picture, px, type, esc, lineCount } from "./lib.mjs";

// Closing call to action. Fields: text, address (web address, handle or shop name), recap[] (look b, up to 3)
// The logo sits on a plate in the brand's own background colour, so it never vanishes into the scene.
const logo = (ctx, x, y, h) => { if (!ctx.brand?.logo) return { css: "", html: "" };
  const r = ctx.brand.logo.ratio ?? 3, p = h * 0.2, ih = h - p * 2, w = Math.min(ih * r, ctx.L.low * 0.6), im = picture(ctx, ctx.brand.logo, "lg", p * 1.4, p, w, ih);
  return { css: `.~logo{position:absolute;left:${px(x)};top:${px(y)};width:${px(w + p * 2.8)};height:${px(h)};border-radius:${px(h * 0.22)};background:${ctx.fields.base.bg}}` + im.css, html: `<div class="~logo">${im.html}</div>` }; };
export const looks = {
  // The line swings down from the words and points at the address.
  a: { field: "hot", draw(c, ctx) {
    const { L, T, fields } = ctx, lh = ctx.brand?.logo ? (L.wide ? 112 : 96) : 0, lg = logo(ctx, L.x, L.y, lh), top = L.y + (lh ? lh + L.gap : 0);
    const { M } = ctx; M.fade("~logo", 0.1); M.rise("~h", 0.1, 60); if (c.address) { const at = ctx.cues([c.address], { min: 0.8 })[0]; M.draw("~line", at - 0.5, 0.6); M.draw("~head", at + 0.05, 0.2); M.pop("~pill", at, 0.5, 0.7); }
    const ph = L.wide ? 176 : 138, tw = L.phone ? L.low : L.W, pw = L.wide ? 1180 : tw, px0 = L.wide ? L.r - pw : L.x, py = L.b - ph;
    const h = block(ctx, "h", T.display, c.text, L.x, top, L.phone ? L.low : L.W, py - top - (L.wide ? 90 : 170), { max: L.wide ? 200 : L.head * 1.4 });
    let as = L.wide ? 88 : 66; while (as > L.min && lineCount(T.display, c.address ?? "", as, pw - ph * 0.9) > 1) as -= 2;
    if (lineCount(T.display, c.address ?? "", as, pw - ph * 0.9) > 1) ctx.warn(`"${c.address}" is too long for the address`);
    const d = L.wide ? `M${L.x + 40} ${h.bottom + 50}C${L.x + 20} ${py + ph * 0.5} ${px0 - 260} ${py + ph * 0.55} ${px0 - 46} ${py + ph * 0.5}` : `M${L.x + 30} ${h.bottom + 34}C${L.x - 10} ${py - 10} ${L.x + tw * 0.5} ${h.bottom + 10} ${L.x + tw * 0.5} ${py - 34}`;
    const [ex, ey] = L.wide ? [px0 - 46, py + ph * 0.5] : [L.x + tw * 0.5, py - 34], head = L.wide ? `M${ex - 54} ${ey - 44}L${ex} ${ey}L${ex - 46} ${ey + 50}` : `M${ex - 44} ${ey - 44}L${ex} ${ey}L${ex + 44} ${ey - 46}`;
    return { css: lg.css + h.css + `.~pill{position:absolute;left:${px(px0)};top:${px(py)};width:${px(pw)};height:${ph}px;border-radius:${ph / 2}px;background:${fields.pop.card};color:${fields.pop.ink};display:flex;align-items:center;justify-content:center;white-space:nowrap;${type(T.display, as, 1)}}`,
      html: lg.html + h.html + (c.address ? `<div class="~pill">${esc(c.address)}</div>` + art(L, line(d, "line", { width: L.line }) + line(head, "head", { width: L.line })) : "") };
  } },
  // A short recap, ticked off, above the address.
  b: { field: "pop", draw(c, ctx) {
    const { L, T, fields } = ctx, D = fields.deep, recap = (c.recap ?? []).slice(0, 3), n = recap.length, lh = ctx.brand?.logo ? (L.wide ? 112 : 96) : 0, lg = logo(ctx, L.x, L.y, lh), top = L.y + (lh ? lh + L.gap : 0);
    const bandH = L.wide ? 250 : 190, py = L.b - bandH + (L.wide ? 96 : 20), cols = L.wide;
    const h = block(ctx, "h", T.display, c.text, L.x, top, cols ? L.W * 0.46 : L.W, cols ? py - top - 60 : (py - top) * (n ? 0.36 : 0.9), { max: L.head * (cols ? 1.16 : 1), va: "top" });
    const rx = cols ? L.x + L.W * 0.53 : L.x, ry = cols ? top : h.bottom + L.gap, rw = cols ? L.W * 0.47 : (L.phone ? L.low + 60 : L.W), rh = n ? Math.min(cols ? 190 : 170, (py - ry - (cols ? 60 : 30)) / n) : 0, box = Math.min(84, rh * 0.62), ink = fields.pop.ink;
    const { M } = ctx, at = ctx.cues([...recap, ...(c.address ? [c.address] : [])]); M.fade("~logo", 0.1); M.rise("~h", 0.1);
    recap.forEach((_, i) => { M.pop("~k" + i, at[i]); M.slide("~t" + i, at[i] + 0.05, 36, 0.45); M.draw("~tick" + i, at[i] + 0.2, 0.35); });
    if (c.address) { M.push("~band", at[n] - 0.1, 0, L.h * 0.4, 0.55); M.rise("~ad", at[n] + 0.1); }
    let css = "", html = "", ticks = ""; const size = n ? Math.min(...recap.map((t, i) => block(ctx, "t" + i, T.text, t, 0, 0, rw - box - 36, rh - 10, { max: cols ? 58 : L.body + 8, lines: 2, leading: 1.12, label: "a recap line" }).size)) : 0;
    recap.forEach((t, i) => { const y = ry + rh * i, b = block(ctx, "t" + i, T.text, t, rx + box + 36, y, rw - box - 36, rh, { max: size, min: size, va: "center", leading: 1.12 }); css += b.css + `.~k${i}{position:absolute;left:${px(rx)};top:${px(y + (rh - box) / 2)};width:${px(box)};height:${px(box)};border-radius:${px(box * 0.26)};background:${fields.pop.card}}`; html += `<div class="~k${i}"></div>${b.html}`;
      const a = rx + box * 0.2, q = y + rh / 2; ticks += line(`M${a} ${q + box * 0.02}L${a + box * 0.26} ${q + box * 0.28}L${a + box * 0.78} ${q - box * 0.42}`, "tick" + i, { width: L.line - 2 }); });
    const aw = L.phone ? L.low : L.W; let as = L.wide ? 120 : 84; while (as > L.min && lineCount(T.display, c.address ?? "", as, aw) > 1) as -= 2;
    const ah = L.h - py + 40;
    return { css: lg.css + h.css + css + `.~band{position:absolute;left:0;top:${px(py)};width:${L.w}px;height:${px(ah)};background:${D.bg}}.~ad{position:absolute;left:${px(L.x)};top:${px(py)};width:${px(aw)};height:${px(L.wide ? L.h - py : L.captions ? bandH - 10 : Math.min(bandH, L.h - py))};display:flex;align-items:center;color:${D.ink};white-space:nowrap;${type(T.display, as, 1)}}`,
      html: lg.html + h.html + html + (c.address ? `<div class="~band" data-layout-allow-overflow></div><div class="~ad">${esc(c.address)}</div>` : "") + art(L, ticks) };
  } },
};
