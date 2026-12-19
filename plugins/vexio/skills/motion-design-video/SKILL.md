---
name: "motion-design-video"
description: Create premium, faceless motion-design videos (product launch videos, website/app promos, explainers, feature demos, "how it works" clips, social ads, longer brand films) in a minimal Apple-style look - one continuous camera, seamless morphs, detailed realistic UI, smooth After-Effects-grade easing, optional three.js 3D scenes (maps, unboxings, products), real motion blur and a synthesized score + sound design - rendered to MP4 in 16:9 or 9:16. Use this skill whenever the user asks for a launch video, promo, product demo, explainer, motion graphic, animated ad, reel/short/TikTok about a product, app, website, SaaS, tool or idea, or says "make a video like the Tessel one", "motion design", "After Effects style", "Apple style video" - even if they don't say "motion design". Not for editing existing footage or talking-head videos.
---

# Motion Design Video

Produce a 10–15 s, 60 fps, motion-blurred MP4 that looks like a senior motion designer made it: one product, one
continuous camera shot, a single object that transforms to tell the story, minimal UI in three colours, and a
click-for-click sound design. Everything is authored as an HTML page whose `render(t)` is a pure function of time;
Playwright screenshots it frame by frame (6 sub-frames each, averaged = real motion blur), Python synthesizes the
audio from a cue sheet, ffmpeg encodes.

**Quality bar:** every film must reach the finish level described in `references/quality-bar.md` in its FIRST
version — smooth hand-tuned easing, constant movement, seamless morphs, dense realistic UI, no overlaps or clipped
glyphs, matching non-repetitive sound. Read it before building any film; it is what the user would otherwise have
to ask for in every prompt. `assets/examples/amazon/` is the approved reference for that bar (long form, real
brand, 3D).

The reference result is `assets/examples/tessel/` (a website builder: draw → build → style → resize → phone →
publish → logo); `assets/examples/paperboat/` is a 5 s cut of the same style, and `assets/examples/continuity/` shows
the optional modes (dark, 3D MacBook + iPhone, real-brand concept). Open its `index.html` when you need a concrete pattern; the template in `assets/template/` is the
same film reduced to its skeleton and already works in both orientations.

## Why the style rules exist (read this first)

These came from real client feedback on earlier attempts. Each one fixed something that made a video look cheap:

1. **One topic, told as a chain of verbs.** Viewers must be able to say what the product is after one watch. Pick
   4–6 verbs the product does (Draw → Build → Style → Resize → Publish) and show each as a direct manipulation with
   visible UI feedback. Random disconnected scenes ("a prism, then widgets, then a tunnel") read as AI slop.
2. **One continuous shot (two or three at most).** No PowerPoint transitions: no wipes, white flashes, iris
   circles, zoom-through crossfades between unrelated scenes. The transition *is* the object changing shape
   (window → phone → logo tile, card → chart, prompt bar → app, photo card → 3D scene, glowing ring → logo). A
   soft radial reveal *inside* an object (an app launching from its icon) is fine; between scenes it isn't. The
   camera moves the whole time — follow the cursor, push into what changes, orbit when something becomes 3D — but
   every move is motivated by the action. Recipes for seamless hand-offs: `references/quality-bar.md` §3.
3. **Three colours.** A warm neutral background, ink, and one accent (+ white surfaces and a mid-grey for body
   text). No gradients-everywhere, no warp streaks, no caustics. If the product has brand colours, pick ONE as the
   accent. A very soft drifting colour field in the background (2–4 huge blurred blobs in brand tints, low
   contrast) is allowed when the brief wants a lively/Apple feel or asks for it.
4. **Nothing overlaps, nothing pops.** Text never sits on top of moving objects and nothing slides under text.
   Every element enters and exits with motion (spring, scale, fade-blur) — never `display` toggles while visible.
   Layout changes animate like real responsive UI (spring-smoothed), and headlines never reflow mid-animation
   (use fluid type: shrink the font instead of re-wrapping).
5. **Fast but intentional.** Something new happens every 0.3–0.6 s, yet each beat completes before the next starts.
   10–15 s by default (5–8 s cuts work too, see storyboards §3b; 25–40 s "long form" journeys when asked, see
   storyboards §8). The first visible action happens within 0.4 s. Smooth beats fast: never stiff, never rushed
   (`references/quality-bar.md` §1).
6. **Sound is half the film.** Every visual event has a sound placed on its exact frame: clicks, presses, snaps,
   drops, slider detents, morphs, a success chime, a logo hit. Synthesized and specific, mixed above a quiet,
   minimal groove. With no voice-over, the sound carries the pacing.
7. **Faceless, fictional brand with its own logo (default).** Invent a product name (or use the user's) AND a logo
   mark designed from the product idea (`references/design-system.md` → Logo mark); never reuse an example's mark.
   Use a real company's name, logo and UI only when the user asks for it (real-brand mode,
   `references/advanced-modes.md`), and then label the film as a concept unless they own the brand.

