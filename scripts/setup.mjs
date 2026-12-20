#!/usr/bin/env node
// Checks the tools this skill needs. With --install, adds the voice packages and (on Windows) the word finder
// to this skill's own folder. usage: node setup.mjs [--install]
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { spawnSync } from "node:child_process";
import { run, args, toolEnv } from "./lib/hf.mjs"; import { ROOT } from "./lib/theme.mjs"; import { readJson, writeJson } from "./lib/project.mjs";
const win = process.platform === "win32", ok = (c, a) => { const r = spawnSync(c, a, { encoding: "utf8", env: toolEnv() }); return !r.error && r.status === 0 ? (r.stdout || r.stderr).trim() : null; };
const LOCAL = path.join(ROOT, "local.json"), venv = path.join(ROOT, ".venv", win ? "Scripts/python.exe" : "bin/python");
const PACKAGES = ["kokoro-onnx==0.6.1", "soundfile==0.14.0"], WHISPER = { url: "https://github.com/ggml-org/whisper.cpp/releases/download/v1.9.2/whisper-bin-x64.zip", sha256: "49dcc16de826f20bd53d44f947a1ae49dfa81f86cad67a64d80820cb192d674a" };
const save = (o) => writeJson(LOCAL, { ...readJson(LOCAL, {}), ...o }), voiceReady = (py) => py && ok(py, ["-c", "import kokoro_onnx, soundfile"]) !== null;

function findPython() { for (const c of win ? [["py", "-3.13"], ["py", "-3.12"], ["py", "-3.11"], ["py", "-3.10"], ["python"]] : [["python3.13"], ["python3.12"], ["python3.11"], ["python3.10"], ["python3"]]) { const v = ok(c[0], [...c.slice(1), "-c", "import sys;print('%d.%d'%sys.version_info[:2])"]); if (v && /^3\.1[0-3]$/.test(v)) return c; } return null; }
function findWhisper() { const env = toolEnv(); return [env.HYPERFRAMES_WHISPER_PATH, "whisper-cli", "/opt/homebrew/bin/whisper-cli", "/usr/local/bin/whisper-cli"].find((p) => p && ok(p, ["--help"]) !== null) ?? null; }

run(async () => {
  const install = args().install, todo = []; const line = (good, name, text) => { console.log(`${good ? "ok     " : "MISSING"} ${name}${text ? ": " + text : ""}`); };
  const node = Number(process.versions.node.split(".")[0]) >= 22; line(node, "Node.js", process.versions.node); if (!node) todo.push("Install Node.js 22 or newer from https://nodejs.org");
  for (const t of ["ffmpeg", "ffprobe"]) { const v = ok(t, ["-version"]); line(v, t, v?.split("\n")[0].split(" ")[2]); if (!v && t === "ffmpeg") todo.push(win ? "Install FFmpeg: winget install Gyan.FFmpeg, then open a new terminal" : process.platform === "darwin" ? "Install FFmpeg: brew install ffmpeg" : "Install FFmpeg with your package manager, such as: sudo apt install ffmpeg"); }
  let py = [toolEnv().HYPERFRAMES_PYTHON, venv].find(voiceReady);
  if (!py && install) { const c = findPython(); if (c) { console.log("Adding the voice packages (about 150 MB)..."); let r = spawnSync(c[0], [...c.slice(1), "-m", "venv", path.join(ROOT, ".venv")], { stdio: "inherit" }); if (!r.status) r = spawnSync(venv, ["-m", "pip", "install", "--quiet", "--disable-pip-version-check", ...PACKAGES], { stdio: "inherit" }); if (voiceReady(venv)) py = venv; } }
  if (py) save({ python: path.relative(ROOT, py).startsWith("..") ? py : path.relative(ROOT, py).replace(/\\/g, "/") });
  line(py, "Voice (Kokoro)", py ?? ""); if (!py) todo.push(findPython() ? "Add the voice: node setup.mjs --install" : `Install Python 3.13${win ? ": winget install Python.Python.3.13" : ""} (3.10 to 3.13 work, 3.14 does not), then: node setup.mjs --install`);
  let wh = findWhisper();
  if (!wh && install && win) { console.log("Downloading the word finder (whisper.cpp, 8 MB)..."); const dir = path.join(ROOT, ".tools/whisper"); fs.mkdirSync(dir, { recursive: true }); const b = Buffer.from(await (await fetch(WHISPER.url)).arrayBuffer());
    if (createHash("sha256").update(b).digest("hex") !== WHISPER.sha256) throw new Error("The whisper.cpp download does not match its known checksum, so it was not used."); const zip = path.join(dir, "whisper.zip"); fs.writeFileSync(zip, b); spawnSync(path.join(process.env.SystemRoot ?? "C:/Windows", "System32/tar.exe"), ["-xf", zip, "-C", dir]); fs.rmSync(zip); const exe = path.join(dir, "Release/whisper-cli.exe"); if (ok(exe, ["--help"]) !== null) { save({ whisper: ".tools/whisper/Release/whisper-cli.exe" }); wh = exe; } }
  line(wh, "Word timing (whisper.cpp)", wh ?? ""); if (!wh) todo.push(win ? "Add word timing: node setup.mjs --install" : process.platform === "darwin" ? "Add word timing: brew install whisper-cpp" : "Word timing: HyperFrames builds whisper.cpp itself on first use; this needs git, cmake and a C++ compiler");
  console.log(todo.length ? "\nTo do:\n- " + todo.join("\n- ") : "\nReady. The first run also downloads HyperFrames, a browser, the voice model and the word model (about 1.2 GB)."); if (todo.length) process.exitCode = 1;
});
