import { block, art, line, px, type, esc } from "./lib.mjs";

// Big number or simple chart.
// a: number (text such as "72%"), label, share (0 to 1, optional), source (optional)
// b: title, bars[{label,value,text?,highlight?}], source (optional)
const source = (ctx, c, y, max) => block(ctx, "src", ctx.T.text, c.source, ctx.L.x, y, ctx.L.low, 200, { max: max ?? ctx.L.min, min: ctx.L.min, lines: 2, label: "the source note" });
export const looks = {
  a: { field: "deep", draw(c, ctx) {
    const { L, T } = ctx, src = source(ctx, c, 0), sh = c.source ? src.height + L.gap * 0.8 : 0, bar = L.wide ? 54 : 46;
    const hasBar = typeof c.share === "number", by = L.b - sh - bar, floor = hasBar ? by - L.gap * 1.2 : L.b - sh;
    const lab = block(ctx, "p", T.display, c.label, L.x, 0, L.phone ? L.low : L.W * (L.wide ? 0.8 : 1), L.H * 0.26, { max: L.head * 0.8, lines: 3 });
    const num = block(ctx, "n", T.display, c.number, L.x, L.y + (L.phone ? 40 : 0), L.W, floor - lab.height - L.gap * 0.6 - L.y - (L.phone ? 40 : 0), { max: L.wide ? 520 : 420, min: 110, lines: 1, leading: 0.94, color: "var(--line)", label: "the big number" });
    const free = floor - L.y - num.height - lab.height - L.gap * 0.6, y0 = L.y + Math.max(L.phone ? 40 : 0, free * 0.5);
    const { M } = ctx, cue = Math.min(ctx.cues([c.number], { min: 0.1 })[0], ctx.dur * 0.5);
    const one = String(c.number).match(/^(\D*)(\d[\d,]*)(\.\d+)?(\D*)$/); // one plain number counts up; "1 in 3" does not
    const m = one && Number(one[2].replace(/,/g, "")) >= 20 ? one : null; // a small number would read as a wrong fact while it counts
    const at = m ? 0.1 : Math.min(cue, 0.7), run = +Math.max(0.9, cue + 0.2 - at).toFixed(3); // the scene never opens empty, and the count lands as the number is spoken
    M.pop("~n", at, 0.55, 0.8); M.rise("~p", 0.2, 36); M.fade("~track", 0.1); M.fade("~src", 0.6); if (hasBar) M.draw("~line", Math.max(at, cue - 0.5), 1.1);
    if (m) ctx.script(`const n=document.querySelector(".~n"),full=${JSON.stringify(String(c.number)).replace(/</g, "\\u003c")},to=${Number(m[2].replace(/,/g, "") + (m[3] ?? ""))};window.addEventListener("hf-seek",e=>{const t=Math.min(1,Math.max(0,(e.detail.time-OFF-${at})/${run})),v=to*(1-(1-t)**2);n.textContent=t>=1?full:${JSON.stringify(m[1])}+v.toLocaleString("en-US",{useGrouping:${m[2].includes(",")},minimumFractionDigits:${(m[3] ?? ".").length - 1},maximumFractionDigits:${(m[3] ?? ".").length - 1}})+${JSON.stringify(m[4])}});`);
    const put = (b, y) => b.css.replace(/top:[^;]+/, `top:${px(y)}`);
    const x1 = L.x, x2 = L.phone ? L.x + L.low : L.r;
    const g = hasBar ? line(`M${x1 + bar / 2} ${by + bar / 2}H${x2 - bar / 2}`, "track", { width: bar, color: "var(--soft)" }) + line(`M${x1 + bar / 2} ${by + bar / 2}H${x1 + bar / 2 + (x2 - x1 - bar) * Math.max(0.001, Math.min(1, c.share))}`, "line", { width: bar }) : "";
    return { css: put(num, y0) + put(lab, y0 + num.height + L.gap * 0.6) + (c.source ? put(src, L.b - src.height) : ""), html: num.html + lab.html + art(L, g) + src.html };
  } },
  b: { field: "base", draw(c, ctx) {
    const { L, T } = ctx, bars = c.bars, n = bars.length, top = Math.max(...bars.map((b) => b.value));
    const hi = bars.findIndex((b) => b.highlight), src = source(ctx, c, 0), sh = c.source ? src.height + L.gap * 0.8 : 0;
    let css = "", html = "", h; const { M } = ctx, at = ctx.cues(bars.map((b) => b.label));
    M.rise("~h", 0.1); M.fade("~axis", 0.1); M.fade("~src", 0.5); bars.forEach((_, i) => { M.fade("~l" + i, 0.15 + i * 0.07); M.grow("~b" + i, at[i], L.wide ? "y" : "x"); M.fade("~v" + i, at[i] + 0.35, 0.25); });
    const colour = (i) => (i === hi ? "var(--line)" : "var(--soft)"), val = (b) => esc(b.text ?? b.value);
    if (L.wide) {
      const tw = 560, x0 = L.x + tw + 110, cw = (L.r - x0) / n, bw = Math.min(190, cw * 0.66), vs = 84;
      h = block(ctx, "h", T.display, c.title, L.x, L.y, tw, L.H - sh, { max: L.head * 0.84, va: "center" });
      const ls = Math.min(...bars.map((b, i) => block(ctx, "l" + i, T.text, b.label, 0, 0, cw - 16, 120, { max: 46, lines: 2, label: "a bar label" }).size)), base = L.b - ls * 2.5 - 16, room = base - L.y - vs * 1.15;
      bars.forEach((b, i) => { const x = x0 + cw * i + (cw - bw) / 2, bh = Math.max(6, room * b.value / top);
        const l = block(ctx, "l" + i, T.text, b.label, x0 + cw * i + 8, base + 22, cw - 16, 130, { max: ls, min: ls, align: "center" });
        css += `.~b${i}{position:absolute;left:${px(x)};top:${px(base - bh)};width:${px(bw)};height:${px(bh)};background:${colour(i)};border-radius:16px 16px 0 0;transform-origin:50% 100%}.~v${i}{position:absolute;left:${px(x0 + cw * i)};top:${px(base - bh - vs * 1.12)};width:${px(cw)};text-align:center;${type(T.display, vs, 1)}}` + l.css;
        html += `<div class="~b${i}"></div><div class="~v${i}">${val(b)}</div>${l.html}`; });
      html += art(L, line(`M${x0} ${base}H${L.r}`, "axis", { width: 6, color: "var(--ink)" }));
    } else {
      h = block(ctx, "h", T.display, c.title, L.x, L.y, L.W, L.H * 0.25, { max: L.head * 0.9, lines: 3 });
      const y0 = h.bottom + L.gap * 1.1, rh = (L.b - sh - y0) / n, ls = Math.min(L.body, rh * 0.34), bh = Math.min(96, rh - ls * 1.25 - 24), W = L.low, vs = Math.min(76, bh * 0.94);
      const vw = Math.max(...bars.map((b) => String(b.text ?? b.value).length)) * vs * 0.6 + 24;
      bars.forEach((b, i) => { const y = y0 + rh * i, w = Math.max(8, (W - vw) * b.value / top);
        const l = block(ctx, "l" + i, T.text, b.label, L.x, y, W, ls * 1.3, { max: ls, min: Math.min(ls, L.min), lines: 1, label: "a bar label" });
        css += l.css + `.~b${i}{position:absolute;left:${px(L.x)};top:${px(y + ls * 1.32)};width:${px(w)};height:${px(bh)};background:${colour(i)};border-radius:0 ${px(bh * 0.2)} ${px(bh * 0.2)} 0;transform-origin:0 50%}.~v${i}{position:absolute;left:${px(L.x + w + 22)};top:${px(y + ls * 1.32)};height:${px(bh)};display:flex;align-items:center;${type(T.display, vs, 1)}}`;
        html += `${l.html}<div class="~b${i}"></div><div class="~v${i}">${val(b)}</div>`; });
    }
    return { css: h.css + css + (c.source ? src.css.replace(/top:[^;]+/, `top:${px(L.b - src.height)}`) : ""), html: h.html + html + src.html };
  } },
};
