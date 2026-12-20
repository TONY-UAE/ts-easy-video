import { block, art, line, px, stress } from "./lib.mjs";

// Quote or key point. Fields: text, by (optional, who said it)
export const looks = {
  // The line draws a speech bubble round the words.
  a: { field: "base", draw(c, ctx) {
    const { L, T } = ctx, ps = L.body, pad = L.wide ? 100 : 60, tail = L.wide ? 96 : 74, lw = L.line;
    const x = L.x + lw / 2, w = (L.phone ? L.W : L.W) - lw, byH = c.by ? ps * 1.5 : 0, maxH = L.H - tail - byH - lw;
    const t = block(ctx, "q", T.display, c.text, x + pad, L.y + pad, w - pad * 2, maxH - pad * 2, { max: L.wide ? 136 : L.head, leading: T.display.leading + 0.06 });
    const bh = t.height + pad * 2, tot = bh + tail + byH, y = L.y + lw / 2 + Math.max(0, (L.H - tot - lw) / 2), r = L.wide ? 90 : 64, x2 = x + w, y2 = y + bh, tx = x + (L.wide ? 190 : 120);
    const { M } = ctx; M.draw("~line", 0.05, 1.1); M.fade("~fill", 0.3); M.rise("~q", 0.3); M.fade("~by", 1);
    const by = block(ctx, "by", T.text, c.by, tx + 6, y2 + tail * 0.62, L.phone ? L.low - 130 : w - 260, byH + 8, { max: ps, lines: 1, label: "who said it" });
    const d = `M${tx} ${y2}L${tx - 46} ${y2 + tail}L${tx - 74} ${y2}H${x + r}Q${x} ${y2} ${x} ${y2 - r}V${y + r}Q${x} ${y} ${x + r} ${y}H${x2 - r}Q${x2} ${y} ${x2} ${y + r}V${y2 - r}Q${x2} ${y2} ${x2 - r} ${y2}Z`;
    return { css: t.css.replace(/top:[^;]+/, `top:${px(y + pad)}`) + by.css + `.~em{font-weight:inherit;color:var(--line)}.~fill{fill:var(--card)}`, html: art(L, `<path class="~fill" d="${d}"/>`, "back") + art(L, line(d, "line", { width: lw })) + t.html + by.html };
  } },
  // One statement, with the words that matter marked by the pen.
  b: { field: "hot", draw(c, ctx) {
    const { L, T, fields } = ctx, w = L.phone ? L.low : L.W, byH = c.by ? L.body * 2.4 : 0;
    const text = stress(c.text).replace(/\*([^*]+)\*([.,;:!?]+)/g, "*$1$2*"); // the pen covers the comma or full stop too
    const t = block(ctx, "q", T.display, text, L.x, L.y, w, L.H - byH, { max: L.wide ? 190 : L.head * 1.45, va: "center", leading: T.display.leading + 0.12, wrap: (s) => `<b class="~em"><i class="~mark"></i><span>${s}</span></b>` });
    const { M } = ctx, at = ctx.cues([stress(c.text).match(/\*([^*]+)\*/)[1]], { min: 0.6 })[0];
    M.rise("~q", 0.1, 60); M.grow("~mark", at, "x", 0.45); M.add("~em", { color: fields.hot.ink }, { color: fields.pop.ink }, at, 0.2, "lin"); M.fade("~by", 0.7);
    const by = block(ctx, "by", T.text, c.by, L.x, t.bottom + L.gap, L.phone ? L.low : w, byH, { max: L.body, lines: 1, label: "who said it" });
    return { css: t.css + by.css + `.~em{font-weight:inherit;position:relative;display:inline-block;white-space:nowrap;color:${fields.pop.ink}}.~em span{position:relative}.~mark{position:absolute;left:-.09em;right:-.09em;top:.06em;bottom:.0em;background:var(--line);transform-origin:0 50%;border-radius:.06em .16em .08em .2em}`, html: t.html + by.html };
  } },
};
