// 3D package + Echo Dot (three.js r160, global THREE). Pure: BOX.render(state) draws one frame.
(function (G) {
  const T = THREE;
  const CT = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const CTL = (w, h, draw) => { const t = CT(w, h, draw); t.colorSpace = T.NoColorSpace; return t; };   // data textures (bump)
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const A = G.AMZ;
  // draw the real Amazon logo (letters + smile) into a canvas context, logo box 603x182 at (x,y) scaled s
  function drawLogo(g, x, y, s, ink, smileCol, lettersOn = true) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (lettersOn) { g.fillStyle = ink; g.fill(new Path2D(A.zmon)); g.fill(new Path2D(A.a)); g.save(); g.translate(A.a2dx, 0); g.fill(new Path2D(A.a)); g.restore(); }
    g.fillStyle = smileCol || ink; g.fill(new Path2D(A.smile)); g.fill(new Path2D(A.arrow)); g.restore();
  }
  function drawSmile(g, cx, cy, s, col) { g.save(); g.translate(cx, cy); g.scale(s, s); g.translate(-232, -150); g.fillStyle = col; g.fill(new Path2D(A.smile)); g.fill(new Path2D(A.arrow)); g.restore(); }
  G.drawAmzLogo = drawLogo; G.drawAmzSmile = drawSmile;

  // ---------- materials ----------
  function kraftDraw(g, w, h, seed, { base = [172, 124, 78], print = null, flutes = true, edge = true } = {}) {
    const r = rng(seed); g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    // large soft tone variation
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, rr = 80 + r() * 260; const gr = g.createRadialGradient(x, y, 0, x, y, rr); const d = r() < .5 ? '255,235,205' : '90,55,25'; gr.addColorStop(0, `rgba(${d},${(.05 + r() * .06).toFixed(3)})`); gr.addColorStop(1, `rgba(${d},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    // fibres
    for (let i = 0; i < w * h / 70; i++) { const x = r() * w, y = r() * h, l = 2 + r() * 9, a = r() * Math.PI; g.strokeStyle = r() < .55 ? `rgba(80,48,20,${(.05 + r() * .1).toFixed(3)})` : `rgba(255,232,200,${(.05 + r() * .1).toFixed(3)})`; g.lineWidth = .6 + r() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    if (flutes) { for (let x = 0; x < w; x += 9) { g.fillStyle = 'rgba(70,40,15,.035)'; g.fillRect(x, 0, 3, h); } }
    if (print) print(g, w, h);
    if (edge) { const e = g.createLinearGradient(0, 0, 0, h); e.addColorStop(0, 'rgba(60,35,15,.16)'); e.addColorStop(.06, 'rgba(60,35,15,0)'); e.addColorStop(.94, 'rgba(60,35,15,0)'); e.addColorStop(1, 'rgba(60,35,15,.2)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
      const e2 = g.createLinearGradient(0, 0, w, 0); e2.addColorStop(0, 'rgba(60,35,15,.14)'); e2.addColorStop(.05, 'rgba(60,35,15,0)'); e2.addColorStop(.95, 'rgba(60,35,15,0)'); e2.addColorStop(1, 'rgba(60,35,15,.14)'); g.fillStyle = e2; g.fillRect(0, 0, w, h); }
  }
  const INK = 'rgba(34,26,20,.88)';
  const kraftMat = (seed, print, opts = {}) => new T.MeshStandardMaterial({ map: CT(1024, 1024, (g, w, h) => kraftDraw(g, w, h, seed, { print, ...opts })), roughness: .86, metalness: 0,
    bumpMap: CTL(512, 512, (g, w, h) => { const r = rng(seed + 9); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},.08)`; g.fillRect(r() * w, r() * h, 2, 2); } }), bumpScale: .6 });
  const fluteMat = new T.MeshStandardMaterial({ roughness: .9, map: CT(256, 64, (g, w, h) => { g.fillStyle = '#b98f62'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9b789'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
    g.strokeStyle = '#a57b4f'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 2) g.lineTo(x, h / 2 + Math.sin(x / w * Math.PI * 2 * 9) * (h / 2 - 12)); g.stroke(); }) });
  const innerMat = (seed) => kraftMat(seed, null, { base: [196, 152, 106], flutes: false });

  // ---------- box geometry ----------
  const BW = 1.6, BD = 1.1, BH = 1.0, TH = .024;
  const sidePrint = (big) => (g, w, h) => { if (big) drawLogo(g, w * .2, h * .33, w * .6 / 603, INK, INK); else drawSmile(g, w / 2, h * .45, w * .45 / 300, INK);
    g.fillStyle = 'rgba(34,26,20,.7)'; g.font = '600 22px Inter, sans-serif'; g.fillText(big ? '' : 'amazon.com', w / 2 - 62, h * .78); };
  function wall(w, h, outer, inner) { const m = new T.Mesh(new T.BoxGeometry(w, h, TH), [fluteMat, fluteMat, fluteMat, fluteMat, outer, inner]); m.castShadow = true; m.receiveShadow = true; return m; }
  function buildBox() {
    const g = new T.Group();
    const front = wall(BW, BH, kraftMat(11, sidePrint(true)), innerMat(12)); front.position.set(0, BH / 2, BD / 2 - TH / 2); g.add(front);
    const back = wall(BW, BH, kraftMat(13, sidePrint(true)), innerMat(14)); back.position.set(0, BH / 2, -BD / 2 + TH / 2); back.rotation.y = Math.PI; g.add(back);
    const left = wall(BD - 2 * TH, BH, kraftMat(15, sidePrint(false)), innerMat(16)); left.position.set(-BW / 2 + TH / 2, BH / 2, 0); left.rotation.y = -Math.PI / 2; g.add(left);
    const right = wall(BD - 2 * TH, BH, kraftMat(17, sidePrint(false)), innerMat(18)); right.position.set(BW / 2 - TH / 2, BH / 2, 0); right.rotation.y = Math.PI / 2; g.add(right);
    const bottom = new T.Mesh(new T.BoxGeometry(BW - 2 * TH, TH, BD - 2 * TH), innerMat(19)); bottom.position.y = TH / 2; bottom.receiveShadow = true; g.add(bottom);
    // insert / cradle for the Echo
    const cradle = new T.Mesh(new T.BoxGeometry(BW - 2 * TH - .01, .32, BD - 2 * TH - .01), [fluteMat, fluteMat, innerMat(20), fluteMat, fluteMat, fluteMat]); cradle.position.y = TH + .16; cradle.receiveShadow = true; g.add(cradle);
    // tape texture (Prime blue with white wordmark)
    const tapeTex = CT(1024, 128, (gg, w, h) => { gg.fillStyle = '#1689C6'; gg.fillRect(0, 0, w, h); const gr = gg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.12)'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h);
      gg.fillStyle = '#fff'; gg.font = '700 54px Inter, sans-serif'; for (let x = 20; x < w; x += 250) { gg.fillText('prime', x, 78); drawSmile(gg, x + 70, 100, .26, '#fff'); } });
    tapeTex.wrapS = T.RepeatWrapping;
    const tapeMat = new T.MeshPhysicalMaterial({ map: tapeTex, roughness: .32, clearcoat: .6, clearcoatRoughness: .25 });
    // label
    const labelTex = CT(512, 360, (gg, w, h) => { gg.fillStyle = '#fbfbf8'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#111'; gg.font = '800 30px Inter'; gg.fillText('amazon', 24, 46); gg.font = '600 15px Inter'; gg.fillStyle = '#333';
      ['SHIP TO:', 'ALEX MORGAN', '1200 WESTLAKE AVE N', 'SEATTLE WA 98109-3542'].forEach((s, i) => gg.fillText(s, 24, 82 + i * 21)); gg.fillRect(24, 170, w - 48, 3);
      const r = rng(5); let x = 24; while (x < w - 30) { const bw = 1 + Math.floor(r() * 4); gg.fillRect(x, 186, bw, 96); x += bw + 1 + Math.floor(r() * 3); }
      gg.font = '600 14px Inter'; gg.fillText('TBA 304 918 227 000', 24, 304); gg.fillStyle = '#111'; gg.font = '900 44px Inter'; gg.fillText('SEA8', w - 150, 60); gg.strokeStyle = '#111'; gg.lineWidth = 3; gg.strokeRect(w - 160, 18, 140, 56);
      gg.font = '800 22px Inter'; gg.fillText('PRIME', w - 140, 330); });
    const labelMat = new T.MeshStandardMaterial({ map: labelTex, roughness: .55 });
    // flaps: long (front/back) meet at the centre; short (left/right) underneath
    const flaps = {};
    const mkFlap = (key, w, d, outerSeed, pivotPos, axis, sign, yoff, extra) => {
      const piv = new T.Group(); piv.position.copy(pivotPos); g.add(piv);
      const m = new T.Mesh(new T.BoxGeometry(w, TH, d), [fluteMat, fluteMat, kraftMat(outerSeed, null, { flutes: false }), innerMat(outerSeed + 1), fluteMat, fluteMat]); m.castShadow = true; m.receiveShadow = true;
      if (axis === 'x') m.position.set(0, yoff, -sign * d / 2); else m.position.set(-sign * w / 2, yoff, 0);
      piv.add(m); if (extra) extra(m, w, d); flaps[key] = { piv, axis, sign }; return piv;
    };
    const tapeHalf = (m, w, d, sgn) => { const t = new T.Mesh(new T.BoxGeometry(w + .002, .003, .075), tapeMat); t.position.set(0, TH / 2 + .0016, sgn * (d / 2 - .0375)); t.castShadow = true; m.add(t); };
    mkFlap('front', BW, BD / 2, 21, new T.Vector3(0, BH, BD / 2), 'x', 1, TH / 2, (m, w, d) => { tapeHalf(m, w, d, -1);
      const lb = new T.Mesh(new T.PlaneGeometry(.42, .3), labelMat); lb.rotation.x = -Math.PI / 2; lb.position.set(-.42, TH / 2 + .002, .02); lb.rotation.z = .04; m.add(lb); });
    mkFlap('back', BW, BD / 2, 23, new T.Vector3(0, BH, -BD / 2), 'x', -1, TH / 2, (m, w, d) => tapeHalf(m, w, d, 1));
    mkFlap('left', BD / 2 - .01, BD - 2 * TH - .004, 25, new T.Vector3(-BW / 2 + TH, BH, 0), 'z', -1, -TH / 2);
    mkFlap('right', BD / 2 - .01, BD - 2 * TH - .004, 27, new T.Vector3(BW / 2 - TH, BH, 0), 'z', 1, -TH / 2);
    // tape tabs running down the short sides (they split at the seam when cut)
    const tabs = [];
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => { const t = new T.Mesh(new T.BoxGeometry(.003, .2 + TH, .075), tapeMat); t.position.set(sx * (BW / 2 + .0016), BH - .1 + TH / 2, sz * .0375); g.add(t); tabs.push(t); }));
    // cut line
    const cut = new T.Mesh(new T.BoxGeometry(1, .004, .012), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true })); cut.position.set(0, BH + TH + .005, 0); g.add(cut);
    return { g, flaps, cut, tapeMat };
  }

  // ---------- Echo Dot ----------
  function fabricTex(col, seed) {
    return CT(1024, 512, (g, w, h) => { const r = rng(seed); g.fillStyle = col; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 3) for (let x = (y / 3) % 2 * 2; x < w; x += 4) { g.fillStyle = `rgba(255,255,255,${(.035 + r() * .04).toFixed(3)})`; g.fillRect(x, y, 2, 2); }
      for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${(r() * .06).toFixed(3)})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1); } });
  }
  const weaveBump = CTL(1024, 512, (g, w, h) => { g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) for (let x = (y / 3) % 2 * 2; x < w; x += 4) { g.fillStyle = '#b4b4b4'; g.fillRect(x, y, 2, 2); } });
  const COLORS = { charcoal: '#3a3d42', white: '#e4e3df', blue: '#33536b', teal: '#2f4f55' };
  function buildEcho(colorKey, { clock = false } = {}) {
    const R = .31, cutA = 2.34, g = new T.Group();
    const col = COLORS[colorKey];
    const fab = new T.MeshPhysicalMaterial({ map: fabricTex(col, 3), bumpMap: weaveBump, bumpScale: 1.2, roughness: .92, sheen: 1, sheenRoughness: .55, sheenColor: new T.Color(colorKey === 'white' ? 0xffffff : 0x9fb3c4).multiplyScalar(.45) });
    const shell = new T.Mesh(new T.SphereGeometry(R, 128, 96, 0, Math.PI * 2, 0, cutA), fab); shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
    const yb = R * Math.cos(cutA), rb = R * Math.sin(cutA);
    const base = new T.Mesh(new T.CylinderGeometry(rb - .004, rb - .012, .012, 96), new T.MeshStandardMaterial({ color: colorKey === 'white' ? 0xd9d8d4 : 0x1b1c1e, roughness: .5 })); base.position.y = yb - .004; g.add(base);
    const ringMat = new T.MeshBasicMaterial({ color: 0x35d4ff, toneMapped: false, transparent: true, opacity: 0 });
    const ring = new T.Mesh(new T.TorusGeometry(rb - .016, .0075, 16, 160), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = yb - .008; g.add(ring);
    // soft glow under the ring
    const glowTex = CT(256, 256, (gg, w, h) => { const gr = gg.createRadialGradient(w / 2, h / 2, w * .2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(70,215,255,0)'); gr.addColorStop(.42, 'rgba(70,215,255,.9)'); gr.addColorStop(.6, 'rgba(70,215,255,.25)'); gr.addColorStop(1, 'rgba(70,215,255,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h); });
    const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); glow.rotation.x = -Math.PI / 2; glow.position.y = yb - .02; glow.scale.setScalar(rb * 3.2); g.add(glow);
    // top buttons (−, +, action, mic-off)
    const glyph = (kind) => CT(128, 128, (gg, w, h) => { gg.fillStyle = colorKey === 'white' ? '#d6d5d1' : '#2b2d31'; gg.beginPath(); gg.arc(64, 64, 62, 0, 7); gg.fill(); gg.strokeStyle = colorKey === 'white' ? '#8d8c88' : '#9a9ca2'; gg.fillStyle = gg.strokeStyle; gg.lineWidth = 8; gg.lineCap = 'round';
      if (kind === '-') { gg.beginPath(); gg.moveTo(40, 64); gg.lineTo(88, 64); gg.stroke(); }
      if (kind === '+') { gg.beginPath(); gg.moveTo(40, 64); gg.lineTo(88, 64); gg.moveTo(64, 40); gg.lineTo(64, 88); gg.stroke(); }
      if (kind === 'o') { gg.beginPath(); gg.arc(64, 64, 9, 0, 7); gg.fill(); }
      if (kind === 'm') { gg.lineWidth = 7; gg.beginPath(); gg.moveTo(52, 50); gg.lineTo(52, 70); gg.arc(64, 70, 12, Math.PI, 0, true); gg.lineTo(76, 50); gg.arc(64, 50, 12, 0, Math.PI, true); gg.moveTo(64, 82); gg.lineTo(64, 94); gg.moveTo(40, 40); gg.lineTo(88, 96); gg.stroke(); } });
    [['-', -1, 0], ['+', 1, 0], ['o', 0, -1], ['m', 0, 1]].forEach(([k, dx, dz]) => { const b = new T.Mesh(new T.CircleGeometry(.032, 48), new T.MeshStandardMaterial({ map: glyph(k), roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 }));
      const v = new T.Vector3(dx * .095, 0, dz * .095); v.y = Math.sqrt(R * R - v.x * v.x - v.z * v.z) + .0008; b.position.copy(v); b.lookAt(v.clone().multiplyScalar(2)); g.add(b); });
    if (clock) { const ct = CT(512, 256, (gg, w, h) => { gg.clearRect(0, 0, w, h); gg.fillStyle = '#ffffff'; gg.shadowColor = '#ffffff'; gg.shadowBlur = 16; gg.font = '500 150px Inter'; gg.textAlign = 'center'; gg.fillText('9:41', w / 2, 180); gg.fillText('9:41', w / 2, 180); });
      const cm = new T.Mesh(new T.SphereGeometry(R + .001, 64, 32, Math.PI * .5 - .5, 1.0, 1.25, .5), new T.MeshBasicMaterial({ map: ct, transparent: true, toneMapped: false, opacity: .95 })); g.add(cm); }
    g.position.y = -yb;   // origin at the bottom
    return { g, ring, ringMat, glow, R, H: R - yb };
  }

  // ---------- scene ----------
  function lights(scene, RD) {
    scene.add(new T.HemisphereLight(0xffffff, 0xd8cfc4, 1.0));
    const key = new T.DirectionalLight(0xfff3e6, 2.4); key.position.set(3.5, 6.5, 4.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 20 }); scene.add(key);
    const rim = new T.DirectionalLight(0xdfe9ff, 1.1); rim.position.set(-5, 3, -4); scene.add(rim);
    const es = new T.Scene(); const sky = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, map: CT(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, '#f3efe9'); gr.addColorStop(.55, '#b9afa3'); gr.addColorStop(1, '#8a8076'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
    es.add(sky); const pm = new T.PMREMGenerator(RD); scene.environment = pm.fromScene(es, .02).texture;
    return { key };
  }
  function init(W, H) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const RD = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); RD.setPixelRatio(1); RD.setSize(W, H, false); RD.setClearColor(0x000000, 0);
    RD.outputColorSpace = T.SRGBColorSpace; RD.toneMapping = T.ACESFilmicToneMapping; RD.toneMappingExposure = .9; RD.shadowMap.enabled = true; RD.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(); const L = lights(scene, RD);
    const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    // soft contact shadow (always present, independent of the shadow map)
    const cs = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: CT(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(40,28,15,.45)'); gr.addColorStop(.55, 'rgba(40,28,15,.16)'); gr.addColorStop(1, 'rgba(40,28,15,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
    cs.rotation.x = -Math.PI / 2; cs.position.y = .002; scene.add(cs);
    const box = buildBox(); scene.add(box.g);
    const echo = buildEcho('blue'); scene.add(echo.g);
    const ecs = cs.clone(); ecs.material = cs.material.clone(); scene.add(ecs);
    const cam = new T.PerspectiveCamera(30, W / H, .05, 100);
    const api = { canvas, RD, scene, cam, box, echo, floor, cs, ecs,
      // state: {cam:{x,y,z,tx,ty,tz,fov}, box:{x,y,z,ry,rx,rz,sy}, flaps:{front,back,left,right} 0..1(+overshoot), cut 0..1, echo:{y,ry,rx,o}, ring 0..1, spin}
      render(s) {
        const b = s.box; box.g.position.set(b.x, b.y, b.z); box.g.rotation.set(b.rx || 0, b.ry || 0, b.rz || 0); box.g.scale.set(1 + (1 - b.sy) * .5, b.sy, 1 + (1 - b.sy) * .5);
        const F = box.flaps, ang = { front: 1, back: 1, left: 1, right: 1 };
        // closed: flap flat (rotation 0 = horizontal). open p=1 -> 205° outward for long flaps, 200° for short flaps.
        F.front.piv.rotation.x = (s.flaps.front || 0) * 3.58; F.back.piv.rotation.x = -(s.flaps.back || 0) * 3.58;
        F.left.piv.rotation.z = (s.flaps.left || 0) * 3.49; F.right.piv.rotation.z = -(s.flaps.right || 0) * 3.49;
        const c = s.cut || 0; box.cut.visible = c > 0 && c < 1.2; box.cut.scale.x = Math.max(.001, Math.min(1, c) * (BW + .02)); box.cut.position.x = -BW / 2 - .01 + Math.min(1, c) * (BW + .02) / 2; box.cut.material.opacity = c < 1 ? 1 : Math.max(0, 1.2 - c) * 5;
        box.tapeMat.color.setScalar(1);
        const e = s.echo; echo.g.position.set(e.x || 0, e.y, e.z || 0); echo.g.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); echo.g.visible = e.o > 0;
        echo.ringMat.opacity = s.ring; echo.glow.material.opacity = s.ring * .85; echo.ring.rotation.z = s.spin || 0;
        echo.ringMat.color.setRGB(.2 + .1 * Math.sin(s.spin * 3), .82, 1);
        // contact shadows follow the objects (fade with height)
        const bh = Math.max(0, b.y); cs.position.set(b.x, .002, b.z); cs.scale.set((BW + .9) * (1 + bh * .5), (BD + .9) * (1 + bh * .5), 1); cs.rotation.z = -(b.ry || 0); cs.material.opacity = (s.boxShadow ?? 1) / (1 + bh * 2.5);
        const eh = Math.max(0, e.y - (e.restY ?? 0)); ecs.position.set(e.x || 0, (e.restY ?? 0) + .003, e.z || 0); ecs.scale.setScalar(.9 * (1 + eh * .6)); ecs.material.opacity = (e.shadow ?? 0) / (1 + eh * 3);
        cam.fov = s.cam.fov || 30; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.set(s.cam.x, s.cam.y, s.cam.z); cam.up.set(Math.sin(s.cam.roll || 0), Math.cos(s.cam.roll || 0), 0); cam.lookAt(s.cam.tx, s.cam.ty, s.cam.tz);
        RD.render(scene, cam);
      },
      project(x, y, z) { const v = new T.Vector3(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; },
      echoRingWorld(a) { const R = echo.R * Math.sin(2.34) - .016; const g = echo.g.position; return new T.Vector3(g.x + Math.cos(a) * R, g.y + echo.ring.position.y, g.z + Math.sin(a) * R); },
    };
    return api;
  }
  // product shots for the app UI (same Echo model as the unboxing)
  function productShots(list) {
    const W = 560, H = 560, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const RD = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); RD.setPixelRatio(1); RD.setSize(W, H, false); RD.setClearColor(0, 0);
    RD.outputColorSpace = T.SRGBColorSpace; RD.toneMapping = T.ACESFilmicToneMapping; RD.shadowMap.enabled = true; RD.shadowMap.type = T.PCFSoftShadowMap;
    const out = {};
    list.forEach(([key, col, opt, ang]) => {
      const scene = new T.Scene(); lights(scene, RD); const e = buildEcho(col, opt || {}); e.g.rotation.y = ang || 0; scene.add(e.g);
      const fl = new T.Mesh(new T.PlaneGeometry(.95, .95), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: CT(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(30,25,20,.5)'); gr.addColorStop(.45, 'rgba(30,25,20,.18)'); gr.addColorStop(1, 'rgba(30,25,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
      fl.rotation.x = -Math.PI / 2; fl.position.y = -e.R * Math.cos(2.34) * 0 + .001 + (e.g.position.y + e.R * Math.cos(2.34)) * 0; scene.add(fl);
      const cam = new T.PerspectiveCamera(24, 1, .05, 50); cam.position.set(0, .62, 1.55); cam.lookAt(0, .24, 0);
      RD.render(scene, cam); out[key] = canvas.toDataURL('image/png');
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    });
    RD.dispose(); return out;
  }
  G.BOX3D = { init, productShots, BW, BD, BH };
})(window);
