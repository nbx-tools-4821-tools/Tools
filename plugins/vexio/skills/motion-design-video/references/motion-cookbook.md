# Motion cookbook (engine.js)

`engine.js` exposes everything on `window.M`. All functions are deterministic; `render(t)` must be too.

## Contents
1. Time + easing toolkit
2. Stage and camera
3. The hero object: `M.device`
4. Spring-smoothed layout (`M.layoutSim`) and drop-ins
5. Cursor choreography
6. Kinetic type
7. Depth: slabs, shadows, 2D projections
8. Motion recipes (what good looks like)
9. Chrome rendering pitfalls (and the fix for each)

## 1. Time + easing toolkit

| helper | use |
|---|---|
| `P(t,a,b)` | 0→1 progress through [a,b], clamped |
| `E.io` | default ease for moves ≥ 0.4 s (Apple-like) |
| `E.io2`, `E.io3` | snappier: fast middle, soft ends — whips, resizes, recentring |
| `E.out`, `E.out2` | arrivals (things landing, panels opening) |
| `E.in`, `E.in2` | exits |
| `spring(dt,f,z)` | 0→1 step response; `f` 2.4–3.2 Hz and `z` .45–.6 for UI bounce; `z` ≥ .85 for layout |
| `kf(t,[[t0,v0],[t1,v1,ease],...])` | keyframes; the ease belongs to the segment ending at that key |
| `bell(t,c,w)` | smooth 0→1→0 pulse (press squash, opacity dips) |
| `shake(t,t0,f,dec)` | decaying wobble after an impact |
| `M.sm(fn,t,a,b)` | Gaussian-averages `fn` over ±0.12 s → removes keyframe corners. Wrap EVERY camera function in it. `a,b` clamp to a shot so cuts don't blend |

Bounce is for objects that land or are pressed (buttons, tiles, drops). Cameras never bounce: ease + smoothing only.

## 2. Stage and camera

```js
const ST = M.stage({ per: 2000, bg: C.paper, grain: .05 });   // builds #bg, #view>#world, #ovl, grain
const GRID = M.dotGrid(ST.bg, {});                              // 2D dot grid that follows the camera
function camRaw(t){ return { tx, ty, d, yaw, pitch, roll }; }   // world units = px at d=0
render(t){ ST.setCamera(M.sm(camRaw, t)); GRID.update(ST); ... ST.tickGrain(t); }
```

- `d` > 0 moves the camera closer (zoom in); scale on screen = `per/(per−d)`. d = 600 → 1.43×, d = −260 → 0.88×.
- `tx,ty` = world point at screen centre. Aim at what is changing; lead the action by ~0.1 s.
- `yaw`/`pitch` ±4–10° while working on flat UI (keeps it 3D and alive), ±18–26° for the one big orbit reveal.
  Positive pitch = view from below; negative = looking down.
- Keep a slow constant drift (`roll: 1.2*Math.sin(t*.7)` plus tiny yaw) so the frame is never dead.
- Big moves take 0.35–0.6 s with `E.io`; settles take 0.6–1.2 s with `E.sine`.
- `ST.proj(x,y,z)` returns screen coordinates for world points (for 2D shadows, labels, SVG beams).

## 3. The hero object: `M.device`

```js
const DEV = M.device(ST.world, { ink, accent, url: 'brand.site' });
DEV.render({ W, H, X0, Y0, R, phone, tile, drafting, scroll, pageOpacity, sheenP, s, rx, ry, rz });
```

- `drafting:true` shows the dashed draw rectangle (hook beat).
- `phone` 0→1 morphs the browser into a phone: radius → 58, bezel grows, chrome bar becomes a status bar, the
  island appears, 10 rim layers give it real thickness (visible when the camera orbits).
- `tile` 0→1 turns it into the accent-coloured logo tile; put the logo mark in `DEV.tileLayer`.
- Drive `W,H,X0,Y0,R,phone,tile` from one function `frameAt(t)` so geometry is in one place.
- Page content goes in `DEV.page` (a normal 2D DOM tree; `overflow:hidden` clips it to the window).

## 4. Spring-smoothed layout and drop-ins

Write layout as targets, not animations:

```js
function targets(t){ const W = widthAt(t), m = W < 760; return { 'btn.x': ..., 'btn.y': ..., 'c0.w': ... }; }
const L = M.layoutSim(targets, { T: DUR + .4 });   // pre-simulates a damped spring per key
S(btn, { x: L('btn.x', t), y: L('btn.y', t) });
```

When `targets` jumps (breakpoint, slider, new content), every key glides there like a real reflow. Rules:
- Damping `z` ≥ .85 for layout. Overshooting layout springs make text collide.
- Headlines never re-wrap: fixed line breaks + fluid font size (`hs = min(maxSize, colW / lineWidth)`).
- At a breakpoint, elements that travel far (art moving from a side column to below) get an opacity/scale dip
  (`bell(t, TB+.1, .22)`) so they never visibly pass through other blocks.
- Entrances: `const d = M.drop(t, t0)` → `S(el,{..., s:d.s, o:d.o})` plus a shadow that shrinks with `d.lift`.
  Stagger 0.08–0.12 s, ordered top-left → bottom-right.

## 5. Cursor choreography

```js
const CUR = M.cursor(ST.world, { ink, accent });
CUR.setPath([[t, x, y], ...]);   // waypoints; repeat a point to hold; moves use E.io with a natural arc
CUR.setClicks([t, ...]); CUR.setPresses([[tDown, tUp], ...]); CUR.setLabels([[t,'Draw'], ...]); CUR.setVisible([[tIn,tOut]]);
CUR.render(t);
```

