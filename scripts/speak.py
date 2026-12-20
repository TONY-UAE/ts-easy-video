"""Speaks many lines with the voice model loaded once. HyperFrames' own command loads it again for every line.

usage: python speak.py jobs.json
jobs.json: {"model": path, "voices": path, "voice": name, "speed": number, "lang": code, "lines": [{"text": ..., "out": path}]}
"""
import json
import os
import sys

import kokoro_onnx
import soundfile

with open(sys.argv[1], encoding="utf-8") as f:
    job = json.load(f)
kokoro = kokoro_onnx.Kokoro(job["model"], job["voices"])
for i, line in enumerate(job["lines"], 1):
    sound, rate = kokoro.create(line["text"], voice=job["voice"], speed=job["speed"], lang=job["lang"])
    part = line["out"] + ".part.wav"
    soundfile.write(part, sound, rate, subtype="PCM_16")
    os.replace(part, line["out"])  # a line is either complete or not there
    if i % 10 == 0 or i == len(job["lines"]):
        print(f"  {i} of {len(job['lines'])} lines spoken", flush=True)
