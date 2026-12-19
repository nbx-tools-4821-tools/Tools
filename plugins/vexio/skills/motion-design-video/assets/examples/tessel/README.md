# Tessel — reference film

A website builder launch film (16:9, 14.8 s, 60 fps, 888 frames). Self-contained page (inlines its own copy of the
engine helpers), so it shows every pattern in one file:

- `frameAt(t)` – browser window geometry: draw → snap → resize 1280→390 → recentre → phone → logo tile
- `targets(t)` + spring simulation – responsive layout with fluid headline and breakpoint opacity dips
- inspector panel, selection outlines, slider-driven values, colour fill from the click point
- Publish pill → progress ring → check + burst → URL pill
- logo assembly + wordmark, one continuous camera (`camRaw`) smoothed with `sm()`
- `cues.json` – the full 102-event sound design + music settings for `scripts/audio/make_audio.py`

Render it:
```bash
bash ../../../scripts/new_project.sh /tmp/tessel && cp index.html /tmp/tessel/web/index.html
node ../../../scripts/still.js --page /tmp/tessel/web/index.html --outdir /tmp/tessel/qa 1.5 4.6 7.2 10.7 13.4
bash ../../../scripts/render_all.sh /tmp/tessel 4            # set window.DURATION or pass --dur 14.8
python3 ../../../scripts/audio/make_audio.py cues.json /tmp/tessel/audio/mix.wav
bash ../../../scripts/encode.sh /tmp/tessel/frames /tmp/tessel/audio/mix.wav /tmp/tessel/Tessel.mp4 60 28
```
