import { block, art, line, px, type } from "./lib.mjs";

// The route is drawn one stretch at a time, so cut it at every stop.
const routes = (d, stops) => { const p = d.match(/M[^C]+|C[^C]+/g); let from = p[0].slice(1); const out = []; for (const c of p.slice(1)) { out.push(`M${from}${c}`); from = c.trim().split(" ").slice(-2).join(" "); }
  const keep = stops - (pathStartsOff(d) ? 0 : 1); // whatever follows the last stop is one stretch
  if (out.length > keep + 1) out.push(out.splice(keep).map((s, i) => (i ? s.slice(s.indexOf("C")) : s)).join("")); return out; };
const pathStartsOff = (d) => /^M-40|^M[\d.]+ -40/.test(d);

// Numbered steps, 2 to 5. Fields: title (optional), steps[]
export const looks = {
  // One route with a stop for each step.
  a: { field: "base", draw(c, ctx) {
    const { L, T } = ctx, n = c.steps.length, d = L.wide ? 180 : L.square ? 108 : 124;
    const h = block(ctx, "h", T.display, c.title, L.x, L.y, L.W, L.H * (L.wide ? 0.26 : 0.22), { max: L.head * (L.wide ? 0.9 : 0.86), lines: 2 });
    const top = c.title ? h.bottom + L.gap : L.y;
    let css = h.css, html = "", pts, path;
    if (L.wide) {
      const cw = L.W / n, mid = top + (L.b - top) * 0.38;
      pts = c.steps.map((_, i) => [L.x + cw * i + d / 2, mid + (i % 2 ? 46 : -46)]);
      const tops = mid + 46 + d / 2 + 34;
      path = `M-40 ${pts[0][1] + 60}C${L.x * 0.4} ${pts[0][1] + 60} ${L.x * 0.6} ${pts[0][1]} ${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < n; i++) { const [a, b] = pts[i - 1], [e, f] = pts[i], m = (a + e) / 2; path += `C${m} ${b} ${m} ${f} ${e} ${f}`; }
      const size = Math.min(...c.steps.map((s, i) => block(ctx, "t" + i, T.display, s, 0, 0, cw - 40, L.b - tops, { max: 76, leading: 1.06, label: "a step" }).size));
      c.steps.forEach((s, i) => { const t = block(ctx, "t" + i, T.display, s, pts[i][0] - d / 2, tops, cw - 40, L.b - tops + 4, { max: size, min: size, leading: 1.06 }); css += t.css; html += t.html; });
    } else {
      const rh = (L.b - top) / n, x = L.x + d / 2 + 12;
      pts = c.steps.map((_, i) => [x + (i % 2 ? 22 : -12), top + rh * (i + 0.5)]);
      const tx = L.x + d + 64, tw = L.x + L.low - tx;
      path = `M${pts[0][0] - 60} ${-40}C${pts[0][0] - 60} ${top * 0.5} ${pts[0][0]} ${top} ${pts[0][0]} ${pts[0][1]}`;
      if (c.title) path = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < n; i++) { const [a, b] = pts[i - 1], [e, f] = pts[i], m = (b + f) / 2; path += `C${a} ${m} ${e} ${m} ${e} ${f}`; }
      if (L.phone) { const [a, b] = pts[n - 1]; path += `C${a} ${b + 260} ${a - 120} 1340 ${a + 120} 1440C${a + 420} 1560 ${a + 700} 1480 ${a + 640} 1980`; }
      const size = Math.min(...c.steps.map((s, i) => block(ctx, "t" + i, T.display, s, 0, 0, tw, rh - 20, { max: L.square ? 60 : 68, leading: 1.04, label: "a step" }).size));
      c.steps.forEach((s, i) => { const t = block(ctx, "t" + i, T.display, s, tx, top + rh * i, tw, rh, { max: size, min: size, va: "center", leading: 1.04 }); css += t.css; html += t.html; });
    }
    const { M } = ctx, at = ctx.cues(c.steps); M.rise("~h", 0.1); M.fade("~g", 0.15); // faint stops show the way before each one is spoken
    pts.forEach((_, i) => { M.pop("~n" + i, at[i]); if (L.wide) M.rise("~t" + i, at[i] + 0.08, 30, 0.45); else M.slide("~t" + i, at[i] + 0.08, 40, 0.45); });
    html = routes(path, n).map((seg, i) => line(seg, "r" + i, { width: L.line })).join("") + "\u0000" + html;
    routes(path, n).forEach((_, i) => { const k = i + (pathStartsOff(path) ? 0 : 1); M.draw("~r" + i, k < n ? Math.max(0, at[k] - 0.34) : at[n - 1] + 0.35, k < n ? 0.42 : 1.2); });
    css += `.~g{position:absolute;width:${d - 8}px;height:${d - 8}px;margin:4px;border-radius:50%;background:var(--soft)}.~n{position:absolute;width:${d}px;height:${d}px;border-radius:50%;background:var(--ink);color:var(--bg);display:flex;align-items:center;justify-content:center;${type(T.display, d * 0.52, 1)}}` + pts.map(([a, b], i) => `.~n${i},.~g${i}{left:${px(a - d / 2)};top:${px(b - d / 2)}}`).join("");
    return { css, html: h.html + art(L, html.split("\u0000")[0]) + pts.map((_, i) => `<div class="~g ~g${i}"></div>`).join("") + pts.map((_, i) => `<div class="~n ~n${i}">${i + 1}</div>`).join("") + html.split("\u0000")[1] };
  } },
  // Steps that really climb: rising columns when wide, lengthening bars when tall.
  b: { field: "pop", draw(c, ctx) {
    const { L, T, fields } = ctx, n = c.steps.length, D = fields.deep;
    let css = "", html = "", ghost = `background:${D.bg};opacity:.13`, ghosts = ""; // a faint shape of the steps to come
    if (L.wide) {
      const cw = (L.w - L.x) / n, base = 400, full = c.title ? 690 : 820;
      const hts = c.steps.map((_, i) => n === 1 ? full : base + (full - base) * (i / (n - 1)));
      const th = block(ctx, "h", T.display, c.title, L.x, L.y, cw * Math.max(1.6, n - 1.5) - 50, L.h - hts[Math.max(0, n - 2)] - L.y - 60, { max: L.head * 0.9 });
      css += th.css; html += th.html;
      const size = Math.min(...c.steps.map((s, i) => block(ctx, "t" + i, T.display, s, 0, 0, cw - 76, base - 168 - (L.captions ? 130 : 64), { max: 62, leading: 1.04, label: "a step" }).size));
      c.steps.forEach((s, i) => { const x = L.x + cw * i, y = L.h - hts[i]; 
        const t = block(ctx, "t" + i, T.display, s, x + 38, y + 168, cw - 76, 400, { max: size, min: size, leading: 1.04, color: D.ink });
        css += `.~c${i}{position:absolute;left:${px(x - (i ? 0 : L.x + 2))};top:${px(y)};width:${px(cw + (i ? 2 : L.x + 4))};height:${px(hts[i])};background:${D.bg}}.~g${i}{position:absolute;left:${px(x - (i ? 0 : L.x))};top:${px(y + 4)};width:${px(cw + (i ? 0 : L.x))};height:${px(hts[i] - 4)};${ghost}}.~n${i}{position:absolute;left:${px(x + 36)};top:${px(y + 42)};color:${D.line};${type(T.display, 118, 1)}}` + t.css;
        ghosts += `<div class="~gw"><div class="~g${i}"></div></div>`; html += `<div class="~s${i}"><div class="~c${i}" data-layout-allow-overflow></div><div class="~n${i}">${i + 1}</div>${t.html}</div>`; });
      const { M } = ctx, at = ctx.cues(c.steps); M.rise("~h", 0.1); M.fade("~gw", 0.1); c.steps.forEach((_, i) => { M.push("~s" + i, Math.max(0, at[i] - 0.15), 0, hts[i] + 20, 0.6); });
      const segs = c.steps.map((_, i) => { const x = L.x + cw * i, y = L.h - hts[i]; return (i ? `M${x} ${L.h - hts[i - 1]}V${y}` : `M-40 ${y}`) + `H${x + cw + (i === n - 1 ? 60 : 0)}`; });
      segs.forEach((_, i) => M.draw("~r" + i, at[i] + 0.2, 0.6));
      return { css, html: ghosts + html + art(L, segs.map((d, i) => line(d, "r" + i, { width: L.line, cap: "butt" })).join("")) };
    }
    const h = block(ctx, "h", T.display, c.title, L.x, L.y, L.W, L.H * 0.24, { max: L.head * 0.9, lines: 2 });
    const top = c.title ? h.bottom + L.gap : L.y, g = 18, rh = (L.b - top - g * (n - 1)) / n, ns = Math.min(120, rh * 0.72);
    const tx = L.x + ns * 0.9, first = L.phone ? 0.86 : 0.74, right = (i) => (L.phone ? L.w : L.w) * (first + (1 - first) * (i / Math.max(1, n - 1)));
    const size = Math.min(...c.steps.map((s, i) => block(ctx, "t" + i, T.display, s, 0, 0, Math.min(L.x + L.low, right(i) - 50) - tx, rh - 26, { max: 66, leading: 1.04, label: "a step" }).size));
    c.steps.forEach((s, i) => { const y = top + i * (rh + g), w = right(i) + (i === n - 1 ? 40 : 0);
      const t = block(ctx, "t" + i, T.display, s, tx, y, Math.min(L.x + L.low, right(i) - 50) - tx, rh, { max: size, min: size, va: "center", leading: 1.04, color: D.ink });
      css += `.~c${i}{position:absolute;left:-40px;top:${px(y)};width:${px(w + 40)};height:${px(rh)};background:${D.bg};border-radius:0 ${px(rh * 0.5)} ${px(rh * 0.5)} 0}.~g${i}{position:absolute;left:0;top:${px(y + 2)};width:${px(Math.min(L.w, w - 2))};height:${px(rh - 4)};${ghost};border-radius:0 ${px(rh * 0.5)} ${px(rh * 0.5)} 0}.~n${i}{position:absolute;left:${px(L.x)};top:${px(y)};height:${px(rh)};display:flex;align-items:center;color:${D.line};${type(T.display, ns, 1)}}` + t.css;
      ghosts += `<div class="~gw"><div class="~g${i}"></div></div>`; html += `<div class="~s${i}"><div class="~c${i}" data-layout-allow-overflow></div><div class="~n${i}">${i + 1}</div>${t.html}</div>`; });
    const { M } = ctx, at = ctx.cues(c.steps); M.rise("~h", 0.1); M.fade("~gw", 0.1); c.steps.forEach((_, i) => M.push("~s" + i, Math.max(0, at[i] - 0.1), -(right(i) + 80), 0, 0.6));
    return { css: h.css + css, html: h.html + ghosts + html };
  } },
};
