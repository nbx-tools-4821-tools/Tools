---
name: "apple-style-short-form"
description: "Turn a talking-head video into a vertical, high-retention short with Apple-style motion graphics, 3D scenes with real camera moves and motion blur, word captions in Europa Grotesk and sound design. Use when the user attaches a video and says use my Apple style."
---

# Apple-style short-form edit (v2: 3D, camera moves, real motion blur)

The user attaches a raw talking-head clip (often horizontal) and wants it back as a vertical short (1080x1920, 60fps) with a strong hook, tight cuts, captions, After-Effects-level Apple-style motion graphics that match what the speaker says, full-screen 3D takeover scenes with real camera moves, and subtle sound design. They should not have to re-explain any of this, and they should NOT need to send reference videos: the full visual vocabulary is in this file. Start working right away; ask nothing unless the footage is unusable. Extra reference clips, if attached, are inspiration: make contact sheets, add what they show to the vocabulary below, never replace the style with them.

Bundled code: everything needed is EMBEDDED in the Appendix at the end of this file (no separate files required). At the start of a job, write each Appendix block to the work folder under the path in its heading, decode the font, and symlink three.js (`npm i three@0.170.0` in the work folder). Do not write the engine from scratch.
- `scripts/engine.js` — easing (cubic-bezier solver, E.ios/E.inOut/E.out...), helpers, Glow, font loader, and the motion-blur accumulator (`installRenderer`: N sub-frames per output frame averaged in linear light with dither).
- `scenes.js` skeleton — compositor, plate + glass cards, card envelopes, aurora canvas, hook, captions, sheet/clip/push/slide transitions, adaptive sample schedule, `prepare()`. It is taken from a finished short; replace the scene-specific parts and timings.
- `render.js` (Playwright driver, multi-worker, frame lists), `bench.js` (per-scene cost), `host.html` (import map for three).
- `plate.py` (face-tracked 9:16 crop with eased zoom keyframes, grade, vignette, grain; edit SH, ZK and the source size for each clip), `edit.py` (KEEP intervals and time map), `voice.py` (splices with 12 ms crossfades), `sfxlib.py` (synth SFX library: click, thump, bell, whoosh, chirp-ready helpers, kick, pluck, pad, riser, Track with room reverb; set DUR to the video length).
- Fonts: `fonts/EuropaGrotesk-Med.otf` is embedded below as base64 (decode with `base64 -d`). Inter / Inter Display: copy from `/usr/share/fonts/opentype/inter/` (Inter-Regular, Inter-Medium, Inter-SemiBold, InterDisplay-SemiBold .otf) into `fonts/`; if missing, `pip download` is not needed, use any installed sans and edit the font list in engine.js.

## The user's standing requirements
- Vertical 9:16. If the clip is horizontal, reframe (crop that follows the speaker), never letterbox.
- High retention: a hook in the first 1-2 seconds, constant visual change, cut dead space, pauses, fillers ("you know", "like") and unclear asides. Audio must stay fluid.
- Captions: Europa Grotesk Medium (bundled), white with soft shadow, 1 to max 3 words, never full sentences, no punctuation (apostrophes inside words are fine; numbers without commas, e.g. $10K), at chest height. NO bounce on captions ever.
- Motion graphics at After-Effects / Apple-keynote level, adapted word by word to what is said. Always both kinds in one video: (1) widgets on top of the footage and (2) full-screen TAKEOVER scenes, and at least two of the takeovers must be real 3D (three.js) with a camera move.
- SMOOTHNESS: real keyframe easing (bezier, zero velocity at both ends of every move), real motion blur on everything that moves (see Motion blur), no stiff linear moves, no pops.
- NOTHING STATIC: every element keeps moving while on screen (idle float, slow orbit, drifting light, filling bars, sweeping highlights, rotating icons). The camera itself always drifts (slow push or orbit).
- NOTHING OVERLAPS: animations never cover text, text never covers animations, captions never sit on a face, nothing goes off-screen or gets clipped by the frame unless it is deliberately flying past. Two labels never crossfade on top of each other (old one fully out, then new one in). Check this frame by frame.
- VARIETY: never repeat a graphic type in one video; rotate the vocabulary and invent new ones that fit the words.
- BOUNCE is allowed but only where something LANDS or POPS into place (a 3D object landing, orbs/tiles/chips appearing, a pill expanding): one clean overshoot, bezier(.3,1.32,.5,1) for small pops and bezier(.34,1.18,.5,1) for big objects. Never on captions, never on text, never more than one overshoot, never on everything.
- No fade-in or blur/dissolve on raw footage; footage leaves and returns only with shape or object transitions (see Transitions). Hard cuts between footage segments.
- AI tools: real logos (lobe-icons SVGs via GitHub sparse clone) and brand colours (ChatGPT 16,163,127; Claude 217,119,87; Gemini 49,134,255; Grok grey; Perplexity 34,184,205), never invented tool names.
- Avoid spark/splash bursts and 3D bar charts; vary chart types between videos.
- Render budget (see Render-time budget): the final render must not take 1-2 hours.

## Workflow
1. Probe (ffprobe: size, fps, rotation side data, VFR). Extract source frames at constant rate (`ffmpeg -q:v 2 src/%04d.jpg`). Contact sheet of the clip. Detect source shot changes by mean frame difference (spikes); look at a frame from every shot (podcasts often contain a cutaway to the interviewer — cut it or cover it).
2. Transcribe with word timestamps. If whisper is not installed and Hugging Face is blocked, use sherpa-onnx from GitHub releases (this works): runtime `https://github.com/k2-fsa/sherpa-onnx/releases/download/v2.0.0/sherpa-onnx-v2.0.0-linux-x64-shared-no-tts.tar.bz2` and model `https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2`; run `LD_LIBRARY_PATH=<rt>/lib <rt>/bin/sherpa-onnx-offline --encoder=... --decoder=... --joiner=... --tokens=... --model-type=nemo_transducer 16k_mono.wav > out.txt 2> err.txt` (stdout and stderr separately, otherwise log lines land inside the JSON); parse the JSON (`{"lang"` ... `"words": []}`), merge tokens that start with a space into words. RTF about 0.12.
3. Plan the cut with a 10 ms RMS envelope of the source audio: quiet spans below -34 dB, digital silence below -70 dB marks edits. ASR timestamps are 0.1-0.15 s early after pauses; use energy onsets for cut points. Build KEEP intervals in `edit.py` (lead-in about 70 ms, keep about 0.12 s of each removed pause, cut fillers at their energy dips). Put dead-gap cuts on source shot changes where possible.
4. VERIFY THE CUT: build the voice with `voice.py` (12 ms crossfades), then run the ASR again on the cut audio. Every intended word must be present and nothing extra (a 30 ms tail of a removed word shows up as "So"). Use the words from this second pass (energy-snapped onsets) as the caption/animation clock: `words_final.json`. Regenerate `timeline.json` from edit.py every time KEEP changes (a stale duration silently drops the last frames).
5. Camera plate (`plate.py`). Face track: OpenCV Haar cascade (`pip install opencv-python-headless==4.10.0.84`; 5.x has no CascadeClassifier), per shot drop outliers (box size or y more than 30-35% from the shot median), interpolate, Gaussian smooth (sigma 9 frames x, 14 y), never across a shot boundary. Framing: face centre at y 640 in wide shots and y 560 in close-ups (so the chin stays above the caption band); if the face would sit too high at zoom 1, start the shot slightly zoomed (1.1-1.2) instead of padding. Zoom keyframes per output time with bez(.45,0,.2,1), slow pushes over 1.5-2.5 s, hard switches only at hard cuts. Lanczos, unsharp 1.55/-0.55 sigma 1.5, mild S, warm tint, bottom darkening + soft vignette, grain sigma 0.007. Write one JPEG per OUTPUT frame (60 fps). Run 3 processes in parallel.
6. Scenes + compositor: one deterministic page (`example_scenes.js` pattern) with `render(t, jx, jy)` drawing everything into a 1080x1920 canvas, and `prepare(frame)` that loads the plate JPEG and a 270x480 blurred copy for glass backdrops. three.js (0.170.0 via npm, served locally, import map in host.html) renders each 3D scene into one shared WebGL canvas that is drawn into the 2D canvas right after rendering. Everything is a pure function of t.
7. Test stills first: `node render.js scenes test 1 0 <list of ~25 frames>` (1 sample, about 6 s per frame) and look at a contact sheet. Fix layout bugs here, not after the full render.
8. Benchmark and budget (see Render-time budget), then full render: `node render.js scenes frames 4 216 all i/3` for i = 0,1,2 with nohup (3 workers on 4 cores). Count frames afterwards, list missing indexes explicitly, re-render only missing or changed frames (pass a comma list).
9. Audio: voice chain `highpass=f=80, equalizer 250 Hz -2.5 dB, 3.2 kHz +2.2 dB, 9 kHz +1.6 dB, acompressor threshold 0.1 ratio 2.5 attack 8 release 140 makeup 1.6, alimiter limit 0.89 level=0`; SFX bus scaled so its peak sits about 8 dB under the voice peak; final `volume + alimiter limit=0.78 level=0` to -14 LUFS integrated, peak about -2 dBFS (check with ebur128=peak=true).
10. Encode: `libx264 -preset slow -crf 19 -maxrate 18M -bufsize 36M -pix_fmt yuv420p` with bt709 tags, `+faststart`, AAC 256k 48 kHz. Deliver with SendUserFile.
11. QA: contact sheet every 0.5 s of the final file, plus dense sheets (every 1-3 frames) around every transition, every card entry/exit and every label change. Check: caption sync, no overlaps, no text on faces, nothing clipped, counters land on exact values, no 1-frame glitches at transitions, loudness.

## Render-time budget (user requirement)
The full render must finish in about 30-45 minutes, never 1-2 hours. Before the full render:
- Run `node bench.js scenes` (or the `__bench2` helper in the page) on representative frames of every scene: it prints the steady-state cost of one sub-frame including readback (typical: footage + widget 170-230 ms, 3D scenes 180-400 ms).
- Estimate: sum over frames of samplesAt(t) x cost / 3 workers. With 3 workers on 4 cores real throughput is about 30 output frames per minute for a 23 s short with about 17k sub-frames total.
- If the estimate is above 35 minutes, simplify in this order until it fits: (1) lower the sample schedule (idle 3-4, ordinary motion 8-12, only whips/flies/object passes 18-24); (2) cache anything that does not need per-sub-frame motion blur once per output frame (card textures, typed text, counters); (3) reduce particle and instance counts, sphere segments, and the number of ctx.filter blurs, large shadowBlur and full-screen gradients per sub-frame; (4) make one or two scenes more minimal (a 2D card instead of a 3D scene, fewer simultaneous elements). Keep the quality of the hook and the first takeover; simplify later, quieter scenes first.
- Never iterate by re-rendering the whole video: test stills at 1 sample, then re-render only the affected frame ranges.
- Reuse the bundled scripts; writing the engine from scratch is what made the first version take hours.

## Motion blur and smoothness
- Every output frame averages N sub-frames spread over a 216 degree shutter centred on the frame time, accumulated in linear light with dither (engine `installRenderer`). Subpixel camera jitter per sub-frame (Halton) gives anti-aliasing to 3D for free.
- Adaptive samples per time range (`samplesAt(t)`): object passes and whips 24-28, sheet/card expansions and pushes 20-24, camera flies and big entries 12-14, idle 4-6. Fast rolling digits or fast spins need more samples, otherwise the blur shows discrete copies.
- Easing: entries bez(.32,.72,0,1) (iOS) over 0.6-1.2 s, in-out moves bez(.65,0,.35,1), soft bez(.4,0,.2,1), accelerating launches pow(q, 2.2), counters ease-out landing on the exact value. Overlap related motions by 60-150 ms. Add idle float (sin 5-8 px), slow orbits and tilts so nothing looks mechanically aligned.

