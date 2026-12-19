# Quality bar (always on, every film, every look)

This is the level the user expects in the FIRST version, without having to ask. Every rule below came from a
revision request on a real film (Apple logo story, Spotify 2D, Amazon "Delivered with a smile"). Treat them as
defaults, not as options. The base look stays the Tessel default unless the brief asks for something else; this file
is about *how well* things move and how finished they look, whatever the look is.

## Contents
1. Smoothness: easing, curves, timing
2. Constant movement (nothing is ever static)
3. Transitions and morphs (seamless, never a visible swap)
4. Camera work
5. UI / UX detail (realistic, dense, alive)
6. Layout, type and placement bugs to never ship
7. Depth, shadows, glows, materials
8. Characters, avatars, vehicles
9. Sound that matches and never repeats
10. Process: preview first, verify, re-render only what changed

---

## 1. Smoothness: easing, curves, timing

The film must feel keyframed in After Effects with hand-tuned graph curves: no linear moves, no stiff starts or
stops, nothing rushed, nothing that changes direction abruptly.

- **Every value goes through an ease or a spring.** `E.io` (0.65,0,0.35,1) is the default for anything big (camera,
  hero object, layer moves). `E.io2/io3` only for small, snappy UI (a button, a pill) — on large moves they read
  as "harsh". `E.out/out2` for arrivals, `E.in/in2` for exits, `E.sine` for slow drifts and zooms.
- **Zooms are exponential.** Interpolate scale in log space: `s = exp(lerp(log(a), log(b), E.sine(p)))`. A linear
  scale from 1→5 looks like it accelerates violently at the end.
- **Durations:** UI pops 0.25–0.45 s, panel slides 0.35–0.55 s, hero morphs 0.7–1.0 s, camera moves 0.6–1.4 s,
  screen-to-fullscreen transitions 1.1–1.4 s. When a user says "too fast/harsh", lengthen by ~25% AND soften the
  ease (io2→io, io→sine) — doing only one of the two rarely fixes it.
- **Springs:** UI pops `spring(dt, 2.2–2.6, 0.55–0.7)`; big objects landing `spring(dt, 1.6–2.0, 0.6–0.8)`. Bounce
  is welcome but must be clean: one visible overshoot, never a wobble train (damping ≥ 0.5). The camera never
  bounces.
- **Monotonic motion.** A property that grows must keep growing to its target: never zoom in, shrink, hold, then
  grow again (reads as a glitch). If two animations drive the same property in sequence, chain them into ONE
  curve (`lerp(start, end, ease(P(t, t0, t1)))` over the whole span) instead of stacking.
- **Don't stack simultaneous camera changes.** Zoom, tilt, rotate and re-centre should overlap only partially:
  start the tilt/rotation when the zoom is ~60% done. Three things moving at full speed at once = harsh.
- **Gaussian-smooth every camera and every keyframed object** (`M.sm(fn, t)`), including 3D cameras built on top of
  map/vehicle positions. It removes every keyframe corner.
- **Hold long enough to read.** A widget/card that appears must stay ≥ 0.5 s fully visible before it leaves; an
  element that appears and disappears within 0.4 s looks like a glitch ("appears and disappears too quick").
- **Speed profiles for anything that travels** (cars, cursors on long paths, packages): accelerate gently from
  rest, slow into turns, ease to a stop — but keep the final approach brisk (decel over the last ~10–15% of the
  path, never a long crawl).
- **First visible action within 0.3 s; something new every 0.3–0.6 s;** hero holds (logo assembled, end card)
  ≤ 1.2 s unless there is still motion inside them (sheen, float, push-in).

## 2. Constant movement (nothing is ever static)

Every element on screen keeps a slow "idle" motion after it lands. Keep amplitudes tiny so it reads as life, not
as wobble. Drive them from `t` with sines at different, non-harmonic frequencies so nothing loops visibly.

