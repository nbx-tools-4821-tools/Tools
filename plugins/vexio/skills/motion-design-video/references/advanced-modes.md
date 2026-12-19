# Optional modes (opt-in, never the default)

The default film is the Tessel look: light paper background, ink + one accent, a flat UI object (browser window /
phone screen) in a single continuous shot, an invented brand with its own concept mark. Everything below is an
extra you switch on only when the brief asks for it. Decide each mode independently; they combine freely.

| mode | switch it on when the prompt… | otherwise |
|---|---|---|
| Dark theme | says dark / night / cinematic / keynote-style, or the brand is dark-first | light paper theme |
| 3D product models | asks for 3D devices, hardware, a product reveal, "MacBook/iPhone/laptop/phone in 3D", or the story moves between devices | flat UI object only |
| Real brand | names a real company and asks to use its logo / UI / products | invented brand + designed mark |
| Title / end cards on black | goes with dark theme or real brand (keynote feel) | logo tile + wordmark end card |

Reference build that uses all of them: `assets/examples/continuity/` (an Apple feature concept, "Continuity Drag").

## Contents
1. Dark theme
2. 3D product models (`scripts/products3d.js`)
3. Moving an object between surfaces (dock → fly → dock)
4. Real-brand mode
5. Lights-up / lights-out and black cards
6. Extra QA for these modes

## 1. Dark theme

- Palette: background `#000`–`#0A0A0C` with a faint radial lift in the centre; text `#F5F5F7`; gray `#8E8E93`;
  surfaces `#1C1C1E` / `#2C2C2E`; lines `#3A3A3C`; ONE accent (the brand's, or system blue `#0A84FF`,
  yellow `#FFD60A`, etc.). Still three colours: black, white, accent.
- `M.stage({bg:'#000', grain:.04, grainBlend:'overlay'})` (multiply grain disappears on black).
- `M.device(world, {page:'#1E1E1E', chrome:'#2A2A2C', line:'#3A3A3C', urlBg:'#3A3A3C', fg:'#F5F5F7', bezel:'#000', ink:'#F5F5F7', accent})`
  — `fg` colours the phone status bar, `bezel` the phone bezel/island, `urlBg` the URL pill.
- Shadows on black: use soft 2D floor shadows (`ST.proj`) plus a faint white floor glow so objects sit on something.

## 2. 3D product models

Load `scripts/products3d.js` after `engine.js` (copy it into `web/` next to `engine.js`). It adds `window.M3`:

```js
const LAP = M3.laptop(ST.world, { x:-150, y:330, z:0, tilt:10, logo: null });   // hinge position; screen = LAP.screen (1280×800 DOM)
const PH  = M3.phone(ST.world, { x:1010, y:LAP.floorY - 866*.68/2, z:250, ry:-22, s:.68, finish:'titanium'|'black'|'silver', logo:null });
PH.home.innerHTML = ...;                       // 390×844 home/lock screen DOM; PH.overlay = status bar + island (always on top)
M3.appIcon('messages', 64)                      // generic flat icons: browser messages mail photos notes music settings camera weather maps clock calendar store wallet fitness files phone trash
const KB = M3.keyboard(frameOrScreenEl, {dark:true}); KB.press(text, charIndex, fraction);
render: LAP.render(cam); PH.render(cam);        // moves specular sweeps with the camera
```

Rules learned the hard way:
- `M.tf` scales x/y but not z. A child's `translateZ(17px)` stays 17 px in world space even when the model is
  scaled to .68, so compute surface offsets without the scale (`PH.face(19.5)`, `LAP.toWorld(sx,sy,6.5)`).
- Anything that should look "on" a surface must be ≥ 1.5–3 px in front of it, or Chrome sorts it behind.
- Hollow rim stacks let you see through the edge: both models include an inner plate. Keep it if you build new ones.
- Interaction marks (touch dots, cursors, highlights) belong INSIDE the screen DOM, never as free-floating planes:
  a flat circle in world space intersects a rotated phone.
- Real proportions: laptop screen ≈ 1.5× the phone's height. Phones stand on the same floor plane as the laptop
  (`LAP.floorY`), beside it, angled toward the camera (ry ±15–25°).
