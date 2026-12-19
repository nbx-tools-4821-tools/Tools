#!/usr/bin/env node
// Quick QA stills (no blur): node still.js --page web/index.html --outdir qa [--w 1920 --h 1080] 0.5 1.2 3.4 ...
const path = require('path'), fs = require('fs'), { createRequire } = require('module');
const A = {}, T = []; const av = process.argv.slice(2); for (let i = 0; i < av.length; i++) { if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; } else T.push(av[i]); }
const page = path.resolve(A.page || 'web/index.html'), OUT = path.resolve(A.outdir || 'qa'), W = +(A.w || 1920), H = +(A.h || 1080);
const req = createRequire(path.dirname(page) + '/'); const load = m => { try { return req(m); } catch (e) { return require(m); } };
const { chromium } = load('playwright'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', e => console.log('PAGE ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.goto('file://' + page + `?w=${W}&h=${H}`); await p.evaluate(() => window.ready);
  for (const t of [0, 1, 0]) { await p.evaluate(t => render(t), t); await p.screenshot({ type: 'png' }); }
  for (const t of T) { await p.evaluate(t => render(t), +t); await p.screenshot({ path: `${OUT}/s_${(+t).toFixed(2)}.jpg`, type: 'jpeg', quality: 85 }); }
  await b.close(); console.log(`wrote ${T.length} stills to ${OUT}`);
})();