## 3D (three.js) — what to build and how
Use one WebGLRenderer (alpha, preserveDrawingBuffer, antialias false, NeutralToneMapping, sRGB output); headless Chromium launched with `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --disable-accelerated-2d-canvas`. Environment: RoomEnvironment through PMREMGenerator for glossy materials on light scenes; for dark scenes either a custom env scene (black sphere plus a few emissive softbox planes, so reflections are sliding highlights instead of a grey wash) or unlit textured materials. Update the camera's matrices (updateMatrixWorld) before projecting anything with it.
- 3D object widget on the footage: a single hero object tied to a key word (a glossy die for "random", a phone, a coin, a lock, a globe), MeshPhysicalMaterial clearcoat 1, roughness about 0.2, canvas-drawn face textures, RoundedBoxGeometry. It tumbles in on an eased arc, lands with one soft bounce and a contact shadow in the bottom zone, idles, and can become the transition by rolling into the camera (object pass, below).
- 3D UI cards: UI drawn into a 2D canvas (1600x760 for a card about 900 px wide on screen) used as a CanvasTexture on a PlaneGeometry with MeshBasicMaterial (toneMapped false). Camera starts close and tilted on the card (radius about 3.6, azimuth about 0.4 rad), settles to the frontal framing with the iOS ease over about 1.25 s, then keeps a slow orbit. Typing, buttons, spinners, streaming skeleton lines, bars and rings live in the texture (redraw once per output frame). A cursor (2D, projected from the card's 3D point) clicks a button. A second card can emerge from behind the first and both spring apart vertically (one centred card first, then two stacked).
- Glossy orb network: 7 MeshPhysical spheres in palette colours (blue 10,132,255; orange 255,159,10; green 48,209,88; purple 191,90,242; pink 255,55,95; cyan 100,210,255; yellow 255,204,0) that pop in one by one with the small overshoot, links drawn in 2D from projected positions UNDER the 3D layer, travelling pulse dots on links. For growth ("exponentially", "scale"), add clusters with an InstancedMesh and pull the camera back from about 8 to 21 units; keep the layout flattened in y (camera elevation dropping to about 0.18) so the network stays inside its band.
- Particle field: THREE.Points with a custom shader (soft round sprite, additive, size attenuation `size*80/-mv.z`), 1,000 points that stream in from far behind into a sphere (per-point staggered iOS ease), slow rotation, then drift into colour clusters to show organisation forming. A tilted 2D ellipse ring with ticks and a sweeping progress arc around it reads as time passing.
- Icon tiles: RoundedBoxGeometry(1,1,0.32) white glossy body plus a slightly forward plane with a gradient-squircle icon texture; they fly in from below/behind with rotation (iOS ease for position, small overshoot on scale), float and wobble, labels under them in 2D. Scale them so tile plus label never touch each other (about 250 px tiles).
- Kinetic type in 3D scenes: big Europa or Inter Display words in two tones (spoken word white, next word grey) can sit around or behind an object, but never under it where it would be unreadable.
- Layout of every takeover: scene content in y 180-1100, caption band y 1130-1220 kept completely free, secondary element (counter, card, pill) in y 1330-1700. Project 3D bounds and check they stay inside their band during the whole camera move.

## Transitions (all with motion blur)
- Object pass: the 3D widget accelerates into the camera (z with pow 2.2 over about 0.32 s) until it covers the whole frame; switch the background to the takeover at exactly that moment, and hide the object before it reaches the near plane (a cube intersecting the near plane shows a grey slab for a frame).
- Pill expand: a top pill (dynamic-island style) on the footage expands into the full-screen sheet (rounded clip rect from the pill rect to the screen over 0.45 s in-out); carry the pill's content inside the expanding sheet and fade it out in the first half.
- Card expand: a glass widget card expands into the takeover the same way (its content carried in and faded).
- Push: sheet and footage move together horizontally by 1080 px over 0.45 s in-out.
- Sheet slide down: the takeover slides down with rounded top corners while the footage behind scales 0.93 to 1 and un-dims.
- The camera fly-in of the takeover itself (close and tilted to frontal) starts on the same frame the takeover appears, so every takeover opens with movement.

## Design spec
- Fonts: captions Europa Grotesk Medium (bundled), UI text Inter 400-600, big display numbers Europa or Inter Display.
- Hook (0-2.4 s): two lines near the top, Europa 86 px, letter-spacing -2.2 px, baselines about y 168 and 264, soft shadow, a light top shade; words blur/rise in staggered 0.09 s; one word gets a light sweep gradient; a slow scale drift; everything blurs out together before the first transition. The hook must clear the head (start the plate slightly zoomed if needed). Write it as a viewer-facing question or promise from the speech and tell the user the wording.
- Captions (latest accepted): Europa Grotesk Medium 50 px, letter-spacing -1.3 px, word gap = space width + 7 px, baseline y 1180 (chest; below the chin in close-ups), centred, auto-shrink above 940 px. Each word rises with the shared soft rise (opacity min(1, p*1.7), translateY (1-p)*0.46em, blur (1-p)*6 px, iOS ease over 0.42 s, start 30 ms before the word or 45 ms after the previous word) and arrives slightly grey, settling to full colour in about 0.22 s (two-tone feel). A chunk shows until the next chunk starts. Key words scale 1.06. White with shadow (0 2px 3px and 0 4px 22px at .42) on footage and dark scenes; near-black with a faint white glow on white/pastel scenes, blended by how much of the caption point the light sheet covers.
- Widgets on footage: bottom zone y 1350-1700, x 90-990. Glass: blurred plate backdrop drawn with the same transform as the footage, dark fill rgba(22,22,28,.62) or light rgba(250,250,252,.80), top highlight, 1.5 px inner border, shadow 0 26px 70px. Card entry: rise 90 px, scale .93 to 1, blur 18 to 0, iOS ease about 1 s; exit about 0.45 s ease-in with blur 14, slide 40, scale .955. Rows inside enter already moving (slide from alternating sides about 1100 px with a small tilt), bars grow from the first frame, a highlight sweeps through.
- Takeover canvases (change canvas between consecutive takeovers): dark radial (#1E1E2C at the top to #050508); white vertical (#FCFCFE to #F1F1F6) with white cards (radius 58-62, shadow 0 34px 90px rgba(20,20,40,.13)); dark aurora (near black with violet, blue, magenta and amber blobs drifting slowly, drawn at low resolution and blurred); warm pastel (peach #FFEAD8 to pink #FFD2E4 to lavender #DED0FF with drifting blobs). Aim for roughly 45-60 percent of the runtime on takeovers, each 2.5-4 s, with the speaker back on footage between them.
- Graphic vocabulary (pick by meaning, never repeat in one video, invent new ones in the same material language): 3D object widget for a key concept; 3D prompt/agent card that types, sends, thinks, answers, and splits into two runs with a ≠ chip (same input, different output); agent-run card with task rows and a "+12 more" chip (et cetera); white top pill expanding into a scene; glossy orb network with pulses and an exponential pull-back plus a real-math counter card (n(n-1)/2 interactions) with an exponential curve; behaviour meter (live noisy signal whose amplitude grows, gradient gauge green-amber-red, label swaps Predictable/Random/Chaotic); paths card (four orbs tracing different paths: zigzag, loop, spiral, wander) for "different ways"; particle field with a counter landing exactly (1,000) and a months ring; document card filling with an invented glyph language (rings, triangles, half-moons) for culture or language; 3D icon tiles that link up with dotted animated connectors and an "Emergent ..." pill; plus the earlier ones: AI prompt composer with send button and cursor, thinking pill, answer card with skeleton lines and progress meter, two profile cards with vs chip, missing-step flow card and Try it button morphing into a check, slider with pins, activity-style rings, iOS notification banner, progress bar with bracket label, padlock, history-clock pill, self-drawing line chart with glow, toggle switch, floating app-icon tiles under a pill, struck-through requirement pill, stacked note cards, big gradient word on aurora, morph chip Consumer to Creator. Use abstract or illustrative content (say in the reply which content is illustrative), never invent facts the speaker did not say.

## Sound design (all synthesized with sfxlib.py, 48 kHz, quiet, never generic)
Hook: soft sub boom plus airy whoosh, pitch-rising glass ticks per title word. 3D object: ceramic knocks while it tumbles, a knock plus low thud on landing, a riser and a whoosh into the object pass, a deep whoomp at the switch. 3D card scene: low detuned pad swell, randomised quiet key ticks per typed character, click plus short rising chirp for send, two-note glass ping when a card duplicates, distinct bell pitches when each answer arrives, a soft bubble pop for a chip. Widgets: soft whoosh per card, alternating-pan swishes for rows, sparkle shimmer for a highlight sweep, tiny pop for a chip. Network: tuned soft pops per orb (D major pentatonic), short plucks as links draw, faint ticks for pulses, accelerating ticks plus a 196-784 Hz chirp under a counter, a bell when it lands. Chaos: sparse filtered crackle that gets denser, a muted thud and a slightly detuned bell pair on "chaotic". Particles: deep whoosh plus sub on entry, granular high sparkle while they stream in, counter ticks, bell plus fifth when the count lands, marimba ticks for months. Tiles: whoosh, soft knock and a bell per tile on rising pitches, an arpeggio and shimmer at the end. Keep tonal elements in one key (D major) so everything blends. Pan elements with their screen position. Parallel room reverb on the SFX bus only.

## Pitfalls learned
- ASR timestamps are early after pauses; snap chunk starts to energy onsets and re-transcribe the cut audio.
- A stale `timeline.json` duration (from before a KEEP change) made the renderer stop 31 frames early: regenerate it and list missing frames explicitly before encoding.
- Canvas state leaks: set fillStyle right before every fillText (text drawn after a gradient orb came out orange). Reset letterSpacing after use.
- Two text labels crossfading in place always overlap for a few frames: make the swap sequential.
- 3D layouts drift out of their band during camera moves (perspective brings near objects lower): flatten the layout in y, lower the camera elevation during pull-backs, and check projected bounds at the start, middle and end of each move.
- Rendering cost hides in readbacks and per-sub-frame texture uploads: cache card textures per output frame; avoid redrawing large canvases per sub-frame when the content does not move.
- Haar faces: filter outliers per shot; never interpolate the track or zoom across a shot change.
- Hook too close to the head: zoom the plate in slightly at the start rather than shrinking the hook to nothing.
- The font: Europa Grotesk Medium is the only Europa weight available; use scale, colour and tone (grey to white) for emphasis, not weight.
- Headless Chromium: `require('playwright')` works with the preinstalled Chromium; never install another Playwright.

## Reply format
One short summary: what the clip is and what was cut (and that the cut was re-verified), the hook wording, the scenes and the words they sync to (which are takeovers, their canvas, and which are 3D with camera moves), how bounce was limited to landings, the caption font and position, the sound design note (synthesized, no music bed, checked by measurement), quality caveats (upscale factor, illustrative content), render time, and the file.

## Appendix: embedded code

### scenes.js (skeleton from a finished short)
```js
// "Superintelligence" short — built on the Apple-style engine. Pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bezier, E, clamp, lerp, smoothstep, makeCanvas, Glow, installRenderer, loadFonts, roundRectPath } from '/scripts/engine.js';

const W = 1080, H = 1920, FPS = 60;
await loadFonts();
const WORDS = await (await fetch('/words_final.json')).json();
const TL = await (await fetch('/timeline.json')).json();
const DUR = TL.dur, NPL = Math.round(DUR * FPS);
const EIO = E.inOut, IOS = E.ios, ESOFT = bezier(0.4, 0, 0.2, 1);
const EBACK = bezier(0.3, 1.32, 0.5, 1), EBACK2 = bezier(0.34, 1.18, 0.5, 1);
const wt = (i) => WORDS[i][1];
const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mixc = (a, b, k) => [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], k)));
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const P = (t, s, d, e = IOS) => e(clamp((t - s) / d));

const main = makeCanvas(W, H); const ctx = main.getContext('2d', { willReadFrequently: true });
const sheet = makeCanvas(W, H); const sctx = sheet.getContext('2d');
const sheet2 = makeCanvas(W, H); const s2ctx = sheet2.getContext('2d');
const glowS = new Glow(W, H, 4);
const plateImg = new Image(); const plateBlur = makeCanvas(270, 480); const pbctx = plateBlur.getContext('2d');

const gl = makeCanvas(W, H);
const renderer = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping;
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
function darkEnv() {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x050507, side: THREE.BackSide })));
  const box = (w, h, x, y, z, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(14, 2.2, 0, 9, 6, 0xffffff, 3.0); box(2, 12, -10, 0, 4, 0xdfe6ff, 2.2); box(2, 10, 10, -1, 3, 0xffe6c8, 1.8);
  return pmrem.fromScene(env, 0.02).texture;
}
const envDark = darkEnv();
function draw3D(scene, cam, target, jx, jy) {
  cam.clearViewOffset(); cam.setViewOffset(W, H, jx, jy, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  renderer.render(scene, cam); target.drawImage(gl, 0, 0);
}
const v3 = new THREE.Vector3();
function proj(cam, x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H]; }
const ppuAt = (d) => H / (2 * d * Math.tan(15 * Math.PI / 180));

function rise(c, txt, x, y, t, t0, o = {}) {
  const { dur = 0.7, em = 40, color = '#fff', align = 'center', out = null } = o;
  const p = IOS(clamp((t - t0) / dur)); if (p <= 0) return;
  let a = Math.min(1, p * 1.7), dy = (1 - p) * 0.46 * em, b = (1 - p) * 6;
  if (out) { const q = clamp((t - out) / 0.35); if (q >= 1) return; const qe = E.in(q); a *= 1 - qe; dy -= qe * 0.3 * em; b += qe * 8; }
  c.save(); c.globalAlpha *= a; if (b > 0.2) c.filter = `blur(${b.toFixed(2)}px)`;
  c.fillStyle = color; c.textAlign = align; c.fillText(txt, x, y + dy); c.restore();
}
function sparkle(g, x, y, r, col) {
  g.save(); g.translate(x, y); g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + Math.PI / 4) * r * 0.28, Math.sin(a + Math.PI / 4) * r * 0.28); }
  g.closePath(); g.fill(); g.restore();
}
function person(g, x, y, s, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y - s * 0.32, s * 0.24, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x, y + s * 0.3, s * 0.4, s * 0.3, 0, Math.PI, 0); g.fill(); }
function aurora(c, t, mode) {
  const a = aurora.cv || (aurora.cv = makeCanvas(135, 240)); const g = a.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#05050b'; g.fillRect(0, 0, 135, 240); g.globalCompositeOperation = 'lighter';
  const blobs = mode === 'war' ? [[30, 50, 70, [40, 70, 200], 0.5], [110, 110, 70, [200, 60, 40], 0.45], [40, 190, 75, [140, 40, 130], 0.4], [100, 215, 60, [210, 130, 30], 0.3]]
    : [[30, 50, 70, [90, 40, 200], 0.55], [110, 110, 70, [30, 70, 210], 0.5], [40, 190, 75, [170, 40, 140], 0.45], [100, 215, 60, [200, 130, 30], 0.3]];
  blobs.forEach(([x, y, r, col, al], i) => { const xx = x + 14 * Math.sin(t * 0.35 + i * 2), yy = y + 12 * Math.cos(t * 0.3 + i); const gr = g.createRadialGradient(xx, yy, 0, xx, yy, r); gr.addColorStop(0, rgba(col, al)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 135, 240); });
  g.globalCompositeOperation = 'source-over';
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'blur(28px)'; c.drawImage(a, -60, -60, W + 120, H + 120); c.filter = 'none'; c.restore();
}

// ---------------- footage ----------------
const T1 = 3.0, T2 = 7.85, T2OUT = 12.69, COIN = 15.3, T3 = 15.92, T3OUT = 18.55, T4 = 22.85;
const PILL = { w: 640, h: 108 };
const ELECT = { x: 90, y: 1330, w: 900, h: 380, r: 58 };
function footageState(t) {
  let x = 0, s = 1, dim = 0, vis = true;
  if (t >= T1 + 0.46 && t < T2OUT) vis = false;
  if (t >= T2OUT && t < T2OUT + 0.45) { const p = EIO((t - T2OUT) / 0.45); s = lerp(0.93, 1, p); dim = 0.45 * (1 - p); }
  if (t >= T3 && t < T3OUT) vis = false;
  if (t >= T3OUT && t < T3OUT + 0.45) x = 1080 * (1 - EIO((t - T3OUT) / 0.45));
  if (t >= T4 + 0.46) vis = false;
  return { x, y: 0, s, dim, vis };
}
function applyF(c, f) { c.setTransform(f.s, 0, 0, f.s, f.x + W / 2 * (1 - f.s), H / 2 * (1 - f.s)); }
function glassCard(c, f, R, o = {}) {
  const { dark = true, alpha = 1 } = o, { x, y, w, h, r } = R;
  c.save(); applyF(c, f); c.globalAlpha = alpha;
  c.save(); c.shadowColor = `rgba(0,0,0,${dark ? 0.38 : 0.22})`; c.shadowBlur = 70; c.shadowOffsetY = 26;
  roundRectPath(c, x, y, w, h, r); c.fillStyle = dark ? 'rgba(18,18,24,0.5)' : 'rgba(250,250,252,0.55)'; c.fill(); c.restore();
  roundRectPath(c, x, y, w, h, r); c.clip(); c.drawImage(plateBlur, 0, 0, W, H);
  c.fillStyle = dark ? 'rgba(22,22,28,0.62)' : 'rgba(250,250,252,0.80)'; c.fillRect(x, y, w, h);
  const hl = c.createLinearGradient(0, y, 0, y + h); hl.addColorStop(0, dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.6)'); hl.addColorStop(0.35, 'rgba(255,255,255,0)');
  c.fillStyle = hl; c.fillRect(x, y, w, h); c.restore();
  c.save(); applyF(c, f); c.globalAlpha = alpha; roundRectPath(c, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
  c.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.9)'; c.lineWidth = 1.5; c.stroke(); c.restore();
}
function cardEnv(t, tin, tout, o = {}) {
  const { din = 1.0, dout = 0.45, rise: rs = 90 } = o;
  const pi = IOS(clamp((t - tin) / din)), po = tout ? clamp((t - tout) / dout) : 0, qo = E.in(po);
  return { k: Math.min(1, pi * 1.6) * (1 - qo), dy: (1 - pi) * rs + qo * 40, sc: lerp(0.93, 1, pi) * lerp(1, 0.955, qo), on: pi > 0 && po < 1 };
}
function scaledRect(R, env) { const cx = R.x + R.w / 2, cy = R.y + R.h / 2, w = R.w * env.sc, h = R.h * env.sc; return { x: cx - w / 2, y: cy - h / 2 + env.dy, w, h, r: R.r * env.sc }; }


// ... scene-specific widgets and 3D scenes go here (see the 3D section) ...

// =============== hook + captions ===============
function drawHook(c, t) {
  if (t > 2.3) return;
  const out = clamp((t - 1.85) / 0.34), shade = (1 - out) * smoothstep(0, 0.3, t);
  const sg = c.createLinearGradient(0, 0, 0, 460); sg.addColorStop(0, `rgba(0,0,0,${0.42 * shade})`); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(0, 0, W, 460);
  const lines = [['The', 'AI', 'risk', 'that'], ['worries', 'him', 'most']];
  c.font = '500 86px Euro'; c.letterSpacing = '-2.2px'; c.textBaseline = 'alphabetic';
  const drift = 1 + 0.025 * E.ae(clamp(t / 2.2)); let idx = 0;
  lines.forEach((ln, li) => {
    const y = 168 + li * 96, tw = c.measureText(ln.join(' ')).width; let x = 540 - tw / 2;
    ln.forEach((w) => {
      const ww = c.measureText(w).width, p = IOS(clamp((t - 0.06 - idx * 0.09) / 0.9)), qo = E.in(out);
      if (p > 0) {
        c.save(); c.translate(540, 200); c.scale(drift, drift); c.translate(-540, -200);
        c.globalAlpha = Math.min(1, p * 1.7) * (1 - qo); const b = (1 - p) * 16 + qo * 16; if (b > 0.2) c.filter = `blur(${b.toFixed(1)}px)`;
        c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 24; c.shadowOffsetY = 4;
        let fill = '#fff';
        if (w === 'risk') { const sx = lerp(x - 300, x + ww + 300, ESOFT(clamp((t - 0.7) / 1.0))); const g = c.createLinearGradient(sx - 200, 0, sx + 200, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ff9f8a'); g.addColorStop(1, '#ffffff'); fill = g; }
        c.fillStyle = fill; c.textAlign = 'left'; c.fillText(w, x, y + (1 - p) * 44 - qo * 30); c.restore();
      }
      x += ww + c.measureText(' ').width; idx++;
    });
  });
  c.letterSpacing = '0px';
}
const CHUNKS = [[0, 1], [2, 3], [4, 5], [6, 6], [7, 8], [10, 11], [12, 13], [14, 16], [17, 17], [18, 20], [21, 21], [22, 23], [24, 26], [27, 29], [30, 30], [31, 31], [32, 34], [35, 36], [37, 38], [39, 40], [41, 43], [44, 44], [45, 47], [48, 50], [51, 51], [52, 53], [54, 55], [56, 57], [58, 59], [60, 62], [63, 65], [66, 67], [68, 70], [71, 72], [73, 74], [75, 76], [77, 79], [80, 80], [81, 83], [84, 85], [86, 87], [88, 89], [90, 92], [93, 93], [94, 96], [97, 99]];
const KEY = new Set([1, 13, 21, 23, 30, 34, 40, 51, 62, 67, 76, 80, 89, 99]);
const CAP_Y = 1180;
function word(i) {
  if (i === 12) return 'superintelligence';
  let w = WORDS[i][0].replace(/[^A-Za-z0-9'$-]/g, '').toLowerCase();
  if (w === 'ai') w = 'AI'; if (w === 'ai-driven') w = 'AI-driven'; if (w === "i'm") w = "I'm"; if (w === 'weapon') w = 'weapons';
  return w;
}
function capTheme(t) { if (t >= T2 && t < T2OUT + 0.45) { const a = clamp((t - T2) / 0.45), b = clamp((t - T2OUT) / 0.45); return smoothstep(0.35, 0.8, a) * (1 - smoothstep(0.35, 0.72, b)); } return 0; }
function drawCaptions(c, t) {
  let ci = -1; for (let i = 0; i < CHUNKS.length; i++) if (t >= wt(CHUNKS[i][0]) - 0.03) ci = i;
  if (ci < 0) return;
  const [a, b] = CHUNKS[ci];
  const L = capTheme(t), col = mixc([255, 255, 255], [22, 22, 26], L);
  c.save(); c.font = '500 50px Euro'; c.letterSpacing = '-1.3px'; c.textBaseline = 'alphabetic';
  const ws = []; for (let i = a; i <= b; i++) { if (i === 13 && a === 12) continue; ws.push([word(i), i]); }
  const sp = c.measureText(' ').width + 7;
  const widths = ws.map(([w, i]) => c.measureText(w).width * (KEY.has(i) || (i === 12) ? 1.06 : 1));
  const total = widths.reduce((s, v) => s + v, 0) + sp * (ws.length - 1), shrink = total > 940 ? 940 / total : 1;
  let x = 540 - total * shrink / 2;
  ws.forEach(([w, i], k) => {
    const st = Math.max(wt(i) - 0.03, wt(a) - 0.03 + k * 0.045), p = IOS(clamp((t - st) / 0.42)), ww = widths[k] * shrink;
    if (p > 0) {
      c.save(); const sc = (KEY.has(i) || i === 12 ? 1.06 : 1) * shrink;
      c.translate(x, CAP_Y + (1 - p) * 0.46 * 50); c.scale(sc, sc); c.globalAlpha = Math.min(1, p * 1.7);
      if (p < 1) c.filter = `blur(${((1 - p) * 6).toFixed(2)}px)`;
      const grey = 1 - clamp((t - st) / 0.22), cc = mixc(col, mixc(col, L > 0.5 ? [140, 140, 150] : [170, 170, 178], 0.6), grey);
      if (L < 0.5) { c.shadowColor = 'rgba(0,0,0,0.42)'; c.shadowBlur = 3; c.shadowOffsetY = 2; c.fillStyle = rgba(cc); c.fillText(w, 0, 0); c.shadowBlur = 22; c.shadowOffsetY = 4; }
      else { c.shadowColor = 'rgba(255,255,255,0.5)'; c.shadowBlur = 10; }
      c.fillStyle = rgba(cc); c.fillText(w, 0, 0); c.restore();
    }
    x += ww + sp * shrink;
  });
  c.restore();
}

// =============== composition ===============
function expandRect(PR, ex) { return { x: lerp(PR.x, 0, ex), y: lerp(PR.y, 0, ex), w: lerp(PR.w, W, ex), h: lerp(PR.h, H, ex), r: lerp(PR.r, 0, ex) }; }
function render(t, jx = 0, jy = 0) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const f = footageState(t);
  // sheets
  let showFoot = f.vis;
  const layers = [];
  if (t >= T1 && t < T2 + 0.46) {
    const ex = EIO(clamp((t - T1) / 0.45));
    const up = t >= T2 ? EIO(clamp((t - T2) / 0.45)) : 0;
    layers.push({ fn: scene1, clip: ex < 1 ? expandRect(pillRect(T1), ex) : null, carry: ex < 1 ? (c) => { c.save(); c.globalAlpha = 1 - clamp(ex * 2.2); pillContent(c, t, pillRect(T1)); c.restore(); } : null, s: lerp(1, 0.93, up), dim: 0.45 * up });
    if (ex >= 1) showFoot = false;
  }
  if (t >= T2 && t < T2OUT + 0.45) {
    const up = EIO(clamp((t - T2) / 0.45)), dn = t >= T2OUT ? EIO(clamp((t - T2OUT) / 0.45)) : 0;
    layers.push({ fn: scene2, y: 1920 * (1 - up) + 1920 * dn, r2: (up < 1 || dn > 0) ? 64 : 0, white: true });
  }
  if (t >= T3 && t < T3OUT + 0.45) layers.push({ fn: scene3, x: t < T3OUT ? 0 : -1080 * EIO((t - T3OUT) / 0.45) });
  if (t >= T4) {
    const ex = EIO(clamp((t - T4) / 0.45));
    layers.push({ fn: scene4, clip: ex < 1 ? expandRect(ELECT, ex) : null, carry: ex < 1 ? (c) => widgetElection(c, f, t, true, 1 - clamp(ex * 2.2)) : null });
    if (ex >= 1) showFoot = false;
  }
  if (t >= T3 && t < T3OUT) showFoot = false;
  if (showFoot) {
    applyF(ctx, f); ctx.drawImage(plateImg, 0, 0, W, H);
    if (f.dim > 0) { ctx.fillStyle = `rgba(0,0,0,${f.dim})`; ctx.fillRect(0, 0, W, H); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawPill(ctx, f, t);
    widgetMarket(ctx, f, t);
    if (t < T4 + 0.02) widgetElection(ctx, f, t);
  }
  layers.forEach((L, li) => {
    const sc = li === 0 ? sctx : s2ctx, cv = li === 0 ? sheet : sheet2;
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalAlpha = 1; sc.filter = 'none';
    L.fn(sc, t, jx, jy);
    if (L.carry) { sc.setTransform(1, 0, 0, 1, 0, 0); L.carry(sc); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (L.clip) {
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 20;
      roundRectPath(ctx, L.clip.x, L.clip.y, L.clip.w, L.clip.h, L.clip.r); ctx.fillStyle = '#000'; ctx.fill(); ctx.shadowColor = 'transparent';
      roundRectPath(ctx, L.clip.x, L.clip.y, L.clip.w, L.clip.h, L.clip.r); ctx.clip(); ctx.drawImage(cv, 0, 0);
    } else if (L.y) {
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 60; roundRectPath(ctx, 0, L.y, W, H + 100, L.r2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent';
      roundRectPath(ctx, 0, L.y, W, H + 100, L.r2); ctx.clip(); ctx.drawImage(cv, 0, L.y);
    } else if (L.s && L.s !== 1) {
      ctx.translate(W / 2 * (1 - L.s), H / 2 * (1 - L.s)); ctx.scale(L.s, L.s); ctx.drawImage(cv, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(0,0,0,${L.dim})`; ctx.fillRect(0, 0, W, H);
    } else ctx.drawImage(cv, L.x || 0, 0);
    ctx.restore();
  });
  drawCoin(ctx, t, jx, jy);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawHook(ctx, t);
  drawCaptions(ctx, t);
  return ctx;
}