| element | idle motion | typical numbers |
|---|---|---|
| product images / renders | float + slight rotate | y ±4 px @1.5 Hz, rz ±1.5° @1.1 Hz |
| hero logo / letters | breathe | scale ±1.2 % per letter, phase-shifted |
| background | drifting blurred colour field, grain, dot grid following camera | blobs move ±600 px over ~20 s |
| status / "live" tags | pulsing dot + expanding ring | 1.2–1.4 s loop |
| progress bars | keep filling with the story + a shimmer sweeping along | shimmer 1.4 s per pass |
| counters (ETA, prices, stops) | rolling digits (old number slides up, new slides in) | 0.15–0.3 s roll |
| icons in cards | small drive/bob (truck), sway | ±2 px |
| avatars / faces | head tilt, eyes glance, blinks every 2.7–3.5 s | tilt ±3°, eyes ±2.5 px |
| map / 3D scene | camera never stops (slow orbit, follow) | 3–8°/s orbit |
| list rows / chips once placed | still (they're content), but the CARD they sit in may float | – |

During long scenes (5+ s on one layout, e.g. a tracking map) give every panel at least one moving part.

## 3. Transitions and morphs (seamless, never a visible swap)

The user notices every frame where "it goes from one thing to the other". Make every hand-off a continuous
transformation of ONE visible shape.

- **Shared-element morphs:** a card image becomes the product hero, a result row becomes the detail page, a photo
  thumbnail becomes the full-screen 3D scene. Animate the actual element's rect (x, y, w, h, radius) between the
  two layouts; fade the surrounding content only after the shared element has started moving.
- **Logo ⇄ device:** the logo never disappears; the device grows around it (or shrinks into it). App content fades
  in only AFTER the morph completes — content visible while the frame is still changing shape is the classic
  "text out of the shape" bug.
- **Launching an app from an icon / revealing a screen:** a feathered radial mask (soft 70–80 px edge) growing from
  the icon centre, while the splash logo dips (scale 0.9) then blooms out (scale ×2.3, blur 0→11 px, fade).
  Reverse the same recipe to close an app back into a logo.
- **Screen → full-screen (phone app → full map, card → scene):** "fly into the screen". Scale the device
  exponentially (×4–5) around a point that drifts to frame centre, clip the full-frame layer to the device's
  *projected* screen rect (do NOT clamp the inset to the frame — let the rounded corners slide off-screen so they
  never pop), and tie the inner camera's distance to the zoom (`dist = d0 / zoom`) so the content zooms with the
  glass. Start any tilt/orbit of the inner camera after ~60 % of the zoom. UI that sat on the phone glass (bottom
  sheets) slides away during the first third.
- **Card → full scene:** transform the whole scene layer (translate + uniform scale) from the card rect to the
  frame, and clip in the layer's local space. Content then zooms with the card (a real shared-element zoom)
  instead of a static scene being revealed behind a growing hole.
- **Shape → logo (e.g. a glowing ring becoming a smile):** never crossfade two different shapes. Measure the
  target outline (rasterise the logo path to a canvas and column-scan top/bottom edges = exact centreline and
  thickness), build the morphing shape as a filled polygon whose top/bottom edges interpolate from the source
  (constant thin width) to the measured edges, then crossfade to the real path when they are pixel-identical.
  Sample the source in world-fixed directions if the source object is rotating.
- **Letters assembling / leaving:** letters fly in from depth (z ±500–700, rotate 70–80°, blur 14 → 0) and land
  with a spring in sync with a driving element (a dot drawing the underline). They leave by scattering OUTWARD
  from the centre (left half left, right half right, plus z towards camera), never through the spot where the
  next shape appears.
- **One object ⇢ next object:** if A becomes B, A's last frame and B's first frame must overlap in position,
  size and colour. Check mid-transition stills at 0.05 s spacing.
- **No direction reversals inside a transition** (see §1 monotonic).

## 4. Camera work

- One continuous camera that always moves (drift, follow, orbit, push). Motivated by the action: push into what
  changes, follow the cursor/vehicle, orbit what becomes 3D.
- Big moves 0.6–1.4 s with `E.io`; long slow drifts with `E.sine`; never several "mini stiff zooms" in a row —
  merge them into one longer move.
- Keep the camera neutral (no yaw/pitch/roll) during moments where a 2D clip must match a 3D object exactly (a
  screen zoom), then resume.
- 3D cameras (three.js): spherical rig (target, dist, elev, azim) + principal-point offset
  (`camera.setViewOffset`) to frame the subject off-centre when a side panel occupies part of the frame. Animate
  the offset too.
- Follow cameras lag the subject slightly (sample the subject at t − 0.15 s and Gaussian-smooth).
- Fast-paced films: cuts are still morphs; pace comes from the density of beats, not from jerky camera.

## 5. UI / UX detail (realistic, dense, alive)

Screens must look like the real product shipped by a large company: dense, correctly spaced, real copy.

- **Phones:** titanium-style frame ring (gradient), side buttons, black bezel, Dynamic Island, status bar (time,
  signal, Wi-Fi, battery) aligned in the island's "ears", home indicator that never crosses text, safe-area
  padding, tab bar with active-tab indicator. iOS keyboard (light: #D1D4DA; keys with 1 px bottom shadow; no
  balloon pop-ups — darken the key on press instead), predictive bar.
- **Apps:** real information architecture (header with search, location/deliver-to strip, chips, banners, cards,
  lists, product page with gallery dots, swatches, price block with superscript cents, rating stars with counts,
  badges, CTA buttons). Typing shows a caret that blinks only when idle; suggestions appear as you type.
- **Interactions with feedback:** every tap has a press (scale 0.97), a ripple/highlight, and a result. Buttons
  morph into states (label → spinner → check, colour change, width collapse into a circle).
- **Glass panels (Apple style):** rgba(255,255,255,.78–.85) + `backdrop-filter: blur(24px) saturate(1.6)` +
  inner 1 px white border + soft long shadow; 28–30 px radius; content in sub-cards (rgba(240,243,243,.9), 18–20 px
  radius).
- **Images:** never AI-looking stock or random photos. Use the brand's product rendered in 3D (same model as the
  3D scene), real photos supplied by the user, or a public photo dataset matched to the content. Product shots get
  a soft contact shadow (radial gradient), never a cast shadow cropped by the image bounds.
