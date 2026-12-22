#!/usr/bin/env bash
# Prepares the studio on a fresh machine. Needs Node 20+, Python 3.10-3.12 and ffmpeg. Takes a few minutes.
set -euo pipefail
cd "$(dirname "$0")"
npm install --no-audit --no-fund
mkdir -p models build
if command -v uv >/dev/null; then uv venv -q --python 3.12 models/venv && uv pip install -q --python models/venv/bin/python -r requirements.txt
else python3 -m venv models/venv && models/venv/bin/pip install -q -r requirements.txt; fi
# Kokoro-82M voice model (Apache 2.0)
for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -s "models/$f" ] || curl -fL --retry 4 -o "models/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"; done
bash data/build.sh
echo "Ready. Try: node render.mjs ocean-cable --sheet 24"
