# Design system

Minimal, warm, Apple-adjacent. It should look like a product page you could ship, filmed by a motion designer.

## Palette (max 3 colours + neutrals)

| token | default | use |
|---|---|---|
| paper | `#ECEBE6` | canvas background (radial lighten to `#F2F1EC` in the centre, darken to `#E2E0D9` at the edges, + 5 % grain, + soft vignette) |
| ink | `#111111` | text, buttons, cursor, phone bezel |
| accent | `#FF5B23` | ONE colour: last headline word, active states, selection, cursor tag, logo tile |
| white | `#FFFFFF` | UI surfaces |
| soft | `#F4F3EF` | cards, image wells |
| gray | `#77756F` | body text, labels |
| line | `#DEDCD5` | hairlines, placeholder bars |

Alternative accents that keep the look: electric blue `#3B5BFF`, green `#16A34A`, violet `#6D4AFF`, coral
`#FF4D6D`. A dark film is an optional mode (only when asked): see `advanced-modes.md` §1; never mix dark and light scenes.

## Type

Inter Tight (bundled via @fontsource-variable/inter-tight), `-webkit-font-smoothing: antialiased`.

| role | size (16:9) | weight | tracking |
|---|---|---|---|
| hero headline in UI | 88–108 px (fluid) | 720 | −0.05em, line-height .98 |
| end wordmark | 150–170 px | 720 | −0.055em |
| tagline | 38–42 px | 560 | −0.015em, gray |
| UI titles | 19–24 px | 700 | −0.02em |
| UI body | 14–17 px | 500 | 0, gray |
| labels/tags | 12–15 px | 700 | +0.06em when uppercase |

## Spacing and shape

- 8 px grid. Page padding 64 px desktop, 24 px mobile. Card gaps 24 px (desktop) / 14 px (stacked).
- Radii: window 14, cards 18, image wells 22, buttons 12 → pill, inspector 22, phone 58, logo tile 62.
- Shadows: `0 40px 80px -30px rgba(50,40,30,.35), 0 2px 6px rgba(0,0,0,.06)` for the hero object;
  `0 30px 60px -24px rgba(40,30,20,.28)` for floating panels. Warm-tinted, never pure black.

## Components (all in the template / Tessel example)

- **Browser window**: 44 px chrome bar with three dots + a URL pill containing a lock icon.
- **Nav**: mark + wordmark left; 3 links + ink pill button right; links collapse to a hamburger on mobile.
- **Hero**: 2-line headline, 2-line sub, CTA button with an arrow, art well with simple geometric shapes
  (accent circle, ink arc, ink rounded square, outline circle) that keep rotating slowly.
- **Feature cards**: white icon chip + title + one-line description.
- **Selection**: 2 px accent outline, 4 white handles, accent label chip (placed where it covers no text).
- **Inspector**: white floating panel, uppercase micro-label, title, swatches with a moving selection ring, a slider
  with a value readout.
- **Cursor**: ink arrow with a white outline, accent tag with the current verb.
- **Phone**: ink bezel 13 px, status bar (9:41, signal, battery), island 110×32.
- **Pills**: Publish (ink) → progress ring → check (accent) → white URL pill with a pulsing accent "LIVE" dot.
- **Logo**: accent tile with the brand's own mark in white (see “Logo mark” below), wordmark to its right (16:9) or
  below (9:16).

## Logo mark (unique per brand)

Every film gets its own mark, just as it gets its own name. Never reuse another film's mark (Tessel's four
squares belong to Tessel). Design it in this order:

1. **From the idea:** what single object or action is the product about? Draw it from 2–5 flat geometric parts
   in a 100×100 box: a boat from a hull and two sails (Paperboat), a loop from two arcs, a stack of three cards, a
   leaf from two petals, a cursor and a square, a bar chart from three bars, a speech bubble with a dot.
2. **Rules:** one colour (white on the accent tile, accent on light backgrounds), parts may use opacity .55–.7 for
   depth, no text unless it's a one-letter monogram, readable at 24 px, centred optically, no thin hairlines
   (stroke ≥ 9 units).
3. **Fallback:** `M.autoMark(brand)` derives a distinct mark from the name (families: arcs, petal, stack, orbit,
   fold, split, spark, blocks, monogram; force one with `M.autoMark(brand,'petal')`). Use it only when no concept
   fits, and look at the result before you render.

```js
const MARK_SPEC = { parts: [                                   // Paperboat: folded paper boat
  { svg: '<path d="M10 62 H90 L76 84 H24 Z"/>' },             // hull
  { svg: '<path d="M53 10 L53 56 L84 56 Z"/>' },              // main sail
  { svg: '<path d="M47 22 L47 56 L20 56 Z"/>', o: .55 } ] };  // jib
nav logo:  M.markSVG(MARK_SPEC, 24, C.acc)
end tile:  const MARK = M.markLayer(DEV.tileLayer, MARK_SPEC, {size:150, color:'#fff'});
           MARK.render(t, tStart, {x: F.W/2-75, y: F.H/2-75});   // parts fly in from around the centre and spring into place
```

The tile colour is the accent; the corner radius stays 62 (an app-icon-like squircle) unless the brand calls for a circle.

## Apple-style premium look (optional, when asked: "Apple style", "premium", "keynote")

- Type: Inter (UI, SF-like) and Inter Tight 700–760 for headlines, tracking −0.03 to −0.045 em, eyebrow 22 px in the
  accent above a 100–112 px two-line headline.
- Surfaces: white cards on warm paper; glass panels rgba(255,255,255,.8) + backdrop blur 24–26 px + saturate 1.6–1.7,
  30 px radius, inner 1 px white edge, long soft shadow (0 30px 60px rgba(20,30,50,.18)); sub-cards
  rgba(240,243,243,.9) radius 18–20.
- Devices: realistic iPhone (titanium gradient frame, side buttons, island, status bar, home indicator), Apple Maps
  look for maps (see `references/scenes-3d.md` §4), iOS keyboard, sheets with grabbers.
- Motion: everything floats a little (quality-bar §2), springs with one clean overshoot, glows soft.
- Status colours: success green #067D62/#34C759 for done states, link teal/blue for secondary actions; still one
  brand accent for headline words and the logo.

## UI detail checklist (any look)

Real copy and real hierarchy (no lorem); icons from one consistent 24 px line set; rating stars with counts;
prices with superscript cents and strikethrough list price; badges; live numbers; selection states (teal ring);
press states; caret; safe areas; tab bar with indicator; 8 px spacing grid; text vertically centred in its control
(`font: 600 16px/48px` — the shorthand resets line-height).

## Things that make it look cheap (avoid)

Rainbow gradients, glowing neon, lens flares, starfields, warp streaks, water caustics, more than one accent,
drop shadows on text, centred paragraphs of copy, emoji, random stock-photo rectangles, real brand UI or names when the
user didn't ask for a real brand, skeuomorphic textures, AI-looking images, harsh bright glows, hardware that fades
out like a ghost (zoom it off-frame instead), content popping in before its container has its final shape.
