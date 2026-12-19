/* products3d.js — OPTIONAL 3D product models + UI kit for motion-design-video.
 * Only load this when the film actually needs 3D hardware (see references/advanced-modes.md).
 * Load after engine.js:  <script src="engine.js"></script><script src="products3d.js"></script>
 * Everything is brand-neutral by default; pass `logo` (an SVG string) to put a logo on the lid/back.
 *
 * Important: M.tf scales x/y only (z scale stays 1), so local z offsets of a scaled model are NOT multiplied by its scale.
 */
(function (G) {
  const { el, css, f2, mix, group, slab, tf, clamp } = G.M;

  // ---------- generic app icons (simplified, flat; safe for fictional products) ----------
  function appIcon(n, s) {
    const R = `width:${s}px;height:${s}px;position:relative;border-radius:22%;overflow:hidden;flex:none`, g = (a, b) => `linear-gradient(180deg,${a},${b})`, V = 'viewBox="0 0 60 60" style="position:absolute;inset:0;width:100%;height:100%"';
    const I = {
      browser: `<div style="${R};background:#F2F2F7"><svg ${V}><circle cx="30" cy="30" r="23" fill="#2F8BF0"/><path d="M30 30 L42 18 L33 33Z" fill="#FF3B30"/><path d="M30 30 L18 42 L27 27Z" fill="#fff"/></svg></div>`,
      messages: `<div style="${R};background:${g('#66E07A', '#20B93D')}"><svg ${V}><ellipse cx="30" cy="28" rx="19" ry="15" fill="#fff"/><path d="M17 38 L13 46 L24 41Z" fill="#fff"/></svg></div>`,
      mail: `<div style="${R};background:${g('#3FB2FF', '#1468F0')}"><svg ${V}><rect x="12" y="18" width="36" height="25" rx="4" fill="#fff"/><path d="M13 20 L30 33 L47 20" stroke="#1E7CF5" stroke-width="2.4" fill="none"/></svg></div>`,
      photos: `<div style="${R};background:#fff"><svg ${V}>${['#FF9500', '#FFCC00', '#A3D936', '#34C759', '#32ADE6', '#5856D6', '#AF52DE', '#FF2D55'].map((c, i) => `<ellipse cx="30" cy="18" rx="6.5" ry="11" fill="${c}" opacity=".85" transform="rotate(${i * 45} 30 30)"/>`).join('')}</svg></div>`,
      notes: `<div style="${R};background:#fff"><div style="position:absolute;left:0;right:0;top:0;height:28%;background:${g('#FFDD45', '#FFC800')}"></div>${[44, 58, 72].map(y => `<div style="position:absolute;left:14%;right:14%;top:${y}%;height:3%;background:#C9C9CE;border-radius:2px"></div>`).join('')}</div>`,
      music: `<div style="${R};background:${g('#FF5B7A', '#FA233B')}"><svg ${V}><path d="M25 40 V18 L42 14 V36" stroke="#fff" stroke-width="3.4" fill="none"/><circle cx="21" cy="41" r="5" fill="#fff"/><circle cx="38" cy="37" r="5" fill="#fff"/></svg></div>`,
      settings: `<div style="${R};background:${g('#9A9AA0', '#6E6E74')}"><svg ${V}><g fill="#3A3A3E">${[...Array(12)].map((_, i) => `<rect x="28" y="9" width="4" height="9" rx="1.5" transform="rotate(${i * 30} 30 30)"/>`).join('')}</g><circle cx="30" cy="30" r="15" fill="#3A3A3E"/><circle cx="30" cy="30" r="9" fill="#B8B8BE"/><circle cx="30" cy="30" r="4" fill="#3A3A3E"/></svg></div>`,
      camera: `<div style="${R};background:${g('#D6D6DB', '#A4A4AA')}"><svg ${V}><rect x="10" y="20" width="40" height="26" rx="6" fill="#2C2C2E"/><circle cx="30" cy="33" r="9" fill="#5A5A60"/><circle cx="30" cy="33" r="5" fill="#1C1C1E"/><rect x="22" y="15" width="12" height="6" rx="2" fill="#2C2C2E"/></svg></div>`,
      weather: `<div style="${R};background:${g('#3C8EF0', '#1E5FCB')}"><svg ${V}><circle cx="25" cy="24" r="9" fill="#FFD60A"/><path d="M20 42 h22 a7 7 0 0 0 -2-13 a10 10 0 0 0 -19 3 a5 5 0 0 0 -1 10z" fill="#fff"/></svg></div>`,
      maps: `<div style="${R};background:linear-gradient(135deg,#7ED67E 0 50%,#F4EFE2 50%)"><svg ${V}><path d="M0 44 L60 14" stroke="#F7B500" stroke-width="7"/><path d="M0 44 L60 14" stroke="#fff" stroke-width="2"/><circle cx="36" cy="24" r="6" fill="#0A84FF" stroke="#fff" stroke-width="2"/></svg></div>`,
      clock: `<div style="${R};background:#1C1C1E"><svg ${V}><circle cx="30" cy="30" r="21" fill="#fff"/><path d="M30 30 V15 M30 30 L40 34" stroke="#1C1C1E" stroke-width="2.6" stroke-linecap="round"/></svg></div>`,
      calendar: `<div style="${R};background:#fff"><div style="position:absolute;left:0;right:0;top:12%;text-align:center;font-size:${s * .17}px;font-weight:700;color:#FF3B30">SAT</div><div style="position:absolute;left:0;right:0;top:30%;text-align:center;font-size:${s * .48}px;font-weight:300;color:#1C1C1E;line-height:1">4</div></div>`,
      store: `<div style="${R};background:${g('#22B8FF', '#1572F0')}"><svg ${V}><path d="M22 42 L35 18 M38 42 L25 18 M17 36 H43" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/></svg></div>`,
      wallet: `<div style="${R};background:#1C1C1E">${['#34C759', '#FF9500', '#0A84FF'].map((c, i) => `<div style="position:absolute;left:16%;right:16%;top:${22 + i * 12}%;height:16%;border-radius:4px;background:${c}"></div>`).join('')}<div style="position:absolute;left:12%;right:12%;top:56%;height:26%;border-radius:5px;background:#3A3A3C"></div></div>`,
      fitness: `<div style="${R};background:#000"><svg ${V}><circle cx="30" cy="30" r="19" fill="none" stroke="#FA114F" stroke-width="6" stroke-dasharray="100 200" transform="rotate(-90 30 30)" stroke-linecap="round"/><circle cx="30" cy="30" r="12" fill="none" stroke="#A6FF00" stroke-width="6" stroke-dasharray="58 200" transform="rotate(-90 30 30)" stroke-linecap="round"/></svg></div>`,
      files: `<div style="${R};background:linear-gradient(90deg,#1C8CFF 50%,#E9F3FF 50%)"><svg ${V}><path d="M30 6 C26 22 26 34 30 54" stroke="#0A2A55" stroke-width="2.4" fill="none"/><path d="M15 38 Q30 48 45 38" stroke="#0A2A55" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg></div>`,
      phone: `<div style="${R};background:${g('#66E07A', '#20B93D')}"><svg ${V}><path d="M20 15 L26 15 L29 23 L25 26 Q28 33 34 35 L37 31 L45 34 L45 40 Q44 46 37 45 Q19 41 15 22 Q15 15 20 15Z" fill="#fff"/></svg></div>`,
      trash: `<div style="${R};background:rgba(255,255,255,.12)"><svg ${V}><path d="M19 20 H41 L38 47 H22Z" fill="none" stroke="#E5E5EA" stroke-width="2.4"/><path d="M16 20 H44 M26 16 H34" stroke="#E5E5EA" stroke-width="2.4" stroke-linecap="round"/></svg></div>`,
    };
    return I[n] || I.notes;
  }

  // ---------- laptop: deck slab + hinged lid; screen is a 2D DOM you fill ----------
  // hinge at (x, y, z); lid tilts back by `tilt` degrees. screen 1280×800 inside a 1340×860 lid.
  function laptop(world, { x = 0, y = 330, z = 0, tilt = 10, body = ['#34353A', '#25262A', '#1C1D20'], rim = [[84, 84, 90], [34, 34, 38]], logo = null, logoColor = '#3E3F44' } = {}) {
    const TH = tilt * Math.PI / 180;
    const deckG = group(world);
    let keys = ''; { let ky = 60; [[14, 30], [14, 58], [14, 58], [13, 58], [12, 58], [10, 58]].forEach(([n, h], r) => { const gap = 8, w = (1000 - (n - 1) * gap) / n; for (let i = 0; i < n; i++) { if (r === 5 && (i === 5 || i === 6)) continue; const ww = (r === 5 && i === 4) ? w * 3 + gap * 2 : w; keys += `<i style="position:absolute;left:${(170 + i * (w + gap)).toFixed(1)}px;top:${ky}px;width:${ww.toFixed(1)}px;height:${h}px;border-radius:7px;background:#0D0D0F;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)"></i>`; } ky += h + 8; }); }
    slab(deckG, { w: 1340, h: 880, r: 36, depth: 18, n: 5, rim: k => mix(rim[0], rim[1], k), back: '#18181A',
      fs: { background: `linear-gradient(180deg,${body[0]} 0%,${body[1]} 100%)`, boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.07)' },
      front: `<div style="position:absolute;left:0;right:0;top:0;height:22px;background:linear-gradient(180deg,#141416,#202124)"></div>${keys}<div style="position:absolute;left:460px;top:520px;width:420px;height:300px;border-radius:18px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.07)"></div>` });
    deckG.style.transform = tf({ x, y: y + 17, z: z + 440, rx: 90 });
    const lid = group(world); lid.style.transform = tf({ x, y, z, rx: tilt });
    for (let i = 0; i < 5; i++) { const d = el('div', '', lid); css(d, { left: '-670px', top: '-860px', width: '1340px', height: '860px', borderRadius: '32px 32px 14px 14px', border: `3px solid ${mix(rim[0], rim[1], i / 4)}`, transform: `translateZ(${f2(5 - (i + .5) * 2)}px)` }); }
    const plate = el('div', '', lid); css(plate, { left: '-664px', top: '-854px', width: '1328px', height: '848px', borderRadius: '28px 28px 12px 12px', background: '#0A0A0B' });
    const back = el('div', '', lid); css(back, { left: '-670px', top: '-860px', width: '1340px', height: '860px', borderRadius: '32px 32px 14px 14px', transform: 'translateZ(-5px) rotateY(180deg)', backfaceVisibility: 'hidden', background: `linear-gradient(160deg,${body[0]} 0%,${body[1]} 50%,${body[2]} 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center' });
    back.innerHTML = `<div class="sweep" style="position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.10) 48%,rgba(255,255,255,0) 60%);background-size:300% 100%"></div>${logo ? `<div style="position:relative;color:${logoColor}">${logo}</div>` : ''}`;
    const front = el('div', '', lid); css(front, { left: '-670px', top: '-860px', width: '1340px', height: '860px', borderRadius: '32px 32px 14px 14px', transform: 'translateZ(5px)', backfaceVisibility: 'hidden', background: '#050506', boxShadow: 'inset 0 0 0 2px #2A2A2E' });
    const screen = el('div', '', front); css(screen, { position: 'absolute', left: '30px', top: '30px', width: '1280px', height: '800px', borderRadius: '12px', overflow: 'hidden', background: '#000' });
    const notch = el('div', '', front); css(notch, { position: 'absolute', left: '580px', top: '30px', width: '180px', height: '32px', borderRadius: '0 0 12px 12px', background: '#050506' });
    const glare = el('div', '', front); css(glare, { position: 'absolute', left: '30px', top: '30px', width: '1280px', height: '800px', borderRadius: '12px', background: 'linear-gradient(120deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.06) 45%,rgba(255,255,255,0) 60%)', backgroundSize: '300% 100%', pointerEvents: 'none' });
    return {
      lid, deck: deckG, screen, back, front,
      // screen pixel (sx,sy) -> world point, lz = distance in front of the glass (keep ≥1.5 px clearance)
      toWorld(sx, sy, lz = 6.5) { const lx = -640 + sx, ly = -830 + sy; return { x: x + lx, y: y + ly * Math.cos(TH) - lz * Math.sin(TH), z: z + ly * Math.sin(TH) + lz * Math.cos(TH) }; },
      rx: tilt, floorY: y + 26, center: { x, y: y + 9, z: z + 440 },
      render(cam) { back.querySelector('.sweep').style.backgroundPosition = `${f2(50 + (cam.yaw - 160) * 2.4)}% 0`; glare.style.backgroundPosition = `${f2(50 + cam.yaw * 3)}% 0`; },
    };
  }

  // ---------- phone: rims + inner plate + back (camera plateau) + front glass + overlay ----------
  function phone(world, { x = 0, y = 0, z = 0, ry = 0, s = .68, finish = 'titanium', logo = null, island = true, statusColor = '#fff' } = {}) {
    const F = { titanium: [[70, 68, 66], [190, 186, 180], ['#4B4A48', '#353432', '#262524'], '#55534F'], black: [[30, 30, 32], [110, 110, 116], ['#2A2A2D', '#1C1C1E', '#111113'], '#333336'], silver: [[150, 150, 155], [235, 235, 238], ['#E3E4E6', '#CFD0D3', '#B9BABD'], '#D7D8DB'] }[finish] || null;
    const [rA, rB, bk, plateau] = F;
    const g = group(world);
    for (let i = 0; i < 12; i++) { const d = el('div', '', g); const k = i / 11; css(d, { left: '-205px', top: '-433px', width: '410px', height: '866px', borderRadius: '66px', border: `5px solid ${mix(rA, rB, Math.exp(-Math.pow((k - .45) / .25, 2)))}`, transform: `translateZ(${f2(16 - (i + .5) * 32 / 12)}px)` }); }
    const plate = el('div', '', g); css(plate, { left: '-200px', top: '-428px', width: '400px', height: '856px', borderRadius: '62px', background: '#0A0A0A' });   // blocks see-through between rim layers
    const back = el('div', '', g); css(back, { left: '-205px', top: '-433px', width: '410px', height: '866px', borderRadius: '66px', transform: 'translateZ(-17px) rotateY(180deg)', backfaceVisibility: 'hidden', overflow: 'hidden', background: `linear-gradient(160deg,${bk[0]} 0%,${bk[1]} 50%,${bk[2]} 100%)` });
    back.innerHTML = `<div class="sweep" style="position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.12) 48%,rgba(255,255,255,0) 60%);background-size:300% 100%"></div>
     <div style="position:absolute;left:24px;top:24px;width:176px;height:176px;border-radius:50px;background:${plateau};box-shadow:inset 0 0 0 2px rgba(255,255,255,.08),0 10px 20px rgba(0,0,0,.4)">${[[16, 16], [16, 96], [94, 56]].map(([a, b]) => `<i style="position:absolute;left:${a}px;top:${b}px;width:66px;height:66px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#3E5468 0%,#0A0F15 45%,#000 70%);box-shadow:0 0 0 6px #2A2A2D,0 0 0 9px rgba(255,255,255,.2)"></i>`).join('')}<i style="position:absolute;left:120px;top:20px;width:22px;height:22px;border-radius:50%;background:#E8E1C4;opacity:.8"></i></div>
     ${logo ? `<div style="position:absolute;left:0;right:0;top:340px;text-align:center;opacity:.5">${logo}</div>` : ''}`;
    const front = el('div', '', g); css(front, { left: '-205px', top: '-433px', width: '410px', height: '866px', borderRadius: '66px', transform: 'translateZ(17px)', backfaceVisibility: 'hidden', background: '#000', boxShadow: `inset 0 0 0 2px ${mix(rA, rB, .6)}` });
    const home = el('div', '', front); css(home, { position: 'absolute', left: '10px', top: '11px', width: '390px', height: '844px', borderRadius: '55px', overflow: 'hidden', background: '#111' });
    const overlay = el('div', '', g); css(overlay, { left: '-195px', top: '-422px', width: '390px', height: '60px', transform: 'translateZ(23px)' });   // status bar + island, above anything docked at z 19.5
    overlay.innerHTML = `${island ? '<div style="position:absolute;left:50%;top:11px;width:124px;height:36px;margin-left:-62px;border-radius:18px;background:#000"></div>' : ''}<div style="position:absolute;left:38px;top:17px;font-size:17px;font-weight:650;color:${statusColor}">9:41</div>
     <div style="position:absolute;right:30px;top:20px;display:flex;gap:6px;align-items:center"><svg width="18" height="12">${[[0, 8, 4], [5, 5.5, 6.5], [10, 3, 9], [15, 0, 12]].map(([a, b, h]) => `<rect x="${a}" y="${b}" width="3" height="${h}" rx="1" fill="${statusColor}"/>`).join('')}</svg><svg width="26" height="13"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="${statusColor}" opacity=".4"/><rect x="2.5" y="2.5" width="16" height="8" rx="2" fill="${statusColor}"/></svg></div>`;
    [[-1, 250, 70], [-1, 340, 70], [-1, 170, 40], [1, 290, 110]].forEach(([sd, yy, h]) => { const b = el('div', '', g); css(b, { left: '-17px', top: f2(-433 + yy) + 'px', width: '34px', height: h + 'px', borderRadius: '6px', background: `linear-gradient(90deg,${mix(rA, rB, .3)},${mix(rA, rB, .8)},${mix(rA, rB, .3)})`, transform: `translateX(${sd * 209}px) rotateY(${sd * 90}deg)` }); });
    const glare = el('div', '', front); css(glare, { position: 'absolute', left: '10px', top: '11px', width: '390px', height: '844px', borderRadius: '55px', background: 'linear-gradient(115deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.08) 45%,rgba(255,255,255,0) 60%)', backgroundSize: '300% 100%', pointerEvents: 'none' });
    const pose = { x, y, z, ry, s };
    const api = {
      g, home, overlay, front, back, pose,
      height: 866 * s, floorOffset: 866 * s / 2,
      setPose(p) { Object.assign(pose, p); g.style.transform = tf({ x: pose.x, y: pose.y, z: pose.z, ry: pose.ry, rx: pose.rx || 0, s: pose.s }); },
      // world position of the screen centre, `dz` px in front of the phone centre (glass is at 17; dock things at ~19.5)
      face(dz = 19.5) { const a = pose.ry * Math.PI / 180; return { x: pose.x + Math.sin(a) * dz, y: pose.y, z: pose.z + Math.cos(a) * dz }; },
      render(cam) { back.querySelector('.sweep').style.backgroundPosition = `${f2(50 + (cam.yaw + pose.ry) * 2.2)}% 0`; glare.style.backgroundPosition = `${f2(50 + (cam.yaw + pose.ry) * 2.6)}% 0`; },
    };
    api.setPose(pose);
    return api;
  }

  // ---------- iOS-style dark keyboard (put it inside a device frame / phone screen) ----------
  // press(text, i, fr) highlights the key for character i (fr = 0..1 progress within that character). No balloon pop-ups.
  function keyboard(parent, { width = 390, dark = true } = {}) {
    const kb = el('div', '', parent); css(kb, { position: 'absolute', left: 0, right: 0, bottom: 0, height: '300px', background: dark ? 'rgba(43,43,46,.98)' : 'rgba(210,211,216,.98)' });
    const keyBg = dark ? '#6B6B6F' : '#FFFFFF', modBg = dark ? '#46464A' : '#ACB0BA', fg = dark ? '#fff' : '#000', hot = dark ? '#A5A5AA' : '#C7C9CF';
    const map = {}; const kw = 33.5 * width / 390, gap = 5.4 * width / 390;
    ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((r, ri) => { const off = (ri === 0 ? 4 : ri === 1 ? 21 : 58) * width / 390; [...r].forEach((ch, i) => { const d = el('div', '', kb); css(d, { position: 'absolute', left: f2(off + i * (kw + gap)) + 'px', top: f2(10 + ri * 58) + 'px', width: f2(kw) + 'px', height: '46px', borderRadius: '7px', background: keyBg, color: fg, fontSize: '22px', fontWeight: 450, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 0 rgba(0,0,0,.35)' }); d.textContent = ch; map[ch] = d; }); });
    const mk = (l, t, w, txt, bg) => { const d = el('div', '', kb); css(d, { position: 'absolute', left: f2(l * width / 390) + 'px', top: t + 'px', width: f2(w * width / 390) + 'px', height: '46px', borderRadius: '7px', background: bg, color: fg, fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }); d.textContent = txt; return d; };
    mk(4, 126, 46, '⇧', modBg); mk(340, 126, 46, '⌫', modBg); mk(4, 184, 88, '123', modBg); map[' '] = mk(98, 184, 190, 'space', keyBg); mk(294, 184, 92, 'return', modBg);
    return {
      el: kb,
      press(text, i, fr) {
        Object.values(map).forEach(k => { k.style.background = keyBg; k.style.transform = 'none'; });
        if (i < 0 || i >= text.length || fr > .7) return; const k = map[text[i].toUpperCase()]; if (!k) return;
        const p = Math.sin(Math.PI * fr / .7); k.style.background = mix(keyBg, hot, p); k.style.transform = `translateY(${f2(p * 1.5)}px) scale(${f2(1 - .04 * p)})`;
      },
    };
  }

  G.M3 = { appIcon, laptop, phone, keyboard };
})(window);
