/* motion-design-video engine
 * A tiny, deterministic motion-graphics runtime for HTML pages rendered frame-by-frame.
 * Everything is a pure function of time t (seconds): the page exposes window.render(t),
 * the renderer calls it for each sub-frame and screenshots. No requestAnimationFrame, no CSS animation.
 *
 * Load it with <script src="engine.js"></script> BEFORE the scene script.
 * Set window.VW / window.VH before loading for vertical (1080x1920) output.
 */
(function (G) {
  const VW = G.VW || 1920, VH = G.VH || 1080, CX = VW / 2, CY = VH / 2;

  // ---------- math ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const P = (t, a, b) => clamp((t - a) / (b - a));          // progress of t through [a,b]
  function bez(x1, y1, x2, y2) {                               // CSS cubic-bezier as a function
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t, dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 8; i++) { const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= (sx(t) - x) / d; } return sy(clamp(t)); };
  }
  // Easing set. io = default "Apple" ease, io2/io3 = snappier (fast middle), out/out2 = arrivals, in/in2 = exits.
  const E = {
    io: bez(.65, 0, .35, 1), io2: bez(.83, 0, .17, 1), io3: bez(.9, 0, .1, 1),
    out: bez(.16, 1, .3, 1), out2: bez(.22, 1, .36, 1), in: bez(.7, 0, .84, 0), in2: bez(.55, 0, 1, .45),
    sine: t => -(Math.cos(Math.PI * t) - 1) / 2, lin: t => t,
  };
  // Damped spring step response (0 -> 1). f = frequency (Hz), z = damping ratio (<1 bounces).
  function spring(dt, f = 2, z = .5) {
    if (dt <= 0) return 0; const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + (z * w / wd) * Math.sin(wd * dt));
  }
  // Keyframes: kf(t, [[t0,v0],[t1,v1,ease],...]); ease applies to the segment ending at that key.
  function kf(t, k) {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) { const [t1, v1, e] = k[i]; if (t <= t1) { const [t0, v0] = k[i - 1]; return lerp(v0, v1, (e || E.io)(P(t, t0, t1))); } }
    return k[k.length - 1][1];
  }
  const bell = (t, c, w) => { const x = (t - c) / w; return Math.abs(x) >= 1 ? 0 : (Math.cos(x * Math.PI) + 1) / 2; };
  const shake = (t, t0, f = 17, dec = 7) => t > t0 ? Math.exp(-(t - t0) * dec) * Math.sin((t - t0) * f) : 0;
  const f2 = v => (+v).toFixed(2);
  // Gaussian temporal smoothing of any keyframed object -> removes every keyframe "corner".
  const GK = [-.12, -.09, -.06, -.03, 0, .03, .06, .09, .12].map(o => [o, Math.exp(-.5 * (o / .05) ** 2)]);
  function sm(fn, t, a = 0, b = 1e9) { const r = {}; let W = 0; GK.forEach(([o, w]) => { const v = fn(clamp(t + o, a, b)); W += w; for (const k in v) r[k] = (r[k] || 0) + v[k] * w; }); for (const k in r) r[k] /= W; return r; }
  function rng(seed) { let s = (Math.imul(seed ^ 0x9E3779B9, 2654435761) ^ (seed << 13)) >>> 0; const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; for (let i = 0; i < 6; i++) f(); return f; }
  const hex2rgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const mix = (a, b, k) => { a = typeof a === 'string' ? hex2rgb(a) : a; b = typeof b === 'string' ? hex2rgb(b) : b; return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`; };

  // ---------- DOM helpers ----------
  function tf(o) {
    const { x = 0, y = 0, z = 0, s = 1, sx = 1, sy = 1, rx = 0, ry = 0, rz = 0 } = o;
    return `translate3d(${f2(x)}px,${f2(y)}px,${f2(z)}px) rotateX(${(+rx).toFixed(3)}deg) rotateY(${(+ry).toFixed(3)}deg) rotateZ(${(+rz).toFixed(3)}deg) scale3d(${(s * sx).toFixed(4)},${(s * sy).toFixed(4)},1)`;
  }
  // S(el,{x,y,z,s,sx,sy,rx,ry,rz,o,blur}) – the one transform setter used everywhere.
  function S(e, o) { e.style.transform = tf(o); if (o.o !== undefined) e.style.opacity = clamp(o.o).toFixed(3); if (o.blur !== undefined) e.style.filter = o.blur > .2 ? `blur(${o.blur.toFixed(2)}px)` : 'none'; }
  function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  function css(e, o) { Object.assign(e.style, o); return e; }
  // show/hide WITHOUT losing an inline display (flex/inline-flex/grid keep centring their content)
  function show(e, v) { if (v) { if (e.style.display === 'none') e.style.display = e._disp || ''; } else if (e.style.display !== 'none') { e._disp = e.style.display; e.style.display = 'none'; } }
  function group(parent) { return el('div', 'g', parent); }

  // ---------- stage + camera ----------
  // Builds #root > #bg (2D) > #view(perspective) > #world(preserve-3d) > #ovl (2D) > #grain
  function stage({ per = 2000, bg = '#ECEBE6', grain = .05, grainBlend = 'multiply' } = {}) {
    const st = document.createElement('style');
    st.textContent = `*{box-sizing:border-box;margin:0;padding:0}html,body{width:${VW}px;height:${VH}px;overflow:hidden;background:${bg}}
#root{position:absolute;inset:0;overflow:hidden;background:${bg}}.layer{position:absolute;inset:0}
#view{position:absolute;inset:0;perspective:${per}px;perspective-origin:50% 50%}
#world{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}
.g{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}.g>*{position:absolute}.abs{position:absolute}
.kt{position:absolute;white-space:nowrap}.kt .ln{display:block;white-space:nowrap}.kt .ch{display:inline-block}
#grain{position:absolute;inset:-256px;pointer-events:none}`;
    document.head.appendChild(st);
    const root = el('div', '', document.body); root.id = 'root';
    const bgl = el('div', 'layer', root); bgl.id = 'bg';
    const view = el('div', 'layer', root); view.id = 'view';
    const world = el('div', '', view); world.id = 'world';
    const ovl = el('div', 'layer', root); ovl.id = 'ovl';
    const gr = el('div', '', root); gr.id = 'grain'; css(gr, { opacity: grain, mixBlendMode: grainBlend });
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const im = g.createImageData(256, 256); const r = rng(7);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.floor(150 + r() * 105); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); gr.style.backgroundImage = `url(${c.toDataURL()})`;
    const cam = { tx: 0, ty: 0, tz: 0, d: 0, yaw: 0, pitch: 0, roll: 0 };
    const S0 = {
      root, bg: bgl, view, world, ovl, grain: gr, per, cam,
      // apply a camera {tx,ty,d,yaw,pitch,roll}: d>0 = closer, +pitch = view from below, -pitch = looking down
      setCamera(c) {
        Object.assign(cam, { tx: 0, ty: 0, tz: 0, d: 0, yaw: 0, pitch: 0, roll: 0 }, c);
        world.style.transform = `translateZ(${f2(cam.d)}px) rotateX(${cam.pitch.toFixed(3)}deg) rotateY(${cam.yaw.toFixed(3)}deg) rotateZ(${cam.roll.toFixed(3)}deg) translate3d(${f2(-cam.tx)}px,${f2(-cam.ty)}px,${f2(-cam.tz)}px)`;
      },
      toCam(x, y, z = 0) {
        let px = x - cam.tx, py = y - cam.ty, pz = z - cam.tz; const r = Math.PI / 180;
        let a = cam.roll * r;[px, py] = [px * Math.cos(a) - py * Math.sin(a), px * Math.sin(a) + py * Math.cos(a)];
        a = cam.yaw * r;[px, pz] = [px * Math.cos(a) + pz * Math.sin(a), -px * Math.sin(a) + pz * Math.cos(a)];
        a = cam.pitch * r;[py, pz] = [py * Math.cos(a) - pz * Math.sin(a), py * Math.sin(a) + pz * Math.cos(a)];
        return { x: px, y: py, z: pz + cam.d };
      },
      // project a world point to screen pixels; use for 2D shadows/labels that must track 3D objects
      proj(x, y, z = 0) { const p = S0.toCam(x, y, z); const k = per / Math.max(30, per - p.z); return { x: CX + p.x * k, y: CY + p.y * k, k, z: p.z }; },
      tickGrain(t) { const fi = Math.floor(t * 60 + 1e-6); gr.style.transform = `translate(${(fi * 73) % 256}px,${(fi * 151) % 256}px)`; },
    };
    return S0;
  }
  // Dot grid that lives in 2D but follows the camera (large 3D planes get clipped by Chrome – never use them).
  function dotGrid(parent, { color = '#C4C1B8', gap = 40, r = 1.8 } = {}) {
    const d = el('div', 'layer', parent); css(d, { backgroundImage: `radial-gradient(circle,${color} ${r}px,rgba(0,0,0,0) ${r + .5}px)` });
    return { el: d, update(st) { const c = st.cam, k = st.per / (st.per - c.d), g = gap * k; d.style.backgroundSize = `${f2(g)}px ${f2(g)}px`; const ox = ((CX - c.tx * k - g / 2) % g + g) % g, oy = ((CY - c.ty * k - g / 2) % g + g) % g; d.style.backgroundPosition = `${f2(ox)}px ${f2(oy)}px`; } };
  }

  // ---------- kinetic type (per-letter spring, no masks – masks show a hard line) ----------
  function kText(parent, lines, { size = 96, color = '#111', weight = 720, ls = '-0.05em', lh = 1.0, font = 'inherit' } = {}) {
    const box = el('div', 'kt', parent); css(box, { fontSize: size + 'px', fontWeight: weight, letterSpacing: ls, lineHeight: lh, color, fontFamily: font });
    const chars = []; let w = 0;
    lines.forEach(line => { const ln = el('div', 'ln', box); line.forEach(item => { const [txt, col] = Array.isArray(item) ? item : [item]; const ws = el('span', '', ln);
      [...txt].forEach((c, k) => { const s = el('span', 'ch', ws); s.textContent = c === ' ' ? ' ' : c; s.dataset.w = w; s.dataset.k = k; if (col) s.style.color = col; chars.push(s); }); w++; ln.appendChild(document.createTextNode(' ')); }); });
    return { box, chars, size, words: w };
  }
  // in: wt[wordIndex] start times; out: tout start time (optional)
  function kAnim(T, t, wt, tout, { stag = .03, dy = .5, f = 2.6, z = .6, blur = 14, od = .24, ostag = .01 } = {}) {
    T.chars.forEach((c, i) => {
      const t0 = wt[Math.min(+c.dataset.w, wt.length - 1)] + (+c.dataset.k) * stag, dt = t - t0; if (dt < 0) { c.style.opacity = 0; return; }
      const p = spring(dt, f, z); let y = (1 - p) * dy * T.size, o = clamp(dt / .1), b = Math.max(0, blur * (1 - dt / .2)), s = lerp(.85, 1, clamp(p, 0, 1.2));
      if (tout !== undefined) { const q = E.in2(P(t, tout + i * ostag, tout + i * ostag + od)); y -= q * .3 * T.size; o *= 1 - q; b += q * 14; s *= 1 - .06 * q; }
      S(c, { y, s, o, blur: b });
    });
  }
  function placeK(T, x, y, align = 'left') { const w = T.box.offsetWidth, h = T.box.offsetHeight; T.box.style.left = f2(align === 'left' ? x : align === 'center' ? x - w / 2 : x - w) + 'px'; T.box.style.top = f2(y - h / 2) + 'px'; T.w = w; T.h = h; }

  // ---------- spring-smoothed layout ("FLIP for a pure timeline") ----------
  // targetsFn(t) returns a flat {key:number}. Every key follows its target through a damped spring,
  // pre-simulated once, so responsive reflows / resizes animate like real UI. Read with L(key,t).
  function layoutSim(targetsFn, { T = 16, f = 3.4, z = .86, st = 1 / 300, dt = 1 / 1200 } = {}) {
    const n = Math.round(T / st) + 1, t0 = targetsFn(0), keys = Object.keys(t0), X = {}, V = {};
    keys.forEach(k => { X[k] = t0[k]; V[k] = 0; });
    const data = keys.map(() => new Float32Array(n)), w = 2 * Math.PI * f, sub = Math.round(st / dt), ix = {};
    keys.forEach((k, j) => ix[k] = j);
    for (let i = 0; i < n; i++) { keys.forEach((k, j) => data[j][i] = X[k]); for (let s = 0; s < sub; s++) { const tg = targetsFn(i * st + s * dt); keys.forEach(k => { const a = w * w * (tg[k] - X[k]) - 2 * z * w * V[k]; V[k] += a * dt; X[k] += V[k] * dt; }); } }
    return (k, t) => { const d = data[ix[k]]; if (!d) throw new Error('layout key ' + k); const u = clamp(t / st, 0, n - 1.001), i = Math.floor(u), fr = u - i; return d[i] * (1 - fr) + d[i + 1] * fr; };
  }
  // drop-in for UI blocks: scale from 1.12 with a lift shadow, landing on a spring
  const drop = (t, t0, f = 2.8, z = .55) => { const p = spring(t - t0, f, z); return { p, o: clamp((t - t0) / .07), s: lerp(1.12, 1, clamp(p, 0, 1.2)), lift: 1 - clamp(p) }; };

  // ---------- cursor with label tag, presses and click ripples ----------
  function cursor(world, { ink = '#111', accent = '#FF5B23', scale = 1.45 } = {}) {
    const g = group(world); const c = el('div', '', g); css(c, { left: '-4px', top: '-3px', transformOrigin: '4px 3px' });
    c.innerHTML = `<svg width="34" height="40" viewBox="0 0 34 40"><path d="M4 3 L4 31 L11.5 24.5 L16.5 36 L21.5 33.8 L16.6 22.6 L26.5 22.2 Z" fill="${ink}" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
    const tag = el('div', '', g); css(tag, { left: '24px', top: '34px', height: '28px', padding: '0 11px', borderRadius: '9px', background: accent, color: '#fff', fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', whiteSpace: 'nowrap', transformOrigin: '0 0' });
    const rip = el('div', '', world); css(rip, { width: '80px', height: '80px', borderRadius: '50%', border: `3px solid ${accent}` });
    let path = [], clicks = [], presses = [], labels = [], vis = [[0, 1e9]];
    const api = {
      g, tag,
      // path: [[t,x,y],...] waypoints (hold = repeat a point). Moves use E.io with a slight natural arc.
      setPath(p) { path = p; }, setClicks(c) { clicks = c; }, setPresses(p) { presses = p; },
      setLabels(l) { labels = l; },             // [[t,'Draw'],[1.1,'Build'],...]
      setVisible(v) { vis = v; },               // [[tIn,tOut],...] fades .15s at each edge
      at(t) {
        let i = 0; while (i < path.length - 2 && t > path[i + 1][0]) i++; const a = path[i], b = path[i + 1] || a; const u = E.io(P(t, a[0], b[0]));
        const dx = b[1] - a[1], dy = b[2] - a[2], L = Math.hypot(dx, dy) || 1, bow = Math.sin(Math.PI * u) * Math.min(60, L * .12);
        return { x: lerp(a[1], b[1], u) - dy / L * bow, y: lerp(a[2], b[2], u) + dx / L * bow };
      },
      render(t) {
        const p = api.at(t); const o = vis.reduce((m, [a, b]) => Math.max(m, clamp((t - a) / .15) * clamp((b - t) / .15)), 0);
        show(g, o > 0); if (o <= 0) { show(rip, false); return; }
        const pr = Math.max(0, ...presses.map(([a, b]) => clamp((t - a) / .04) * clamp((b - t) / .04)), ...clicks.map(k => bell(t, k, .06)));
        S(g, { x: p.x, y: p.y, z: 40, s: scale, o }); S(c, { s: 1 - .14 * pr });
        let lab = ''; labels.forEach(([lt, txt]) => { if (t >= lt) lab = txt; }); if (tag.textContent !== lab) tag.textContent = lab; show(tag, !!lab);
        const ch = labels.reduce((m, [lt]) => Math.max(m, bell(t, lt + .04, .1)), 0); S(tag, { s: 1 - .25 * ch });
        const ks = [...clicks, ...presses.map(p => p[1])]; const k = ks.find(k => t > k && t < k + .45); show(rip, k !== undefined);
        if (k !== undefined) { const pp = api.at(k), q = P(t, k, k + .45); S(rip, { x: pp.x - 40, y: pp.y - 40, z: 30, s: lerp(.2, 1.3, E.out(q)), o: (1 - q) * .9 }); }
      },
    };
    return api;
  }

  // ---------- morphing device: browser window <-> phone <-> logo tile ----------
  // One element that changes shape is the backbone of a single-shot film. render({W,H,X0,Y0,R,phone,tile}).
  // dark themes: pass page/chrome/line/urlBg dark, fg light (status bar text), bezel near-black
  function device(world, { ink = '#111', accent = '#FF5B23', page = '#FFFFFF', chrome = '#FAFAF8', line = '#DEDCD5', url = 'yoursite.com', gray = '#77756F', fg = null, bezel = null, urlBg = '#EFEEEA' } = {}) {
    fg = fg || ink; bezel = bezel || ink;
    const G0 = group(world);
    const rims = [...Array(10)].map((_, i) => { const d = el('div', '', G0); d.style.transform = `translateZ(${f2(-(i + .5) * 3.2)}px)`; return d; });
    const frame = el('div', '', G0); css(frame, { overflow: 'hidden', background: page });
    const draft = el('div', '', G0); css(draft, { border: `2.5px dashed ${accent}`, background: 'rgba(255,91,35,.06)', borderRadius: '14px' });
    const bar = el('div', 'abs', frame); css(bar, { left: 0, top: 0, right: 0, height: '44px', borderBottom: `1px solid ${line}`, background: chrome });
    bar.innerHTML = `<div class="dots abs" style="left:18px;top:16px;display:flex;gap:8px">${[0, 1, 2].map(() => `<i style="display:block;width:12px;height:12px;border-radius:50%;background:${line}"></i>`).join('')}</div>
 <div class="url abs" style="left:50%;top:9px;width:300px;margin-left:-150px;height:26px;border-radius:13px;background:${urlBg};font-size:13px;font-weight:550;color:${gray};display:flex;align-items:center;justify-content:center;gap:6px"><svg width="11" height="11" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2" fill="${gray}"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="${gray}" stroke-width="2.4" fill="none"/></svg>${url}</div>
 <div class="stat abs" style="left:0;right:0;top:0;height:54px;opacity:0"><div style="position:absolute;left:0;top:0;width:calc(50% - 55px);height:54px;display:flex;align-items:center;justify-content:center;padding-left:16px;font-size:16px;font-weight:650;letter-spacing:-0.01em;color:${fg}">9:41</div>
  <div style="position:absolute;right:0;top:0;width:calc(50% - 55px);height:54px;display:flex;align-items:center;justify-content:center;gap:6px;padding-right:16px"><svg width="18" height="12"><rect x="0" y="8" width="3" height="4" rx="1" fill="${fg}"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="${fg}"/><rect x="10" y="3" width="3" height="9" rx="1" fill="${fg}"/><rect x="15" y="0" width="3" height="12" rx="1" fill="${fg}"/></svg><svg width="26" height="13"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="${fg}" opacity=".4"/><rect x="2.5" y="2.5" width="16" height="8" rx="2" fill="${fg}"/><rect x="23.5" y="4.5" width="1.6" height="4" rx=".8" fill="${fg}" opacity=".4"/></svg></div></div>`;
    const content = el('div', 'abs', frame); css(content, { left: 0, right: 0, bottom: 0, overflow: 'hidden' });
    const pageEl = el('div', 'abs', content); css(pageEl, { left: 0, top: 0, width: '100%', height: '3000px' });
    const island = el('div', 'abs', frame); css(island, { top: '11px', left: '50%', width: '110px', height: '32px', marginLeft: '-55px', borderRadius: '16px', background: bezel, opacity: 0 });
    const bezelEl = el('div', 'abs', frame); css(bezelEl, { inset: 0, pointerEvents: 'none' });
    const tileFace = el('div', 'abs', frame); css(tileFace, { inset: 0, background: accent, opacity: 0 });
    const tileLayer = el('div', 'abs', frame); css(tileLayer, { inset: 0 });            // put the logo mark here
    const sheen = el('div', 'abs', frame); css(sheen, { inset: 0, background: 'linear-gradient(115deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.45) 48%,rgba(255,255,255,0) 60%)', backgroundSize: '300% 100%', opacity: 0 });
    const ACC = hex2rgb(accent), INKr = hex2rgb(ink);
    return {
      g: G0, frame, page: pageEl, content, bar, tileLayer, draft,
      // phone: 0..1 morph to phone, tile: 0..1 morph to logo tile, sheenP: 0..1 light sweep, drafting: dashed rect mode
      render({ W, H, X0, Y0, R = 14, phone = 0, tile = 0, s = 1, rx = 0, ry = 0, rz = 0, drafting = false, scroll = 0, sheenP = -1, pageOpacity = 1, shadow = .35 }) {
        show(draft, drafting); show(frame, !drafting);
        S(G0, { x: X0 + W / 2, y: Y0 + H / 2, s, rx, ry, rz });
        const box = { left: f2(-W / 2) + 'px', top: f2(-H / 2) + 'px', width: f2(W) + 'px', height: f2(H) + 'px', borderRadius: f2(R) + 'px' };
        css(draft, box); css(frame, Object.assign({}, box, { boxShadow: `0 40px 80px -30px rgba(50,40,30,${f2(shadow * (1 - .7 * tile))}),0 2px 6px rgba(0,0,0,.06)` }));
        const bz = lerp(0, 13, phone) * (1 - tile); show(bezelEl, phone > 0);
        bezelEl.style.borderRadius = f2(R) + 'px'; bezelEl.style.boxShadow = `inset 0 0 0 ${f2(bz)}px ${bezel}, inset 0 0 0 ${f2(bz + 1.5)}px #3A3A3E`;
        const rimC = tile > 0 ? mix([58, 58, 62], ACC.map(v => v * .82), tile) : '#3A3A3E';
        rims.forEach((r, i) => { show(r, phone > .01); css(r, Object.assign({}, box, { border: `4px solid ${i === 4 ? (tile > 0 ? mix([138, 136, 130], ACC.map(v => Math.min(255, v + 40)), tile) : '#8A8882') : rimC}`, opacity: f2(phone) })); });
        const barH = lerp(44, 48, phone); css(bar, { height: f2(barH) + 'px', background: phone > 0 ? mix(hex2rgb(chrome), hex2rgb(page), phone) : chrome, borderBottomColor: `rgba(${hex2rgb(line).join(',')},${f2(1 - phone)})`, opacity: f2(pageOpacity) });
        bar.querySelector('.dots').style.opacity = f2(1 - phone * 2); bar.querySelector('.url').style.opacity = f2(1 - phone * 2); bar.querySelector('.stat').style.opacity = f2(clamp(phone * 2 - 1));
        island.style.opacity = f2(clamp(phone * 2 - .8) * (1 - tile)); S(island, { s: lerp(.6, 1, clamp(phone * 2 - .8)) });
        content.style.top = f2(barH) + 'px'; pageEl.style.opacity = f2(pageOpacity); S(pageEl, { y: -scroll });
        tileFace.style.opacity = f2(E.io(P(tile, .35, .85)));
        sheen.style.opacity = sheenP > 0 && sheenP < 1 ? 1 : 0; sheen.style.backgroundPosition = `${f2(lerp(130, -30, E.io(clamp(sheenP))))}% 0`;
      },
    };
  }

  // ---------- 3D slab (thick card / tile / icon) ----------
  function slab(parent, { w, h, r, depth = 20, n = 5, front = '', fs = {}, rim = 'rgba(0,0,0,.15)', back = null }) {
    const g = group(parent);
    for (let i = 0; i < n; i++) { const d = el('div', '', g); const k = n > 1 ? i / (n - 1) : 0; css(d, { left: -w / 2 + 'px', top: -h / 2 + 'px', width: w + 'px', height: h + 'px', borderRadius: r + 'px', border: `3px solid ${typeof rim === 'function' ? rim(k) : rim}`, transform: `translateZ(${f2(depth / 2 - (i + .5) * depth / n)}px)` }); }
    if (back) { const b = el('div', '', g); css(b, { left: -w / 2 + 'px', top: -h / 2 + 'px', width: w + 'px', height: h + 'px', borderRadius: r + 'px', background: back, transform: `translateZ(${f2(-depth / 2)}px) rotateY(180deg)`, backfaceVisibility: 'hidden' }); }
    const f = el('div', '', g); css(f, Object.assign({ left: -w / 2 + 'px', top: -h / 2 + 'px', width: w + 'px', height: h + 'px', borderRadius: r + 'px', overflow: 'hidden', transform: `translateZ(${f2(depth / 2)}px)`, backfaceVisibility: 'hidden' }, fs)); f.innerHTML = front;
    return { g, f };
  }


  // ---------- brand marks (every brand gets its own logo) ----------
  // A mark = 2–5 parts, each an SVG fragment in a 100×100 box using currentColor, optional opacity `o`.
  // Design one from the product idea (preferred) or let autoMark derive a distinct one from the brand name.
  function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const MARKS = {
    arcs: r => { const rot = Math.floor(r() * 8) * 45; return [38, 26, 14].map((R, k) => ({ svg: `<path transform="rotate(${rot + k * 70} 50 50)" d="M${50 - R} 50 A${R} ${R} 0 0 1 ${50 + R} 50" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>`, o: [1, .7, .45][k] })); },
    petal: r => { const lean = r() > .5; return [0, 90, 180, 270].map((a, i) => ({ svg: `<path transform="rotate(${a} 50 50)" d="${lean ? 'M50 50 C50 26 62 10 88 10 C88 34 74 50 50 50Z' : 'M50 50 L50 12 A38 38 0 0 1 88 50 Z'}"/>`, o: i % 2 ? .55 : 1 })); },
    stack: r => { const right = r() > .5; return [64, 48, 30].map((w, i) => ({ svg: `<rect x="${right ? 82 - w : 18}" y="${20 + i * 24}" width="${w}" height="16" rx="8"/>`, o: [1, .7, .45][i] })); },
    orbit: r => { const a = r() * Math.PI * 2; return [{ svg: '<circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-width="11"/>' }, { svg: `<circle cx="${(50 + 30 * Math.cos(a)).toFixed(1)}" cy="${(50 + 30 * Math.sin(a)).toFixed(1)}" r="11"/>` }, { svg: '<circle cx="50" cy="50" r="9"/>', o: .55 }]; },
    fold: r => { const rot = Math.floor(r() * 4) * 90; return [{ svg: `<path transform="rotate(${rot} 50 50)" d="M50 12 L86 78 L50 78Z"/>` }, { svg: `<path transform="rotate(${rot} 50 50)" d="M50 12 L14 78 L50 78Z"/>`, o: .55 }, { svg: `<rect transform="rotate(${rot} 50 50)" x="14" y="84" width="72" height="8" rx="4"/>` }]; },
    split: r => { const off = 6 + r() * 6; return [{ svg: `<path d="M${15 - off} 46 A35 35 0 0 1 ${85 - off} 46 Z"/>` }, { svg: `<path d="M${15 + off} 56 A35 35 0 0 0 ${85 + off} 56 Z"/>`, o: .55 }]; },
    spark: r => { const tw = r() * 45; return [0, 90, 180, 270].map((a, i) => ({ svg: `<path transform="rotate(${a + tw} 50 50)" d="M50 6 L59 41 L50 50 L41 41Z"/>`, o: i % 2 ? .6 : 1 })).concat([{ svg: '<circle cx="50" cy="50" r="7"/>' }]); },
    blocks: r => { const k = Math.floor(r() * 3); const L = [[[12, 12, 34, 76], [54, 12, 34, 34], [54, 54, 34, 34]], [[12, 12, 76, 34], [12, 54, 34, 34], [54, 54, 34, 34]], [[12, 12, 48, 48], [66, 12, 22, 48], [12, 66, 76, 22]]][k]; return L.map(([x, y, w, h], i) => ({ svg: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/>`, o: i === 1 ? .55 : 1 })); },
    monogram: (r, name) => { const ch = (String(name).trim()[0] || 'A').toUpperCase(); return [{ svg: `<text x="46" y="78" text-anchor="middle" font-size="80" font-weight="800" letter-spacing="-4" font-family="IT,Inter Tight,Helvetica,Arial,sans-serif" fill="currentColor">${ch}</text>` }, { svg: `<circle cx="84" cy="74" r="9"/>`, o: .6 }]; },
  };
  function autoMark(name, family) { const h = hash(name), fams = Object.keys(MARKS), f = family || fams[h % fams.length]; return { family: f, parts: MARKS[f](rng(h), name) }; }
  // static SVG (nav logo, favicon, footer)
  function markSVG(spec, size, color) { return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="color:${color};overflow:visible" fill="currentColor">${spec.parts.map(p => `<g opacity="${p.o ?? 1}">${p.svg}</g>`).join('')}</svg>`; }
  // animated mark: each part flies in from around the centre and springs into place
  function markLayer(parent, spec, { size = 150, color = '#fff' } = {}) {
    const wrap = el('div', 'abs', parent); css(wrap, { width: size + 'px', height: size + 'px', left: 0, top: 0 });
    const parts = spec.parts.map(p => { const s = el('div', 'abs', wrap, `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="color:${color};overflow:visible" fill="currentColor"><g opacity="${p.o ?? 1}">${p.svg}</g></svg>`); css(s, { left: 0, top: 0, width: size + 'px', height: size + 'px', transformOrigin: '50% 50%' }); return s; });
    return {
      el: wrap, size,
      render(t, t0, { stag = .07, x = 0, y = 0 } = {}) {
        S(wrap, { x, y });
        parts.forEach((s, i) => { const ti = t0 + i * stag, p = clamp(spring(t - ti, 2.8, .5), 0, 1.2), a = (i / parts.length) * Math.PI * 2 + .6, q = 1 - clamp(p);
          S(s, { x: Math.cos(a) * q * size * .35, y: Math.sin(a) * q * size * .35, s: lerp(.3, 1, p), rz: q * -70, o: clamp((t - ti) / .06) }); });
      },
    };
  }

  G.M = { VW, VH, CX, CY, clamp, lerp, P, bez, E, spring, kf, bell, shake, f2, sm, rng, mix, hex2rgb, tf, S, el, css, show, group, stage, dotGrid, kText, kAnim, placeK, layoutSim, drop, cursor, device, slab, hash, autoMark, markSVG, markLayer };
})(window);