## Choosing the look (default first, extras only when asked)

The **default** is the Tessel look and should be used unless the prompt says otherwise: light warm paper
background, ink + one accent, a flat UI hero object (browser window / phone screen) in one continuous shot,
an invented brand with a mark designed from its idea, logo-tile + wordmark end card.

These are **optional** and switched on one by one only when the brief calls for them (details, code and
pitfalls in `references/advanced-modes.md`):
- **Dark theme** — user asks for dark / night / cinematic / keynote feel.
- **3D product models** (`scripts/products3d.js`: laptop, phone, app icons, keyboard) — user asks for 3D devices,
  hardware, a product reveal, or the story moves between devices.
- **Real brand** (real logo, real UI conventions, brand-relevant screen content, "concept" label) — user names a
  real company and asks to use its look.
- **Black title / end cards with lights-up / lights-out** — pairs with dark or real-brand films.
- **Apple-style premium look** — user says "Apple style", "premium", "keynote": glass panels, SF-like type
  (Inter / Inter Tight), realistic iPhone/app chrome, soft depth (`references/design-system.md` → Apple-style).
- **3D scenes with three.js** (maps with moving vehicles, unboxings, product reveals, lit objects with shadows) —
  user asks for 3D depth, a map/tracking scene, a package, a physical product (`references/scenes-3d.md`,
  `assets/examples/amazon/`).
- **Long form (25–40 s)** — user asks for "long form" or lists several scenes; a journey of 4–6 scenes joined by
  morphs (`references/storyboards.md` §8).

State in the storyboard which modes are on and why. Never add them just because a previous video used them.

## Workflow

### 1. Brief → storyboard (before any code)

Pull from the user's prompt: product name, what it does, audience, format (16:9 default; 9:16 for
reels/TikTok/shorts/stories/"vertical"), duration (default 14–15 s), brand colour if any, and which optional modes
(if any) the prompt asks for. Don't interrogate the user;
make sensible choices and state them.

Then write the storyboard as a beat table (copy the format from `references/storyboards.md`, which also has
ready-made verb chains for apps, websites, SaaS dashboards, AI tools, fintech, dev tools and explainers):

| t (s) | verb / cursor tag | what changes on screen | camera | sound |
|---|---|---|---|---|

Check the table against the rules above: one hero object, one shot, each verb visible, a morph instead of every cut,
copy that never collides. Add a line describing the logo mark (what it depicts and its 2–5 parts). Write it to `<project>/storyboard.md`.

### 2. Scaffold

```bash
bash <skill>/scripts/new_project.sh <project_dir>
```

Creates `web/index.html` (from the template), `web/engine.js`, and installs fonts/sharp/playwright locally if they
aren't available. Work in a project directory the user can access.

### 3. Build the page

Edit `web/index.html`. Start from the template: its CONFIG block (brand, copy, palette), `frameAt(t)` (geometry of
the hero object), `targets(t)` (responsive layout targets, spring-smoothed by `M.layoutSim`), `camRaw(t)` (camera
keyframes, Gaussian-smoothed with `M.sm`), the cursor choreography in `setup()`, and `render(t)`.

- Engine API and patterns (camera, springs, kinetic type, device morph, cursor, slabs, 2D projections):
  `references/motion-cookbook.md`.
- Visual system (palette, type scale, spacing, UI components, end card): `references/design-system.md`.
- Finish level (easing numbers, idle motion, transition recipes, UI detail, bugs to avoid):
  `references/quality-bar.md` — apply all of it by default.
- 3D scenes (three.js layers, maps, vehicles, packages, product shots, 3D↔2D morphs): `references/scenes-3d.md`.
- Adapt the hero object to the product: a browser window for websites/SaaS, the phone for apps (start at
  `phone:1`), a card/tile for objects like payments, a terminal for dev tools. `M.device()` already morphs between
  browser, phone and logo tile; build new parts as DOM inside its `page`.

Keep `render(t)` pure: no `Date`, no randomness without `M.rng(seed)`, no CSS transitions/animations, no
`requestAnimationFrame`. That's what makes sub-frame motion blur and resumable renders possible.

### 4. Check stills (catch problems before the slow render)

```bash
node <skill>/scripts/still.js --page <proj>/web/index.html --outdir <proj>/qa [--w 1080 --h 1920] 0.3 0.8 1.2 ...
python3 <skill>/scripts/sheet.py <proj>/qa <proj>/qa_sheet.jpg --cols 6
```

Render a still at every beat AND in the middle of every transition (mid-morph, mid-resize, mid-camera-move);
look at the sheet and at full-size frames where anything is close. Go through `references/qa-checklist.md`.
Fix and re-check until it passes — earlier attempts shipped bugs that a single mid-transition still would have caught.

