"""Original, section-based score (no loops repeating for 30 s). Pairs with make_audio.py (SFX only) + mix.py.

usage: python3 score.py score.json music.wav

score.json example (34 s film, Amazon example):
{
 "duration": 34, "bpm": 116,
 "hook":   {"end": 1.18, "chord": "F"},                       # filtered pad + rising plucks + riser into the first hit
 "sections": [                                                # each section = its own groove; styles below
   {"from": 1.18,  "to": 10.62, "style": "pluck",    "chords": ["F","Am","Dm","Bb"]},
   {"from": 10.62, "to": 19.0,  "style": "arp",      "chords": ["Dm","Bb","F","C"]},
   {"from": 20.98, "to": 29.3,  "style": "halftime", "chords": ["Bb","C","Am","Dm"]}],
 "hits":   [1.18, 10.62, 19.0],                               # kick + sub hit (scene changes, payoffs)
 "risers": [[10.62, 0.55], [19.0, 1.2], [29.3, 1.4]],         # [end time, length]
 "pauses": [{"t": 19.0, "dur": 2.0, "chord": "F", "bells": [77, 81, 84, 89]}],   # sustained chord + bell arpeggio
 "breakdown": {"from": 29.25, "to": 30.62, "chord": "Gm"},    # filtered pad + rising plucks before the finale
 "finale": {"t": 30.62, "chord": "F"}                         # big hit, open chord, bells, shaker tail to the end
}
styles: "pluck" (bouncy: kick 4/4, clap 2&4, 16th hats, offbeat bass, plucked chord stabs)
        "arp" (driving 16th arpeggio + pulsing bass, open hat — travel / tracking scenes)
        "halftime" (warm: kick on 1, clap on 3, marimba, bells — reveals, unboxing, product hero)
        "minimal" (pad + soft kick + hats — short 10–15 s product films, the Tessel feel)
Chords: any root with optional m ("F", "C#m", "Bb").
"""
import sys, json, re, numpy as np, soundfile as sf
from scipy import signal
cfg = json.load(open(sys.argv[1])); OUT = sys.argv[2]
SR = 48000; DUR = float(cfg['duration']); N = int(DUR * SR)
rng = np.random.default_rng(cfg.get('seed', 11))
BPM = cfg.get('bpm', 116); B = 60 / BPM; BAR = 4 * B
def tt(d): return np.arange(int(max(d, 0.001) * SR)) / SR
def note(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, min(f, SR / 2 - 100), 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, a, b): return signal.sosfilt(signal.butter(2, [a, b], 'band', fs=SR, output='sos'), x, axis=0)
mus = np.zeros((N, 2)); drm = np.zeros((N, 2)); kenv = np.zeros(N)
def place(buf, x, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i < -len(x): return
    x = np.asarray(x); x = x if x.ndim == 2 else np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414
    a, b = max(0, i), min(N, i + len(x)); buf[a:b] += x[a - i:b - i] * g
def saw(f, d, det=(0,)):
    t = tt(d); y = 0
    for dt in det:
        ff = f * 2 ** (dt / 1200); y = y + sum(((-1) ** (k + 1)) * np.sin(2 * np.pi * ff * k * t + k) / k for k in range(1, int(min(40, 16000 / ff))))
    return y / len(det)
NOTES = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def chord(name):
    m = re.match(r'([A-G][#b]?)(m(?!aj))?', name); r = NOTES[m.group(1)]; third = 3 if m.group(2) else 4
    b = 38 + ((r - 2) % 12)                      # bass root between D2 and C#3
    return [b, b + 12 + third, b + 19, b + 24, b + 24 + third]
# ---------- instruments ----------
def kick():
    t = tt(.45); f = 48 + 120 * np.exp(-t * 32); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5)
def clap():
    t = tt(.3); n = rng.standard_normal(len(t)); e = sum(np.exp(-np.maximum(0, t - o) * 90) * (t >= o) for o in (0, .011, .022)) + .6 * np.exp(-t * 18)
    return bp(n * e, 900, 5200) * .9