- Compute targets from the layout (`L('btn.x', t)` converted to world coords) inside `setup()`, after `layoutSim`.
- Arrive ≥ 0.05 s before the click; hold during the press; leave 0.1 s after release.
- Drags: put the waypoint on the press start and on the release, and drive the dragged value from the same easing
  so cursor and object never drift apart.
- On phones, swap the cursor for a touch dot (semi-transparent circle, appears with a bell on each swipe).

## 6. Kinetic type

```js
const T = M.kText(parent, [['Brand']], { size: 168, color: ink, ls: '-0.055em' });
M.kAnim(T, t, [tWord0, tWord1, ...], tOut, { stag: .04, dy: .45 });
```

Per-letter spring rise with a short blur and fade, with no clipping masks (a mask edge reads as a hard line). Inside
UI, animate whole words (`.word` divs, scale from a 100 px base with `transform-origin:0 0`) so they can follow
layout springs.

## 7. Depth: slabs, shadows, projections

- `M.slab(parent,{w,h,r,depth,n,front,rim,back})` makes thick cards, tiles and icons: stacked border layers are
  the sides. Use for objects that rotate in 3D; keep `n` ≤ 10.
- Soft shadows: `box-shadow` on the element itself (fine), or a 2D ellipse in `ST.bg` positioned with `ST.proj`.
- Fake lift inside flat UI with scale 1.05–1.12 plus a bigger, softer shadow (children of `overflow:hidden` lose 3D).

## 8. Motion recipes

- **Snap**: object scale 1.025 → 1 with `spring(t−t0,3.2,.45)` and a click + thock.
- **Fill from click**: accent layer over ink with `clip-path: circle(r at click%)`, r grows over 0.3 s `E.io`.
- **Pill morph**: animate width/height/border-radius together with `E.io3` (0.2 s), crossfade contents.
- **Progress → success**: ring `stroke-dashoffset` over 0.4 s, check path draws in 0.15 s, burst of 8–10 short
  accent lines flying out and fading.
- **Logo assembly**: `M.markLayer(...).render(t,t0)`: each part of the brand's mark flies in from around the centre with a
  0.07 s stagger, −70° → 0° rotation and a spring. Build the mark spec per brand (design-system.md → Logo mark).
- **Light sweep**: a 115° white gradient band `background-position` 130% → −30% over 0.6 s.
- **Counters** (sizes, widths, %): `Math.round` the eased value; tabular numbers (`font-variant-numeric`).

## 9. Chrome rendering pitfalls

| symptom | cause | fix |
|---|---|---|
| a big plane or long beam is only partly drawn | Chrome clips large 3D layers (> ~2000 px, or reaching toward the camera) | draw it in 2D (`M.dotGrid`, SVG in `#ovl` with `ST.proj` points) |
| shadow drawn on top of the object | `filter: blur` inside preserve-3d is mis-sorted | put blurred shadows in the 2D `#bg` layer via `ST.proj` |
| children don't get perspective | `overflow:hidden` flattens 3D | intended for UI pages; fake lift with scale + shadow |
| first frame has half-painted elements | first paint of complex layers | the renderer warms up; keep it |
| all "random" particles line up | correlated LCG seeds | use `M.rng(seed)` (hashed) |
| camera swoops across a hard cut | smoothing window spans the cut | `M.sm(fn, t, shotStart, shotEnd)` |
| text overlaps during a reflow | springy layout or re-wrapping lines | `z` ≥ .85, fixed line breaks, fluid font size |
| screenshot timeout / "Unable to capture" | Chromium hiccup under load | `render_all.sh` retries; frames resume |
| an element in the world collapses to a dot / sits at the wrong place | elements appended straight to `ST.world` aren't `position:absolute` | create them inside `M.group(ST.world)` or give them `position:absolute;left:0;top:0` |
| an object placed "on" a scaled object's face is hidden behind it | `M.S`/`tf` scale x and y only (z scale stays 1), so a child's `translateZ(17px)` stays 17 px in world space | compute surface offsets without the scale factor; keep 2–3 px clearance in front of the face |
| text in a pill/chip jumps to the top-left after it appears | an old `show()` reset `display` and dropped inline `flex` centring | fixed in the engine (`M.show` restores the element's own display); if you toggle display by hand, restore it the same way |
| `backdrop-filter` does nothing | not supported inside 3D contexts | fake glass: semi-transparent gradient + inner border + highlight |
| two layers of a morphing card show text at the same time | crossfades overlap around a shape morph | hand-offs are sequential: the old layer is gone (≤ 0.1 s fade) before the new one starts; overlap only the empty shell, never two contents |
| surrounding chrome (chat bubbles, labels) touches the hero as it grows | the chrome fades out with the same timing as the grow | chrome must finish fading out before the hero reaches its edge (start its fade ≥ 0.06 s before the grow begins) |
| a headline sits half cut at the top edge while the camera pushes into the lower UI | camera `ty` too low for the zoom while the headline is visible | pin headlines in the world above the hero; while one is visible keep its top ≥ 30 px on screen (`ty ≤ 930/s − headlineTop`), get push-ins from `d` (zoom) instead of dropping `ty`; push down only far enough to put the headline fully out |
| a comet/gradient arc built from stroke segments shows seams | overlapping semi-transparent segments | one div with a `conic-gradient` masked to a ring (`-webkit-mask-image: radial-gradient(...)`), animated by changing the gradient's end angle |
| a chart/graph or logo tile sits still while on screen ("no movement") | content animated only on entry | every visible graphic keeps a live idle loop: bars grow in then bob (`1 + .14·sin(t·3.1 + i)`), a trend line draws then a dot rides it, counters drift by ±0.5, skeleton text shimmers; logo tiles get a flowing gradient (3–4 radial blobs in brand-adjacent hues whose centres move on sin/cos of `t`) |
