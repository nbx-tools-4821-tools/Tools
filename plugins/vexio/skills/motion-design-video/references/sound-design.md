# Sound design

All audio is synthesized by `scripts/audio/make_audio.py` from a cue sheet, so it is specific to the picture and
never sounds like a stock pack. There's no voice-over, so the sound carries the rhythm: if it moves, it makes a sound.

## Cue sheet

```json
{
  "duration": 14.8,
  "music": {"bpm": 120, "start": 1.08, "end_hit": 12.45, "chords": ["D","Bm","G","A"], "bars_per_chord": 1,
            "full_from": 4.08, "quiet": [[11.2, 12.4]], "intro_chord": "G", "outro_chord": "D", "level_db": -8},
  "sfx_db": 1,
  "sfx": [{"t": 0.44, "type": "click", "gain": 0.5, "pan": -0.4}, ...]
}
```

- `music.start` = the first big hit (the snap that creates the hero object); the groove locks to it.
- `full_from` = where kick + snaps + bass come in (usually when the first "Use" verb starts).
- `quiet` = drop the groove (before the logo) so the brand hit lands; `end_hit` = logo chord + sub boom.
- Chords: any major/minor names (`"F#m"`, `"Bb"`); four chords, one bar each, is the default loop.
- Pan follows screen position: −1 left … +1 right (x of the event ÷ half-width × 0.6 is a good mapping).

## Vocabulary (type → when to use, typical gain)

| type | params | use it for | gain |
|---|---|---|---|
| `click` | – | mouse click / tap | .45–.5 |
| `press` | – | drag start / release | .3–.4 |
| `select` | `f` | click that selects something (click + small ping) | .45 |
| `type` | `f` | each word/letter group appearing, key presses | .2–.3 |
| `tick` | `f` | tiny UI ticks, hover, counters per step | .05–.12 |
| `ticks` | `dur,n,f,accel` | number counters, width/size readouts | .12–.3 |
| `slider` | `dur,n,f` | slider/dial detents (one per value step) | .35–.4 |
| `stretch` | `dur,f0,f1` | dragging, resizing, growing (rising = bigger) | .1–.16 |
| `toggle` | `f` | switches turning on (ascending pitches across a row) | .3 |
| `drop` | `f` | a block landing in a layout (pitch up across a stagger) | .2–.22 |
| `snap` | `f` | something locking into its final shape | .4–.5 |
| `pop` / `plip` | `f` | small shapes appearing, bubbles splitting | .15–.25 |
| `thud` / `clank` | `f` | heavier object forming (device, phone, card) | .3 |
| `morph_up` / `morph_down` | `f0,f1,dur` | pills/panels opening or closing, shapes growing/shrinking | .2–.35 |
| `fill` | – | colour filling from a click | .35 |
| `slide` | `dur,f0,f1` | a panel sliding in | .1 |
| `whoosh` | `dur,f0,f1,peak` | big camera moves (down-sweep for pull-backs) | .14–.3 |
| `passby` | `dur,pan0,pan1,f` | things travelling past, cursor glides, text entering | .05–.2 |
| `swipe` | – | touch scrolls | .2–.25 |
| `fwip` | `dur,f0,f1` | card flips | .1–.2 |
| `zip` | `dur,f0,f1` | quick expansions (pill → URL) | .12–.14 |
| `reverse` | `dur` | suck-in before a reveal | .08–.3 |
| `riser` | `dur,f0,f1` | short build into a hit | .1 |
| `chime` | `f,dur,bright` | confirmations; logo notes (use D-major pentatonic 1174.7, 1318.5, 1480, 1760, 1975.5, 2349.3 Hz) | .05–.14 |
| `success` | – | the payoff (two-note ping + shimmer) | .14 |
| `shimmer` | `dur,f` | light sweeps, sheen, sparkle | .04–.05 |
| `boom` | `dur` | sub hit under the logo (music adds one at `end_hit`) | .3–.4 |

## Placement rules

- Put the sound on the frame where contact happens: clicks on the press, drops ~0.09 s after the drop starts,
  snaps on release, chimes 0.02–0.1 s after the click that caused them.
- Staggered events get staggered sounds with a pitch progression (drops rising, toggles ascending): it makes a
  cascade feel designed.
- Every camera move longer than 0.4 s gets a quiet whoosh/passby; every text entrance a soft type or passby.
- Gaps: no stretch of more than ~0.6 s without an SFX, except the final hold.
- Levels: run make_audio and read the table. SFX (`s`) should peak at or above the music (`m`) during action; the
  script's upward compression keeps tiny clicks audible. Final loudness is normalised in `encode.sh` (−14 LUFS).

## Scoring longer films (and avoiding repetition)

- One loop for a whole film sounds cheap after ~10 s. Use `scripts/audio/score.py` with a section list that follows
  the picture: `hook` (filtered pad + rising plucks + riser into the first hit) → a groove per scene (`pluck` for app
  use, `arp` for travel/tracking, `halftime` for reveals/unboxing, `minimal` for short product films) → `pauses`
  (sustained chord + bell arpeggio on a payoff like "Delivered") → `breakdown` before the logo → `finale` (hit,
  open chord, bells, shaker tail). Add `hits` at scene changes and `risers` into them.
- SFX for those films come from a cue script (`assets/examples/amazon/audio/gen_cues.py`): helper `c(t, type, gain,
  **params)`, loops for staggers with rising pitch and alternating pan, so retiming is one edit.
- Variety inside a scene: rotate families (click → slide → drop → tick → pop → whoosh) and pitches; never the same
  sound three times in a row at the same pitch, except deliberate rhythmic ticks (counters, ETA).
- Match materials: cardboard landing = `thud` + `wood` + `thock`; flaps = `clack` at rising pitch; tape cut = `zip`;
  glass/LED/light-on = `chime` + `shimmer`; vehicles/camera = `passby`/`whoosh`; keyboard = `type` with 8 pitches.
- Mix with `scripts/audio/mix.py` (music ≈ 0.42, SFX ≈ 0.9) and read the per-second table: SFX within ~6 dB of the
  music during action.
