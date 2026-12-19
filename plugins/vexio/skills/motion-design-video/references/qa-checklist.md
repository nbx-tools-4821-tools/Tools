# QA checklist (run on stills before the full render, and on the final sheet)

Render stills at every beat AND mid-transition (mid-morph, mid-resize, mid-camera move, mid-text-entrance).

## Story
- [ ] One product, one hero object; you can say what it does from the frames alone.
- [ ] Each verb shows cause (cursor/touch) and effect (UI change) close together.
- [ ] One continuous shot (≤ 3 shots); every scene change is the object morphing, never a wipe/flash/crossfade.
- [ ] Ends on logo tile + wordmark + tagline held ≥ 2 s.
- [ ] The logo mark is unique to this brand (designed from the product idea, or autoMark checked by eye), not the example's.

## Layout & overlaps
- [ ] No text overlaps another text or a moving object at any sampled time (check transitions, not just beats).
- [ ] Selection labels, cursor tags, size pills don't cover copy.
- [ ] Headline lines never re-wrap during animation; words never cross each other.
- [ ] Nothing is cut off by the frame edge unless it is deliberately bleeding off (the camera is framing it).
- [ ] 9:16: key content within the centre 1080×1500.

## Motion
- [ ] Something moves every frame (camera drift, rotating art, cursor), but each beat completes before the next.
- [ ] No element appears/disappears without animation (look for frame-to-frame pops in the preview sheet).
- [ ] Camera never jumps; big moves 0.35–0.6 s; no bounce on the camera.
- [ ] Springs: UI bounces, layout doesn't.

## Look
- [ ] Only paper / ink / one accent (+ white, gray, soft).
- [ ] Shadows warm and soft; no hard black shadows; no artifacts at the edges of 3D parts.
- [ ] Dot grid / background visible across the whole frame (not clipped to a region).
- [ ] No real trademarks in on-screen text.

## Optional modes (only if used)
- [ ] Nothing passes through a 3D model; docked objects sit 1.5–3 px in front of the glass.
- [ ] Touch dots / cursors live inside the screen DOM; keyboards have aligned keys, no balloon pop-ups.
- [ ] Nothing from the screen underneath peeks around a docked object; a drag on a screen stays inside the display.
- [ ] Lights-up starts only after the title has left; lights-out ends in full black.
- [ ] Real-brand films: screen content is about the brand; "concept" label present unless the user owns the brand.
- [ ] Checked with dense stills (every 0.05–0.08 s) through take-offs/landings, cropped to full size.

## Quality bar (references/quality-bar.md)
- [ ] No large move uses io2/io3; zooms are exponential; nothing reverses direction mid-transition.
- [ ] Every hand-off is a morph of one visible shape; no frame where A is swapped for B (dense stills at 0.05 s).
- [ ] Every on-screen element has idle motion after landing; long scenes have moving parts in every panel.
- [ ] Widgets/cards stay fully visible ≥ 0.5 s; nothing appears and vanishes in < 0.4 s.
- [ ] Cursor clicks land on the centre of the target (still at each click time).
- [ ] Wordmark letters measured, none clipped; text vertically centred in fields/buttons.
- [ ] Timeline object has no duplicate keys; overlays pinned to 3D objects re-project every frame.
- [ ] Objects inside containers follow the container; nothing passes through anything; 3D parts stay in frame.
- [ ] Shadows soft (contact + soft shadow map), glows soft, product images without cropped cast shadows.
- [ ] Travelling objects: speed profile (soft start, slower turns, brisk stop), smooth heading.

## Sound
- [ ] Every click, drop, snap, morph and the payoff has a sound on its frame.
- [ ] No silent stretch > 0.6 s before the end card.
- [ ] Level table: SFX peaks ≥ music during action; nothing clipping (the script limits and normalises).
- [ ] Films > 15 s: scored by sections (score.py), no single loop; cue script re-run after every retime.

## Delivery
- [ ] Duration as briefed (10–15 s default, 25–40 s long form), 60 fps, MP4 H.264 + AAC, under the size cap (default 28 MB).
- [ ] A low-quality preview was approved before the full render.
- [ ] Final frame sheet from the encoded MP4 shows no glitch frames.