- **Data that lives:** ETAs count down, distances shrink, progress bars fill with the story, stop counts drop,
  status flips (Out for delivery → Delivered) with a cross-slide.
- **Cursor:** a clean arrow, no verb labels by default (labels clutter real-app films). The click point must land
  on the CENTRE of the target's final on-screen rect — compute it from the element's coordinates (app px → world)
  and verify in a still at the click time.

## 6. Layout, type and placement bugs to never ship

- **Glyph clipping:** when splitting a wordmark into per-letter elements, measure each letter's real bounding box
  (rasterise the path, scan columns) — don't guess ranges. A clipped letter edge reads as a "transparent cut line".
- **CSS `font` shorthand resets `line-height`:** write `font: 600 16px/48px Inter` (or set line-height AFTER the
  shorthand) — otherwise text sits at the top of its field instead of being vertically centred.
- **Duplicate keys in timeline objects** (`{morph:[..], ..., morph:[..]}`) silently override the first — name
  every key uniquely (`morph`, `emorph`).
- Text never over moving content: headlines live in a reserved column (left or right third), on glass cards, or
  on the end card. Cursor tags, toasts and pills never cover copy.
- Content inside a device appears only when the device has its final shape.
- Overlay text (labels, pins) gets a white halo or a glass chip when it sits on a map/photo.
- Things that belong together move together: an object inside a container (a product in a box) inherits the
  container's transform until it is released; overlays pinned to 3D objects are re-projected every frame.
- Grammar that depends on numbers ("1 stop" / "2 stops") switches at the same moment the number rolls.
- Nothing cut by the frame unless the camera deliberately bleeds it; 3D flaps/arms stay in frame while opening.

## 7. Depth, shadows, glows, materials

- Shadows soft and warm: contact shadow (radial gradient plane under objects, fades with height) + PCF soft
  shadow maps (radius 5–6) for 3D; DOM devices get a blurred offset shadow (blur 34–36 px, warm rgba).
- Glows clean like AE "Glow" at low intensity: a crisp core + a blurred copy (stdDeviation 6–8) at ≤ 0.9 opacity,
  never a harsh bright halo. Emissive 3D parts (light rings, LEDs) get a soft gradient plane underneath.
- Materials: fabric (weave texture + bump + sheen), cardboard (kraft fibres, flute lines, edge darkening,
  corrugated edges), clear-coated paint, dark glass with environment reflections (PMREM from a gradient sky).
- Background: warm paper (#F6F4F0) with grain 0.03–0.05; optional living colour field (2–4 huge radial blobs,
  blur 70–90 px, opacity .45–.75, drifting) — subtle enough that UI stays the focus.

## 8. Characters, avatars, vehicles

- Avatars are original Memoji-*style* illustrations (big eyes with catch-lights, soft gradients, rounded features,
  role-appropriate outfit), never Apple's actual Memoji. Build them as SVG with `head` / `eyes` / `lids` groups so
  they can tilt, glance and blink every frame (see `assets/examples/amazon/web/ui.js` → `memoji`, `animMemoji`).
- Vehicles on maps: stylised but detailed (rounded extruded body, glass, wheels, light bar, livery decal),
  2–3× real scale so they read; heading from a ±20-unit tangent window; slight lean into turns; tiny suspension
  bob; speed profile from §1.

## 9. Sound that matches and never repeats

- An original score per film with sections that follow the picture (hook build → groove → a different groove per
  scene → a pause/riser before the payoff → breakdown → final hit → pad tail). Never one 4-bar loop for 30 s.
  `scripts/audio/score.py` builds this from a JSON section list.
- 100+ SFX for 30 s films, generated from a Python cue script (so they can be retimed): vary pitch along
  staggers, alternate pans, mix families (clicks, ticks, drops, pops, whooshes, chimes, zips, thuds) and match
  materials (cardboard = `wood`/`thock`/`clack`, tape = `zip`, glass/LED = `chime`/`shimmer`).
- Re-run the cue script whenever a timeline changes — sounds that land 0.15 s early feel wrong.
- You cannot hear the result: say so when delivering and invite the user to judge by ear.

## 10. Process: preview first, verify, re-render only what changed

1. Storyboard → build → stills at every beat AND every 0.05–0.1 s through each transition → fix.
2. **Low-quality preview first** (24 fps, 1 sub-frame, 4 workers, encoded at 540 p) and send it. Render the full
   1080p/60fps motion-blurred version only after the user approves.
3. On revisions: change only what was asked; keep everything else frame-identical. Delete just the affected frame
   ranges from `prev/` (or `frames/`) and re-render (the renderer skips existing frames). Re-check the changed
   ranges with dense stills before sending.
4. Each complaint becomes a rule for the whole film (an overlap at 5 s means checking every overlay everywhere).
5. Before delivering: contact sheet of the encoded MP4 (2–3 fps) to catch glitch frames.
