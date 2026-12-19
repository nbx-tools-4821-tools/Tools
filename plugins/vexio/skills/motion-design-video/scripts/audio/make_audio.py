#!/usr/bin/env python3
"""Cue-sheet driven sound design + music.

    python3 make_audio.py cues.json out.wav

cues.json:
{
  "duration": 14.8,
  "music": {"bpm": 120, "start": 1.08, "end_hit": 12.45, "chords": ["D","Bm","G","A"], "bars_per_chord": 1,
            "full_from": 4.08, "quiet": [[11.2, 12.4]], "intro_chord": "G", "outro_chord": "D", "level_db": -8},
  "sfx": [ {"t": 0.44, "type": "click", "gain": 0.5, "pan": -0.4},
           {"t": 0.48, "type": "stretch", "dur": 0.62, "f0": 300, "f1": 900, "gain": 0.16}, ... ]
}
Every SFX "type" is listed in TYPES below (with its parameters). Times are seconds on the video timeline;
put each sound exactly on the frame where the thing happens (a landing spring's first contact is ~0.09s after its start).
Prints a 0.25s-window level table (m = music, s = sfx, dB RMS) so you can check the SFX stays on top.
"""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_lib as L

cfg = json.load(open(sys.argv[1])); OUT = sys.argv[2] if len(sys.argv) > 2 else 'mix.wav'
L.init(cfg['duration'], cfg.get('seed', 71)); SR, N = L.SR, L.N
music = np.zeros((N, 2)); drums = np.zeros((N, 2)); sfx = np.zeros((N, 2))
M = lambda x, t, g=1.0, pan=0.0: L.place(music, x, t, g, pan)
D = lambda x, t, g=1.0, pan=0.0: L.place(drums, x, t, g, pan)
S = lambda x, t, g=1.0, pan=0.0: L.place(sfx, x, t, g, pan)
tt, note = L.tt, L.note

# ---------------- SFX vocabulary ----------------
def cut(x, d): return x[:int(d * SR)]
def combo(*parts):
    n = max(len(p) + int(o * SR) for p, o in parts); y = np.zeros(n)
    for p, o in parts:
        i = int(o * SR); y[i:i + len(p)] += p
    return y
TYPES = {
    # interaction
    'click':    lambda e: cut(L.mclick(), .08),                                   # mouse click / tap
    'press':    lambda e: cut(L.mclick(), .06),                                   # mouse down at drag start / release
    'select':   lambda e: combo((cut(L.mclick(), .08), 0), (L.ping(e.get('f', 1760), .6, .7) * .18, .03)),
    'type':     lambda e: L.keyclick(e.get('f', 2400)),                           # a word/letter appearing
    'tick':     lambda e: L.tk(e.get('f', 3000)),
    'ticks':    lambda e: L.ticks(e.get('dur', .5), e.get('n', 12), e.get('f', 2400), e.get('accel', 1.0), .5),  # counters
    'slider':   lambda e: L.detent(e.get('dur', .4), e.get('n', 16), e.get('f', 1900)),                      # slider / dial detents
    'stretch':  lambda e: L.stretch(e.get('dur', .6), e.get('f0', 300), e.get('f1', 900)),                   # dragging / resizing
    'toggle':   lambda e: L.tclick(e.get('f', 2349)),
    # placement
    'drop':     lambda e: combo((L.wood(e.get('f', 1300)), 0), (L.tk(e.get('f', 1300) * 2) * .6, 0)),    # a block landing in a layout
    'snap':     lambda e: combo((L.thock(), 0), (L.clack(e.get('f', 1100)) * .7, 0)),                        # something locking into place
    'pop':      lambda e: L.bubble(),
    'slide':    lambda e: L.slide(e.get('dur', .22), e.get('f0', 900), e.get('f1', 400)),                     # panel / card sliding in
    'plip':     lambda e: L.plip(e.get('f', 1500)),
    'thud':     lambda e: L.thud_soft(),
    'clank':    lambda e: L.clank(e.get('f', 3000)),                                                         # device / metal object forms
    'wood':     lambda e: L.wood(e.get('f', 1300)), 'clack': lambda e: L.clack(e.get('f', 1100)), 'thock': lambda e: L.thock(),
    # morphs + motion
    'morph_up':   lambda e: L.bloop(e.get('f0', 160), e.get('f1', 800), e.get('dur', .28)),                   # shape grows / fills
    'morph_down': lambda e: L.bloop(e.get('f0', 700), e.get('f1', 200), e.get('dur', .2), up=False),          # shape shrinks / closes
    'fill':     lambda e: L.bloop(160, 900, .32),
    'whoosh':   lambda e: L.whoosh(e.get('dur', .5), e.get('f0', 400), e.get('f1', 3200), e.get('peak', .55)),  # camera moves
    'passby':   lambda e: L.passby(e.get('dur', .4), e.get('pan0', -.5), e.get('pan1', .5), e.get('f', 2000)),   # object flies past (stereo)
    'swipe':    lambda e: combo((L.passby(.4, .1, -.1, 2200)[:, 0], 0), (L.fwip(.2, 900, 3800) * .5, .03)),
    'fwip':     lambda e: L.fwip(e.get('dur', .16), e.get('f0', 600), e.get('f1', 4000)),                    # card flip
    'zip':      lambda e: L.zip_(e.get('dur', .24), e.get('f0', 800), e.get('f1', 3200)),
    'reverse':  lambda e: L.reverse_swell(e.get('dur', .4)),
    'riser':    lambda e: L.riser(e.get('dur', .8), e.get('f0', 300), e.get('f1', 2600)),
    # tonal / payoff
    'chime':    lambda e: L.ping(e.get('f', 1760), e.get('dur', 1.0), e.get('bright', 1.0)),
    'success':  lambda e: combo((L.ping(1760, 1.0), 0), (L.ping(2637, 1.0) * .85, .08), (L.shimmer(.6, 2349.3) * .35, .04)),
    'shimmer':  lambda e: L.shimmer(e.get('dur', .8), e.get('f', 2349.3)),
    'boom':     lambda e: L.sub_boom(e.get('dur', 1.8)),
    'laser':    lambda e: L.laser(e.get('dur', .3)),
}

