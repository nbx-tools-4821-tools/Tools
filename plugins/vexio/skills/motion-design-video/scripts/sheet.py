#!/usr/bin/env python3
"""Contact sheet for QA: sheet.py <dir> <out.jpg> [--cols 6] [--tw 480] [--every 1] [--glob 's_*.jpg']
Looks at every image in <dir> (sorted) and tiles them so the whole film can be checked at a glance."""
import sys, glob, os, argparse
from PIL import Image, ImageDraw
ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('out'); ap.add_argument('--cols', type=int, default=6)
ap.add_argument('--tw', type=int, default=480); ap.add_argument('--every', type=int, default=1); ap.add_argument('--glob', default='*.*')
a = ap.parse_args()
fs = sorted(f for f in glob.glob(os.path.join(a.dir, a.glob)) if f.lower().endswith(('.png', '.jpg', '.jpeg')))[::a.every]
if not fs: sys.exit('no images')
im0 = Image.open(fs[0]); th = round(a.tw * im0.height / im0.width); rows = (len(fs) + a.cols - 1) // a.cols
S = Image.new('RGB', (a.tw * a.cols, th * rows), 'black'); d = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    x, y = (i % a.cols) * a.tw, (i // a.cols) * th
    S.paste(Image.open(f).convert('RGB').resize((a.tw, th)), (x, y)); d.text((x + 6, y + 4), os.path.basename(f), fill=(255, 60, 0))
S.save(a.out, quality=85); print(a.out, len(fs), 'tiles')
