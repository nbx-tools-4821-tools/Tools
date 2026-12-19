#!/usr/bin/env node
// Frame renderer with real motion blur: each output frame = average of SUB sub-frame screenshots
// spread over a 180° shutter. Usage:
//   node render.js --page <proj>/web/index.html --out <proj>/frames [--w 1920 --h 1080 --fps 60 --sub 6 --dur 14.8] [--worker 0 --workers 4]
// Skips frames that already exist, so re-running resumes after a crash.
const path = require('path'), fs = require('fs'), { createRequire } = require('module');
const A = {}; process.argv.slice(2).forEach((v, i, a) => { if (v.startsWith('--')) A[v.slice(2)] = a[i + 1]; });
const page = path.resolve(A.page || 'web/index.html'), OUT = path.resolve(A.out || 'frames');
const W = +(A.w || 1920), H = +(A.h || 1080), FPS = +(A.fps || 60), SUB = +(A.sub || 6), SHUTTER = +(A.shutter || 0.5);
const w = +(A.worker || 0), n = +(A.workers || 1);
const req = createRequire(path.dirname(page) + '/');
const load = m => { try { return req(m); } catch (e) { return require(m); } };
const { chromium } = load('playwright'), sharp = load('sharp');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.setDefaultTimeout(180000);
  p.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await p.goto('file://' + page + `?w=${W}&h=${H}`);
  await p.evaluate(() => window.ready);
  const DUR = +(A.dur || await p.evaluate(() => window.DURATION || 15));
  const total = Math.round(DUR * FPS);
  // warm-up: first paints of complex layers can come out incomplete; render a few times and throw away
  for (const wt of [0, DUR * .2, DUR * .4, DUR * .6, DUR * .8, 0]) { await p.evaluate(t => render(t), wt); await p.screenshot({ type: 'png' }); }
  const acc = new Float32Array(W * H * 3); const t0 = Date.now(); let done = 0;
  for (let f = +(A.from || 0); f < +(A.to || total); f++) {
    if (f % n !== w) continue;
    const file = `${OUT}/f_${String(f).padStart(5, '0')}.png`; if (fs.existsSync(file)) continue;
    acc.fill(0);
    for (let s = 0; s < SUB; s++) {
      const t = Math.max(0, f / FPS + (SUB > 1 ? ((s + .5) / SUB - .5) * SHUTTER / FPS : 0));
      await p.evaluate(t => render(t), t);
      const { data } = await sharp(await p.screenshot({ type: 'png' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let i = 0; i < data.length; i++) acc[i] += data[i];
    }
    const o = Buffer.alloc(W * H * 3); for (let i = 0; i < o.length; i++) o[i] = Math.min(255, Math.round(acc[i] / SUB));
    await sharp(o, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 1 }).toFile(file + '.tmp.png');
    fs.renameSync(file + '.tmp.png', file);
    if (++done % 25 === 0) console.log(`w${w} f${f}/${total} ${((Date.now() - t0) / done / 1000).toFixed(2)}s/frame`);
  }
  await b.close(); console.log(`w${w} done (${total} frames total)`);
})().catch(e => { console.error('RENDER FAIL', e.message); process.exit(1); });
