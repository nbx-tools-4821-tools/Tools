#!/bin/bash
# Scaffold a project: new_project.sh <dir>
# Creates <dir>/web/{index.html,engine.js} from the template + installs fonts/sharp/playwright locally if missing.
set -e
D=$1; HERE=$(cd "$(dirname "$0")" && pwd); SK=$(dirname "$HERE")
mkdir -p "$D/web" "$D/audio" "$D/qa" "$D/frames"
cp "$HERE/engine.js" "$D/web/engine.js"
cp "$HERE/products3d.js" "$D/web/products3d.js"   # optional 3D models; only <script> it in when the film needs them
[ -f "$D/web/index.html" ] || cp "$SK/assets/template/index.html" "$D/web/index.html"
cd "$D/web"
need=""
[ -d node_modules/@fontsource-variable/inter-tight ] || need="$need @fontsource-variable/inter-tight"
node -e "require('sharp')" 2>/dev/null || [ -d node_modules/sharp ] || need="$need sharp"
node -e "require('playwright')" 2>/dev/null || [ -d node_modules/playwright ] || need="$need playwright"
if [ -n "$need" ]; then [ -f package.json ] || echo '{"private":true}' > package.json; npm install --silent --no-audit --no-fund $need; fi
node -e "const {chromium}=(()=>{try{return require('$D/web/node_modules/playwright')}catch(e){return require('playwright')}})();chromium.launch().then(b=>{console.log('chromium ok');return b.close()}).catch(e=>{console.log('chromium missing -> run: npx playwright install chromium');process.exit(1)})"
python3 -c "import numpy, scipy, soundfile, PIL" 2>/dev/null || pip install -q numpy scipy soundfile pillow
command -v ffmpeg >/dev/null || echo "WARNING: ffmpeg not found (needed for encode.sh)"
echo "project ready: $D"
