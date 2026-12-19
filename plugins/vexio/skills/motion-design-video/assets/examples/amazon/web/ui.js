// static UI builders: icons, memoji driver, prime badge, stars
(function (G) {
  const P = {
    search: '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="C" stroke-width="2.3"/><path d="M15.4 15.4l5 5" stroke="C" stroke-width="2.5" stroke-linecap="round"/>',
    camera: '<rect x="3" y="6.5" width="18" height="13" rx="3.2" fill="none" stroke="C" stroke-width="1.9"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="C" stroke-width="1.9"/><path d="M8.5 6.5l1.4-2.2h4.2l1.4 2.2" fill="none" stroke="C" stroke-width="1.9" stroke-linejoin="round"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="C" stroke-width="1.9"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="C" stroke-width="1.9" stroke-linecap="round"/>',
    pin: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" fill="none" stroke="C" stroke-width="1.8"/><circle cx="12" cy="10" r="2.3" fill="C"/>',
    chev: '<path d="M6 9l6 6 6-6" fill="none" stroke="C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    chevR: '<path d="M9 6l6 6-6 6" fill="none" stroke="C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    home: '<path d="M3.5 11.2L12 4l8.5 7.2V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z" fill="C"/>',
    homeO: '<path d="M3.5 11.2L12 4l8.5 7.2V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z" fill="none" stroke="C" stroke-width="1.9" stroke-linejoin="round"/>',
    person: '<circle cx="12" cy="8" r="4" fill="none" stroke="C" stroke-width="1.9"/><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5" fill="none" stroke="C" stroke-width="1.9" stroke-linecap="round"/>',
    cart: '<path d="M2.5 4h3l2.3 11.2a1.6 1.6 0 0 0 1.6 1.3h8.4a1.6 1.6 0 0 0 1.5-1.2L21 8H7" fill="none" stroke="C" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="20.3" r="1.5" fill="C"/><circle cx="17.5" cy="20.3" r="1.5" fill="C"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="C" stroke-width="2" stroke-linecap="round"/>',
    share: '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" fill="none" stroke="C" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" fill="none" stroke="C" stroke-width="1.9" stroke-linejoin="round"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    msg: '<path d="M4 5.5h16a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H10l-4.5 3.5V17H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z" fill="C"/>',
    phone: '<path d="M6.6 3.5l2.6-.4 1.7 4.2-2 1.5a11 11 0 0 0 6.3 6.3l1.5-2 4.2 1.7-.4 2.6a2 2 0 0 1-2 1.6C10.9 19 5 13.1 5 5.5a2 2 0 0 1 1.6-2z" fill="C"/>',
    house: '<path d="M4 11.5L12 5l8 6.5V20h-5.3v-5.2H9.3V20H4z" fill="C"/>',
    box: '<path d="M12 3l8 4v10l-8 4-8-4V7z M4 7l8 4 8-4 M12 11v10" fill="none" stroke="C" stroke-width="1.8" stroke-linejoin="round"/>',
    truck: '<path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7z" fill="C"/><circle cx="6.5" cy="17" r="2" fill="C"/><circle cx="17" cy="17" r="2" fill="C"/>',
    x: '<circle cx="12" cy="12" r="9" fill="C"/><path d="M9 9l6 6M15 9l-6 6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>',
    arrowUL: '<path d="M17 17L7.5 7.5M7 14V7h7" fill="none" stroke="C" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    star: '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" fill="C"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="C"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="C" stroke-width="2"/>',
  };
  G.ic = (n, s = 24, c = '#111') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block">${P[n].replace(/="C"/g, `="${c}"`)}</svg>`;
  G.stars = (s = 14, n = 4.6) => { let h = '<span style="display:inline-flex;gap:1px;vertical-align:-2px">'; for (let i = 0; i < 5; i++) { const f = Math.max(0, Math.min(1, n - i)); h += `<span style="position:relative;width:${s}px;height:${s}px;display:inline-block">${G.ic('star', s, '#E3E3E3')}<span style="position:absolute;left:0;top:0;width:${f * s}px;height:${s}px;overflow:hidden">${G.ic('star', s, '#DE7921')}</span></span>`; } return h + '</span>'; };
  G.primeBadge = (h = 16) => `<span style="display:inline-flex;align-items:center;gap:1px;height:${h}px;font:italic 800 ${h * .95}px Inter;color:#1399FF;letter-spacing:-.03em;line-height:1"><svg width="${h}" height="${h}" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6" fill="none" stroke="#FF9900" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>prime</span>`;
  // Apple-Memoji-style driver (original character): warm skin, Amazon cap + blue vest, big friendly eyes.
  G.memoji = (id, { blink = 0, look = 0 } = {}) => `
<svg viewBox="0 0 200 200" width="100%" height="100%" style="display:block">
<defs>
 <radialGradient id="${id}bg" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#E6EEF8"/><stop offset="1" stop-color="#B8CBE3"/></radialGradient>
 <radialGradient id="${id}sk" cx="42%" cy="36%" r="68%"><stop offset="0" stop-color="#E0A57C"/><stop offset=".55" stop-color="#C6865C"/><stop offset="1" stop-color="#9A603C"/></radialGradient>
 <radialGradient id="${id}ear" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#C98A60"/><stop offset="1" stop-color="#A66A44"/></radialGradient>
 <linearGradient id="${id}cap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A4A5E"/><stop offset="1" stop-color="#1F2A37"/></linearGradient>
 <linearGradient id="${id}vest" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FA7E6"/><stop offset="1" stop-color="#1D7FC2"/></linearGradient>
 <radialGradient id="${id}iris" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#7A4E2E"/><stop offset="1" stop-color="#3A2112"/></radialGradient>
 <clipPath id="${id}c"><circle cx="100" cy="100" r="100"/></clipPath>
</defs>
<g clip-path="url(#${id}c)">
 <rect width="200" height="200" fill="url(#${id}bg)"/>
 <path d="M28 214c4-40 34-58 72-58s68 18 72 58z" fill="#26313F"/>
 <path d="M44 214c3-30 20-46 38-52l18 26 18-26c18 6 35 22 38 52z" fill="url(#${id}vest)"/>
 <path d="M60 196h80" stroke="#E9F4FB" stroke-width="5" opacity=".75"/>
 <path d="M86 160l14 22 14-22" fill="#26313F"/>
 <path d="M83 150c0 10 7 16 17 16s17-6 17-16v-14H83z" fill="#B47450"/>
 <g class="head" transform="rotate(${(look * 4).toFixed(2)} 100 150)">
 <ellipse cx="54" cy="102" rx="11" ry="15" fill="url(#${id}ear)"/><ellipse cx="146" cy="102" rx="11" ry="15" fill="url(#${id}ear)"/>
 <ellipse cx="100" cy="98" rx="47" ry="55" fill="url(#${id}sk)"/>
 <ellipse cx="86" cy="68" rx="22" ry="12" fill="#fff" opacity=".13"/>
 <path d="M53 76c2-30 22-46 47-46s45 16 47 46c-9-7-17-10-24-11l-23 1-23-1c-7 1-15 4-24 11z" fill="url(#${id}cap)"/>
 <path d="M58 72c18-8 66-8 84 0l14 6c3 1 2 5-1 5-28-6-82-6-110 0-3 0-4-4-1-5z" fill="#1A2330"/>
 <path d="M84 50c7 5 25 5 32 0" stroke="#FF9900" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M114 47l3 3-4 1" stroke="#FF9900" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 <path d="M70 87c6-4 14-4 20-1M110 86c6-3 14-3 20 1" stroke="#3A2416" stroke-width="5" fill="none" stroke-linecap="round"/>
 <g class="eyes" transform="translate(${look * 2.5} 0)">
  <g class="lids" transform="translate(0 103) scale(1 ${(1 - .92 * blink).toFixed(3)}) translate(0 -103)">
   <ellipse cx="80" cy="103" rx="10.5" ry="12" fill="#fff"/><ellipse cx="120" cy="103" rx="10.5" ry="12" fill="#fff"/>
   <circle cx="81" cy="104" r="7.2" fill="url(#${id}iris)"/><circle cx="121" cy="104" r="7.2" fill="url(#${id}iris)"/>
   <circle cx="81" cy="104" r="3.6" fill="#140A04"/><circle cx="121" cy="104" r="3.6" fill="#140A04"/>
   <circle cx="78.5" cy="100.5" r="2.4" fill="#fff"/><circle cx="118.5" cy="100.5" r="2.4" fill="#fff"/>
  </g>
 </g>
 <path d="M69 98c5-6 17-6 22 0M109 98c5-6 17-6 22 0" stroke="#7B4A2C" stroke-width="1.6" fill="none" opacity=".5"/>
 <path d="M96 112c-2 8-4 12 0 14 3 1 6 1 8 0 4-2 2-6 0-14" fill="#B5764F" opacity=".6"/>
 <ellipse cx="100" cy="124" rx="7" ry="3.5" fill="#A0603C" opacity=".45"/>
 <ellipse cx="70" cy="122" rx="9" ry="5.5" fill="#E07A6A" opacity=".22"/><ellipse cx="130" cy="122" rx="9" ry="5.5" fill="#E07A6A" opacity=".22"/>
 <path d="M80 133c6 12 34 12 40 0c-1 0-3-1-4-1H84c-1 0-3 1-4 1z" fill="#5A1E16"/>
 <path d="M84 133h32l-2 5H86z" fill="#fff"/>
 <path d="M86 142c6 4 22 4 28 0c-3 4-8 6-14 6s-11-2-14-6z" fill="#D8705F"/>
 <path d="M80 133c6 12 34 12 40 0" stroke="#8C3F2C" stroke-width="2" fill="none" stroke-linecap="round"/>
 </g>
</g></svg>`;
  // animate an inserted memoji: head tilt, eye look, blinks (pure function of t)
  G.animMemoji = (root, t, seed = 0) => { const h = root.querySelector('.head'), e = root.querySelector('.eyes'), l = root.querySelector('.lids'); if (!h) return;
    const rot = 3.2 * Math.sin(t * 1.3 + seed) + 1.6 * Math.sin(t * 2.1 + seed * 2), ty = 1.4 * Math.sin(t * 1.7 + seed);
    h.setAttribute('transform', `translate(0 ${ty.toFixed(2)}) rotate(${rot.toFixed(2)} 100 150)`);
    const lx = 2.6 * Math.sin(t * .9 + seed * 1.7), ly = .9 * Math.sin(t * 1.3 + seed); e.setAttribute('transform', `translate(${lx.toFixed(2)} ${ly.toFixed(2)})`);
    const period = 2.7 + (seed % 3) * .4, ph = ((t + seed * .37) % period) / period; const bl = Math.max(0, 1 - Math.abs(ph - .5) / .03); 
    l.setAttribute('transform', `translate(0 103) scale(1 ${(1 - .92 * Math.min(1, bl * 1.4)).toFixed(3)}) translate(0 -103)`); };
  // iOS status bar (dark or light content)
  G.statusBar = (col = '#000') => `<div style="position:absolute;left:0;top:0;width:390px;height:54px">
   <div style="position:absolute;left:46px;top:17px;font:600 17px Inter;color:${col};letter-spacing:-.01em">9:41</div>
   <svg style="position:absolute;left:288px;top:20px" width="76" height="13" viewBox="0 0 76 13"><g fill="${col}"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="6" width="3" height="6" rx="1"/><rect x="10" y="3.5" width="3" height="8.5" rx="1"/><rect x="15" y="1" width="3" height="11" rx="1"/>
   <path d="M30.5 3.2a8.6 8.6 0 0 1 11.6 0l-1.3 1.4a6.7 6.7 0 0 0-9 0zM32.8 5.8a5.2 5.2 0 0 1 7 0l-1.3 1.4a3.3 3.3 0 0 0-4.4 0zM34.9 8.4a2.1 2.1 0 0 1 2.8 0l-1.4 1.6z"/>
   <rect x="49.5" y=".8" width="22" height="11" rx="3.2" fill="none" stroke="${col}" stroke-opacity=".4"/><rect x="51.5" y="2.8" width="18" height="7" rx="1.8"/><rect x="72.6" y="4.3" width="1.6" height="4" rx=".8" fill-opacity=".4"/></g></svg></div>`;
})(window);
