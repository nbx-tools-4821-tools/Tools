#!/usr/bin/env bash
# Vexio setup check: bash setup.sh
# Checks the tools the Vexio skills need and installs what it can without admin rights.
# Prints one line per tool (OK / INSTALLED / MISSING), then, if needed, a PATH line to use.
# Safe to run again: it only installs what is missing.

TOOLS="$HOME/.vexio/tools"; BIN="$HOME/.vexio/bin"
mkdir -p "$TOOLS" "$BIN"
[ -f "$TOOLS/package.json" ] || echo '{"private":true}' > "$TOOLS/package.json"
export PATH="$BIN:$PATH"
case "$(uname -s 2>/dev/null)" in
  Darwin) OS=mac ;; Linux) OS=linux ;; MINGW*|MSYS*|CYGWIN*) OS=windows ;; *) OS=other ;;
esac
missing=0
say(){ printf '%-9s %-14s %s\n' "$1" "$2" "$3"; }

# 1. Node.js (renders the animations)
if command -v node >/dev/null 2>&1 && node -e 'process.exit(Number(process.versions.node.split(".")[0])<18?1:0)' 2>/dev/null; then
  say OK node "$(node -v)"
else
  missing=1
  case $OS in
    mac) say MISSING node "Install the LTS version from https://nodejs.org (one click, then run this again)" ;;
    windows) say MISSING node "Run: winget install OpenJS.NodeJS.LTS  (or download from https://nodejs.org), then restart Claude Code" ;;
    *) say MISSING node "Install Node.js 18 or newer from https://nodejs.org" ;;
  esac
fi

# 2. ffmpeg (cuts and encodes the video). No admin needed: falls back to a private copy.
if command -v ffmpeg >/dev/null 2>&1; then
  say OK ffmpeg "$(command -v ffmpeg)"
elif command -v npm >/dev/null 2>&1; then
  if [ ! -d "$TOOLS/node_modules/ffmpeg-static" ]; then
    (cd "$TOOLS" && npm install --silent --no-audit --no-fund ffmpeg-static >/dev/null 2>&1)
  fi
  FF="$(cd "$TOOLS" && node -e 'process.stdout.write(require("ffmpeg-static")||"")' 2>/dev/null)"
  if [ -n "$FF" ] && [ -f "$FF" ]; then
    if [ $OS = windows ]; then cp -f "$FF" "$BIN/ffmpeg.exe"; else ln -sf "$FF" "$BIN/ffmpeg"; fi
    say INSTALLED ffmpeg "private copy in $BIN"
  else
    missing=1
    case $OS in
      mac) say MISSING ffmpeg "Run: brew install ffmpeg  (or download from https://evermeet.cx/ffmpeg)" ;;
      windows) say MISSING ffmpeg "Run: winget install Gyan.FFmpeg  then restart Claude Code" ;;
      *) say MISSING ffmpeg "Install ffmpeg with your package manager" ;;
    esac
  fi
else
  missing=1; say MISSING ffmpeg "Install Node.js first, then run this again"
fi
if command -v ffprobe >/dev/null 2>&1; then
  say OK ffprobe "$(command -v ffprobe)"
elif command -v npm >/dev/null 2>&1; then
  [ -d "$TOOLS/node_modules/ffprobe-static" ] || (cd "$TOOLS" && npm install --silent --no-audit --no-fund ffprobe-static >/dev/null 2>&1)
  FP="$(cd "$TOOLS" && node -e 'process.stdout.write(require("ffprobe-static").path||"")' 2>/dev/null)"
  if [ -n "$FP" ] && [ -f "$FP" ]; then
    if [ $OS = windows ]; then cp -f "$FP" "$BIN/ffprobe.exe"; else chmod +x "$FP" 2>/dev/null; ln -sf "$FP" "$BIN/ffprobe"; fi
    say INSTALLED ffprobe "private copy in $BIN"
  else
    missing=1; say MISSING ffprobe "Comes with ffmpeg: install ffmpeg as above"
  fi
fi

# 3. Chromium for Playwright (takes the frame screenshots)
if command -v node >/dev/null 2>&1; then
  PWDIR=""
  node -e "require('playwright')" >/dev/null 2>&1 && PWDIR="global"
  if [ -z "$PWDIR" ]; then
    [ -d "$TOOLS/node_modules/playwright" ] || (cd "$TOOLS" && npm install --silent --no-audit --no-fund playwright >/dev/null 2>&1)
    [ -d "$TOOLS/node_modules/playwright" ] && PWDIR="$TOOLS"
  fi
  check='const r=process.argv[1];const p=r==="global"?require("playwright"):require(r+"/node_modules/playwright");p.chromium.launch().then(b=>b.close()).then(()=>process.exit(0),()=>process.exit(1))'
  if [ -n "$PWDIR" ] && node -e "$check" "$PWDIR" >/dev/null 2>&1; then
    say OK chromium "ready"
  elif [ -n "$PWDIR" ]; then
    if [ "$PWDIR" = global ]; then npx --yes playwright install chromium >/dev/null 2>&1; else (cd "$TOOLS" && npx playwright install chromium >/dev/null 2>&1); fi
    if node -e "$check" "$PWDIR" >/dev/null 2>&1; then say INSTALLED chromium "downloaded for Playwright"; else missing=1; say MISSING chromium "Run: npx playwright install chromium"; fi
  else
    missing=1; say MISSING chromium "Could not install Playwright (check the internet connection)"
  fi
fi

# 4. Python 3 with numpy, scipy, soundfile, pillow (sound design, contact sheets)
PY=""; for c in python3 python; do if command -v $c >/dev/null 2>&1 && $c -c 'import sys;sys.exit(sys.version_info<(3,8))' 2>/dev/null; then PY=$c; break; fi; done
if [ -z "$PY" ]; then
  missing=1
  case $OS in
    mac) say MISSING python "Install Python 3 from https://www.python.org/downloads (one click, then run this again)" ;;
    windows) say MISSING python "Run: winget install Python.Python.3.12  then restart Claude Code" ;;
    *) say MISSING python "Install Python 3 with your package manager" ;;
  esac
else
  if ! $PY -c "import numpy, scipy, soundfile, PIL" >/dev/null 2>&1; then
    $PY -m pip install -q --user numpy scipy soundfile pillow >/dev/null 2>&1 \
      || $PY -m pip install -q --user --break-system-packages numpy scipy soundfile pillow >/dev/null 2>&1 \
      || $PY -m pip install -q numpy scipy soundfile pillow >/dev/null 2>&1
  fi
  if $PY -c "import numpy, scipy, soundfile, PIL" >/dev/null 2>&1; then say OK python "$($PY -V 2>&1) with audio libraries"
  else missing=1; say MISSING python-libs "Run: $PY -m pip install --user numpy scipy soundfile pillow"; fi
fi

echo "PATH_PREFIX $BIN"
if [ $missing = 0 ]; then echo "VEXIO READY"; else echo "VEXIO NOT READY: install the MISSING items above, then run this again"; fi
