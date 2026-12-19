# Storyboards

A storyboard is a beat table. Every row is one verb the product performs, shown by direct manipulation, with a
camera move and a sound. Times are seconds on a 14.8 s film; scale proportionally for 10–12 s.

## Contents
1. The shape of a film (works for every product)
2. Worked example: Tessel (website builder)
3. Verb chains by product type
4. Explainer / "how it works" variant
5. Vertical (9:16) adjustments
6. Copy rules
7. Vertical explainer example (Relay)
8. Long form (25–40 s): a journey of scenes joined by morphs

## 1. The shape of a film

| part | time | job |
|---|---|---|
| Hook | 0 – 1.2 | Something is created from nothing by an action (cursor drags a frame, a tap wakes a screen, a prompt is typed). First motion < 0.4 s. Camera starts close and pulls back as the object grows. |
| Build | 1.2 – 3.5 | The product assembles itself: blocks drop and snap into a real layout, headline words spring in, data fills. Camera pushes into the headline once it lands. |
| Use (2–3 verbs) | 3.5 – 7.5 | Each verb ≈ 1.2–2 s: select → adjust → see the result (selection outline, inspector, slider, toggle, chart updating). Camera pushes in on the control, then pans to the result. A cursor tag names the verb ("Style"). |
| Transform | 6.5 – 9.5 | The same object changes form to show a second context (desktop → phone, list → chart, card → widget). Camera orbits once to reveal depth. |
| Payoff | 9.5 – 11.3 | The outcome: publish/send/book/pay → progress → check → result pill. One burst, one chime. |
| Brand | 11.3 – end | The hero object shrinks into the logo tile, mark assembles, tile slides aside, wordmark + tagline type in, light sweep. Hold ≥ 2 s. |

## 2. Worked example (Tessel, 16:9, 14.8 s)

| t | verb / tag | on screen | camera | sound |
|---|---|---|---|---|
| 0.0–0.44 | Draw | cursor glides to the canvas corner | close, follows cursor | soft air passby |
| 0.44–1.08 | Draw | drags a dashed rect, W×H tag counts up | pulls back with the rect | click, stretch rising, tick counter |
| 1.08 | — | rect snaps into a browser window (scale 1.025→1 spring) | settle | click + thock + clack + soft chime |
| 1.16–1.92 | Build | nav, headline placeholders, art, sub, button, 3 cards drop in (scale 1.12→1, lift shadow) | slow drift | 9 wood drops, panned by position |
| 2.0–2.75 | Build | headline words spring in, art shapes pop, sub + card text fade up | push in on headline | 4 key clicks, pop, zip, plips |
| 3.87 | Style | cursor clicks the button → selection outline + label | push in on button | select (click + ping) |
| 3.96 | Style | inspector panel springs open beside the window | pan right | morph up + slide |
| 4.40 | Style | orange swatch → button fills from the click point | — | click + fill bloop + chime |
| 4.83–5.28 | Style | radius slider → button becomes a pill | — | press, 19 detents, release |
| 5.52–6.09 | Style | select headline → size slider → headline grows | pan to headline | select, detents, stretch |
| 6.55–7.58 | Resize | drag window edge 1280→390 px; layout reflows live; width pill counts | follows the edge | click, falling stretch, 26 ticks, clack at breakpoint |
| 7.55–8.45 | — | window recentres and morphs into a 3D phone (bezel, island, thickness) | orbit −24° yaw | whoosh, shimmer, clank |
| 8.7–9.7 | — | two touch swipes scroll the page | swing to +16° yaw | 2 swipes |
| 9.95–11.22 | Publish | Publish pill → progress ring → check + burst → "tessel.site/studio LIVE" pill | pan right | pop, click, rising stretch + ticks, success chord, zip |
| 11.3–11.95 | — | phone shrinks into the orange tile, content fades | centre | falling whoosh, morph down |
| 11.86–12.1 | — | the four parts of Tessel’s mark (its own, unique to Tessel) assemble | — | 4 clacks + rising pings |
| 12.25–13.3 | — | tile slides left, "Tessel" letters spring in, tagline types | settle, slow push | whoosh, key clicks, chord hit |
| 13.6–14.8 | — | light sweep over the tile, hold | slow push | shimmer, groove ends |

## 3. Verb chains by product type

Pick the hero object first; every verb happens on or around it.

| product | hero object | verb chain (cursor/touch tags) | transform | payoff |
|---|---|---|---|---|
| Website builder / CMS | browser window | Draw → Build → Style → Resize | window → phone | Publish → live URL pill |
| Mobile app (habit, fitness, notes) | phone (start `phone:1`) | Tap → Add → Track → Swipe | phone tilts; a widget lifts off the screen into 3D | streak/goal ring completes |
| SaaS dashboard / analytics | browser window with sidebar | Connect → Filter → Compare → Share | table → chart (bars grow out of rows) | share link pill / report card |
| AI tool | prompt bar | Type → Generate (skeleton shimmer) → Refine → Export | prompt bar expands into the generated UI | export / download chip |
| Fintech / payments | card (slab) | Tap → Pay → Split → Track | card flips into a receipt / chart | check + amount counter |
| Dev tool / API | terminal window | Install → Run → Deploy → Monitor | terminal → status dashboard | green "deployed" pill + latency chart |
| Scheduling / booking | calendar window | Pick → Drag → Invite → Confirm | week view → phone notification | confirmed card |
| E-commerce / store builder | product card | Add → Customise → Checkout | card → phone checkout | order placed chime |

