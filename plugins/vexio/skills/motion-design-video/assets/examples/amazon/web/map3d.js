// Apple-Maps-style 3D city + route + Amazon delivery van (three.js r160, global THREE)
(function (G) {
  const T = THREE;
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const CT = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const C = { land: 0xF2EFE9, block: 0xEBE7E0, water: 0x9FCDF0, park: 0xC9E7B5, road: 0xFFFFFF, roadCase: 0xD9D4CB, art: 0xFDE9A9, artCase: 0xE9CB78 };
  const XS = [], ZS = []; for (let i = 3; i <= 14; i++) XS.push(-840 + 120 * i); for (let j = 0; j <= 16; j++) ZS.push(-840 + 100 * j);
  const SHORE = -560, ART_X = -120, ART_Z = -40;
  const PARK = [[-120, 120, -440, -240], [600, 720, 160, 360]];
  const inPark = (x, z) => PARK.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  const ROUTE_PTS = [[-480, 400], [-480, 160], [-120, 160], [-120, -40], [240, -40], [240, -240], [480, -240], [480, -296]];

  // ---------- merged geometry builder ----------
  function Geo() { const P = [], N = [], Cc = []; const col = new T.Color();
    const tri = (a, b, c, n, cl) => { P.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { N.push(...n); Cc.push(cl.r, cl.g, cl.b); } };
    return {
      quad(a, b, c, d, n, hex) { col.set(hex); tri(a, b, c, n, col); tri(a, c, d, n, col); },
      box(x, z, w, d, h, hexSide, hexTop, y0 = 0) { const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y0 + h;
        this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], hexTop);
        this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], hexSide);
        this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], hexSide);
        this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], hexSide);
        this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], hexSide); },
      flat(x0, z0, x1, z1, y, hex) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], hex); },
      mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); return new T.Mesh(g, mat); },
    };
  }
  const shade = (hex, k) => { const c = new T.Color(hex); c.multiplyScalar(k); return c.getHex(); };

  function distRoute(x, z) { let m = 1e9; for (let k = 0; k < ROUTE_PTS.length - 1; k++) { const [ax, az] = ROUTE_PTS[k], [bx, bz] = ROUTE_PTS[k + 1]; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); m = Math.min(m, Math.hypot(x - ax - u * dx, z - az - u * dz)); } return m; }
  // ---------- city ----------
  function buildCity(scene) {
    const r = rng(42);
    const water = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.MeshStandardMaterial({ color: C.water, roughness: .6 })); water.rotation.x = -Math.PI / 2; water.position.y = -.4; water.receiveShadow = true; scene.add(water);
    const land = new T.Shape(); land.moveTo(SHORE, -3000); for (let z = -3000; z <= 3000; z += 40) land.lineTo(SHORE - 30 + 26 * Math.sin(z / 170) + 14 * Math.sin(z / 61), z); land.lineTo(3000, 3000); land.lineTo(3000, -3000); land.closePath();
    const lm = new T.Mesh(new T.ShapeGeometry(land, 4), new T.MeshStandardMaterial({ color: C.land, roughness: 1, side: T.DoubleSide })); lm.rotation.x = Math.PI / 2; lm.receiveShadow = true; scene.add(lm);
    const flatM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const blocks = Geo(), roads = Geo(), bld = Geo();
    // blocks + parks
    for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < ZS.length - 1; j++) {
      const x0 = XS[i] + 12, x1 = XS[i + 1] - 12, z0 = ZS[j] + 12, z1 = ZS[j + 1] - 12, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (inPark(cx, cz)) { blocks.flat(x0 - 4, z0 - 4, x1 + 4, z1 + 4, .05, C.park); continue; }
      blocks.flat(x0, z0, x1, z1, .05, C.block);
      // buildings
      const down = cx > -260 && cx < 320 && cz > -300 && cz < 260, res = cx > 360 && cz < -160;
      const nx = res ? 3 : (r() < .5 ? 2 : 3), nz = 2, lw = (x1 - x0) / nx, ld = (z1 - z0) / nz;
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { if (r() < .12) continue;
        const ins = 2 + r() * 3, w = lw - ins * 2, d = ld - ins * 2, x = x0 + lw * (a + .5), z = z0 + ld * (b + .5);
        let h = res ? 6 + r() * 5 : down ? 18 + r() * r() * 62 : 9 + r() * 20; const dr = distRoute(x, z); if (dr < 90) h = Math.min(h, 8 + dr * .22);
        const tone = .93 + r() * .07, side = shade(0xF1EEE9, tone), top = shade(0xFAF9F6, tone);
        bld.box(x, z, w, d, h, side, top);
        if (!res && h > 30 && r() < .6) bld.box(x + (r() - .5) * w * .3, z + (r() - .5) * d * .3, w * .55, d * .55, h * (.12 + r() * .2), side, top, h);
      }
    }
    // roads (casing + fill), arterials pale yellow
    const R2 = (x0, z0, x1, z1, y, hex) => roads.flat(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y, hex);
    XS.forEach(x => { const art = x === ART_X, hw = art ? 12 : 8; R2(x - hw - 1.6, -900, x + hw + 1.6, 900, .1, art ? C.artCase : C.roadCase); });
    ZS.forEach(z => { const art = z === ART_Z, hw = art ? 12 : 8; R2(SHORE + 10, z - hw - 1.6, 900, z + hw + 1.6, .1, art ? C.artCase : C.roadCase); });
    XS.forEach(x => { const art = x === ART_X, hw = art ? 12 : 8; R2(x - hw, -900, x + hw, 900, .2, art ? C.art : C.road); });
    ZS.forEach(z => { const art = z === ART_Z, hw = art ? 12 : 8; R2(SHORE + 10, z - hw, 900, z + hw, .2, art ? C.art : C.road); });
    XS.filter(x => x === ART_X).forEach(x => R2(x - hw2(), -900, x + hw2(), 900, .3, C.art)); function hw2() { return 12; }
    // waterfront road
    const wf = []; for (let z = -900; z <= 900; z += 20) wf.push(SHORE + 24 + 26 * Math.sin(z / 170) * .6);
    for (let k = 0; k < wf.length - 1; k++) { const z = -900 + k * 20; R2(wf[k] - 10, z, wf[k] + 10, z + 21, .1, C.roadCase); R2(wf[k] - 8, z, wf[k] + 8, z + 21, .25, C.road); }
    const bm = blocks.mesh(flatM); bm.receiveShadow = true; scene.add(bm);
    const rm = roads.mesh(flatM); rm.receiveShadow = true; scene.add(rm);
    const bmesh = bld.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0 })); bmesh.castShadow = true; bmesh.receiveShadow = true; scene.add(bmesh);
    // trees (parks + some street trees)
    const tr = []; PARK.forEach(([a, b, c, d]) => { for (let k = 0; k < 90; k++) { const x = a + 8 + r() * (b - a - 16), z = c + 8 + r() * (d - c - 16); if (Math.abs(x - (a + b) / 2) < 5 || Math.abs(z - (c + d) / 2) < 5) continue; tr.push([x, z, 5 + r() * 4]); } });
    for (let k = 0; k < 260; k++) { const vert = r() < .5; if (vert) { const x = XS[Math.floor(r() * XS.length)] + (r() < .5 ? -14 : 14), z = -800 + r() * 1600; if (!inPark(x, z)) tr.push([x, z, 3.4 + r() * 1.4]); } else { const z = ZS[Math.floor(r() * ZS.length)] + (r() < .5 ? -14 : 14), x = -440 + r() * 1300; if (!inPark(x, z)) tr.push([x, z, 3.4 + r() * 1.4]); } }
    const tg = new T.IcosahedronGeometry(1, 2), tm = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ roughness: .95 }), tr.length); const m4 = new T.Matrix4(), cc = new T.Color();
    tr.forEach(([x, z, s], k) => { m4.makeScale(s, s * 1.08, s); m4.setPosition(x, s * 1.05, z); tm.setMatrixAt(k, m4); cc.setHSL(.27 + r() * .05, .38 + r() * .12, .5 + r() * .1); tm.setColorAt(k, cc); });
    tm.castShadow = true; tm.receiveShadow = true; scene.add(tm);
    // park paths
    const pp = Geo(); PARK.forEach(([a, b, c, d]) => { pp.flat((a + b) / 2 - 2.5, c, (a + b) / 2 + 2.5, d, .12, 0xF4F1E8); pp.flat(a, (c + d) / 2 - 2.5, b, (c + d) / 2 + 2.5, .12, 0xF4F1E8); }); scene.add(pp.mesh(flatM));
  }
  // ---------- labels (flat on the ground, Apple style) ----------
  function label(scene, text, x, z, ang, { size = 9, color = '#6d6a63', weight = 600, italic = false, halo = '#ffffff' } = {}) {
    const fs = 64, c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `${italic ? 'italic ' : ''}${weight} ${fs}px Inter`; const w = Math.ceil(g.measureText(text).width) + 40;
    const tex = CT(w, fs * 1.6, (gg, W, H) => { gg.font = `${italic ? 'italic ' : ''}${weight} ${fs}px Inter`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.lineWidth = 12; gg.strokeStyle = halo; gg.lineJoin = 'round'; if (halo) gg.strokeText(text, W / 2, H / 2); gg.fillStyle = color; gg.fillText(text, W / 2, H / 2); });
    const m = new T.Mesh(new T.PlaneGeometry(size * w / fs, size * 1.6), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = ang; m.position.set(x, .6, z); m.renderOrder = 2; scene.add(m); return m;
  }
  function labels(scene) {
    const H = [[160, 'Pine St'], [-40, 'Denny Way'], [-240, 'Mercer St'], [360, 'Pike St'], [-440, 'Republican St'], [560, 'Union St'], [-640, 'Valley St'], [-140, 'Thomas St'], [60, 'Bell St']];
    const V = [[-480, 'Western Ave'], [-120, 'Westlake Ave N'], [240, '9th Ave N'], [480, 'Fairview Ave N'], [0, '8th Ave'], [-360, '1st Ave'], [360, 'Terry Ave'], [600, 'Eastlake Ave'], [-240, '3rd Ave']];
    H.forEach(([z, n], k) => [-300, 60, 420].forEach((x, q) => label(scene, n, x + (k % 3) * 20, z, 0, { size: z === ART_Z ? 10 : 8.5 })));
    V.forEach(([x, n], k) => [-560, -190, 250, 620].forEach((z, q) => label(scene, n, x, z + (k % 3) * 18, Math.PI / 2, { size: x === ART_X ? 10 : 8.5 })));
    label(scene, 'Elliott Bay', -720, 120, Math.PI / 2, { size: 26, color: '#4a86b8', italic: true, halo: null, weight: 500 });
    label(scene, 'Denny Park', 0, -340, 0, { size: 13, color: '#3f7f3a', weight: 650 });
    label(scene, 'Cascade Playground', 660, 260, 0, { size: 11, color: '#3f7f3a', weight: 650 });
  }
  // POI sprites (icon + name)
  function poi(scene, x, z, glyph, bg, name) {
    const tex = CT(512, 128, (g, w, h) => { g.beginPath(); g.arc(64, 64, 40, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fillStyle = bg; g.fill();
      g.fillStyle = '#fff'; g.font = '700 40px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(glyph, 64, 66);
      g.textAlign = 'left'; g.font = '650 34px Inter'; g.lineWidth = 9; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText(name, 116, 66); g.fillStyle = bg; g.fillText(name, 116, 66); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false })); s.center.set(64 / 512, .5); s.scale.set(64, 16, 1); s.position.set(x, 9, z); scene.add(s); return s;
  }

  // ---------- route ----------
  function buildRoute() {
    // rounded polyline -> dense samples
    const pts = []; const rad = 40;
    for (let k = 0; k < ROUTE_PTS.length; k++) {
      const p = new T.Vector2(...ROUTE_PTS[k]);
      if (k === 0 || k === ROUTE_PTS.length - 1) { pts.push(p); continue; }
      const a = new T.Vector2(...ROUTE_PTS[k - 1]), b = new T.Vector2(...ROUTE_PTS[k + 1]);
      const da = a.clone().sub(p).normalize(), db = b.clone().sub(p).normalize(); const p0 = p.clone().addScaledVector(da, rad), p1 = p.clone().addScaledVector(db, rad);
      for (let q = 0; q <= 20; q++) { const u = q / 20; const v = p0.clone().multiplyScalar((1 - u) ** 2).addScaledVector(p, 2 * u * (1 - u)).addScaledVector(p1, u * u); pts.push(v); }
    }
    const S = []; let L = 0; const dense = [];
    for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], d = a.distanceTo(b), n = Math.max(1, Math.ceil(d / 4)); for (let q = 0; q < n; q++) dense.push(a.clone().lerp(b, q / n)); }
    dense.push(pts[pts.length - 1]);
    dense.forEach((p, k) => { if (k) L += p.distanceTo(dense[k - 1]); S.push(L); });
    const at = (s) => { s = Math.max(0, Math.min(L - .001, s)); let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
      const u = (s - S[lo]) / (S[hi] - S[lo] || 1), p = dense[lo].clone().lerp(dense[hi], u); const a = dense[Math.max(0, lo - 4)], b = dense[Math.min(dense.length - 1, hi + 4)]; return { x: p.x, z: p.y, ang: Math.atan2(b.y - a.y, b.x - a.x) }; };
    return { dense, S, L, at };
  }
  function routeMesh(route, width, color, y, flow) {
    const P = [], A = [], I = []; const d = route.dense;
    d.forEach((p, k) => { const a = d[Math.max(0, k - 1)], b = d[Math.min(d.length - 1, k + 1)]; const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
      P.push(p.x + nx * width / 2, y, p.y + ny * width / 2, p.x - nx * width / 2, y, p.y - ny * width / 2); A.push(route.S[k], 1, route.S[k], -1);
      if (k) { const o = (k - 1) * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('sv', new T.Float32BufferAttribute(A, 2)); g.setIndex(I);
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uS: { value: 0 }, uT: { value: 0 }, uC: { value: new T.Vector3(((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255) }, uFlow: { value: flow ? 1 : 0 }, uO: { value: 1 } },
      vertexShader: `attribute vec2 sv; varying vec2 vS; void main(){ vS=sv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uS,uT,uFlow,uO; uniform vec3 uC; varying vec2 vS;
        void main(){ float a=smoothstep(uS-2.,uS+6.,vS.x); vec3 c=uC;
          if(uFlow>.5){ float ch=fract((vS.x-uT*60.)/34.)+abs(vS.y)*.18; float m=smoothstep(.0,.06,ch)*(1.-smoothstep(.16,.22,ch)); c=mix(c,vec3(1.),m*.55); }
          gl_FragColor=vec4(c,a*uO); }` });
    mat.toneMapped = false; const m = new T.Mesh(g, mat); m.renderOrder = 3; return m;
  }

  // ---------- Amazon delivery van ----------
  function buildVan() {
    const g = new T.Group(), L = 18, W = 8;
    const sh = new T.Shape(); sh.moveTo(-9, 1.8); sh.lineTo(-9, 8.9); sh.quadraticCurveTo(-9, 9.8, -8.1, 9.8); sh.lineTo(2.6, 9.8); sh.quadraticCurveTo(4.4, 9.8, 5.2, 8.2);
    sh.lineTo(6.9, 5.6); sh.quadraticCurveTo(7.4, 4.9, 8.2, 4.7); sh.quadraticCurveTo(9.1, 4.5, 9.1, 3.6); sh.lineTo(9.1, 2.4); sh.quadraticCurveTo(9.1, 1.8, 8.4, 1.8); sh.lineTo(-9, 1.8);
    const bev = .7, body = new T.ExtrudeGeometry(sh, { depth: W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 5, curveSegments: 16 }); body.translate(0, 0, -(W - 2 * bev) / 2);
    const paint = new T.MeshPhysicalMaterial({ color: 0xF4F5F6, roughness: .32, clearcoat: 1, clearcoatRoughness: .18, metalness: 0 });
    const bm = new T.Mesh(body, paint); bm.castShadow = true; bm.receiveShadow = true; g.add(bm);
    // dark lower skirt
    const sk = new T.Shape(); sk.moveTo(-9.05, 1.75); sk.lineTo(-9.05, 3); sk.lineTo(9.15, 3); sk.lineTo(9.15, 2.4); sk.quadraticCurveTo(9.15, 1.75, 8.4, 1.75); sk.lineTo(-9.05, 1.75);
    const skg = new T.ExtrudeGeometry(sk, { depth: W - 1.2, bevelEnabled: true, bevelThickness: .62, bevelSize: .1, bevelSegments: 2 }); skg.translate(0, 0, -(W - 1.2) / 2);
    g.add(new T.Mesh(skg, new T.MeshStandardMaterial({ color: 0x2a2d31, roughness: .7 })));
    const glass = new T.MeshPhysicalMaterial({ color: 0x18222c, roughness: .08, metalness: .3, clearcoat: 1 });
    const ws = new T.Mesh(new T.BoxGeometry(4.3, .1, W - 1.2), glass); ws.position.set(6.12, 7.02, 0); ws.rotation.z = -Math.atan2(2.6, 1.7) + Math.PI / 2 - Math.PI / 2; ws.rotation.z = Math.atan2(-2.6, 1.7); g.add(ws);
    [-1, 1].forEach(sd => { const sw = new T.Mesh(new T.PlaneGeometry(3.4, 2.4), glass); sw.position.set(3.1, 7.6, sd * (W / 2 + .02)); if (sd < 0) sw.rotation.y = Math.PI; g.add(sw);
      const dec = new T.Mesh(new T.PlaneGeometry(10, 4.4), new T.MeshBasicMaterial({ transparent: true, map: CT(1024, 450, (gg, w, h) => { gg.fillStyle = '#1B8FD0'; gg.font = '800 120px Inter'; gg.fillText('prime', 40, 160); G.drawAmzSmile(gg, 520, 330, 1.45, '#1B8FD0'); }) }));
      dec.position.set(-2.8, 5.6, sd * (W / 2 + .03)); if (sd < 0) dec.rotation.y = Math.PI; g.add(dec); });
    const lb = new T.Mesh(new T.BoxGeometry(.25, .45, W - 1.4), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); lb.position.set(8.95, 4.3, 0); g.add(lb);
    [-1, 1].forEach(sd => { const tl = new T.Mesh(new T.BoxGeometry(.2, 4.2, .5), new T.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false })); tl.position.set(-9.05, 5.6, sd * (W / 2 - .5)); g.add(tl); });
    const tyre = new T.MeshStandardMaterial({ color: 0x1b1b1d, roughness: .85 }), hub = new T.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .35, metalness: .6 });
    [[-5.6, 1], [-5.6, -1], [5.4, 1], [5.4, -1]].forEach(([x, sd]) => { const w = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, 1.3, 32), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, 1.75, sd * (W / 2 - .5)); w.castShadow = true; g.add(w);
      const h = new T.Mesh(new T.CylinderGeometry(.95, .95, .05, 24), hub); h.rotation.x = Math.PI / 2; h.position.set(x, 1.75, sd * (W / 2 + .17)); g.add(h); });
    g.scale.setScalar(1.75);
    return g;
  }

  function init(W, H) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const RD = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); RD.setPixelRatio(1); RD.setSize(W, H, false);
    RD.outputColorSpace = T.SRGBColorSpace; RD.toneMapping = T.ACESFilmicToneMapping; RD.toneMappingExposure = 1.12; RD.shadowMap.enabled = true; RD.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color(0xE6ECF1); scene.fog = new T.Fog(0xE6ECF1, 1400, 3200);
    scene.add(new T.HemisphereLight(0xffffff, 0xd9d2c6, 1.75));
    const sun = new T.DirectionalLight(0xfff6ea, 1.45); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .4; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 2000 }); scene.add(sun); scene.add(sun.target);
    buildCity(scene); labels(scene);
    poi(scene, -300, 225, '☕', '#C86B2A', 'Pike Coffee'); poi(scene, 120, -95, '◆', '#E2533A', 'Westlake Center'); poi(scene, 330, 100, '✚', '#E0457B', 'Swedish Clinic');
    poi(scene, -10, 300, '▲', '#5B6BD1', 'Moore Theatre'); poi(scene, 560, -110, '◼', '#D99A1C', 'Fairview Market'); poi(scene, -420, -330, '⛵', '#2E86C8', 'Pier 66');
    const route = buildRoute(); const rCase = routeMesh(route, 15, 0x1C6CE0, .7, false), rFill = routeMesh(route, 10.5, 0x3D8EF8, .8, true); scene.add(rCase, rFill);
    const van = buildVan(); scene.add(van);
    const cam = new T.PerspectiveCamera(34, W / H, 2, 5000);
    const api = { canvas, RD, scene, cam, route, van,
      // st: {s, t, tx,tz, dist, elev, azim, fov, ox, oy (principal point in px), routeO}
      render(st) {
        const p = route.at(st.s); van.position.set(p.x, 0, p.z); van.rotation.order = 'YXZ'; van.rotation.y = -p.ang; van.rotation.x = (st.lean || 0); van.rotation.z = .006 * Math.sin(st.t * 7.3) * (st.moving || 0); van.position.y = .05 * Math.sin(st.t * 17) * (st.moving || 0);
        [rCase, rFill].forEach(m => { m.material.uniforms.uS.value = st.s - 6; m.material.uniforms.uT.value = st.t; m.material.uniforms.uO.value = st.routeO ?? 1; });
        const e = st.elev * Math.PI / 180, a = st.azim * Math.PI / 180;
        cam.fov = st.fov || 34; cam.aspect = W / H;
        cam.position.set(st.tx + Math.cos(e) * Math.sin(a) * st.dist, Math.sin(e) * st.dist, st.tz + Math.cos(e) * Math.cos(a) * st.dist); cam.up.set(0, 1, 0);
        if (st.elev > 89.5) cam.up.set(-Math.sin(a), 0, -Math.cos(a));
        cam.lookAt(st.tx, 0, st.tz);
        cam.setViewOffset(W, H, W / 2 - (st.ox ?? W / 2), H / 2 - (st.oy ?? H / 2), W, H); cam.updateProjectionMatrix();
        sun.position.set(st.tx + 380, 900, st.tz + 520); sun.target.position.set(st.tx, 0, st.tz); sun.target.updateMatrixWorld();
        RD.render(scene, cam);
      },
      project(x, y, z) { const v = new T.Vector3(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; },
      vanPos(s) { const p = route.at(s); return p; },
    };
    return api;
  }
  G.MAP3D = { init, ROUTE_PTS };
})(window);