- Camera on 3D products: one big orbit reveal (e.g. yaw 165° → 0° from behind the laptop), then push-ins on
  whatever changes, a 20–30° orbit around the phone, and a low-angle hero (pitch +8–10°) before the end.

## 3. Moving an object between surfaces

The hero object (`M.device`) can leave one screen and land on another:

```js
const a = LAP.toWorld(sx, sy), b = PH.face(19.5);
u = E.io(P(t, t0, t1)); m = E.io(P(t, t0+.12, t1-.1));            // travel, then shape change
pos = lerp(a, b, u); pos.z += 260*sin(πu); pos.y -= 90*sin(πu);      // arc toward the camera
rx = lerp(LAP.rx, 0, u); ry = lerp(0, PH.pose.ry, u) - 18*sin(πu);  // banking turn
W,H = lerp(desktop, 390×844, m); s = lerp(1, PH.pose.s, m); R = lerp(12, 55, m);
DEV.render({...}); DEV.g.style.transform = M.tf({x,y,z,rx,ry,s});    // override: device.render has no z
```

- The layout inside the window reflows through `M.layoutSim` (desktop columns → iOS single column) while it flies.
- On a screen the drag stays inside the display bounds; the object lifts off only after that.
- When docked, hide what's underneath (`PH.home` opacity 0 while the window is on the phone, restore on lift-off)
  so no edge of the old screen peeks around a slightly different radius or a settle bounce.
- Settle bounces on landing ≤ 1 % scale.

## 4. Real-brand mode

Only when the user asks for a real company. Then:
- Use the real logo and real UI conventions faithfully (for Apple: menu bar with the logo, traffic-light window
  buttons, Dock, Notes yellow, iOS dark keyboard with real letters, status bar, Dynamic Island, notification banners,
  Apple-style title cards). Write the logo as an inline SVG path.
- Content on screens must be about the brand/product (keynote notes, product shots, the brand's site), never random
  stock imagery like mountains or abstract photos.
- Present it as a concept unless the user owns the brand: a small "Feature concept" line on the end card.
- The user decides; a real brand doesn't imply dark theme or 3D (and vice versa).
- Sourcing the real logo: Simple Icons removed many big brands (e.g. Amazon) and Wikimedia may be blocked. The npm
  package `@thesvg/icons` ships full wordmarks (`npm pack @thesvg/icons`, read `dist/<brand>.js`, extract the SVG
  string with a regex — never `eval`/`require` downloaded code). Keep each part as its own path (letters, symbol,
  arrow) in `web/logo.js` so parts can animate separately.
- Splitting a wordmark into letters: measure each glyph's bbox by rasterising the paths and scanning columns;
  guessed ranges clip letters (see quality-bar §6).
- Brand content: the brand's real product rendered in 3D (same model reused for app product shots), real UI
  conventions of the brand's app, real-looking but fictional people/addresses; never other brands' logos.

## 5. Lights-up / lights-out and black cards

- Title card on black (2D overlay): small gray pre-title + 120–150 px headline, per-letter `kAnim`, out by ~1.1 s.
- Lights-up: a black overlay with a radial mask whose transparent radius grows. Use full black (`maskImage:'none'`)
  while the radius is under ~220 px, and start opening only after the title has fully left (no overlap).
- Lights-out at the end reverses it; then logo + feature name + one-line promise + tiny concept label.

## 6. Extra QA for these modes

- Render stills every 0.05–0.08 s through every take-off and landing, and crop to full size where surfaces meet.
  Thumbnails hide 2 px intersections and missing status bars.
- Check: nothing passes through a model, no screen edge peeks around a docked object, touch dots sit on the glass,
  keyboard keys aligned (no balloon pop-ups), dragged windows stay inside the display, title and scene never overlap
  during the lights-up.

## Matching an existing brand site (learned on Vexio)

When the user points at their own website, fetch it and copy its real tokens instead of the default palette:
CSS variables (background, card, line, text, muted, accent), the font families (install the matching
`@fontsource-variable/*` package), and the wordmark exactly as the site styles it (e.g. "Vex" white + "io" red, no
mark). If the site has no logo mark, end on the wordmark alone with a soft accent glow, the tagline and the site's
own CTA text; don't invent a mark. Read the product copy too: depict the real tool and wording the site uses
(e.g. "Claude Code", “apply Talking Head Style”, the exact pack contents), not a generic stand-in.
