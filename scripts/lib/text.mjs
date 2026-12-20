// Words: splitting the script, the spelling list, matching the script to what was heard, and cue times.

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
export function numberWords(n) {
  if (n < 20) return [ONES[n]];
  if (n < 100) return n % 10 ? [TENS[(n / 10) | 0], ONES[n % 10]] : [TENS[n / 10]];
  if (n < 1000) return [ONES[(n / 100) | 0], "hundred", ...(n % 100 ? numberWords(n % 100) : [])];
  if (n < 1e6) return [...numberWords((n / 1000) | 0), "thousand", ...(n % 1000 ? numberWords(n % 1000) : [])];
  if (n < 1e9) return [...numberWords((n / 1e6) | 0), "million", ...(n % 1e6 ? numberWords(n % 1e6) : [])];
  return String(n).split("").map((d) => ONES[+d]);
}

/** Plain comparable tokens: "72%" -> seventy two percent; "It's" -> its; "half-hour" -> half hour. */
export function norm(text) {
  return String(text).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "").replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/[$£€](\d[\d.]*)/g, (_, n) => n + " " + ({ $: "dollars", "£": "pounds", "€": "euros" })[_[0]]).replace(/%/g, " percent ").replace(/&/g, " and ")
    .replace(/(\d)\.(\d)/g, "$1 point $2").replace(/([a-z\d]{2})\.(?=[a-z]{2})/g, "$1 dot ").replace(/(\d)([a-z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u).filter(Boolean).flatMap((t) => (/^\d{1,9}$/.test(t) ? numberWords(Number(t)).filter((w) => w !== "and") : [t]));
}

/** Splits a scene's `say` text. "[2]" marks where item 2 should appear; it is never spoken or shown. */
export function parseSay(say) {
  const words = [], marks = {};
  for (const t of String(say ?? "").replace(/\*/g, "").replace(/\[(\d+)\]/g, " [$1] ").split(/\s+/).filter(Boolean)) {
    const m = t.match(/^\[(\d+)\]$/);
    if (m) marks[m[1]] = words.length; else if (/[\p{L}\p{N}]/u.test(t) || !words.length) words.push(t); else words[words.length - 1] += t.length === 1 && /[–—-]/.test(t) ? " " + t : t;
  }
  return { words, marks };
}

/** Applies the spelling list. Returns one spoken string per word ("" when an earlier word's phrase covers it). */
export function spoken(words, list = {}) {
  const keys = Object.keys(list).map((k) => [k.toLowerCase().split(/\s+/), list[k]]).sort((a, b) => b[0].length - a[0].length);
  const core = (w) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  const out = [];
  for (let i = 0; i < words.length; ) {
    const hit = keys.find(([k]) => k.every((p, j) => words[i + j] !== undefined && core(words[i + j]) === core(p)));
    if (!hit) { out.push(words[i++]); continue; }
    const n = hit[0].length, tail = words[i + n - 1].match(/[^\p{L}\p{N}]*$/u)[0];
    out.push(hit[1] + tail, ...Array(n - 1).fill("")); i += n;
  }
  return out;
}

function similar(a, b) {
  if (a === b) return 1;
  const m = a.length, n = b.length; if (!m || !n) return 0;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
  return 1 - p[n] / Math.max(m, n);
}

/**
 * Lines up script words with heard words.
 * script: spoken strings, one per shown word. heard: [{text,start,end}].
 * Returns { times: [{start,end,matched}], differences: [{word, heard, at}], matched, total }.
 */
export function align(script, heard) {
  const A = script.flatMap((s, i) => norm(s).map((t) => ({ t, i })));
  const B = heard.flatMap((h) => { const n = norm(h.text), d = (h.end - h.start) / Math.max(1, n.length); return n.map((t, k) => ({ t, start: h.start + d * k, end: h.start + d * (k + 1) })); });
  const n = A.length, m = B.length, W = m + 1, D = new Float64Array((n + 1) * W), P = new Uint8Array((n + 1) * W);
  for (let i = 1; i <= n; i++) { D[i * W] = i; P[i * W] = 1; }
  for (let j = 1; j <= m; j++) { D[j] = j; P[j] = 2; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const s = similar(A[i - 1].t, B[j - 1].t), sub = D[(i - 1) * W + j - 1] + (s === 1 ? 0 : s >= 0.5 ? 0.6 : 1.4), del = D[(i - 1) * W + j] + 1, ins = D[i * W + j - 1] + 1, b = Math.min(sub, del, ins);
    D[i * W + j] = b; P[i * W + j] = b === sub ? 0 : b === del ? 1 : 2;
  }
  const steps = [];
  for (let i = n, j = m; i || j; ) { const p = P[i * W + j]; if (i && j && p === 0) steps.push([--i, --j]); else if (i && p === 1) steps.push([--i, null]); else steps.push([null, --j]); }
  steps.reverse();
  const place = Array(n).fill(null), differences = []; let matched = 0;
  const same = ([i, j]) => i !== null && j !== null && A[i].t === B[j].t;
  for (let k = 0; k < steps.length; ) {
    if (same(steps[k])) { const [i, j] = steps[k++]; place[i] = B[j]; matched++; continue; }
    let e = k; while (e < steps.length && !same(steps[e])) e++;
    const is = steps.slice(k, e).map((x) => x[0]).filter((x) => x !== null), js = steps.slice(k, e).map((x) => x[1]).filter((x) => x !== null);
    // "loaf keeper" against "loafkeeper": same letters, only spaced differently.
    if (is.length && js.length && is.map((i) => A[i].t).join("") === js.map((j) => B[j].t).join("")) {
      const t0 = B[js[0]].start, t1 = B[js.at(-1)].end, L = is.reduce((x, i) => x + A[i].t.length, 0); let c = 0;
      for (const i of is) { const s = t0 + (t1 - t0) * c / L; c += A[i].t.length; place[i] = { start: s, end: t0 + (t1 - t0) * c / L }; } matched += is.length;
    } else for (const [i, j] of steps.slice(k, e)) { if (i !== null && j !== null) place[i] = B[j]; differences.push(i === null ? { word: "(not in the script)", heard: B[j].t, at: B[j].start } : { word: A[i].t, heard: j === null ? "(nothing)" : B[j].t, index: A[i].i }); }
    k = e;
  }
  const times = script.map((_, i) => { const own = place.filter((p, k) => p && A[k].i === i); return own.length ? { start: own[0].start, end: own.at(-1).end } : { start: null, end: null }; });
  return { times: fill(times, script, heard), differences, matched, total: n };
}

function fill(times, script, heard) {
  const end = heard.at(-1)?.end ?? 0;
  for (let i = 0; i < times.length; i++) {
    if (times[i].start !== null) continue;
    let j = i; while (j < times.length && times[j].start === null) j++;
    const a = i ? times[i - 1].end : heard[0]?.start ?? 0, b = Math.max(a, j < times.length ? times[j].start : end), len = script.slice(i, j).map((s) => s.length || 0.01), tot = len.reduce((x, y) => x + y, 0);
    let t = a; for (let k = i; k < j; k++) { const d = (b - a) * len[k - i] / tot; times[k].start = t; times[k].end = t += d; }
  }
  for (let i = 1; i < times.length; i++) { times[i].start = Math.max(times[i].start, times[i - 1].start); times[i].end = Math.max(times[i].end, times[i].start); }
  return times;
}

const STOP = new Set("the a an and or of to in on at is it its your you our for with by be this that from into up out we he she they i do not".split(" "));
/** Is a difference worth a listen? A stray "a" or "the" is the word finder guessing; a wrong name, number or "not" matters. */
export const worthHearing = ({ word, heard }) => { const tiny = (t) => t !== "not" && (STOP.has(t) || t.startsWith("(")); return !(tiny(word) && (tiny(heard) || heard.length <= 2)); };
/** Finds where an item is spoken, looking from word `from` on. Returns a word index or -1. */
export function findSpoken(words, text, from = 0) {
  const want = norm(String(text).replace(/\*/g, "")).filter((t) => !STOP.has(t)); if (!want.length) return -1;
  const same = (a, b) => a === b || (a.length > 4 && b.length > 4 && a.slice(0, 4) === b.slice(0, 4));
  let best = -1, score = 0;
  for (let i = from; i < words.length; i++) {
    const here = norm(words[i]); if (!here.some((h) => want.some((w) => same(h, w)))) continue;
    const near = words.slice(i, i + want.length + 4).flatMap(norm), s = want.filter((w) => near.some((h) => same(h, w))).length / want.length;
    if (s > score + 0.01) { score = s; best = i; }
  }
  return score >= 0.34 ? best : -1;
}
