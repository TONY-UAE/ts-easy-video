import { block, art, line, loopLine, stress, textWidth } from "./lib.mjs";

// In 9:16 the line swings out of the frame and comes back through the space under the captions.
const turnBack = (L, ly) => `C${L.w + 420} ${ly} ${L.w + 300} 1440 ${L.w * 0.72} 1430C${L.w * 0.3} 1420 ${L.w * 0.2} 1660 ${L.w * 0.42} 1690C${L.w * 0.66} 1720 ${L.w * 0.6} 1470 ${L.w * 0.3} 1560C${L.w * 0.1} 1620 60 1760 -60 1780`;

// Hook: one bold line. Fields: text, sub (optional)
export const looks = {
  // The headline sits on a line that crosses the whole frame and loops once.
  a: { field: "deep", draw(c, ctx) {
    const { L, T } = ctx, r = L.wide ? 92 : 74;
    const ly = L.b - 2.15 * r - L.line, lx = L.wide ? L.w * 0.72 : L.phone ? L.w * 0.5 : L.w * 0.64;
    const sub = block(ctx, "sub", T.text, c.sub, L.x, L.y, L.W, L.H * 0.2, { max: L.body + 4, lines: 2 });
    const top = c.sub ? sub.bottom + 10 : L.y;
    const h = block(ctx, "h", T.display, stress(c.text), L.x, top, L.phone ? L.low : L.W, ly - top - L.line - L.gap, { max: L.big, va: "bottom", min: L.head * 0.7 });
    const s = c.sub ? block(ctx, "sub", T.text, c.sub, L.x, h.top - sub.height - L.gap * 0.7, L.W, sub.height + 2, { max: sub.size, min: sub.size }) : sub;
    const { M } = ctx; M.rise("~sub", 0.1); M.rise("~h", 0.2, 60); M.draw("~line", 0.1, L.phone ? 2.6 : 1.7);
    return { css: h.css + s.css + `.~em{font-weight:inherit;color:var(--line)}`, html: s.html + h.html + art(L, line(loopLine(-60, ly, lx, r, L.w + 60) + (L.phone ? turnBack(L, ly) : ""), "line", { width: L.line + 4 })) };
  } },
  // Centred headline with the stressed words ringed by hand.
  b: { field: "pop", draw(c, ctx) {
    const { L, T } = ctx, w = L.W, x = L.x, H = L.phone ? 840 - L.y : L.H, pad = L.wide ? 130 : 56;
    const words = stress(c.text), em = words.match(/\*([^*]+)\*/)[1];
    const h = block(ctx, "h", T.display, words, x + pad / 2, L.y + H * (L.phone ? 0 : 0.08), w - pad, H * (L.phone ? 0.98 : c.sub ? 0.68 : 0.84), { max: L.big, va: "center", align: "center", min: L.head * 0.7, leading: 1.16,
      wrap: (t) => `<b class="~em">${t}<svg class="~ring" viewBox="0 0 RW RH" preserveAspectRatio="none">RING</svg></b>` });
    // The ring is drawn at its real size, so the line keeps its thickness.
    const W = textWidth(T.display, em, h.size) * 1.14, RH = h.size * 1.16 * 1.16, p = (a, b) => `${(a * W / 100).toFixed(1)} ${(b * RH / 100).toFixed(1)}`;
    h.html = h.html.replace("RW RH", `${W.toFixed(1)} ${RH.toFixed(1)}`).replace("RING", line(`M${p(70, 7)}C${p(38, -3)} ${p(4, 12)} ${p(3, 49)}C${p(2, 86)} ${p(32, 99)} ${p(58, 97)}C${p(87, 94)} ${p(99, 73)} ${p(97, 45)}C${p(95, 18)} ${p(70, 3)} ${p(34, 10)}`, "line", { width: L.line }));
    const { M } = ctx; M.rise("~h", 0.1, 60); M.draw("~line", ctx.cues([em], { min: 0.5 })[0], 0.8); M.rise("~sub", 0.6);
    const s = block(ctx, "sub", T.text, c.sub, x, h.bottom + L.gap * 1.6, L.phone ? L.low : w, L.H * 0.2, { max: L.body + 4, align: "center" });
    return { css: h.css + s.css + `.~em{font-weight:inherit;position:relative;display:inline-block;white-space:nowrap}.~ring{position:absolute;left:-7%;top:-6%;width:114%;height:116%;overflow:visible}`, html: h.html + s.html };
  } },
};