for e in cfg.get('sfx', []):
    y = TYPES[e['type']](e)
    S(y, e['t'], e.get('gain', .3), e.get('pan', 0.0))

# ---------------- music (minimal: pad + offbeat keys + soft 4/4) ----------------
mc = cfg.get('music')
NOTES = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def voicing(name):
    m = re.match(r'([A-G][#b]?)(m(?!aj))?', name); r = NOTES[m.group(1)]; minor = bool(m.group(2))
    root = 43 + ((r - 7) % 12)                          # root between G2 and F#3
    return [root, root + 7, root + 12, root + 14, root + (15 if minor else 16), root + 19]
if mc:
    B = 60 / mc.get('bpm', 120); G0 = mc.get('start', 1.0); END = cfg['duration']; HIT = mc.get('end_hit', END - 2.3)
    bars = mc.get('bars_per_chord', 1); seq = [voicing(c) for c in mc.get('chords', ['D', 'Bm', 'G', 'A'])]
    intro, outro = voicing(mc.get('intro_chord', mc.get('chords', ['G'])[2 % len(mc.get('chords', ['G']))])), voicing(mc.get('outro_chord', mc.get('chords', ['D'])[0]))
    quiet = mc.get('quiet', []); full_from = mc.get('full_from', G0 + 8 * B)
    def chord_at(g):
        if g < G0: return intro
        if g >= HIT: return outro
        return seq[int((g - G0) / (4 * B * bars)) % len(seq)]
    def pad(ch, d, cutf):
        tp = tt(d); y = np.zeros((len(tp), 2))
        for m in ch:
            for det, pan in ((-.06, -.6), (.07, .6)):
                w = sum(np.sin(2 * np.pi * note(m + det) * kk * tp + kk) / kk ** 1.5 for kk in range(1, 6))
                y[:, 0] += w * np.cos((pan + 1) * np.pi / 4); y[:, 1] += w * np.sin((pan + 1) * np.pi / 4)
        env = np.clip(tp / .3, 0, 1) * np.clip((d - tp) / .4, 0, 1)
        return L.lp(y, cutf) * env[:, None] / len(ch)
    M(pad(intro, G0 + .3, 900), 0, .3)
    g = G0
    while g < HIT: M(pad(chord_at(g + .01), 4 * B * bars + .3, 1800), g, .2); g += 4 * B * bars
    M(pad(outro + [outro[2] + 12, outro[4] + 12], END - HIT, 2400), HIT, .3)
    isq = lambda g: any(a < g < b for a, b in quiet)
    keys = np.zeros((N, 2)); g = G0 + B / 2; k = 0
    while g < HIT - .05:
        if not isq(g):
            ch = chord_at(g); f = note(ch[[2, 4, 3, 5][k % 4]] + 12); t_ = tt(.5)
            y = (np.sin(2 * np.pi * f * t_) + .25 * np.sin(4 * np.pi * f * t_) * np.exp(-t_ * 8) + .1 * np.sin(14 * np.pi * f * t_) * np.exp(-t_ * 40)) * np.exp(-t_ * 6) * (1 - np.exp(-t_ * 800))
            L.place(keys, y, g, .07, .4 * np.sin(k * 1.3))
        g += B; k += 1
    kenv = np.zeros(N); bass = np.zeros((N, 2))
    def K(g, gain=.8):
        D(L.kick(), g, gain); i = int(g * SR); tb = tt(B); kenv[i:i + len(tb)] = np.maximum(kenv[i:i + len(tb)], np.exp(-tb * 9)[:N - i])
    i = 0; g = G0
    while g < HIT - .05:
        if not isq(g):
            full = g >= full_from; K(g, .75 if full else .6)
            if full and i % 4 in (1, 3): D(L.snap(), g, .26, .1)
            for s4 in range(4): D(L.hat(), g + s4 * B / 4, (.035 if s4 % 2 == 0 else .05) * (1 if full else .6), -.3 + .6 * (s4 % 2))
            if full:
                ch = chord_at(g + .01); tb = tt(B * .85); f = note(ch[0] - 12)
                L.place(bass, (np.sin(2 * np.pi * f * tb) + .2 * np.sin(4 * np.pi * f * tb)) * np.exp(-tb * 4) * (1 - np.exp(-tb * 300)), g + B / 2, .32)
        g += B; i += 1
    K(HIT, .8); M(L.sub_boom(2.0)[:, None] * np.ones((1, 2)) * .45, HIT, .5); M(L.riser(.9, 300, 2600), HIT - .9, .09)
    pump = 1 - .35 * kenv
    music = (music + keys + bass) * pump[:, None]
    music = music * .82 + L.conv_st(music, L.reverb_ir(2.2, 2.8, 6000, 3)) * .32 + L.lp(drums, 13000)
    music *= np.clip((N - np.arange(N)) / (1.4 * SR), 0, 1)[:, None] ** 1.4

