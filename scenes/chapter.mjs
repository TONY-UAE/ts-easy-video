import { block, art, line, px, type } from "./lib.mjs";

// Opens a chapter of a long video. Fields: text (the chapter's title if left out). number and count are filled in.
// The line is the whole video: it runs on to this chapter's stop, and the stops still to come wait ahead of it.
function route(ctx, c, y) {
  const { L, M } = ctx, n = c.count, k = c.number - 1, x1 = L.x + 36, x2 = (L.phone ? L.x + L.low : L.r) - 36, at = (i) => x1 + (x2 - x1) * i / Math.max(1, n - 1), dot = (name, i, r, color) => `<circle class="~${name}" cx="${px(at(i)).slice(0, -2)}" cy="${px(y).slice(0, -2)}" r="${r}" fill="${color}"/>`;
  let s = line(`M${x1} ${y}H${x2}`, "track", { width: L.line * 0.6, color: "var(--soft)" });
  for (let i = k + 1; i < n; i++) s += dot("next", i, L.line * 0.8, "var(--soft)");
  if (k > 1) s += line(`M${x1} ${y}H${at(k - 1)}`, "done", { width: L.line });
  if (k) s += line(`M${at(k - 1)} ${y}H${at(k)}`, "line", { width: L.line });
  for (let i = 0; i < k; i++) s += dot("past", i, L.line * 0.8, "var(--line)");
  s += dot("here", k, 34, "var(--line)") + dot("eye", k, 14, "var(--bg)");
  M.fade("~track", 0.05, 0.2); M.fade("~next", 0.05, 0.2); M.fade("~done", 0.05, 0.2); M.fade("~past", 0.05, 0.2); if (k) M.draw("~line", 0.25, 0.7); M.pop("~here", k ? 0.85 : 0.3); M.pop("~eye", k ? 0.95 : 0.4);
  return { css: ".~here,.~eye{transform-box:fill-box;transform-origin:50% 50%}", html: art(L, s) };
}
const face = (ctx, c, num, title) => {
  const { L, M } = ctx, y = L.b - 40, r = route(ctx, c, y); M.rise("~h", 0.3, 50);
  return { css: num.css + title.css + r.css, html: num.html + title.html + r.html };
};
export const looks = {
  // A very large number, the title beside it.
  a: { field: "deep", draw(c, ctx) {
    const { L, T, M } = ctx, t = c.text || c.title, room = L.H - 40 - 34 - L.gap * 1.6, nw = L.wide ? (c.number > 9 ? 660 : 420) : L.W, nh = L.wide ? room : room * 0.42, down = L.phone ? 40 : 0;
    const num = block(ctx, "n", T.display, String(c.number), L.x, L.y + down, nw, nh, { max: L.wide ? 620 : 400, min: 120, lines: 1, leading: 0.94, color: "var(--line)", va: L.wide ? "center" : "top", label: "the chapter number" });
    const x = L.wide ? L.x + nw + 60 : L.x, top = L.wide ? L.y : num.bottom + L.gap * 1.3, h = block(ctx, "h", T.display, t, x, top, L.wide ? L.r - x : (L.phone ? L.low : L.W), L.wide ? room : L.y + room - top, { max: L.wide ? 170 : L.head * 1.2, va: L.wide ? "center" : "top", label: "the chapter title" });
    M.pop("~n", 0.1, 0.55, 0.8); return face(ctx, c, num, h);
  } },
  // The title leads; the number sits in a disc above it.
  b: { field: "hot", draw(c, ctx) {
    const { L, T, M, fields } = ctx, t = c.text || c.title, room = L.H - 40 - 34 - L.gap * 1.6, d = L.wide ? 230 : 190, top = L.y + d + L.gap;
    const h = block(ctx, "h", T.display, t, L.x, top, L.phone ? L.low : L.W, L.y + room - top, { max: L.wide ? 190 : L.head * 1.3, va: L.wide ? "center" : "top", label: "the chapter title" });
    M.pop("~n", 0.1, 0.5, 0.5);
    return face(ctx, c, { css: `.~n{position:absolute;left:${px(L.x)};top:${px(L.y)};width:${d}px;height:${d}px;border-radius:50%;background:${fields.pop.bg};color:${fields.pop.ink};display:flex;align-items:center;justify-content:center;${type(T.display, d * 0.56, 1)}}`, html: `<div class="~n">${c.number}</div>` }, h);
  } },
};
