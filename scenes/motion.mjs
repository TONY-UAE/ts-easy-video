// Movement. Scenes are drawn at rest; a move only says where a part comes from.
// RUNTIME is copied into every scene file. It uses the browser's own animations, which run on the
// time of the whole video, so OFF (the scene's start) is added to every delay.
export const RUNTIME = `
const E={out:t=>1-(1-t)**4,io:t=>t<.5?4*t**3:1-(-2*t+2)**3/2,in:t=>t*t,back:t=>1+2.2*(t-1)**3+1.2*(t-1)**2,lin:t=>t};
const lin=f=>"linear("+Array.from({length:61},(_,i)=>+f(i/60).toFixed(4)).join(",")+")";
const play=ms=>{for(const m of ms)document.querySelectorAll(m.q).forEach((n,i)=>n.animate([m.a,m.b],{delay:(OFF+m.at+i*(m.gap||0))*1000,duration:m.d*1000,easing:lin(E[m.e||"out"]),fill:m.fill||"both"}).pause())};`;

const r = (n) => +n.toFixed(3);
/** Collects the moves of one scene. Times are seconds from the scene's start. */
export function mover(first) {
  const list = [], add = (q, a, b, at, d, e, o = {}) => { list.push({ q: "." + q, a, b, at: r(Math.max(0, at)), d: r(d), e, ...o }); };
  const hide = (at) => first && at < 0.4; // the opening frame already shows the words
  const m = { list,
    rise: (q, at = 0.15, dist = 46, d = 0.6, o) => hide(at) ? 0 : add(q, { opacity: 0, translate: `0 ${dist}px` }, { opacity: 1, translate: "0 0" }, at, d, "out", o),
    slide: (q, at, x, d = 0.6) => hide(at) ? 0 : add(q, { opacity: 0, translate: `${x}px 0` }, { opacity: 1, translate: "0 0" }, at, d, "out"),
    push: (q, at, x, y, d = 0.7) => hide(at) ? 0 : add(q, { translate: `${x}px ${y}px` }, { translate: "0 0" }, at, d, "out"),
    pop: (q, at, d = 0.5, from = 0.6) => { add(q, { scale: from }, { scale: 1 }, at, d, "back"); add(q, { opacity: 0 }, { opacity: 1 }, at, 0.14, "lin"); },
    fade: (q, at, d = 0.35) => hide(at) ? 0 : add(q, { opacity: 0 }, { opacity: 1 }, at, d, "lin"),
    grow: (q, at, axis = "x", d = 0.8) => add(q, { scale: axis === "x" ? "0 1" : "1 0" }, { scale: "1 1" }, at, d, "out"),
    // Draws a line. Its path has length 1.
    draw: (q, at, d = 0.9, to = 1, e = "io") => { add(q, { strokeDasharray: "0 2" }, { strokeDasharray: `${to} 2` }, at, d, e); add(q, { opacity: 0 }, { opacity: 1 }, at, 0.02, "lin"); },
    drift: (q, dur, from = 1, to = 1.05) => add(q, { scale: from }, { scale: to }, 0, dur + 0.4, "lin"),
    parts: (q, at, gap = 0.16) => { add(`${q} svg>g`, { translate: "0 44px" }, { translate: "0 0" }, at, 0.55, "out", { gap }); add(`${q} svg>g`, { opacity: 0 }, { opacity: 1 }, at, 0.14, "lin", { gap }); },
    add,
  };
  return m;
}
