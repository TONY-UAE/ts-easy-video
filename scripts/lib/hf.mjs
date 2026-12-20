// Running HyperFrames, at the version this skill was tested with.
import { spawnSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import { HF, readJson } from "./project.mjs"; import { ROOT } from "./theme.mjs";

/** Optional tool paths: local.json beside SKILL.md, for example { "python": "...", "whisper": "..." }. */
export function toolEnv() {
  const c = readJson(path.join(ROOT, "local.json"), {}), env = { ...process.env };
  if (c.python && !env.HYPERFRAMES_PYTHON) env.HYPERFRAMES_PYTHON = path.resolve(ROOT, c.python);
  if (c.whisper && !env.HYPERFRAMES_WHISPER_PATH) env.HYPERFRAMES_WHISPER_PATH = path.resolve(ROOT, c.whisper);
  return env;
}
const npx = path.join(path.dirname(process.execPath), "node_modules/npm/bin/npx-cli.js");
export function hf(args, { cwd, show = false, allowFail = false } = {}) {
  const direct = fs.existsSync(npx), all = ["-y", HF, ...args], opt = { cwd, env: toolEnv(), encoding: "utf8", maxBuffer: 1 << 28, stdio: show ? ["ignore", "inherit", "inherit"] : ["ignore", "pipe", "pipe"] };
  const r = direct ? spawnSync(process.execPath, [npx, ...all], opt) : process.platform === "win32" ? spawnSync("npx", all.map((a) => (/^[\w@.,:/\\=-]+$/.test(a) ? a : `"${a}"`)), { ...opt, shell: true }) : spawnSync("npx", all, opt);
  if (r.error) throw new Error(`Could not start HyperFrames: ${r.error.message}`);
  if (r.status && !allowFail) throw new Error(`HyperFrames ${args[0]} failed:\n${((r.stderr || "") + (r.stdout || "")).slice(-1800)}`);
  return r;
}
export const run = async (fn) => { try { await fn(); } catch (e) { console.error("Stopped: " + e.message); process.exitCode = 1; } };
export const args = (argv = process.argv.slice(2)) => { const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const m = argv[i].match(/^--([\w-]+)(?:=(.*))?$/); if (!m) o._.push(argv[i]); else o[m[1]] = m[2] ?? (argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true); } return o; };
