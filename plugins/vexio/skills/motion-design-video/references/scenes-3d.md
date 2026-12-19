# 3D scenes with three.js (maps, packages, products, vehicles)

Use when the brief asks for real 3D depth beyond flat UI: a 3D map with a moving vehicle, an unboxing, a product
reveal, objects with real lighting/shadows. CSS-3D (`M.stage`) stays the backbone for UI and kinetic type; three.js
canvases are layered into it. Working, reusable code: `assets/examples/amazon/web/map3d.js` (Apple-Maps-style city,
route, delivery van) and `box3d.js` (shipping box with hinged flaps + tape + label, Echo-style speaker with fabric
and light ring, product-shot renderer).

## Contents
1. Setup and layering
2. Renderer, light, shadows, materials
3. Product shots from the same model
4. Apple-style 3D map
5. Vehicles on a route
6. Packages / unboxing
7. Projecting DOM overlays onto 3D
8. Transitions into and out of 3D layers
9. Performance and pitfalls

## 1. Setup and layering

```bash
cd <proj>/web && npm install three@0.160.0      # global build: <script src="node_modules/three/build/three.min.js">
```
- Create one `<div>` layer per 3D scene and insert it between `#view` (CSS-3D world) and `#ovl` (2D overlay):
  `ST.root.insertBefore(layer, ST.ovl)`. Put the canvas first inside it, then DOM overlays (pins, bubbles, glass
  panels) after it, so they share the layer's clip.
- Build scenes once in `window.ready` (after fonts load), then `render(t)` only sets transforms/uniforms and calls
  `renderer.render`. Pure function of t: no `clock`, no `requestAnimationFrame`, all randomness from a seeded rng.
- Only render a scene while its layer is visible (`show(layer, on)`); skip the GL work otherwise.

## 2. Renderer, light, shadows, materials

```js
const RD = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, preserveDrawingBuffer:true });
RD.setPixelRatio(1); RD.setSize(W,H,false); RD.outputColorSpace = THREE.SRGBColorSpace;
RD.toneMapping = THREE.ACESFilmicToneMapping; RD.toneMappingExposure = .9–1.12;
RD.shadowMap.enabled = true; RD.shadowMap.type = THREE.PCFSoftShadowMap;
```
- `preserveDrawingBuffer:true` is required for screenshots. `alpha:true` + a `ShadowMaterial` floor lets a 3D
  object sit on the page background (blobs/grain stay visible) — seamless with the 2D parts.
- Light: hemisphere (sky white, ground warm grey, 1.0–1.75) + key directional with soft shadows (2048 map,
  radius 5–6, bias −0.0004, normalBias) + cool rim light. Environment: PMREM of a gradient sky sphere (white →
  warm grey) for reflections on glass/clear-coat.
- Contact shadow: a plane with a radial-gradient texture under each object, scaled up and faded with height.
- Canvas textures for materials (kraft, fabric weave, labels, decals, street labels): draw on a 2D canvas, set
  `colorSpace = SRGBColorSpace` for colour maps (NOT for bump maps).
- Text and logos in textures: `ctx.fill(new Path2D(svgPathD))` draws real logo paths synchronously.
- Custom ShaderMaterials output raw values: pass colours as sRGB 0–1 vec3 (not `new Color(hex)`, which is
  converted to linear and comes out too saturated/dark).

## 3. Product shots from the same model

Render the 3D product (each colour variant) once to a transparent canvas at 560 px and use the data URLs as the
app's product images. The shop screens and the unboxing then show the exact same object. Use a contact-shadow
plane, not a ShadowMaterial floor (a cast shadow gets cropped by the image bounds into a hard grey wedge).

## 4. Apple-style 3D map

- Palette: land #F2EFE9, blocks #EBE7E0, buildings near-white (#F1EEE9 sides, #FAF9F6 roofs, ±7 % tone), water
  #9FCDF0, parks #C9E7B5, roads white with #D9D4CB casing, arterials pale yellow #FDE9A9 / #E9CB78, sky/fog
  #E6ECF1. Exposure ~1.12, hemisphere 1.75, sun 1.45 → bright, soft, Apple-like (not grey).