const anim = {
  W, H, fps: FPS, duration: DUR, render,
  prepare: async (fr) => {
    plateImg.src = `/plate/${String(Math.min(fr, NPL - 1)).padStart(5, '0')}.jpg`; await plateImg.decode();
    pbctx.filter = 'blur(10px)'; pbctx.drawImage(plateImg, -20, -36, 310, 552); pbctx.filter = 'none';
  },
  samplesAt: (t) => {
    const R = [[2.0, 2.6, 8], [2.95, 3.5, 18], [3.5, 4.5, 10], [7.8, 8.4, 18], [8.4, 9.4, 8], [11.0, 12.0, 10], [12.64, 13.2, 18], [13.2, 13.9, 8], [15.25, 16.15, 22], [16.15, 17.2, 12], [17.2, 18.4, 6], [18.5, 19.1, 18], [19.1, 20.3, 8], [22.8, 23.4, 18], [23.4, 24.4, 10], [24.4, 26.5, 8], [26.5, 28.5, 6]];
    for (const [a, b, n] of R) if (t >= a && t < b) return n;
    return 4;
  },
};
window.ANIM = anim;
installRenderer(anim);
window.__ready = true;

```

### host.html
```html
<!doctype html><html><head><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script></head><body style="margin:0;background:#000">
<script type="module">const n = location.search.slice(1); import(`/${n}.js`).catch(e=>console.log('ERR '+e.message+' '+e.stack));</script></body></html>
```

### scripts/engine.js
```js
// Shared motion toolkit: easing, timing, drawing helpers, motion-blur accumulator.

export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-7) break;
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1;
    if (Math.abs(sx(t) - x) > 1e-5 || t < 0 || t > 1) {
      t = x;
      for (let i = 0; i < 40; i++) {
        const v = sx(t);
        if (v < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
    }
    return sy(t);
  };
}