def hat(o=False): t = tt(.25 if o else .06); return hp(rng.standard_normal(len(t)), 7000) * np.exp(-t * (14 if o else 70))
def shaker(): t = tt(.09); return bp(rng.standard_normal(len(t)), 4000, 11000) * np.sin(np.pi * np.clip(t / .09, 0, 1)) ** 2
def bass(m, d): t = tt(d); f = note(m); return lp((np.sin(2 * np.pi * f * t) + .22 * saw(f, d)) * (1 - np.exp(-t * 300)) * np.exp(-t * 2.2), 900)
def pluck(m, d=.5, bright=3500): t = tt(d); return lp(saw(note(m), d, (-6, 6)) * np.exp(-t * 7) * (1 - np.exp(-t * 900)), bright) * .6
def pad(ms, d, cut=1600):
    t = tt(d); y = sum(saw(note(m), d, (-9, 0, 9)) for m in ms) / len(ms); env = np.clip(t / .35, 0, 1) * np.clip((d - t) / .5, 0, 1)
    return lp(y, cut) * env * .5
def bell(m, d=1.4): t = tt(d); f = note(m); return np.sin(2 * np.pi * f * t + 2.2 * np.exp(-t * 3) * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t * 3.2) * (1 - np.exp(-t * 600)) * .5
def marimba(m, d=.6): t = tt(d); f = note(m); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * np.exp(-t * 9) * (1 - np.exp(-t * 900))
def riser(d, f0=300, f1=5000):
    t = tt(d); n = rng.standard_normal(len(t)); y = np.zeros(len(t)); seg = 512; fc = f0 * (f1 / f0) ** (t / d)
    for i in range(0, len(t), seg): y[i:i + seg] = bp(n[max(0, i - 2048):i + seg], max(80, fc[i] * .7), min(20000, fc[i] * 1.3))[-len(y[i:i + seg]):]
    return y * (t / d) ** 2
def sub_hit(d=2.2): t = tt(d); f = 38 + 70 * np.exp(-t * 6); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
def K(t, g=.9):
    place(drm, kick(), t, g); i = int(t * SR); tb = tt(B)
    if 0 <= i < N: kenv[i:i + len(tb)] = np.maximum(kenv[i:i + len(tb)], np.exp(-tb * 8)[:N - i])
# ---------- sections ----------
def groove(t0, t1, chords, style):
    for bi, b in enumerate(np.arange(t0, t1 - .01, BAR)):
        ch = chord(chords[bi % len(chords)])
        place(mus, pad(ch[1:], BAR + .3, 2000 if style == 'halftime' else 1300), b, .32)
        for s in range(4):
            tb = b + s * B
            if tb >= t1 - .02: continue
            if style == 'halftime':
                if s == 0: K(tb, .8)
                if s == 2: place(drm, clap(), tb, .32)
            elif style == 'minimal':
                K(tb, .6 if s % 2 == 0 else .0)
            else:
                K(tb, .85)
                if s in (1, 3): place(drm, clap(), tb, .38)
            nh = 2 if style in ('halftime', 'minimal') else 4
            for h in range(nh):
                th = tb + h * B / nh
                if th < t1 - .02: place(drm, hat(h == 2 and style == 'arp'), th, (.06 if h % 2 == 0 else .09), -.3 + .6 * (h % 2))
            if style == 'pluck':
                place(mus, bass(ch[0] - 12 + 12 * (s == 3), B * .9), tb + B / 2, .5)
                place(mus, pluck(ch[(s + 1) % 4 + 1] + 12, .45, 3800), tb + B / 2, .26, .35 * np.sin(s + bi))
            if style == 'arp':
                for a in range(4):
                    ta = tb + a * B / 4
                    if ta < t1 - .02: place(mus, pluck(ch[[1, 2, 3, 4][(a + s) % 4]] + 12, .22, 2600 + 900 * np.sin(a + s)), ta, .2, .5 * np.sin(a * 1.7 + s))
                place(mus, bass(ch[0] - 12, B * .45), tb, .5); place(mus, bass(ch[0] - 12, B * .4), tb + B / 2, .4)
            if style == 'halftime':
                place(mus, marimba(ch[[2, 3, 4, 3][s]] + 12, .7), tb + B / 2, .22, .3 * np.sin(s))
                if s == 0: place(mus, bell(ch[4] + 24, 1.8), tb, .12, -.2)
                if s in (0, 2): place(mus, bass(ch[0] - 12, B * 1.8), tb, .45)
            if style == 'minimal':
                place(mus, pluck(ch[(s % 4) + 1] + 12, .5, 2600), tb + B / 2, .16, .4 * np.sin(s + bi))