### 5. Motion preview → low-quality preview for the user (always, before the full render)

```bash
node <skill>/scripts/render.js --page <proj>/web/index.html --out <proj>/prev --fps 10 --sub 1 [--w/--h]
python3 <skill>/scripts/sheet.py <proj>/prev <proj>/prev_sheet.jpg --cols 10 --tw 240
```

Read the sheet left to right as a flip-book: is something always moving, does each beat read, is anything static
for > 0.6 s, does the camera ever jump? Then render the user preview (4 workers in the background, 24 fps, no
motion blur) and send it at half resolution (half the width, whatever the orientation):

```bash
for w in 0 1 2 3; do node <skill>/scripts/render.js --page <proj>/web/index.html --out <proj>/prev24 --fps 24 --sub 1 --worker $w --workers 4 [--w/--h] & done; wait
ffmpeg -framerate 24 -i <proj>/prev24/f_%05d.png -i <proj>/audio/mix.wav -vf scale=iw/2:-2 -c:v libx264 -crf 24 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 160k -shortest <out>/<Name>_preview.mp4
```

Only after the user approves the preview (or asks for the "real version") do the full render.

### 6. Full render (run in background, ~1 min of compute per second of video with 4 workers; ~2× that with 3D layers)

```bash
bash <skill>/scripts/render_all.sh <proj> 4 1920 1080 60 6      # or 4 1080 1920 for vertical
```

Retries automatically; existing frames are kept, so it can resume. While it runs, do the audio.

### 7. Sound design

Write `<proj>/audio/cues.json` from the storyboard's sound column: one event per visual event, timed to the frame
(a spring drop "lands" ~0.09 s after it starts; a click is on the press). Vocabulary, levels and the music section
are in `references/sound-design.md`; `assets/examples/tessel/cues.json` is a complete 100-event example.

```bash
python3 <skill>/scripts/audio/make_audio.py <proj>/audio/cues.json <proj>/audio/mix.wav
```

It prints a level table (music `m` vs SFX `s`, dB per 0.25 s). SFX peaks should sit at or above the music; fill any
silent SFX stretch longer than ~0.6 s with a small motivated sound (hover tick, camera whoosh).

For films over ~15 s (or several scenes) write the cues with a small Python script (so they can be retimed when the
timeline changes, see `assets/examples/amazon/audio/gen_cues.py`), leave out the `music` key, and score the film
with sections that change with the picture instead of one loop:

```bash
python3 <skill>/scripts/audio/score.py <proj>/audio/score.json <proj>/audio/music.wav     # sections: pluck / arp / halftime / minimal
python3 <skill>/scripts/audio/make_audio.py <proj>/audio/cues.json <proj>/audio/sfx.wav   # cues without "music"
python3 <skill>/scripts/audio/mix.py <proj>/audio/music.wav <proj>/audio/sfx.wav <proj>/audio/mix.wav
```

### 8. Encode, verify, deliver

```bash
bash <skill>/scripts/encode.sh <proj>/frames <proj>/audio/mix.wav <proj>/<Name>.mp4 60 28
ffmpeg -i <proj>/<Name>.mp4 -vf "fps=3,scale=320:-1" <proj>/chk/c_%03d.jpg && python3 <skill>/scripts/sheet.py <proj>/chk <proj>/final_sheet.jpg --cols 8 --tw 320
```

Look at the final sheet (glitch frames from a dropped screenshot show up here). Deliver the MP4 (< 29 MB by
default) and summarise: concept, beat list, format, size.

## Revisions

When the user gives feedback, change the storyboard first, then the code; re-run dense stills (every 0.05–0.1 s)
through the affected beats, then the preview, then the full render. Change only what was asked and keep the rest
frame-identical: delete only the affected frame ranges from `prev24/` or `frames/` (the renderer re-renders
missing frames) and re-encode. Re-run the cue script if any timing moved. Treat every complaint as a rule for the
rest of the film, not a one-off fix (e.g. "text overlaps at 6 s" means check every headline against every moving
object) — and if it is a new kind of complaint, it belongs in `references/quality-bar.md` for future films.

Typical requests and the fix that works (more in `assets/examples/amazon/README.md`):
- "smoother / less harsh" → lengthen ~25 % AND soften the ease (io2→io→sine); stop stacking zoom + tilt + orbit.
- "appears and disappears too quick" → hold ≥ 0.5 s fully visible, exit with the next motion.
- "it switches from A to B in a frame" → make A morph into B's exact shape (measure B), then crossfade.
- "moves too slow at the end" → shorten the deceleration ramp; keep the ease, raise the floor speed.
- "add movement" → idle motion on every element (quality-bar §2), not a bigger camera move.