- Geometry: a street grid + a curved shoreline; buildings as ONE merged BufferGeometry with vertex colours (800+
  boxes in one draw call), occasional stepped towers; trees as an InstancedMesh of icosahedrons; parks with paths.
  Keep buildings along the route low so the vehicle is never hidden.
- Labels: street names as flat planes lying on the roads (canvas text with a white halo, `polygonOffset`,
  `depthWrite:false`), water/park names in italic blue/green; POIs as sprites (coloured circle glyph + name).
- Route: a ribbon mesh with per-vertex arc length; a ShaderMaterial hides the travelled part
  (`smoothstep(uS-2, uS+6, s)`), draws white chevrons flowing forward (`fract((s - t*60)/34) + |v|*0.18`), sits on a
  darker casing ribbon. `side: DoubleSide`. Corners rounded (radius ~40 units) before sampling.
- Camera: spherical rig + `setViewOffset` principal point; fog distances follow the camera distance
  (`near = dist + 500`, `far = dist*2.2 + 1800`) so top-down overviews don't wash out.

## 5. Vehicles on a route

- Model: side-profile `Shape` → `ExtrudeGeometry` with bevel (rounded body), separate dark skirt, sloped glass,
  wheels with hubs, emissive light bar / tail lights, livery decal plane on both sides; scale 1.7–2× so it reads.
- Motion: precompute a speed profile along the path — base speed reduced up to 50 % in turns (heading change
  over ±22 units), smooth start (sine ramp over the first ~110 units) and brisk stop (ramp over the last ~100
  units, floor 0.16), Gaussian-smoothed — integrate to time, normalise to the scene duration, invert per frame.
- Heading from a ±4-sample tangent window; `rotation.order='YXZ'`, lean `≈ −turn·v²·0.09` rad, suspension bob
  ±0.05 at ~17 Hz while moving.

## 6. Packages / unboxing

- Box = 4 walls + bottom (thin boxes, multi-material: printed outside, lighter inside, flute texture on edges) +
  4 flaps on pivot groups at the top edges. Long flaps sit ON TOP of the short flaps (different y), tape halves are
  children of the long flaps (so they split with them), side tape tabs stay on the walls, label on a flap.
- Sequence: lift + 1 turn spin + soft landing squash (0.35 s) → light line runs along the seam (cut) → long flaps
  spring open to ~205° with overshoot, then short flaps → product rises with ease-io2 + 1 turn → its light/LED turns
  on → camera orbits → box slides out of frame (never sinks through the floor).
- The product inside follows the box transform while the box moves (`y = rest + box.y`) and is hidden until the
  flaps open.

## 7. Projecting DOM overlays onto 3D

`v = new Vector3(x,y,z).project(camera)` → screen px. Re-project every frame for pins, driver bubbles, labels and
for 2D shapes that must coincide with 3D ones (the ring → smile morph). DOM overlays stay crisp at any zoom and
can carry text, avatars and pulses.

## 8. Transitions into and out of 3D layers

- Phone screen → full-screen 3D map: §3 of `quality-bar.md` ("fly into the screen"), with the map layer clipped
  to the zooming screen rect (`clip-path: inset(... round r)`, unclamped).
- Card → full 3D scene: transform the whole 3D layer from the card rect (translate + uniform scale) and clip in
  local space; the 3D camera keeps moving during the zoom.
- 3D → 2D logo: fade the canvas layer while a 2D SVG shape traced over a 3D feature (projected each frame) stays,
  then morph that shape into the logo (measured outline, filled polygon, crossfade when identical).

## 9. Performance and pitfalls

- ~1.1 s per frame per worker for a full 1080p frame with a lit 3D city at 1 sub-frame; a 34 s film at 60 fps × 6
  sub-frames ≈ 1 h with 4 workers. Budget for it and run in the background.
- Don't load or `eval` code from downloaded packages to extract data (e.g. logo SVGs) — parse with a regex.
- `three.min.js` (r160) prints a deprecation warning — harmless.
- Clip-path insets on a layer that contains a WebGL canvas are fine; `backdrop-filter` over a canvas works in
  headless Chromium.
- Hide 3D objects that are fully inside closed containers (saves draw time, avoids z-fighting).