h = cfg.get('hook')
if h:
    ch = chord(h.get('chord', 'F')); e = h['end']; place(mus, pad(ch[1:], e + .2, 700), 0, .5)
    n = max(2, int(e / (B / 4 * 1.2)))
    for k in range(n): place(mus, pluck(ch[1 + k % 4] + 12, .3, 2000 + k * 300), .05 + k * B / 4 * 1.2, .22 + k * .03, -.4 + .1 * k)
    place(mus, riser(max(.3, e - .05), 400, 5000), .05, .12)
for s in cfg.get('sections', []): groove(s['from'], s['to'], s['chords'], s.get('style', 'pluck'))
for t in cfg.get('hits', []): K(t, 1.0); place(mus, sub_hit(1.4), t, .4)
for end, d in cfg.get('risers', []): place(mus, riser(d, 300, 6000), end - d, .1)
for p in cfg.get('pauses', []):
    ch = chord(p.get('chord', 'F')); place(mus, pad(ch[1:] + [ch[3] + 12], p.get('dur', 2.0), 2600), p['t'], .45)
    for k, m in enumerate(p.get('bells', [77, 81, 84, 89])): place(mus, bell(m, 1.6), p['t'] + .12 + k * .07, .16, -.3 + .2 * k)
bd = cfg.get('breakdown')
if bd:
    ch = chord(bd.get('chord', 'Gm')); place(mus, pad(ch[1:], bd['to'] - bd['from'] + .2, 900), bd['from'], .4)
    for k in range(6): place(mus, pluck(ch[2] + 12 + [0, 2, 5, 7, 9, 12][k], .35, 2400), bd['from'] + .15 + k * (bd['to'] - bd['from'] - .3) / 6, .16, -.5 + .2 * k)
fi = cfg.get('finale')
if fi:
    ch = chord(fi.get('chord', 'F')); T = fi['t']; K(T, 1.0); place(mus, sub_hit(2.6), T, .55)
    place(mus, pad(ch[1:] + [ch[2] + 12, ch[3] + 12], DUR - T, 3200), T, .55)
    for k, m in enumerate([ch[3] + 12, ch[1] + 24, ch[2] + 24, ch[3] + 24]): place(mus, bell(m, 2.2), T + .02 + k * .09, .13, -.3 + .2 * k)
    for b in np.arange(T + B, DUR - 1.2, B): place(drm, shaker(), b, .05)
pump = 1 - .3 * kenv
ir = rng.standard_normal((int(2.2 * SR), 2)) * np.exp(-np.arange(int(2.2 * SR)) / SR * 2.6)[:, None]; ir = lp(ir, 6000)
wet = np.stack([signal.fftconvolve(mus[:, c], ir[:, c])[:N] for c in range(2)], 1)
mix = (mus * .85 + wet * .045) * pump[:, None] + lp(drm, 14000) * .9
mix *= np.clip((N - np.arange(N)) / (1.6 * SR), 0, 1)[:, None] ** 1.5
mix /= np.abs(mix).max() + 1e-9; mix *= .89
sf.write(OUT, mix, SR); print('score ->', OUT)
