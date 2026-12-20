// Long videos: knowing which chapters are finished, and joining them into one file.
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { spawnSync } from "node:child_process"; import { ff, layEndToEnd, probe, TARGET } from "./audio.mjs"; import { FPS, HF, clock } from "./project.mjs";

/** Changes when anything a chapter is made from changes: its pages, pictures, fonts, sound or the HyperFrames version. */
export function fingerprint(root) {
  const h = createHash("sha256").update(HF), files = ["index.html"];
  for (const d of ["compositions", "assets"]) for (const f of fs.readdirSync(path.join(root, d), { recursive: true, withFileTypes: true })) if (f.isFile()) files.push(path.relative(root, path.join(f.parentPath, f.name)).replace(/\\/g, "/"));
  for (const f of files.sort()) h.update("\0" + f + "\0").update(fs.readFileSync(path.join(root, f))); return h.digest("hex").slice(0, 24);
}

/** When every picture of the file is shown, in seconds. */
export function frameTimes(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "csv=p=0", file], { encoding: "utf8", maxBuffer: 1 << 28 }); if (r.error || r.status) throw new Error(`ffprobe could not read ${file}`);
  return r.stdout.split(/\s+/).filter(Boolean).map((x) => parseFloat(x)).sort((a, b) => a - b);
}

/**
 * Joins finished chapters. The pictures are copied untouched; the sound is laid down once over the whole length, from the
 * original narration files, because joining compressed sound adds a little silence at every join.
 * parts: [{ title, file, voice }]. Returns the parts with start and seconds.
 */
export function joinFilm({ title, parts, music, out, work }) {
  fs.mkdirSync(work, { recursive: true }); let t = 0;
  const laid = parts.map((p) => { const { frames } = probe(p.file), o = { ...p, start: t, seconds: frames / FPS }; t = Math.round((t + o.seconds) * FPS) / FPS; return o; }), total = t;
  const voice = path.join(work, "voice.wav"), list = path.join(work, "list.txt"), meta = path.join(work, "chapters.txt"), tmp = path.join(work, "joined.part.mp4");
  layEndToEnd(laid.map((p) => ({ file: p.voice, seconds: p.seconds })), voice);
  // Pictures only: the hidden lead-in of a chapter's own compressed sound would shift its frames by 21 ms.
  const bare = laid.map((p, i) => { const f = path.join(work, `${i}.mp4`), r = ff(["-y", "-v", "error", "-i", p.file, "-map", "0:v:0", "-c", "copy", f]); if (r.status) throw new Error(`Could not read ${p.file}: ${r.stderr.slice(-300)}`); return f; });
  fs.writeFileSync(list, laid.map((p, i) => `file '${bare[i].replace(/\\/g, "/").replace(/'/g, "'\\''")}'\nduration ${p.seconds.toFixed(6)}\n`).join(""));
  const e = (s) => String(s).replace(/[\r\n]+/g, " ").replace(/[=;#\\]/g, "\\$&"), ms = (s) => Math.round(s * 1000);
  fs.writeFileSync(meta, `;FFMETADATA1\ntitle=${e(title)}\n` + laid.map((p) => `[CHAPTER]\nTIMEBASE=1/1000\nSTART=${ms(p.start)}\nEND=${ms(p.start + p.seconds)}\ntitle=${e(p.title)}\n`).join(""));
  // Music is repeated if it is shorter than the video, and fades at both ends.
  const sound = music ? ["-filter_complex", `[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=${music.volume},atrim=0:${total.toFixed(3)},afade=t=in:d=1.5,afade=t=out:st=${Math.max(0, total - 3).toFixed(3)}:d=3[m];[1:a][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=${(10 ** (TARGET.peak / 20)).toFixed(4)}:level=false:latency=true[a]`, "-map", "[a]"] : ["-map", "1:a"];
  const r = ff(["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-i", voice, ...(music ? ["-stream_loop", "-1", "-i", music.file] : []), "-f", "ffmetadata", "-i", meta, "-map", "0:v", ...sound, "-map_metadata", music ? "3" : "2", "-map_chapters", music ? "3" : "2", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp]);
  if (r.status) throw new Error("Joining the chapters failed:\n" + r.stderr.slice(-800));
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.renameSync(tmp, out); return laid;
}
/** The list YouTube turns into chapters when it is pasted into the description. */
export const chapterList = (parts) => parts.map((p) => `${clock(p.start)} ${p.title}`).join("\n") + "\n";