Each verb shows a cause (cursor/touch action) and an effect (UI change) within ~0.4 s of each other.

## 3b. Short cuts (5–8 s)

Keep the same shape, just fewer verbs: Hook 0–0.4 (object springs in, camera pulls back from close) → 3 verbs at
~1 s each (numbered step chip above the object for explainers) → payoff ≈ 0.6 s → logo 1.3–1.5 s (tile at ~70 %
of the duration, wordmark right after). Reflows still need a 0.09 s stagger between blocks. Example:
Paperboat, 5 s: 01 Write (headline types in, notes drop) → 02 Design (click → layout reflows into two columns, art
springs in, CTA fills) → 03 Publish (pill → ring → check → URL) → logo.

## 4. Explainer / "how it works"

Same shape, but the hero object is a diagram card that evolves: step labels are small UI chips attached to the
object (never floating headlines over motion). Use 3–4 steps, number them in the chips (01, 02, 03), and morph the
card between steps (split into two cards, grow a connector line, collapse into a result). End on the logo tile.

## 5. Vertical (9:16, 1080×1920)

- Desktop window ≈ 900×1180 instead of 1280×780; the camera sits further back (`d` −260) so the window fits.
- Hero content stacks: headline over art over cards. Inspector-type side panels go *below* the object, not beside.
- End card: tile above, wordmark centred below it, tagline under the wordmark.
- Keep all important content inside the centre 1080×1500 (top/bottom are covered by app UI on social platforms).

## 6. Copy rules

- Headline: 2 lines, ≤ 4 words, the last word in the accent colour ("Build sites / that move.").
- Sub: ≤ 7 words, 2 short lines, mid-grey.
- Cursor tags: one verb each, title case.
- Tagline at the end = the headline, so the film rhymes.
- Default: no real company names or trademarks in UI text; URLs use the fictional brand (real-brand mode only when the user asks — see advanced-modes.md).

## 7. Vertical explainer example (Relay, 9:16, 13 s)

One card is the hero the whole time and changes shape at each step: drop zone → file card (upload progress) →
encryption (a wave of tiles flipping to hex + lock click) → share sheet (URL types, Copied, expiry chips, toggle) →
chat bubble between two chat messages → viewer (unlock, tiles flip back) → logo tile → wordmark. A two-line
headline with a step number (01–04) sits in the top third, above the card; the card lives in the middle third, so
they never collide. Camera pushes in on every control and pulls back for every morph.

**Relay v2 (more movement):** the camera "goes places": satellite panels sit left/right of the hero (Files browser
→ drag source, Key vault → a key chip flies into it, Activity log → live rows + countdown). Each satellite enters
with a spring when the camera starts travelling to it and leaves before the camera returns. Satellites sit ≥ 70 px
clear of the hero card's widest state, and headlines are pinned in the world above the card, so nothing ever
overlaps however far the camera swings.

## 8. Long form (25–40 s): a journey of scenes joined by morphs

When the user asks for "long form" or lists several must-have scenes. It is still ONE continuous film: each scene
hands its hero shape to the next (never a cut). 4–6 scenes, 4–9 s each, something new every 0.3–0.6 s, a right- or
left-column headline per scene (eyebrow in the accent + 2-line headline, never over moving content).

| part | time | job | hand-off to next |
|---|---|---|---|
| Hook / logo | 0 – 2.4 | brand mark assembles from pieces driven by one motion (dot draws the smile, letters land from depth as it passes) | a logo part shrinks into the app icon |
| Launch | 2.4 – 4.4 | icon grows into the device, app opens with a soft iris from the icon | device settles to one side, headline column opposite |
| Use (3–5 verbs) | 4.4 – 10.5 | real app flow: search (keyboard + typing), results, shared-element detail page, option change, primary action → spinner → check → sheet | a button on the last sheet ("Track", "Open", "Play") |
| World scene | 10.5 – 19.5 | the product's effect in the world, often 3D (map tracking, delivery, device in a room): zoom INTO the phone screen, side glass panel with live data, continuous camera | a card in the panel (photo, receipt, notification) |
| Physical / hero | 19.5 – 29 | the card becomes a full 3D scene (package unboxing, product reveal, before/after) with lift, spin, open, rise, light-up | a feature of the 3D object lines up with the logo (ring → smile, screen → tile) |
| Brand | 29 – end | the feature morphs into the logo, letters drop in, tagline, concept line; slow push + sheen, hold ≤ 3.5 s | – |

Worked example with every timing: `assets/examples/amazon/storyboard.md` (34 s). Music changes groove per scene
(`scripts/audio/score.py`): pluck groove for the app, driving arpeggio for travel, pause + bells on the payoff,
half-time warm groove for the physical reveal, breakdown → final hit for the logo.