# ---------------- mix ----------------
sfx = L.lp(sfx, 16000); sfx = sfx * .9 + L.conv_st(sfx, L.reverb_ir(1.0, 4.6, 8000, 9)) * .18
env = np.abs(sfx).max(1); a = np.exp(-1 / (.06 * SR)); env = L.signal.lfilter([1 - a], [1, -a], env)
thr = 10 ** (-14 / 20); gg = np.minimum(np.where(env < thr, (np.maximum(env, 1e-4) / thr) ** -0.3, 1.0), 2.2)   # upward compression: quiet clicks stay audible
sfx = sfx * gg[:, None]
mdb = (mc or {}).get('level_db', -8); sdb = cfg.get('sfx_db', 1)
mm, ss = music * L.db(mdb), sfx * L.db(sdb)
mixd = np.tanh((mm + ss) * 1.1) / 1.1
mixd[:int(.01 * SR)] *= np.linspace(0, 1, int(.01 * SR))[:, None]
mixd /= np.abs(mixd).max() + 1e-9; mixd *= L.db(-1)
sf.write(OUT, mixd, SR)
w = int(.05 * SR); pk = lambda x: [20 * np.log10(np.sqrt((x[i:i + w] ** 2).mean()) + 1e-9) for i in range(0, N - w, w)]
a1, b1 = pk(mm), pk(ss); line = ""
for k in range(0, len(a1), 5):
    seg = slice(k, k + 5); line += f"{k * .05:5.2f} m{max(a1[seg]):6.1f} s{max(b1[seg]):6.1f} | "
    if (k // 5) % 4 == 3: print(line); line = ""
print(line); print('wrote', OUT)