export const E = {
  out: bezier(0.16, 1, 0.3, 1),        // expo-like ease out
  outSoft: bezier(0.22, 1, 0.36, 1),
  inOut: bezier(0.65, 0, 0.35, 1),
  smooth: bezier(0.45, 0, 0.2, 1),     // AE "easy ease" w/ stronger landing
  ae: bezier(0.33, 0, 0.67, 1),
  in: bezier(0.55, 0, 0.85, 0.35),
  inHard: bezier(0.7, 0, 0.95, 0.4),
  back: bezier(0.28, 1.32, 0.48, 1),
  backSoft: bezier(0.3, 1.18, 0.5, 1),
  lin: (x) => Math.min(1, Math.max(0, x)),
  ios: bezier(0.32, 0.72, 0, 1),
  soft: bezier(0.4, 0, 0.2, 1),
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// progress of an animation segment starting at s, lasting d, shaped by ease
export const P = (t, s, d, ease = E.smooth) => ease(clamp((t - s) / d));
export const raw = (t, s, d) => clamp((t - s) / d);

export function roundRectPath(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Glow layer: draw into a low-res buffer, blur at low res, add back on top.
export class Glow {
  constructor(W, H, div = 4) {
    this.W = W; this.H = H; this.div = div;
    this.a = makeCanvas(Math.ceil(W / div), Math.ceil(H / div));
    this.b = makeCanvas(this.a.width, this.a.height);
    this.ca = this.a.getContext('2d');
    this.cb = this.b.getContext('2d');
  }
  begin() {
    const c = this.ca;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.a.width, this.a.height);
    c.setTransform(1 / this.div, 0, 0, 1 / this.div, 0, 0);
    return c;
  }
  apply(ctx, blurPx, op = 'lighter', alpha = 1) {
    const cb = this.cb;
    cb.setTransform(1, 0, 0, 1, 0, 0);
    cb.clearRect(0, 0, this.b.width, this.b.height);
    cb.filter = `blur(${(blurPx / this.div).toFixed(2)}px)`;
    cb.drawImage(this.a, 0, 0);
    cb.filter = 'none';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = op;
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.b, 0, 0, this.W, this.H);
    ctx.restore();
  }
}

// Draw a string letter by letter with per-letter reveal (rise + blur + fade).
// returns total width. align: 'center' | 'left'
export function measureSpaced(ctx, text) {
  return ctx.measureText(text).width;
}

