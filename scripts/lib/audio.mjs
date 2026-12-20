// Sound: reading, joining and levelling WAV files.
import fs from "node:fs"; import { spawnSync } from "node:child_process";

function chunks(file) {
  const b = fs.readFileSync(file); let p = 12, fmt, data;
  if (b.toString("latin1", 0, 4) !== "RIFF") throw new Error(`${file} is not a WAV file`);
  while (p + 8 <= b.length) { const id = b.toString("latin1", p, p + 4), n = b.readUInt32LE(p + 4); if (id === "fmt ") fmt = { ch: b.readUInt16LE(p + 10), rate: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) }; if (id === "data") data = b.subarray(p + 8, Math.min(b.length, p + 8 + n)); p += 8 + n + (n & 1); }
  if (!fmt || !data || fmt.bits !== 16) throw new Error(`${file}: expected 16-bit sound`); return { fmt, data };
}
export function readWav(file) {
  const { fmt, data } = chunks(file);
  const out = new Int16Array(Math.floor(data.length / 2 / fmt.ch)); for (let i = 0; i < out.length; i++) out[i] = data.readInt16LE(i * 2 * fmt.ch);
  return { rate: fmt.rate, samples: out };
}
const header = (bytes, rate, ch) => { const b = Buffer.alloc(44); b.write("RIFF", 0, "latin1"); b.writeUInt32LE(36 + bytes, 4); b.write("WAVEfmt ", 8, "latin1"); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2 * ch, 28); b.writeUInt16LE(2 * ch, 32); b.writeUInt16LE(16, 34); b.write("data", 36, "latin1"); b.writeUInt32LE(bytes, 40); return b; };
export function writeWav(file, samples, rate) {
  const b = Buffer.alloc(44 + samples.length * 2); header(samples.length * 2, rate, 1).copy(b);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(samples[i], 44 + i * 2); fs.writeFileSync(file, b);
}
/** Lays sounds end to end, each cut or filled with silence to exactly its own number of seconds, so nothing drifts. One at a time, to keep memory low. */
export function layEndToEnd(parts, out) {
  const { rate, ch } = chunks(parts[0].file).fmt, size = parts.map((p) => Math.round(p.seconds * rate) * 2 * ch), f = fs.openSync(out, "w");
  try { fs.writeSync(f, header(size.reduce((a, b) => a + b, 0), rate, ch));
    parts.forEach((p, i) => { const c = chunks(p.file); if (c.fmt.rate !== rate || c.fmt.ch !== ch) throw new Error(`${p.file} has a different sound format`); const b = Buffer.alloc(size[i]); c.data.copy(b, 0, 0, Math.min(size[i], c.data.length)); fs.writeSync(f, b); });
  } finally { fs.closeSync(f); }
}
/** Cuts silence from both ends, keeping a little so no word is clipped. */
export function trim(s, rate, { level = 180, keep = 0.05 } = {}) {
  let a = 0, b = s.length - 1; while (a < b && Math.abs(s[a]) < level) a++; while (b > a && Math.abs(s[b]) < level) b--;
  const k = Math.round(keep * rate); return s.slice(Math.max(0, a - k), Math.min(s.length, b + 1 + k * 2));
}
/** Joins clips with gaps. Returns { samples, at: [{start,end}] } in seconds. */
export function join(clips, rate, { lead = 0.2, gap = 0.3, tail = 1 } = {}) {
  const sec = (t) => Math.round(t * rate), total = sec(lead) + clips.reduce((n, c) => n + c.length, 0) + sec(gap) * (clips.length - 1) + sec(tail);
  const out = new Int16Array(total), at = []; let p = sec(lead);
  clips.forEach((c, i) => { out.set(c, p); at.push({ start: p / rate, end: (p + c.length) / rate }); p += c.length + (i < clips.length - 1 ? sec(gap) : 0); });
  return { samples: out, at };
}

export const ff = (args) => { const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...args], { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.error) throw new Error("ffmpeg was not found. Install it, then try again."); return r; };
export function loudness(file, from, seconds) {
  const t = ff([...(seconds ? ["-ss", String(from), "-t", String(seconds)] : []), "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr, s = t.slice(t.lastIndexOf("Summary:"));
  return { lufs: Number(s.match(/I:\s+(-?[\d.]+|-inf) LUFS/)?.[1]), peak: Number(s.match(/Peak:\s+(-?[\d.]+|-inf) dBFS/)?.[1]) };
}
export const TARGET = { lufs: -16, peak: -1.5 };
/** Sets speech to the target loudness, as a 48 kHz stereo WAV of the same length. */
export function level(src, out) {
  const { lufs } = loudness(src); // a mono file reads 3 dB quieter than the same sound in stereo; the second pass below corrects it
  if (!Number.isFinite(lufs)) throw new Error(`${src} is silent`);
  const one = (gain) => { const r = ff(["-y", "-i", src, "-vn", "-af", `aformat=channel_layouts=mono,volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=${(10 ** ((TARGET.peak - 0.3) / 20)).toFixed(4)}:attack=4:release=60:level=false:latency=true,aresample=48000,pan=stereo|c0=c0|c1=c0`, "-c:a", "pcm_s16le", out]); if (r.status) throw new Error(r.stderr.slice(-400)); return loudness(out); };
  let g = TARGET.lufs - lufs, got = one(g); if (Math.abs(got.lufs - TARGET.lufs) > 0.4) got = one((g += TARGET.lufs - got.lufs)); return got;
}
/** Media facts from ffprobe. */
export function probe(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-count_packets", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_packets,duration:format=duration,size", "-of", "json", file], { encoding: "utf8" });
  if (r.error || r.status) throw new Error(`ffprobe could not read ${file}`); const j = JSON.parse(r.stdout), v = j.streams.find((s) => s.codec_type === "video"), a = j.streams.find((s) => s.codec_type === "audio");
  return { width: v?.width, height: v?.height, frames: Number(v?.nb_read_packets), videoSeconds: Number(v?.duration ?? j.format.duration), audioSeconds: a ? Number(a.duration) : null, audio: !!a, seconds: Number(j.format.duration), bytes: Number(j.format.size) };
}