export function revealText(ctx, text, x, y, t, start, opts = {}) {
  const {
    stagger = 0.03, dur = 0.6, rise = 28, blur = 10, align = 'center',
    color = '#fff', ease = E.out, scaleFrom = 1, out = null,
  } = opts;
  const total = ctx.measureText(text).width;
  let cx = align === 'center' ? x - total / 2 : x;
  // positions from cumulative substrings keep kerning intact
  const n = text.length;
  for (let i = 0; i < n; i++) {
    const ch = text[i];
    const before = ctx.measureText(text.slice(0, i)).width;
    const w = ctx.measureText(ch).width;
    let p = ease(clamp((t - start - i * stagger) / dur));
    let a = clamp((t - start - i * stagger) / (dur * 0.55));
    let dy = (1 - p) * rise, b = (1 - p) * blur;
    if (out) {
      const q = out.ease(clamp((t - out.start - i * (out.stagger ?? stagger)) / out.dur));
      dy -= q * (out.rise ?? rise);
      b += q * (out.blur ?? blur);
      a *= 1 - clamp((t - out.start - i * (out.stagger ?? stagger)) / (out.dur * 0.7));
    }
    if (a <= 0.001) continue;
    ctx.save();
    ctx.globalAlpha *= a;
    if (b > 0.15) ctx.filter = `blur(${b.toFixed(2)}px)`;
    ctx.fillStyle = color;
    const px = cx + before + w / 2, py = y + dy;
    const s = lerp(scaleFrom, 1, p);
    ctx.translate(px, py);
    if (s !== 1) ctx.scale(s, s);
    ctx.textAlign = 'center';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  return total;
}

// ---- motion blur accumulator (linear light) ----
const toLin = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  toLin[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
const LUTN = 8192;
const toSrgb = new Float32Array(LUTN + 1);
for (let i = 0; i <= LUTN; i++) {
  const c = i / LUTN;
  toSrgb[i] = 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
}

export function installRenderer(anim) {
  const { W, H } = anim;
  const out = makeCanvas(W, H);
  const octx = out.getContext('2d');
  const acc = new Float32Array(W * H * 3);
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // Halton jitter for subpixel AA
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

  window.__frame = async (f, N, shutter) => {
    if (anim.prepare) await anim.prepare(f);
    acc.fill(0);
    const fps = anim.fps;
    for (let k = 0; k < N; k++) {
      const t = (f + shutter * ((k + 0.5) / N - 0.5)) / fps;
      const jx = halton(k + 1, 2) - 0.5, jy = halton(k + 1, 3) - 0.5;
      const ctx = anim.render(Math.max(0, t), jx, jy);
      const d = ctx.getImageData(0, 0, W, H).data;
      for (let i = 0, j = 0; i < d.length; i += 4, j += 3) {
        acc[j] += toLin[d[i]]; acc[j + 1] += toLin[d[i + 1]]; acc[j + 2] += toLin[d[i + 2]];
      }
    }
    const img = octx.createImageData(W, H);
    const o = img.data;
    const inv = LUTN / N;
    for (let i = 0, j = 0; i < o.length; i += 4, j += 3) {
      const n = rnd() - 0.5; // dither (TPDF-ish) against banding
      const n2 = rnd() - 0.5;
      const dn = (n + n2) * 0.9;
      o[i] = toSrgb[Math.min(LUTN, (acc[j] * inv) | 0)] + dn;
      o[i + 1] = toSrgb[Math.min(LUTN, (acc[j + 1] * inv) | 0)] + dn;
      o[i + 2] = toSrgb[Math.min(LUTN, (acc[j + 2] * inv) | 0)] + dn;
      o[i + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    return out.toDataURL('image/jpeg', 0.95);
  };
}

export async function loadFonts() {
  const faces = [
    ['Disp', 'InterDisplay-SemiBold.otf', 600],
    ['Txt', 'Inter-SemiBold.otf', 600],
    ['Txt', 'Inter-Medium.otf', 500],
    ['Txt', 'Inter-Regular.otf', 400],
    ['Euro', 'EuropaGrotesk-Med.otf', 500],
  ];
  for (const [fam, file, w] of faces) {
    const ff = new FontFace(fam, `url(/fonts/${file})`, { weight: String(w) });
    await ff.load();
    document.fonts.add(ff);
  }
}
```

### render.js
```js
// usage: node render.js <sceneModule> <outdir> [baseSamples=4] [shutterDeg=216] [all|hi|comma list of frames] [worker i/n e.g. 0/3]
// Project layout (cwd = this folder): host.html, <sceneModule>.js, scripts/engine.js, fonts/, plate/00000.jpg..., words_final.json, timeline.json, node_modules -> three@0.170.0
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const [name, outdir, samplesArg = '10', shutterArg = '216', framesArg = 'all', workerArg = '0/1'] = process.argv.slice(2);
const root = __dirname;
const types = { '.js': 'text/javascript', '.html': 'text/html', '.otf': 'font/otf', '.jpg': 'image/jpeg', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  fs.mkdirSync(outdir, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas'] });
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${port}/host.html?${name}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const info = await page.evaluate(() => ({ fps: window.ANIM.fps, dur: window.ANIM.duration }));
  const sAt = async (f) => page.evaluate((f) => (window.ANIM.samplesAt ? window.ANIM.samplesAt(f / window.ANIM.fps) : 0), f);
  const total = Math.round(info.fps * info.dur);
  let frames = framesArg === 'all' || framesArg === 'hi' ? [...Array(total).keys()] : framesArg.split(',').map(Number);
  if (framesArg === 'hi') { const k = []; for (const f of frames) if ((await sAt(f)) > +samplesArg) k.push(f); frames = k; console.log('hi frames', frames.length); }
  const [wi, wn] = workerArg.split('/').map(Number);
  frames = frames.filter((f, i) => i % wn === wi);
  const N = +samplesArg, shutter = +shutterArg / 360;
  const t0 = Date.now();
  for (const f of frames) {
    const n = f === 0 ? 1 : Math.max(N, await sAt(f));
    const url = await page.evaluate(([f, n, s]) => window.__frame(f, n, s), [f, n, f === 0 ? 0 : shutter]);
    fs.writeFileSync(path.join(outdir, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    if (f % 20 === 0) console.log(`${name} frame ${f} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  console.log('done', ((Date.now() - t0) / 1000).toFixed(1));
  await browser.close();
  server.close();
})();
```

### bench.js
```js
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = __dirname; const types = { '.js': 'text/javascript', '.html': 'text/html', '.otf': 'font/otf', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); });
(async () => { await new Promise((r) => server.listen(0, r)); const port = server.address().port;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas'] }); const page = await b.newPage();
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.goto(`http://localhost:${port}/host.html?${process.argv[2] || 'scenes'}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  for (const f of [60, 200, 560, 1000, 1300]) { const r = await page.evaluate((f) => window.__bench2(f), f); console.log(f, JSON.stringify(r)); }
  await b.close(); server.close(); })();
```

### edit.py
```python
import json, numpy as np
KEEP=[(0.17,0.92),(1.02,2.86),(3.475,5.24),(5.45,8.495),(8.755,9.40),(10.24,15.70),(15.90,17.88),(19.505,22.37),(22.73,25.38),(25.56,26.78)]
TAIL=0.75   # hold after last word for the closing graphic
segs=[];o=0
for a,b in KEEP: segs.append((a,b,o)); o+=b-a
SPEECH_END=o; DUR=o+TAIL
def s2o(t):
    for a,b,oo in segs:
        if a-1e-6<=t<=b+1e-6: return oo+(t-a)
    return None
def o2s(t):
    for a,b,oo in segs:
        if oo-1e-9<=t<oo+(b-a)+1e-9: return a+(t-oo)
    a,b,oo=segs[-1]; return b+(t-(oo+b-a))
```

### voice.py
```python
import numpy as np, wave, json, sys
exec(open('edit.py').read())
w=wave.open('a48.wav'); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2).astype(np.float64)/32768
X=6*sr//1000  # 6ms each side
out=np.zeros((int(round(DUR*sr))+10,2))
pos=0
for k,(a,b,oo) in enumerate(segs):
    ia,ib=int(round(a*sr)),int(round(b*sr))
    seg=x[ia-X if k else ia: ib+X].copy()
    n=len(seg)
    ramp=np.linspace(0,1,2*X)[:,None]
    if k: seg[:2*X]*=ramp
    else: seg[:int(0.008*sr)]*=np.linspace(0,1,int(0.008*sr))[:,None]
    if k<len(segs)-1: seg[-2*X:]*=ramp[::-1]
    else:
        f=int(0.12*sr); seg[-f:]*=np.linspace(1,0,f)[:,None]**2
    st=int(round(oo*sr))-(X if k else 0)
    out[st:st+n]+=seg
out=out[:int(round(DUR*sr))]
np.save('voice_raw.npy',out)
y=(np.clip(out,-1,1)*32767).astype(np.int16)
with wave.open('voice_cut.wav','wb') as o:
    o.setnchannels(2);o.setsampwidth(2);o.setframerate(sr);o.writeframes(y.tobytes())
# splice click check
d=np.abs(np.diff(out[:,0])); print('max sample jump',d.max())
```

### plate.py
```python
import cv2, numpy as np, json, sys, os
from scipy.ndimage import gaussian_filter1d
exec(open('edit.py').read())
FPS=60; NOUT=int(round(DUR*FPS))
faces=json.load(open('faces.json'))
SH=[0,112,286,306,475,837]
fx=np.full(837,np.nan); fy=np.full(837,np.nan); fw=np.full(837,np.nan)
for i,x,y,w in faces:
    if x is not None: fx[i],fy[i],fw[i]=x,y,w
for a,b in zip(SH[:-1],SH[1:]):
    m=np.nanmedian(fw[a:b]); my=np.nanmedian(fy[a:b])
    bad=(np.abs(fw[a:b]-m)>0.3*m)|(np.abs(fy[a:b]-my)>0.35*m)
    fx[a:b][bad]=np.nan; fy[a:b][bad]=np.nan
    for arr,sg in ((fx,9),(fy,14)):
        seg=arr[a:b]; idx=np.arange(b-a); ok=~np.isnan(seg)
        seg[:]=np.interp(idx,idx[ok],seg[ok])
        arr[a:b]=gaussian_filter1d(seg,sg,mode='nearest')
np.save('track.npy',np.stack([fx,fy]))
def bez(x1,y1,x2,y2):
    def f(x):
        x=min(1,max(0,x)); lo,hi=0.,1.
        for _ in range(40):
            t=(lo+hi)/2; sx=3*(1-t)**2*t*x1+3*(1-t)*t*t*x2+t**3
            lo,hi=(t,hi) if sx<x else (lo,t)
        t=(lo+hi)/2; return 3*(1-t)**2*t*y1+3*(1-t)*t*t*y2+t**3
    return f
E1=bez(.45,0,.2,1)
# zoom keyframes per output time: (t, z); piecewise eased, hard switch allowed at hard cuts (flag)
ZK=[(0.0,1.12),(0.35,1.12),(2.3,1.22),(2.845,1.0),(5.6,1.0),(8.0,1.05),(8.045,1.0),(11.5,1.0),(13.5,1.05),(13.505,1.14),(15.5,1.2),(18.3,1.0),(18.35,1.0),(20.0,1.09),(23.1,1.09)]
CUTS={2.845,8.045,13.505}  # source shot changes -> hard switch
def zoom(t):
    for (t0,z0),(t1,z1) in zip(ZK[:-1],ZK[1:]):
        if t0<=t<t1:
            if t1-t0<0.01: return z1
            return z0+(z1-z0)*E1((t-t0)/(t1-t0))
    return ZK[-1][1]
TARGET_Y=640
def grade(img):
    f=img.astype(np.float32)/255
    f=f+0.06*(f-0.5)*(1-np.abs(2*f-1))*4*0.25   # mild S
    f[...,2]*=1.02; f[...,0]*=0.985               # warm (BGR)
    return f
H,Wo=1920,1080
yy=np.linspace(0,1,H)[:,None]; xx=np.linspace(-1,1,Wo)[None,:]
vig=(1-0.22*np.clip(xx**2+((yy-0.45)*1.4)**2-0.25,0,1))*(1-0.42*np.clip((yy-0.62)/0.38,0,1)**1.6)
vig=vig[...,None].astype(np.float32)
rng=np.random.default_rng(3)
def render(k):
    t=k/FPS; s=o2s(t); si=min(836,max(0,int(round(s*30))))
    sh=max(j for j in range(5) if SH[j]<=si)
    z=zoom(t); w=607.5/z; h=w*16/9
    cx=fx[si]; cy=fy[si]
    x0=np.clip(cx-w/2,0,2336-w); ty=560 if sh in (1,3) else TARGET_Y
    y0=np.clip(cy-ty*h/1920,0,1080-h)
    img=cv2.imread(f'src/{si+1:04d}.jpg')
    sc=Wo/w
    M=np.array([[sc,0,-x0*sc],[0,sc,-y0*sc]],np.float32)
    out=cv2.warpAffine(img,M,(Wo,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT)
    bl=cv2.GaussianBlur(out,(0,0),1.5); out=cv2.addWeighted(out,1.55,bl,-0.55,0)
    f=grade(out)*vig
    f+=rng.normal(0,0.007,(H,Wo,1)).astype(np.float32)
    cv2.imwrite(f'plate/{k:05d}.jpg',np.clip(f*255,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93])
    return t,s,si,z,cx,cy
if __name__=='__main__':
    os.makedirs('plate',exist_ok=True)
    a,b=int(sys.argv[1]),int(sys.argv[2])
    for k in range(a,min(b,NOUT)): render(k)
    print('done',a,b,NOUT)
```

### sfxlib.py
```python
"""Sound design for both animations, synthesized and synced to the keyframe timelines.
All tonal elements sit in D major so both tracks blend when played side by side."""
import numpy as np, wave, sys
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
DUR = 23.005
N = int(SR * DUR)
rng = np.random.default_rng(7)

def bez(x1, y1, x2, y2):
    def f(x):
        x = min(1, max(0, x))
        lo, hi = 0.0, 1.0
        for _ in range(50):
            t = (lo + hi) / 2
            sx = 3*(1-t)**2*t*x1 + 3*(1-t)*t*t*x2 + t**3
            if sx < x: lo = t
            else: hi = t
        t = (lo + hi) / 2
        return 3*(1-t)**2*t*y1 + 3*(1-t)*t*t*y2 + t**3
    return f

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)
def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)

class Track:
    def __init__(self):
        self.L = np.zeros(N); self.R = np.zeros(N)
        self.sendL = np.zeros(N); self.sendR = np.zeros(N)
    def add(self, sig, t0, amp=1.0, pan=0.0, rev=0.2):
        i = int(t0 * SR)
        if i < 0: sig = sig[-i:]; i = 0
        n = min(len(sig), N - i)
        if n <= 0: return
        gl = np.cos((pan + 1) * np.pi / 4) * np.sqrt(2) * amp
        gr = np.sin((pan + 1) * np.pi / 4) * np.sqrt(2) * amp
        self.L[i:i+n] += sig[:n] * gl; self.R[i:i+n] += sig[:n] * gr
        self.sendL[i:i+n] += sig[:n] * gl * rev; self.sendR[i:i+n] += sig[:n] * gr * rev
    def mix(self):
        # small bright room / plate
        n = int(1.6 * SR)
        tt = np.arange(n) / SR
        irs = []
        for s in (1, 2):
            noise = np.random.default_rng(s).standard_normal(n)
            ir = noise * np.exp(-tt / 0.32)
            ir = lp(hp(ir, 250), 9000)
            ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
            irs.append(ir / np.sqrt(np.sum(ir ** 2)))
        wl = fftconvolve(self.sendL, irs[0])[:N]
        wr = fftconvolve(self.sendR, irs[1])[:N]
        L = self.L + wl * 0.9; R = self.R + wr * 0.9
        return np.stack([L, R], 1)

def env_ad(n, a, d):
    t = np.arange(n) / SR
    e = np.where(t < a, (t / max(a, 1e-6)), np.exp(-(t - a) / d))
    return e

def click(freq=2400, decay=0.008, noise=0.5, dur=0.08, body=None):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    tr = hp(rng.standard_normal(n), 2500) * np.exp(-t / 0.0012) * noise
    out = s + tr
    if body:
        out += np.sin(2 * np.pi * body * t) * np.exp(-t / 0.025) * 0.6
    out[: 24] *= np.linspace(0, 1, 24)
    return out

def thump(f0=95, f1=42, dur=0.35, decay=0.09):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.04)
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.exp(-t / decay); e[: 48] *= np.linspace(0, 1, 48)
    return np.sin(ph) * e

def bell(freq, dur=2.2, decay=0.7, bright=1.0, attack=0.002):
    n = int(dur * SR); t = np.arange(n) / SR
    parts = [(1, 1.0, 1.0), (2.0, 0.28 * bright, 0.6), (3.01, 0.12 * bright, 0.4), (4.17, 0.08 * bright, 0.25), (5.43, 0.035 * bright, 0.18)]
    s = np.zeros(n)
    for r, a, dk in parts:
        s += a * np.sin(2 * np.pi * freq * r * t + r) * np.exp(-t / (decay * dk))
    # gentle shimmer (beating detune)
    s += 0.25 * np.sin(2 * np.pi * freq * 1.003 * t) * np.exp(-t / decay)
    a = int(attack * SR); s[:a] *= np.linspace(0, 1, a) ** 2
    return s * 0.6

def whoosh(dur, peak, lo0, hi0, lo1, hi1, shape=2.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    out = np.zeros(n)
    blk = 1024
    # time-varying bandpass via overlapping blocks
    win = np.hanning(blk * 2)
    for s0 in range(0, n, blk):
        u = min(1, s0 / n)
        lo = lo0 * (lo1 / lo0) ** u; hi = hi0 * (hi1 / hi0) ** u
        seg = x[max(0, s0 - blk): s0 + blk]
        y = bp(seg, lo, min(hi, SR / 2 - 100))
        w = win[: len(y)] if len(y) == blk * 2 else np.hanning(len(y))
        a = max(0, s0 - blk)
        out[a: a + len(y)] += y * w
    pk = peak / dur
    e = np.where(t / dur < pk, (t / dur / pk) ** shape, ((1 - t / dur) / (1 - pk)) ** (shape * 0.8))
    return out * e / (np.max(np.abs(out)) + 1e-9)

def tone_glide(f0, f1, dur, amp_env='swell'):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.sin(np.pi * t / dur) ** 2
    return (np.sin(ph) + 0.25 * np.sin(2 * ph)) * e

D5, Fs5, A5, B5, E6, D6, Fs6, A6 = 587.33, 739.99, 880.0, 987.77, 1318.5, 1174.66, 1479.98, 1760.0


def kick(dur=0.45, f0=160, f1=46, decay=0.22, click_amt=0.4):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.exp(-t / decay); e[:24] *= np.linspace(0, 1, 24)
    s = np.tanh(1.6 * np.sin(ph) * e)
    s += click_amt * hp(rng.standard_normal(n), 3000) * np.exp(-t / 0.002)
    return s

def hat(dur=0.08, decay=0.018):
    n = int(dur * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7500, 4) * np.exp(-t / decay)

def pluck(freq, dur=0.6, decay=0.16):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for k, a in [(1, 1), (2, 0.5), (3, 0.22), (4, 0.12), (5, 0.06)]:
        s += a * np.sin(2 * np.pi * freq * k * t) * np.exp(-t / (decay / (0.6 + 0.4 * k)))
    s[:48] *= np.linspace(0, 1, 48)
    return s * 0.5

def pad(freqs, dur, attack=0.6, release=0.8):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for i, f in enumerate(freqs):
        for d in (-0.004, 0.004):
            ph = 2 * np.pi * f * (1 + d) * t + i
            s += (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph))
    s = lp(s, 2200)
    e = np.minimum(1, t / attack) * np.minimum(1, (dur - t) / release)
    return s * np.clip(e, 0, 1) / len(freqs) * 0.5

def riser(dur, f0=300, f1=1800):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = (t / dur) ** 2.2
    return (np.sin(ph) * 0.3 + whoosh(dur, 0.98, 800, 3000, 3000, 12000, 2.5)[:n] * 0.7) * e


D3, A3, Fs4, Cs5, E5 = 146.83, 220.0, 369.99, 554.37, 659.25
B2, Fs3, D4 = 123.47, 185.0, 293.66
Cs6 = 1108.73
```

### fonts/EuropaGrotesk-Med.otf (base64; write to fonts/EuropaGrotesk-Med.b64 then `base64 -d fonts/EuropaGrotesk-Med.b64 > fonts/EuropaGrotesk-Med.otf`)
```
T1RUTwAMAIAAAwBAQ0ZGIPv4gKAAABGgAAA96kdQT1Nz4pSSAABPjAAAB3ZHU1VCzjjhxQAAVwQAAABET1MvMlgGDRgAAAEwAAAAYGNtYXC9pyvrAAAN4AAA
A55oZWFkBPqAGgAAAMwAAAA2aGhlYQg2BQAAAAEEAAAAJGhtdHiKTQQiAABXSAAAA15rZXJuj7+NxQAAWqgAAAn2bWF4cADYUAAAAAEoAAAABm5hbWXKcbT6
AAABkAAADFBwb3N0/34AGQAAEYAAAAAgAAEAAAABAABhQU1GXw889QADA+gAAAAA0H0jtgAAAADQfxkA/0//JwWYA10AAAADAAIAAAAAAAAAAQAAAv7/FgBO
BcD/T/9SBZgAAQAAAAAAAAAAAAAAAAAAANcAAFAAANgAAAADAdMB9AAFAAACvAKKAAAAjAK8AooAAAHdADIA+gAAAgAFBgQAAAIABIAAAC9AACBKAAAAAAAA
AABFRiAgAEAAAPa8Av7/FgBOA0YA8AAAAAEAAAAAAfACmwAAACAAAAAAAB4BbgABAAAAAAAAAVUAAAABAAAAAAABABEBVQABAAAAAAACAAYBZgABAAAAAAAD
ACIBbAABAAAAAAAEABgBjgABAAAAAAAFACUBpgABAAAAAAAGABMBywABAAAAAAAHAF0B3gABAAAAAAAIACoCOwABAAAAAAAJABoCZQABAAAAAAAKAOkCfwAB
AAAAAAALABQDaAABAAAAAAAMABIDfAABAAAAAAAQABEBVQABAAAAAAARAAYBZgADAAEECQAAAqoDjgADAAEECQABACoGOAADAAEECQACAA4GYgADAAEECQAD
AEQGcAADAAEECQAEADAGtAADAAEECQAFAEoG5AADAAEECQAGACYHLgADAAEECQAHALoHVAADAAEECQAIAFQIDgADAAEECQAJADQIYgADAAEECQAKAdIIlgAD
AAEECQALACgKaAADAAEECQAMACQKkAADAAEECQAQACIKtAADAAEECQARAAwK1kNvcHlyaWdodCBvZiBkZXNpZ24gYW5kL29yIFRyYWRlbWFyayBieSBTY2Fu
Z3JhcGhpYyBQcmVQcmVzcyBUZWNobm9sb2d5IEdtYkggb3IgaXRzIGxpY2Vuc29ycy4gQ29weXJpZ2h0IG9mIGRpZ2l0YWwgZm9udCBzb2Z0d2FyZSBieSBF
bHNuZXIrRmxha2UgVHlwZSBDb25zdWx0aW5nIEdtYkguIFRoaXMgZm9udCBzb2Z0d2FyZSBtYXkgbm90IGJlIHJlcHJvZHVjZWQsIG1vZGlmaWVkLCBkZWNv
ZGVkLCBkaXNjbG9zZWQgb3IgdHJhbnNmZXJyZWQgd2l0aG91dCB0aGUgd3JpdHRlbiBhcHByb3ZhbCBvZiBFbHNuZXIrRmxha2UgVHlwZSBDb25zdWx0aW5n
IEdtYkguIEFsbCByaWdodHMgcmVzZXJ2ZWQuRXVyb3BhIEdyb3Rlc2sgU0hNZWRpdW1FRjogRXVyb3BhIEdyb3Rlc2sgU0ggTWVkaXVtOiAyMDE0RXVyb3Bh
IEdyb3Rlc2sgU0ggTWVkaXVtVmVyc2lvbiAzLjAxIDIwMTQgfCB3Zi1yaXAgREMyMDE0MTEwNUV1cm9wYUdyb3Rlc2tTSC1NZWRFdXJvcGEgR3JvdGVzayBp
cyBhIFRyYWRlbWFyayBvciBSZWdpc3RlcmVkIFRyYWRlbWFyayBvZiBTY2FuZ3JhcGhpYyBQcmVwcmVzcyBUZWNobm9sb2d5IEdtYkhFbHNuZXIrRmxha2Ug
VHlwZSBDb25zdWx0aW5nIEdtYkgsIEhhbWJ1cmdTY2FuZ3JhcGhpYyBTY2hyaWZ0YXRlbGllclNjYW5ncmFwaGljIFByZVByZXNzIFRlY2hub2xvZ3kgR21i
SCBhbmQgRWxzbmVyK0ZsYWtlIFR5cGUgQ29uc3VsdGluZyBHbWJIIHJlc2VydmUgdGhlIHJpZ2h0IG9mIGNoYW5nZXMgYW5kIHRvIHJldmlzZSB0aGlzIGZv
bnQgc29mdHdhcmUgYW5kIGNoYW5nZSB0aGUgY29udGVudHMgd2l0aG91dCBhbnkgb2JsaWdhdGlvbiB0byBub3RpZnkgYW55IHBlcnNvbiBvZiBzdWNoIHJl
dmlzaW9uIG9yIGNoYW5nZXMud3d3LmVsc25lci1mbGFrZS5jb213d3cuZm9udHM0ZXZlci5jb20AQwBvAHAAeQByAGkAZwBoAHQAIABvAGYAIABkAGUAcwBp
AGcAbgAgAGEAbgBkAC8AbwByACAAVAByAGEAZABlAG0AYQByAGsAIABiAHkAIABTAGMAYQBuAGcAcgBhAHAAaABpAGMAIABQAHIAZQBQAHIAZQBzAHMAIABU
AGUAYwBoAG4AbwBsAG8AZwB5ACAARwBtAGIASAAgAG8AcgAgAGkAdABzACAAbABpAGMAZQBuAHMAbwByAHMALgAgAEMAbwBwAHkAcgBpAGcAaAB0ACAAbwBm
ACAAZABpAGcAaQB0AGEAbAAgAGYAbwBuAHQAIABzAG8AZgB0AHcAYQByAGUAIABiAHkAIABFAGwAcwBuAGUAcgArAEYAbABhAGsAZQAgAFQAeQBwAGUAIABD
AG8AbgBzAHUAbAB0AGkAbgBnACAARwBtAGIASAAuACAAVABoAGkAcwAgAGYAbwBuAHQAIABzAG8AZgB0AHcAYQByAGUAIABtAGEAeQAgAG4AbwB0ACAAYgBl
ACAAcgBlAHAAcgBvAGQAdQBjAGUAZAAsACAAbQBvAGQAaQBmAGkAZQBkACwAIABkAGUAYwBvAGQAZQBkACwAIABkAGkAcwBjAGwAbwBzAGUAZAAgAG8AcgAg
AHQAcgBhAG4AcwBmAGUAcgByAGUAZAAgAHcAaQB0AGgAbwB1AHQAIAB0AGgAZQAgAHcAcgBpAHQAdABlAG4AIABhAHAAcAByAG8AdgBhAGwAIABvAGYAIABF
AGwAcwBuAGUAcgArAEYAbABhAGsAZQAgAFQAeQBwAGUAIABDAG8AbgBzAHUAbAB0AGkAbgBnACAARwBtAGIASAAuACAAQQBsAGwAIAByAGkAZwBoAHQAcwAg
AHIAZQBzAGUAcgB2AGUAZAAuAEUAdQByAG8AcABhACAARwByAG8AdABlAHMAawAgAFMASAAgAE0AZQBkAFIAZQBnAHUAbABhAHIARQBGADoAIABFAHUAcgBv
AHAAYQAgAEcAcgBvAHQAZQBzAGsAIABTAEgAIABNAGUAZABpAHUAbQA6ACAAMgAwADEANABFAHUAcgBvAHAAYQAgAEcAcgBvAHQAZQBzAGsAIABTAEgAIABN
AGUAZABpAHUAbQBWAGUAcgBzAGkAbwBuACAAMwAuADAAMQAgADIAMAAxADQAIAB8ACAAdwBmAC0AcgBpAHAAIABEAEMAMgAwADEANAAxADEAMAA1AEUAdQBy
AG8AcABhAEcAcgBvAHQAZQBzAGsAUwBIAC0ATQBlAGQARQB1AHIAbwBwAGEAIABHAHIAbwB0AGUAcwBrACAAaQBzACAAYQAgAFQAcgBhAGQAZQBtAGEAcgBr
ACAAbwByACAAUgBlAGcAaQBzAHQAZQByAGUAZAAgAFQAcgBhAGQAZQBtAGEAcgBrACAAbwBmACAAUwBjAGEAbgBnAHIAYQBwAGgAaQBjACAAUAByAGUAcABy
AGUAcwBzACAAVABlAGMAaABuAG8AbABvAGcAeQAgAEcAbQBiAEgARQBsAHMAbgBlAHIAKwBGAGwAYQBrAGUAIABUAHkAcABlACAAQwBvAG4AcwB1AGwAdABp
AG4AZwAgAEcAbQBiAEgALAAgAEgAYQBtAGIAdQByAGcAUwBjAGEAbgBnAHIAYQBwAGgAaQBjACAAUwBjAGgAcgBpAGYAdABhAHQAZQBsAGkAZQByAFMAYwBh
AG4AZwByAGEAcABoAGkAYwAgAFAAcgBlAFAAcgBlAHMAcwAgAFQAZQBjAGgAbgBvAGwAbwBnAHkAIABHAG0AYgBIACAAYQBuAGQAIABFAGwAcwBuAGUAcgAr
AEYAbABhAGsAZQAgAFQAeQBwAGUAIABDAG8AbgBzAHUAbAB0AGkAbgBnACAARwBtAGIASAAgAHIAZQBzAGUAcgB2AGUAIAB0AGgAZQAgAHIAaQBnAGgAdAAg
AG8AZgAgAGMAaABhAG4AZwBlAHMAIABhAG4AZAAgAHQAbwAgAHIAZQB2AGkAcwBlACAAdABoAGkAcwAgAGYAbwBuAHQAIABzAG8AZgB0AHcAYQByAGUAIABh
AG4AZAAgAGMAaABhAG4AZwBlACAAdABoAGUAIABjAG8AbgB0AGUAbgB0AHMAIAB3AGkAdABoAG8AdQB0ACAAYQBuAHkAIABvAGIAbABpAGcAYQB0AGkAbwBu
ACAAdABvACAAbgBvAHQAaQBmAHkAIABhAG4AeQAgAHAAZQByAHMAbwBuACAAbwBmACAAcwB1AGMAaAAgAHIAZQB2AGkAcwBpAG8AbgAgAG8AcgAgAGMAaABh
AG4AZwBlAHMALgB3AHcAdwAuAGUAbABzAG4AZQByAC0AZgBsAGEAawBlAC4AYwBvAG0AdwB3AHcALgBmAG8AbgB0AHMANABlAHYAZQByAC4AYwBvAG0ARQB1
AHIAbwBwAGEAIABHAHIAbwB0AGUAcwBrACAAUwBIAE0AZQBkAGkAdQBtAAAAAwAAAAMAAAAcAAEAAAAAApgAAwABAAAAHAAEAnwAAABoAEAABQAoAAAADQAn
AD8AQABbAGAAegB7AH4ApQCoAKsArQCvALQAtgC4ALsAzwDdAO8A/QD/ATEBUwFhAXgBfgGSAscC2ALaAtwgFCAZIB4gICAwIDogrCGUIhIltiW4JcslzyX8
4APkgfa8//8AAAAAAA0AIAAoAEAAQQBdAGEAewB9AKAApwCrAK0ArwC0ALYAuAC7AL8A0QDfAPEA/wExAVIBYAF4AX0BkgLGAtgC2gLcIBMgGCAcICAgMCA5
IKwhkCISJbYluCXLJc8l++AA5IH2vP//ANYAygAAABYAgwAVAAAAFABGAAAAAAAA/+sAJ//2/+7/5f/x/+MAAAAAAAAAAP8n/38AAAAA/q8AAP8yAAD9zv3O
/cgAAAAAAADgeuBv4F7gEwAA3qbbGdsY2wDa/drSILscUQoZAAEAAAAAAGQAAAAAAAAAbAAAAAAAbgBwAHoAAAAAAAAAAAAAAAAAAABuAI4ApgDGAAAAAADa
ANwAAADcAAAA3AAAAAAAAADYANoA3AAAAAAAAAAAANgAAAAAAAAAAAAAAAAAAAAAAAAAAADJADcAOAA5ADoAOwA8AJQAcQByAHMAoQDCAI8A0wCQAJEAkgDK
AMAAkwCnAKAAIAAfAC4AIQABAAIArAC0ACMAAwAvACIAMQAkACUAMAAEACgAMgAzACkABQC5AK0ANgA0ADUABgC2ALMACAAHAAkACwAKAAwArwC1AA4ADQAP
ABAAEgARABMAFAAVABcAFgAYABoAGQC6ALEAHAAbAB0AHgC3AK4AsgAqACwAKwAtAKMAqgCZAKsAdAA9AJUAnQCcAMgAxQDHAMYA0QAAAQYAAAAAAAAAAAAA
AMkAAADJAAAAAAAAAAAAAAAAAAAAAAAAyTc4OTo7PJQ+P0BBQkNERUZHSElKS0xNTk9QUVJTVFXDVldYWVpbXF1eX2BhYmNkZWZnaGlqa2xtbm9wAHFyc6F1
dnd4eXp7fH1+f4CBgoOEhYaHiImKi4yNjsEAwo8AAQK0AwQFBgcICQoLDLUNDg8QERITFBUWFxgZGhscHR6aAJGSkwCbswAAAKKnAKytAAAAAMAAAAAAAAAA
AACvsaCQAADEAACWngDTICEprrKZq5WddD26ACYnAL+XmAAAAAAAnJ8uLx8iIyQlMDEyMwAoNDU2sKOkpaYAqKkAAKoAAAADAAAAAAAA/3sAGQAAAAAAAAAA
AAAAAAAAAAAAAAAAAQAEAgABAQEURXVyb3BhR3JvdGVza1NILU1lZAABAQE6+BAA+DEB+DIMAPgzAvg0A/gXBPslDAOkDAT7RfttHQAABZj58QUdAAAK/A+s
HQAANvkSHQAAC9URABoCAAEADgAXACQAMQA1ADwARQBPAFgAXgBpAHQAgACKAJYAnwCpALAAuQC/AMMAxQIaAwMDGwMwQWRpZXJlc2lzLmFsdEFyaW5nLmFs
dE9kaWVyZXNpcy5hbHRVZGllcmVzaXMuYWx0RXVyb2Fycm93dXBhcnJvd2Rvd25hcnJvd3JpZ2h0YXJyb3dsZWZ0Y2lyY2xlYmxhY2tjaXJjbGV3aGl0ZW1l
ZGJveGZpbGxlZG1lZGJveHRyaWFncmlnaHR0cmlhZ3NtcmlnaHRhcnJvd2JvdGhlZmhvbWVtYXJrbmJzcGFjZXNmdGh5cGhlbkVtZGFzaE5VTExDUkNvcHly
aWdodCBvZiBkZXNpZ24gYW5kL29yIFRyYWRlbWFyayBieSBTY2FuZ3JhcGhpYyBQcmVQcmVzcyBUZWNobm9sb2d5IEdtYkggb3IgaXRzIGxpY2Vuc29ycy4g
Q29weXJpZ2h0IG9mIGRpZ2l0YWwgZm9udCBzb2Z0d2FyZSBieSBFbHNuZXIrRmxha2UgVHlwZSBDb25zdWx0aW5nIEdtYkguIFRoaXMgZm9udCBzb2Z0d2Fy
ZSBtYXkgbm90IGJlIHJlcHJvZHVjZWQsIG1vZGlmaWVkLCBkZWNvZGVkLCBkaXNjbG9zZWQgb3IgdHJhbnNmZXJyZWQgd2l0aG91dCB0aGUgd3JpdHRlbiBh
cHByb3ZhbCBvZiBFbHNuZXIrRmxha2UgVHlwZSBDb25zdWx0aW5nIEdtYkguIEFsbCByaWdodHMgcmVzZXJ2ZWQuU2NhbmdyYXBoaWMgUHJlUHJlc3MgVGVj
aG5vbG9neSBHbWJIIGFuZCBFbHNuZXIrRmxha2UgVHlwZSBDb25zdWx0aW5nIEdtYkggcmVzZXJ2ZSB0aGUgcmlnaHQgb2YgY2hhbmdlcyBhbmQgdG8gcmV2
aXNlIHRoaXMgZm9udCBzb2Z0d2FyZSBhbmQgY2hhbmdlIHRoZSBjb250ZW50cyB3aXRob3V0IGFueSBvYmxpZ2F0aW9uIHRvIG5vdGlmeSBhbnkgcGVyc29u
IG9mIHN1Y2ggcmV2aXNpb24gb3IgY2hhbmdlcy5FdXJvcGEgR3JvdGVzayBTSCBNZWRpdW1FdXJvcGEgR3JvdGVzayBTSCBNZWQAbQIAAQAdAEMATQBvAH0B
IwEoATMBPQGDAZUBsgHGAcoB2QIJAhoCMQJAAkwCUQJhAqcCtwLAAs0DCQMQAz8DRANOA1QDXANiA2cDfwOEA4oDkgOWA58DqQPMA9YD7QPzA/wEAgQdBC4E
OAQ/BF0EYQRrBHQEewSABJgEnwSsBLEEuAS9BMQE1wTjBOoE/gUJBRwFIwUqBTkFSgVOBV4FYgVxBXgFfgWKBZQFogWvBbQFuAXBBcUF0AXbBeYF8QX6BgEG
BgYQBhoGHwYjBicGMAY5BkIGSwZPBlQGWAZcuY+qosQsHT82CsdU7CoKZXdmPQqfj5+QuJYICzkdT4RrfHIeanZjd1wbYGOeqHYfe6OBtbpECpNonzAdtJnA
1xoL99YjHUumOi4KC8cVlE8F9yibBnyWh5KIlwiGnIidnBr3lAevhaZ/nh63bAsSE3hXHRO4IwoTeCsdC+5y9wv4cPcJjHcSlvchS8tL8fey8UTSRPchE9CA
+Nf4xBX7BO4Gn15lk1MbW26GeFYfJPsEB35+hYSDfwhuX3hDRxr7G60x1EceWMLRcuAb59aox8YfzMuo3PcPGvN3zlrEHhOqAPx/9xQV+wsHE6YA8fcLBhPR
APcg+woV9wTMMvs0+yRIOPsEW1ufrm4faLZ7wOQa9yfQ5PcBHhOyAPcm9woVNAotHdwvCmIKE3wxHRO8JwoL+4T9LysK9y0GC5aDHfhu9wt2dxKg9xqe8Z7x
nfccE745HTuHfHVwHmxyZHpjG0tbr8d/H4ieiKaeRAqSaKAwHbaZvtcaE978DfhVLR2eLwoVOwp+fHqBd4cIWQfamrhTHQv3BNPC9wGrH/sT9y0V+14Gzpat
r8MbwrBnSJQfCxu6q3FqiB+KfoSAfYN7g3+JU4MLFSYKCxWLCjD7Jjcd6PciWB0fC0Ad99L3C3Z3EvLx94XxE9xoHfeLcgoT7PvEoC0d91z8SRX7Pwbh96kF
9xL3NBU0CmYeQ7ThYfcAG+zVqsm8H6wL9+nOFY5IBfcQ+IT7GPugBmKGboF4Hgv7lvg9Uh2k9xQDl/kvKAoBoPca95j3HAMhHQtHHf0vC3cSE6AzChNglYoF
E6BDHQv30PfrFfcWBoa+g6N6owi4a0ekOBtGSHVnZx9wcHxkYBo7s2r3Hmsem4idh5uIm4edhpaEGaCAln17GmxpdltnaJabfB4LP35XaGAfYGlgdVgb+wFC
Czsd9wcGw94FDvi794MV+ED7HPwmBwt/l4aZhqMI+xgGjFySdZ5wCFax0nD0G/cb28rz3GCt+x+rH3uPeY57j3uPeJCAkhl2lYGZnBqmrKC2Hgs9HfsKagoL
gh333xX7Agf3JvsZBfcFBznS3dAF9wMHkvsNFfsIB/cv+yEFigou3evWBfcGBw5ACiMGC/fXIx1MpjguCgueaHg1CgveoHb3HfcGC0Ad+DR3C3UKRB0LlpqK
jhvepqHurh/3XvjPBfsiBiX79QULPwr3GgugdvkvdwtmCvcd9zAFDvkvFQsV+0MG4/epBQsV+yEG9x37MgULFfsn+wn7Bvsj+yD3CvsH9yL3JPcJ9wf3Ifcf
+wn3CfsgHw53EqL3HBPsLAoLYQr3Jff/FdX0YbX7RftFdR21tkHzBQuMCvcwBQ5xdvcA99D3AwsGtvsdBQsxCvca+FIH95z8UgX3KPkv+xz8SQb7mPhJBQsV
ULAFanZ9f3obfoGOmnAfC3b3H/cQAZf3Ewu+1Br3EAcLuqNzVJof9xoGg8KBp2+rCL5jVKFCGz9NdF5fH18LoFMKC4SiG6ynmqigHw74cfcjFfsZBgv3KM/l
9wcLeq6eVh2ehKCEmoMIpnyZdnIaXFJkQ1xcnKRwHgsV+yGMCncKkHQbanB8bnYfgH6JC/wSVR0L6nb4F4wdC/wRRR0L9yH3+vchC/um94D3FAGX+AAV+xT3
nPcUBw6GoxusppqooB+VmAt/HfdB9xgLm6oboJ2DepgflH6QdW4a+8j3GAuB94r3AAGX9/ZoCm5wZnpgGyBM3/cj9yfO5vcAHwvFyfcD9wAL94dHHXQKCxX7
Bgb3DGoK9Ab3CmsdC/fE4hX79v1TBdcG9/T5UwUL9y8FC3mRgJIZeJeBnKIavrus1wv3CxILYHn3BC3p98T3BPcxdxIL/Ds4+DsGC6jTyp2qCwZBI7Vg90V1
HfdFCyBSCvdZxwP3lQsaX6dxu6uklJ6eHoOMCyx57ij3RPdN9z0n7wv3RftFC/ctBgujNB33GvkvBwv5LwUL91D7AfcBEpf3HQv3HRX7Hfch9x0HC3dva2t3
p7ce94wL+xYGhHCJf4OACAsV+wP3FfcDBw5/enp9f3QLEpX3Ggufp6ujm3tzjx8L+z9290X3BPfFC/t4Xh0Lc/cLC/Hc8Qunj5eTqxufmwuKc/cE+wT3dAsS
mvcX96H3HQtxi/cG+E33BAt3ih0LEqL3FQv3PxULdwGXCwEArQAArwAAsgAAugAAvQAAwwAAyAAAywAAyQEAzQAAzAAAzwAA0gAA0AEA0wAA1gAA1AEA1wEA
2wAA2QEA3AAA3gAA4QAA3wEAqwAArgAAsAAAtAMA4wAAxgAAvgIAxwAA3QAA5AAArAAAswAAuAEAuwEAwQEAxAAAAh4AIhoAPh0AXwMAZgAAaAQAbwEAcwAA
dgIAegcAgwIAiAIAjQEAkAEAkwIAsQAAzgAAxQAA4gAApgAAqAAAnwABhwQAZAAAXAAAXgAAIQAAZQABjAMAAQAAZwABkAwA2AIAAQAlADgAeACJALoA0QDr
APgBBAEjAUcBgAHFAdIB3wHvAgkCFgIlAjcCVAJ9AooClgKmAsAC4wLwAvwDCAMmAzsDVAN+A5kDqwO4A8oD5gQABEYEjQUDBScFSwVjBXIFhwWfBa4F+wZO
BmQGgAaNBrsGvQcvB+QH9wijCKUI4AkbCU4JdgmgCaIJrwnJCjgKZQrRC2ULlwwLDI8MxA1cDeAN9w4qDiwOPw5BDqgOrg8uD1gPoQ+rD8gQRRBrEHAQvRDn
EPwRLhE8EUURhBHuEn4S3hL+EwMTIhNVE4oTlRObE7QTzhPQE+IT7hP7FE4UghTYFOgVNBXCFggWHxZqFpMWnxcCFxQXGRd1F9MYBBgZGGEYbhiNGMEY8hj5
GQMZBRknGaUaWxtXG1kbfBt+G50bshu0G94cIhwxHDMcNRx3HOUc7xz6HQYdKB03HWYddh2qHegeBx4JHlQe4h9sIFkgXiDXIWYh3iI7IpgisSK9Isoi/SM/
I0EjQyNFI0cjwSQfJCEkIyTuJ4Inmye0J8cnzifRKEsoeiiHKKYosSjFKNso5yleKWEpYyluKW8pcE6LyviyyQHKyfeOygP3EcoV+LL3jvyyB/vMTBX4C/kv
/AsGDkEdtvcLAfdLhB0DIgr7HfetJh1BHfcrygH3ccnrygP4LEcdhgalo5inqxrIWrxNTlpaTmqYb6R0HnsGKB37f/ePSB2W96IVpqB3cHB2bgqfph8ORgqd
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
bJ/ga4d7e28ba3unt7+AHROJJGmf0McGv4djr08bQ3AK/fAvFccGh5eLn4UKSmhwVocexwaFHYR4dYOHW4MfX4ZXflNzHYKOhB6H9whxCpWvkh6nkI+Kl5MI
DnId+J4V9EG1tftFdR37RbZh89UF/J7HBw5yHfclFfieT/yeByPWYGB1HfdF90VhtgUOYQr4VPhoFdUiBfyeT/iecR0FDkwd+J7HBg78Iw5O9y52r8H3jMGv
dwHSyPeByAP4BffuFUlgUj8+YsTNz7LD2owe1o63Tkgax/tpFbCyQtIFpKqXrbAasoOvcKoe0dJlskNEBaNobpZkG2JwgHJkH0LTZWTUQwVyaIBuYxpnl2mj
ah5DRLFk09IFc6iwgLIbsrGXo6cfDmPYufg4uQGLuvg/ugP3lvizFfcN6i37CfsHKi37CfsKLOn3CPcI6un3CB+RuUodY+12+JR3Afec+OFKHWnRuvhFugGL
uvhFugP4dPi6FfxF/EX4RQdc/HQVggpp5nb4o3cB0QSCCvXBdvjsdwHK+Q0V/OwH+MX3wAUOTvcedvhFdwH4aPfiFfwp92wF/EUHDkwd+A1xHWFh1SIFDvdu
h3b5XXcB98v5RBX70/z012j3pPi2+D/7mqDIBfxF9ysVKvtV90oqqMr7BcyqyvcDS6XHBfuu+w8VJPtj91cwq9D7Esatz/cOTqnOBfcU910VN/tN9zc1psUh
x6fJ9E2jwQX7k/sKFTH7Xcdwx/cb9FSnyQUO/CMOYR2B96v3AAGX+BdoCg4Oc6P4hJ33LZ8G+2OaB/cLCvEL9wOTDAzxq5IMDfjFFawTAG0CAAEADABBAFMA
fgCGAK8AtgDbAO8BRgFaAWEBeAF/AZEBlAGwAbQBwgHpAewCBgIUAiQCRQJOAnwChwKTAp8CzwLTAtwC5QMNAxoDJAMrAzgDRANKA2ADfQOEA4kDjgOXA7YD
yQPPA9MD2AP2A/8EGgQhBDsERARcBGEEbgRyBHkEgASHBJMEnAShBKoEvATDBMgE0QTiBOYE9gT6BQQFDQUTBSEFLwU2BTkFQAVEBU8FVQVgBWsFdgWBBYoF
kQWVBZkFowWtBbUFuQW+BccF0AXZBeAF5gXqBe4F8mMdE24iHROeIB0L95/4lhX7NCsn+zz7Oesl9zT3NOvx9zn3PCvv+zQfjPsDFde0VCQkYlQ/PGTB9wHs
tcPXHwv3h/kvFSgd+375LwWK/DRIHQtlfG54XhtNZk4K90OONuv7KxtIVXZhYB9XWHRMKxo3o0S4Yh5ktsx00xsLAZZgCgMhCgv36PlDFShDcE9PH0xLaSj7
Axr7BKg7Nwr3ZPdt+xD3JPtQH4f7Cy4dC/sL8fcLBwtseGt4axtTa7PMH/fC+xX77wdmkW+Ydh5YqsJw1BvPtqTEqh8LKh2kFjsKfHt/gnSHCFkH2Jq7cwpA
HfeMyuvKAfdoyurKA/kWFvte+NR8WGNtV4QZ1fuBBftDBtb3gViUbqN4uhn7YfzMKwr7OvllFU9YWk1PvljHyLy+x8lavE4fTASmn3ZwcHduCqCmHw7OxKi6
qh6Gix1nB2+HdIJ8HnB8CzkK94xPHQsxCviN9wj8BfdE99n3BPvZ9yf3+YoKC3cSE+giCgsbNFJ5ZGQfbGyAbYhWCPcQBgsWNAq5j6qixSwdPjYKxlTuKgpm
d2Q9CqCPn5C4lggLojQdC3cSoPca95j3HBPcIR0L9yr4ghX7Jwb3RPx9BY6CjICAGlx0dVQebygGipOOi44blQaUigULJgoOkHQbaXB8bncfgX6IhnhqxmcY
rKCYlp4blwuAXoByeAhnc3ZcVhovC8tLHk/G3GnjG/dT9xT3Igv3PUcd+zoG93f8TAX7d/ce93IH93X4UQX7NAb7FvvIBQsF9yoGuPcdBQv7eFkK60AuOQX7
CAf3LvchBYoKkvsWFfsFB/cn9xkF9wIH+yf3DQX7AwfeRgUO+xDRB4hriX5/fAs8e+1Odvfk9z8l8QsbXHSfs7Kfms+aHwv4fvfRFSxQSSIjx0fn8mcdUMkn
H45BFbKcbD9Td2tqY3lwHbAf++L4MhUuTkgjHwsDMQoLFfcFBvsMax0L/C/4PVIdSwoOTQr3rgfQtrvKw6VpOx77sfcY99UHxoaieqoevG9WpkgbQ15yUGgf
CwGi9xgDSAr3GPiEBwsa+C/7GvxRB08LMvswBeZNHXSL9wj3RPcE9yf3CAtKdvYg9zjL5PL3AwuibAr8hAsnUlL7CfsnGvsDqDpnCvcZYPA2zh8LI8hH5/Bn
HVHJJx6OQRWym2w/U3hramJ6cB2wHwsDl/kvKh0LSR3pBg5ICvcVC7PcgB/356sGC9O/X0KaH/cdBobIfKpouQjMWD+sJhv7TPsR+x/7Zgv3EEUHjqyOl5dc
Cl5XQhr7DwcOQh35LwcLRR0BC3b4hHcL+xgGjlKTbaJnCEy45GX3BRvrzaK6uh+ztJ+/yBoLagr3CAbD3gUOkvcIFfsI+J33Bvv2B/f0+FMF9fyS+wT35gcL
RXzzR1MKC3HVT3b3qNWI1fdX1Zh3EpDx9wLvnvH3A+8LXh34YRX7BgcLAZLuFSj4Pvb7nAf3lfeuBfb8JCD3hwcLdxJdCgubl5mclKCQCL0HO3wLl2AdC5aD
HfjQdwv3C/ht9wsL9x/3f/ceC/X3RXb3J8f3J3cBCxKg9xX3TvcYC/BzXwoLn2IdjpKdqggO9w37DfeL93L3gPsLbR2Y9yELM/swBeUGCzcK92ULFfsA+KT3
AAcOFVCwBWp3fH56G36Bj5pwHwv7LwULcHxve2wbS2XF6+60xssfC/iEFQt3AaL3FT8K9xULdnBwdqCmpqALd/dDdxILX1c/Q7dbz8ezr8eTHwsVbwdrc3dr
doCWoJ6TC4QK+354HQtTHQ77hP0vOQoLAX8KC/g09xD3H4wd9xML+zIF6gYOmQi4qKG4yhr3GAv7oyT3CPkV9wgBC8dnGK6gmZacG5gL+x8GgGCEenh3CAsV
+xX3HfcVBw5M+1ryOnYLVR0BC6L3Ggt2BY6WlIyUG6ALR6B2+CPsKvcDC/ij+KP8owYO9yEDC08ddh0LqxrrB8pnoEsLEp73FvdD9xoLFfsc9yH3HAcLgIWI
cIQIDvttwMW9C/cIBwv3AM4LBvccCwAAAAEAAAAKAB4ALAABbGF0bgAIAAQAAAAA//8AAQAAAAFrZXJuAAgAAAABAAAAAQAEAAIAAAABAAgAAQB8AAQAAAA5
BFQEVAR8BHwEfAU0APIBAAcoAQABBgEMASoBnAG+AcQB3gHsAhYCJAJGAngCkgKwAsIC1AMyA0ADhgPMA/oEQAROBFQEZgR8BJYE0ATeBRgFJgU0BU4FYAWm
BcgF6gYcBl4GjAbOBtQG6gb8BxIHEgcoAAEAOQAJAAoADQAOAA8AGQA9AEIAQwBEAEoATQBWAFcAWABZAFoAWwBcAGAAYQBkAGUAZwBoAGkAagBrAGwAbQBu
AG8AdAB1AHYAeQB6AHwAfwCBAIIAgwCEAIYAhwCIAIoAiwCMAI0AlQCYAJwAngDJANMA1AADAFb/ngB4/88Ag//PAAEAR//PAAEAR//sAAcAQv92AET/dgBK
/4AATP/ZAE7/7ABP/+wAUP/iABwAPf+7AEP/2QBY/8EAXP/BAGT/wQBm/8EAaP/oAGn/XABr/1wAbP92AG7/XAB1//YAd//eAHj/3gB5/94Ae//eAIP/3gCF
/94Ah//yAIj/2QCJ/+YAiv+NAIv/owCN/40Alv/PAJf/4gCd/7EAyf/PAAgAVv/iAFj//ABc//wAZP/8AGv/2QBs/+IAbf/IAG7/xQABAFb/zwAGAFb/wQBp
/88Aa//FAGz/0gBt/60Abv+1AAMAef/xAHv/8QCD//EACgBC/3YAQ//sAET/dgBW/4AAaP/sAHX/2QB5/9kAg//ZAIb/2QCJ/9kAAwBp/+IAa//cAG7/zwAI
AFj/ngBc/54AZP+eAHX/4gB5/78Ag/+1AIn/2QCN/4oADAA9/7EAQ/92AFj/2QBc/9kAZP/ZAGn/WABq/+wAa/9sAGz/ngBu/1UAjf+oAJ3/YgAGAFb/wQBp
/8UAa//FAGz/zwBt/6EAbv+xAAcAQv92AET/dgBW/5kAbv/UAHX/4gB5/94Ag//eAAQAZAAGAG7/2QB5//wAg//8AAQAVv/iAGn/2QBu/8EAiP/2ABcAQv+U
AEP/sQBE/5QAUP/ZAFH/2QBW/1wAWP/FAFz/xQBk/8UAaP/iAHX/bAB3/2wAef9sAHv/bACD/2wAhv92AIf/dgCJ/3YAi/+AAI3/gACW/7EAl/+xAMn/sQAD
AEL/7ABE/+wAVv/eABEAQv+xAEP/7ABE/6gAUP/sAFH/7ABW/1wAWP/FAFz/xQBk/8UAdf+xAHn/qAB7/6gAg/+oAIn/zwCW/7sAl//ZAMn/zwARAEL/sQBD
/9kARP+xAFb/dgBY/88AXP/PAGT/zwBo/+gAdf/FAHn/uwCD/7sAhv/iAIn/4gCN/9kAlv/PAJf/4gDJ/9kACwBD/8UAWP+oAFz/qABk/6gAZv+oAGj/1AB1
/+gAef/PAIP/xQCJ/9kAjf+xABEAQv+xAEP/xQBE/7EAUP/sAFH/7ABW/1wAWP+tAFz/rQBk/60AaP/PAHX/gAB5/3YAe/92AIP/dgCW/7EAl//ZAMn/zwAD
AHn/7ACD/+wAjf/ZAAEAVv+3AAQAiP/8AIr/4gCL/+wAjf/iAAUAev/oAIj/6ACK/8cAi//UAI3/3gAGAHr/6ACI/+wAiv/UAIv/4gCM/8EAjf/ZAA4ACf/i
AAr/4gAN/9wADv/cAA//3AAZ/9wAdf/iAHf/4gB5/9wAev+7AIP/3ACH//YAiP/ZALX/4gADAIr/4gCL//EAjf/sAA4ACf/iAAr/4gAN/8UADv/FAA//xQAZ
/8UAQ//PAHX/4gB3/8UAef/FAHv/xQCD/8UAh//cALX/xQADAIr/4gCL/+4Ajf/iAAMAiv/iAIv/6ACN/+IABgB6/+gAiP/oAIr/2QCL/9wAjP+7AI3/2QAE
AHr/4gCL/9wAjP/FAI3/2QARAAn/4gAK/+IADf/iAA7/4gAP/+IAGf/iAEL/sQBD/9kARP+xAHX/4gB3/+IAeP/iAHn/4gB7/+IAg//iAIf/9gC1/+IACAAJ
AAoACgAKAHUACgB6/+wAiP/xAIr/3gCL/+gAjf/mAAgADf/2AA7/9gAP//YAGf/2AHf/9gB5//YAg//2ALX/9gAMAAn/2QAK/9kADf/PAA7/zwAP/88AGf/P
AEL/sQBD/+wARP+xAHX/2QB5/88Ag//PABAACf/iAAr/4gAN/9wADv/cAA//3AAZ/9wAQv/FAEP/9gBE/8UAdf/iAHf/3AB5/9wAe//cAIP/3ACH/+gAtf/c
AAsACf/iAAr/4gAN/8UADv/FAA//xQAZ/7sAdf/iAHf/zwB5/8UAg/+7ALX/zwAQAAn/7AAK/+wADf/UAA7/1AAP/9QAGf/UAEL/xQBD//YARP+xAHX/7AB3
/9QAeP/UAHn/1ACD/9QAh//iALX/1AABAFb/ngAFAFb/2QBp/7EAa//PAGz/2QBu/7EABABp/4oAa/+xAGz/uwBu/4oABQBW/9kAaf+xAGv/2QBs/+wAbv+7
AAUAVv/PAGn/uwBr/88AbP/PAG7/uwAFAFb/2QBp/5QAa//PAGz/2QBu/5QAAAABAAAACgAeACwAAWxhdG4ACAAEAAAAAP//AAEAAAABYWFsdAAIAAAAAQAA
AAEABAABAAAAAQAIAAEABgAqAAEAAQCrAfQAPwKEAAMChAADAhoAFwJRABcClgAMAjwAFQHiAAoB4gAKAeIACgHiAAoB4gAKAeIACgHwAAwB8AAMAfAADAHw
AAwAswANALP/wACz/7AAs//JAe0AFwIXAAsCFwALAhcACwIXAAsCFwALAesAFQHrABUB6wAVAesAFQKEAAMChAADAoQAAwIaABcCGgAXALQADgC0/7IB8gAD
AlMAAwKWAAwClgAMAjAAAgIXAAcB0gACAbgABwKEAAMCGgAXALT/ywC0/8EClgAMApYADAI8ABUCPAAVAjwAFQDSAC4BLwAMAjgAHwInAAICjQAFAmgADACW
AAwBEQANAQ0AAwFeAAcCCwArAJ8ADAEfAAwApQAMAXUAAwHnAA4BQgAFAdIABQHTAAIB2wAHAdkAAwH0AA8B4gAHAeIADAHkAAwAvAAjAL4AJQFNAAwCCwAy
AU0ADAHiAAcChAADAkoAGAJiAA0CWgAYAhoAFwH5ABcCjwAOAkgAFwC0ABcBxgAFAmgAFwHwABcCzgAXAlEAFwKWAAwCGwAXAp4ADQJFABcCMAACAikABwI8
ABUCVgADA1kAAwJYAAMCUwADAhcABwEiABcBIgAFAoQAAwGTAAAAlgAMAeIACgIGABcB3QAMAgYADQHwAAwBKwAFAgAADAHrABcAsAAXALP/3QHnABcAsAAX
AvEAFwHtABcCFwALAgIAFAIGAA0BOwAXAdIAAgEmAAUB6wAVAfwAAwLJAAMB9wADAfIAAwG4AAcChAADANIAFwHdAA4B7QAHAd8ADACWAAwBLwAMAU0ADAC0
AAwAtAAMAicADAHPAAcCFAAqAS8ADAEvAAwBTQAMA9IABQHiAAoAAP9nAAD/swAA/1cAAP9PAAD/gAAA/38AAP9wAAD/lQAA/44AAP9XAicADANZAAMClgAM
A3cADAMRAAYAswAXAhcADANJAAwCAAAXAmIADQHdAAwCUwADAfIAAwILADICCwA8AgsAMgKEAAMChAADApQACwI8ABUB5wAHAef/zgKUAAsCPAAVBBUAUwXA
ACgBxgAyAcYAMgKbAAACmwAAAKIAAAH0ACICCQAAAgkAAAIPAAACDwAAApsAPwH0AD8CmwAAAwv/+ACiAAABHwAMAicADAAAAAAAAAAAAAAAAQAACfIAAQGm
BgAACAPkAAkAiP/8AAkAiv/iAAkAi//sAAkAjf/iAAoAiP/8AAoAiv/iAAoAi//sAAoAjf/iAA0Aev/oAA0AiP/sAA0Aiv/UAA0Ai//iAA0AjP/BAA0Ajf/Z
AA4Aev/oAA4AiP/sAA4Aiv/UAA4Ai//iAA4AjP/BAA4Ajf/ZAA8Aev/oAA8AiP/sAA8Aiv/UAA8Ai//iAA8AjP/BAA8Ajf/ZABkAev/oABkAiP/oABkAiv/Z
ABkAi//cABkAjP+7ABkAjf/ZAD0AVv+eAD0AeP/PAD0Ag//PAEIAR//PAEMAVv/ZAEMAaf+UAEMAa//PAEMAbP/ZAEMAbv+UAEQAR//PAEoAR//sAE0AQv92
AE0ARP92AE0ASv+AAE0ATP/ZAE0ATv/sAE0AT//sAE0AUP/iAFYAPf+7AFYAQ//ZAFYAWP/BAFYAXP/BAFYAZP/BAFYAZv/BAFYAaP/oAFYAaf9cAFYAa/9c
AFYAbP92AFYAbv9cAFYAdf/2AFYAd//eAFYAeP/eAFYAef/eAFYAe//eAFYAg//eAFYAhf/eAFYAh//yAFYAiP/ZAFYAif/mAFYAiv+NAFYAi/+jAFYAjf+N
AFYAlv/PAFYAl//iAFYAnf+xAFYAyf/PAFcAVv/iAFcAWP/8AFcAXP/8AFcAZP/8AFcAa//ZAFcAbP/iAFcAbf/IAFcAbv/FAFgAVv/PAFkAVv/BAFkAaf/P
AFkAa//FAFkAbP/SAFkAbf+tAFkAbv+1AFoAef/xAFoAe//xAFoAg//xAFsAQv92AFsAQ//sAFsARP92AFsAVv+AAFsAaP/sAFsAdf/ZAFsAef/ZAFsAg//Z
AFsAhv/ZAFsAif/ZAFwAaf/iAFwAa//cAFwAbv/PAGAAWP+eAGAAXP+eAGAAZP+eAGAAdf/iAGAAef+/AGAAg/+1AGAAif/ZAGAAjf+KAGEAPf+xAGEAQ/92
AGEAWP/ZAGEAXP/ZAGEAZP/ZAGEAaf9YAGEAav/sAGEAa/9sAGEAbP+eAGEAbv9VAGEAjf+oAGEAnf9iAGQAVv/BAGQAaf/FAGQAa//FAGQAbP/PAGQAbf+h
AGQAbv+xAGUAQv92AGUARP92AGUAVv+ZAGUAbv/UAGUAdf/iAGUAef/eAGUAg//eAGcAZAAGAGcAbv/ZAGcAef/8AGcAg//8AGgAVv/iAGgAaf/ZAGgAbv/B
AGgAiP/2AGkAQv+UAGkAQ/+xAGkARP+UAGkAUP/ZAGkAUf/ZAGkAVv9cAGkAWP/FAGkAXP/FAGkAZP/FAGkAaP/iAGkAdf9sAGkAd/9sAGkAef9sAGkAe/9s
AGkAg/9sAGkAhv92AGkAh/92AGkAif92AGkAi/+AAGkAjf+AAGkAlv+xAGkAl/+xAGkAyf+xAGoAQv/sAGoARP/sAGoAVv/eAGsAQv+xAGsAQ//sAGsARP+o
AGsAUP/sAGsAUf/sAGsAVv9cAGsAWP/FAGsAXP/FAGsAZP/FAGsAdf+xAGsAef+oAGsAe/+oAGsAg/+oAGsAif/PAGsAlv+7AGsAl//ZAGsAyf/PAGwAQv+x
AGwAQ//ZAGwARP+xAGwAVv92AGwAWP/PAGwAXP/PAGwAZP/PAGwAaP/oAGwAdf/FAGwAef+7AGwAg/+7AGwAhv/iAGwAif/iAGwAjf/ZAGwAlv/PAGwAl//i
AGwAyf/ZAG0AQ//FAG0AWP+oAG0AXP+oAG0AZP+oAG0AZv+oAG0AaP/UAG0Adf/oAG0Aef/PAG0Ag//FAG0Aif/ZAG0Ajf+xAG4AQv+xAG4AQ//FAG4ARP+x
AG4AUP/sAG4AUf/sAG4AVv9cAG4AWP+tAG4AXP+tAG4AZP+tAG4AaP/PAG4Adf+AAG4Aef92AG4Ae/92AG4Ag/92AG4Alv+xAG4Al//ZAG4Ayf/PAG8Aef/s
AG8Ag//sAG8Ajf/ZAHQAVv+3AHUAiP/8AHUAiv/iAHUAi//sAHUAjf/iAHYAev/oAHYAiP/oAHYAiv/HAHYAi//UAHYAjf/eAHkAev/oAHkAiP/sAHkAiv/U
AHkAi//iAHkAjP/BAHkAjf/ZAHoACf/iAHoACv/iAHoADf/cAHoADv/cAHoAD//cAHoAGf/cAHoAdf/iAHoAd//iAHoAef/cAHoAev+7AHoAg//cAHoAh//2
AHoAiP/ZAHoAtf/iAHwAiv/iAHwAi//xAHwAjf/sAH8ACf/iAH8ACv/iAH8ADf/FAH8ADv/FAH8AD//FAH8AGf/FAH8AQ//PAH8Adf/iAH8Ad//FAH8Aef/F
AH8Ae//FAH8Ag//FAH8Ah//cAH8Atf/FAIEAiv/iAIEAi//uAIEAjf/iAIIAiv/iAIIAi//oAIIAjf/iAIMAev/oAIMAiP/oAIMAiv/ZAIMAi//cAIMAjP+7
AIMAjf/ZAIQAev/iAIQAi//cAIQAjP/FAIQAjf/ZAIYACf/iAIYACv/iAIYADf/iAIYADv/iAIYAD//iAIYAGf/iAIYAQv+xAIYAQ//ZAIYARP+xAIYAdf/i
AIYAd//iAIYAeP/iAIYAef/iAIYAe//iAIYAg//iAIYAh//2AIYAtf/iAIcACQAKAIcACgAKAIcAdQAKAIcAev/sAIcAiP/xAIcAiv/eAIcAi//oAIcAjf/m
AIgADf/2AIgADv/2AIgAD//2AIgAGf/2AIgAd//2AIgAef/2AIgAg//2AIgAtf/2AIoACf/ZAIoACv/ZAIoADf/PAIoADv/PAIoAD//PAIoAGf/PAIoAQv+x
AIoAQ//sAIoARP+xAIoAdf/ZAIoAef/PAIoAg//PAIsACf/iAIsACv/iAIsADf/cAIsADv/cAIsAD//cAIsAGf/cAIsAQv/FAIsAQ//2AIsARP/FAIsAdf/i
AIsAd//cAIsAef/cAIsAe//cAIsAg//cAIsAh//oAIsAtf/cAIwACf/iAIwACv/iAIwADf/FAIwADv/FAIwAD//FAIwAGf+7AIwAdf/iAIwAd//PAIwAef/F
AIwAg/+7AIwAtf/PAI0ACf/sAI0ACv/sAI0ADf/UAI0ADv/UAI0AD//UAI0AGf/UAI0AQv/FAI0AQ//2AI0ARP+xAI0Adf/sAI0Ad//UAI0AeP/UAI0Aef/U
AI0Ag//UAI0Ah//iAI0Atf/UAJUAVv+eAJgAVv/ZAJgAaf+xAJgAa//PAJgAbP/ZAJgAbv+xAJwAaf+KAJwAa/+xAJwAbP+7AJwAbv+KAJ4AVv/ZAJ4Aaf+x
AJ4Aa//ZAJ4AbP/sAJ4Abv+7AMkAVv/PAMkAaf+7AMkAa//PAMkAbP/PAMkAbv+7ANMAVv/PANMAaf+7ANMAa//PANMAbP/PANMAbv+7ANQAVv/ZANQAaf+U
ANQAa//PANQAbP/ZANQAbv+UAAAgfCB2ay5jb20vZm9udDBtYXNz
```
