"""Synthesized sound-design palette (numpy/scipy). Every sound is generated, so nothing sounds like stock "AI" SFX.
Import with: from sfx_lib import *  (after setting DUR via init(dur))."""
import numpy as np
from scipy import signal
SR = 48000
DUR = 15.0
N = int(SR * DUR)
rng = np.random.default_rng(71)
def init(dur, seed=71):
    global DUR, N, rng
    DUR = dur; N = int(SR * dur); rng = np.random.default_rng(seed)
def tt(d): return np.arange(int(d * SR)) / SR
def db(x): return 10 ** (x / 20)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, b], 'band', fs=SR, output='sos'), x, axis=0)

def place(buf, x, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        x = np.stack([x * l * 1.414, x * r * 1.414], 1)
    j = min(N, i + len(x))
    if j > i: buf[i:j] += x[: j - i] * gain

def reverb_ir(dur=2.0, decay=3.0, bright=6000, seed=1):
    r = np.random.default_rng(seed); t = tt(dur)
    ir = r.standard_normal((len(t), 2)) * np.exp(-decay * t)[:, None]
    ir = lp(ir, bright); n0 = int(0.012 * SR); ir[:n0] *= np.linspace(0, 1, n0)[:, None]
    return ir / np.sqrt((ir ** 2).sum(0))

def conv_st(x, ir): return np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)

def svf_sweep(x, f_curve, q=1.2, mode='bp'):
    low = band = 0.0; out = np.zeros_like(x)
    fc = 2 * np.sin(np.pi * np.clip(f_curve, 20, SR / 6) / SR); damp = 1 / q
    for n in range(len(x)):
        f = fc[n]; low += f * band; high = x[n] - low - damp * band; band += f * high
        out[n] = band if mode == 'bp' else low
    return out

# ---------- generators ----------
def whoosh(d=0.7, f0=300, f1=3500, peak=0.55, q=0.9, curve=1.0):
    t = tt(d); u = t / d; n = rng.standard_normal(len(t))
    f = f0 * (f1 / f0) ** (u ** curve)
    y = svf_sweep(n, f, q) * 0.5 + svf_sweep(n, f * 0.5, 0.7, 'lp') * 0.25
    env = np.where(u < peak, (u / peak) ** 2.2, ((1 - u) / (1 - peak)) ** 1.6)
    y = lp(y * env, 8500, 4)
    y /= np.abs(y).max() + 1e-9
    return np.stack([y * (1 - 0.3 * u), y * (0.7 + 0.3 * u)], 1)

def pop(f0=700, f1=260, d=0.16, click=0.25):
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t * 38)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22) * (1 - np.exp(-t * 900))
    c = bp(rng.standard_normal(len(t)) * np.exp(-t * 600) * click, 1500, 7000)
    return y + c

def tick(f=3200, d=0.05):
    t = tt(d)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 140) * 0.6 + bp(rng.standard_normal(len(t)) * np.exp(-t * 700), 2500, 9000) * 0.8

def bell(f=1318.5, d=1.6, b=1.0):
    t = tt(d)
    parts = [(1, 1, 1.6), (2.0, .35 * b, 2.6), (2.76, .25 * b, 3.4), (5.4, .12 * b, 6), (8.93, .05 * b, 9)]
    return sum(a * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, a, k in parts) * (1 - np.exp(-t * 400))

def clink(f=2400, d=0.45):
    t = tt(d)
    parts = [(1, 1, 9), (2.32, .7, 14), (4.25, .45, 22), (6.63, .25, 30), (9.1, .12, 45)]
    y = sum(a * np.sin(2 * np.pi * f * m * t + m * 1.3) * np.exp(-t * k) for m, a, k in parts)
    y += bp(rng.standard_normal(len(t)) * np.exp(-t * 900), 3000, 12000) * .5
    return y * (1 - np.exp(-t * 2000))

def marimba(f, d=0.5):
    t = tt(d)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30) + .12 * np.sin(2 * np.pi * f * 9.9 * t) * np.exp(-t * 60)
    return y * (1 - np.exp(-t * 600))

def thump(f0=110, f1=42, d=0.9, noise=0.3):
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t * 18)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5.5) * (1 - np.exp(-t * 300))
    return y + lp(rng.standard_normal(len(t)), 900) * np.exp(-t * 25) * noise

def riser(d=0.6, f0=400, f1=2400):
    t = tt(d); u = t / d
    y = svf_sweep(rng.standard_normal(len(t)), f0 * (f1 / f0) ** (u ** 1.5), 2.0) * u ** 2.5
    y = y / (np.abs(y).max() + 1e-9) + np.sin(2 * np.pi * np.cumsum(220 * (4 ** (u ** 2))) / SR) * u ** 3 * 0.15
    y[-int(.02 * SR):] *= np.linspace(1, 0, int(.02 * SR)); return y

def sparkle(times, base=1760):
    out = np.zeros(int(SR * 1.4)); notes = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2]
    for k, dt in enumerate(times):
        b = bell(base * notes[k % 6], .9, .6) * (.9 ** k); i = int(dt * SR); out[i:i + len(b)] += b[:len(out) - i]
    return out

def swell(d=1.0, f0=220, f1=440):
    t = tt(d); u = t / d; f = f0 * (f1 / f0) ** (1 - (1 - u) ** 3)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + .5 * np.sin(2 * ph) + .25 * np.sin(3 * ph + 1)) * np.sin(np.pi * u) ** 1.5

def scribble(d=0.26):
    t = tt(d); n = rng.standard_normal(len(t))
    am = 0.6 + 0.4 * np.sin(2 * np.pi * 38 * t + 3 * np.sin(2 * np.pi * 7 * t))
    y = bp(n, 1800, 6500) * am * np.sin(np.pi * t / d) ** 0.7
    return y / (np.abs(y).max() + 1e-9)

def nfc_beep():
    t = tt(.32)
    a = np.sin(2 * np.pi * 1318.5 * t) * (t < .1) + np.sin(2 * np.pi * 1975.5 * t) * (t >= .12)
    env = np.where(t < .1, np.exp(-(t) * 8), np.exp(-(t - .12) * 9)) * (1 - np.exp(-np.mod(t, .12) * 800))
    return a * env * .8

# drums
def kick():
    t = tt(.5); f = 45 + 85 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * (1 - np.exp(-t * 1500)) + bp(rng.standard_normal(len(t)), 2000, 6000) * np.exp(-t * 400) * .15
def snap():
    t = tt(.3); n = rng.standard_normal(len(t)); env = np.zeros(len(t))
    for o in (0, .011, .022): env += np.exp(-np.clip(t - o, 0, None) * 160) * (t >= o)
    env += np.exp(-t * 22) * .35
    return bp(n * env, 900, 4500) * .8
def hat(open_=False):
    t = tt(.25 if open_ else .06)
    return hp(rng.standard_normal(len(t)), 7500) * np.exp(-t * (14 if open_ else 70))

def note(m): return 440 * 2 ** ((m - 69) / 12)
# ---------- new SFX palette ----------
def clack(f=900):
    t = tt(.12); y = np.zeros(len(t))
    for o, a in ((0, 1.0), (.007, .6)):
        i = int(o * SR); m_ = len(t) - i; n = bp(rng.standard_normal(m_), 1500, 6500) * np.exp(-np.arange(m_) / SR * 260) * a; y[i:] += n
    y += np.sin(2 * np.pi * f * t) * np.exp(-t * 90) * .5 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 45) * .6
    return y
def thock():
    t = tt(.14); return bp(rng.standard_normal(len(t)), 250, 1300) * np.exp(-t * 70) * 1.2 + np.sin(2 * np.pi * 150 * t) * np.exp(-t * 40) * .8
def tk(f=3200):
    t = tt(.05); return hp(rng.standard_normal(len(t)), 4000) * np.exp(-t * 900) * .7 + np.sin(2 * np.pi * f * t) * np.exp(-t * 200) * .5
def zip_(d=.18, f0=500, f1=4000):
    t = tt(d); u = t / d; f = f0 * (f1 / f0) ** u
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * .35 + svf_sweep(rng.standard_normal(len(t)), f * 1.2, 3.0) * .9
    env = np.sin(np.pi * u) ** 1.2; y = y * env; return y / (np.abs(y).max() + 1e-9)
def buzz():
    t = tt(.34); s = np.sign(np.sin(2 * np.pi * 172 * t)) * .5 + np.sin(2 * np.pi * 172 * t) * .5
    gate = ((t < .11) | ((t > .17) & (t < .28))).astype(float); return lp(s * gate, 1200) * .8
def glass(f=1760, d=.5):
    t = tt(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + .5 * np.sin(2 * np.pi * f * 2.9 * t) * np.exp(-t * 16) + .25 * np.sin(2 * np.pi * f * 5.1 * t) * np.exp(-t * 25)) * (1 - np.exp(-t * 3000))
def ratchet(d=.3, n=10, f=2600, accel=1.0):
    y = np.zeros(int(d * SR) + 3000)
    for k in range(n):
        tc = d * (k / n) ** accel; i = int(tc * SR); c = tk(f + k * 40); y[i:i + len(c)] += c[:len(y) - i]
    return y
def drip(f=700):
    t = tt(.16); fr = f * (1 + 1.2 * np.exp(-t * 60)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 28) * (1 - np.exp(-t * 2000))
def crack():
    t = tt(1.2); n = rng.standard_normal(len(t)); y = hp(n, 1200) * np.exp(-t * 18) * 1.0
    for k in range(14):
        i = int(rng.uniform(0, .35) * SR); b = hp(rng.standard_normal(600), 2000) * np.exp(-tt(600 / SR) * 120); y[i:i + 600] += b * rng.uniform(.3, 1)
    y += lp(n, 160, 4) * np.exp(-t * 2.2) * 4
    return y / (np.abs(y).max() + 1e-9)
def bubble():
    t = tt(.09); f = 250 * (5 ** (t / .09)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .09) ** .7
def mclick():
    y = np.zeros(int(.2 * SR))
    for o, f, a in ((0, 3200, 1.0), (.085, 2600, .7)):
        c = tk(f) * a; nb = bp(rng.standard_normal(len(c)), 1800, 5000) * np.exp(-np.arange(len(c)) / SR * 500) * .6 * a; c = c + nb; i = int(o * SR); y[i:i + len(c)] += c
    return y
def sub_boom(d=1.6):
    t = tt(d); f = 32 + 60 * np.exp(-t * 9); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.4) * (1 - np.exp(-t * 500))
def stab(midis, d=.22, cut=3000):
    t = tt(d); y = sum(sum(((-1) ** (k + 1)) * np.sin(2 * np.pi * note(m) * k * t) / k for k in range(1, 7)) for m in midis)
    return lp(y, cut) * np.exp(-t * 11) * (1 - np.exp(-t * 800)) / len(midis)
def wood(f=1100):
    t = tt(.08); return np.sin(2 * np.pi * f * t) * np.exp(-t * 60) + bp(rng.standard_normal(len(t)), 800, 3000) * np.exp(-t * 400) * .3
def reverse_swell(d=.6):
    y = conv_st(np.stack([rng.standard_normal(int(d * SR)) * np.exp(-tt(d) * 6)] * 2, 1), reverb_ir(1.0, 4, 6000, 2))[:, 0]
    y = y[::-1] * np.linspace(0, 1, len(y)) ** 2; return hp(y, 500) / (np.abs(y).max() + 1e-9)


def ping(f, d=.6, bright=1.0):
    """crystal ping: inharmonic modal partials of a small glass plate"""
    t = tt(d)
    parts = [(1, 1, 7), (2.756, .45 * bright, 13), (5.404, .22 * bright, 22), (8.933, .1 * bright, 34)]
    y = sum(a * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, a, k in parts)
    return y * (1 - np.exp(-t * 4000))

def tclick(f=2400):
    """toggle: plastic tick + tiny pitched ping"""
    t = tt(.16)
    c = bp(rng.standard_normal(len(t)), 2500, 9000) * np.exp(-t * 1400) * 1.1
    c += np.sin(2 * np.pi * 5200 * t) * np.exp(-t * 600) * .25
    return c + np.sin(2 * np.pi * f * t) * np.exp(-t * 35) * .45 * (1 - np.exp(-t * 3000))

def bloop(f0=180, f1=720, d=.24, up=True):
    """liquid morph: resonant sine glide with a soft formant"""
    t = tt(d); u = t / d
    k = u ** .6 if up else 1 - (1 - u) ** .6
    f = f0 * (f1 / f0) ** k
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + .35 * np.sin(2 * ph) * np.exp(-t * 12) + .12 * np.sin(3 * ph)
    env = np.sin(np.pi * np.clip(u * 1.15, 0, 1)) ** .8 * (1 - np.exp(-t * 900))
    return lp(y * env, 3500)

def plip(f=1250):
    """droplet: fast upward chirp"""
    t = tt(.1); fr = f * (1 + 1.6 * (1 - np.exp(-t * 70)))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 40) * (1 - np.exp(-t * 3000))

def whirr(d=1.3, f0=90, f1=40):
    """spinning metal slab: comb-filtered noise whose comb pitch glides (doppler-ish)"""
    t = tt(d); u = t / d; n = rng.standard_normal(len(t))
    f = f0 * (f1 / f0) ** u
    delay = (SR / f).astype(int)
    y = np.copy(n)
    for i in range(len(y)):
        j = i - delay[i]
        if j >= 0: y[i] += .9 * y[j]
    y = bp(y, 400, 6000)
    am = .6 + .4 * np.sin(2 * np.pi * np.cumsum(6 + 10 * (1 - u)) / SR)
    env = np.sin(np.pi * u) ** 1.3
    y = y * am * env; return y / (np.abs(y).max() + 1e-9)

def passby(d=.5, pan0=-1, pan1=1, f=1800):
    """air pass-by with doppler pitch and stereo travel"""
    t = tt(d); u = t / d
    fc = f * (1.6 - 1.0 * u)
    y = svf_sweep(rng.standard_normal(len(t)), fc, 2.2) * .9 + svf_sweep(rng.standard_normal(len(t)), fc * .4, .9, 'lp') * .3
    env = np.exp(-((u - .5) / .2) ** 2)
    y = y * env; y /= np.abs(y).max() + 1e-9
    pan = pan0 + (pan1 - pan0) * u
    return np.stack([y * np.cos((pan + 1) * np.pi / 4), y * np.sin((pan + 1) * np.pi / 4)], 1) * 1.41

def thud_soft():
    t = tt(.3); f = 55 + 70 * np.exp(-t * 45)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) * (1 - np.exp(-t * 600)) + bp(rng.standard_normal(len(t)), 300, 1500) * np.exp(-t * 90) * .3

def slide(d=.25, f0=900, f1=300):
    """glass card sliding on glass: filtered friction noise with falling band"""
    t = tt(d); u = t / d
    y = svf_sweep(rng.standard_normal(len(t)), f0 * (f1 / f0) ** u * 3, 3.5)
    env = (1 - np.exp(-t * 300)) * (1 - u) ** 1.5
    return y * env / (np.abs(y * env).max() + 1e-9)

def detent(d=.3, n=8, f=1900):
    """slider detents: soft wood-ish clicks getting slightly higher"""
    y = np.zeros(int(d * SR) + 4000)
    for k in range(n):
        i = int(d * (k / n) ** .8 * SR); tt_ = tt(.05)
        c = np.sin(2 * np.pi * (f + k * 70) * tt_) * np.exp(-tt_ * 160) * .6 + bp(rng.standard_normal(len(tt_)), 2000, 7000) * np.exp(-tt_ * 900) * .5
        y[i:i + len(c)] += c[:len(y) - i] * (.6 + .4 * k / n)
    return y

def shimmer(d=1.4, base=1175):
    """prism refraction: rainbow arpeggio of crystal pings, rising"""
    out = np.zeros(int(SR * (d + .8))); notes = [0, 2, 4, 7, 9, 12, 14, 16, 19]
    for k, s in enumerate(notes):
        b = ping(base * 2 ** (s / 12), .8, .7) * (1 - k / 14); i = int(k * d / len(notes) * .55 * SR); out[i:i + len(b)] += b[:len(out) - i]
    return out

def laser(d=.35):
    t = tt(d); u = t / d; f = 600 * 8 ** (u ** .5)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u) ** 2 * .6


def clank(f=3100):
    """titanium phone touching down: metallic modal tink + soft body"""
    t = tt(.5)
    parts = [(1, 1, 22), (1.47, .6, 30), (2.09, .4, 40), (2.83, .25, 55)]
    y = sum(a * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, a, k in parts) * .5
    y = y * (1 - np.exp(-t * 5000)); th = thud_soft(); y[:len(th)] += th * .9; return y
def fwip(d=.16, f0=500, f1=3500):
    """card flip: quick bright air flick"""
    t = tt(d); u = t / d
    y = svf_sweep(rng.standard_normal(len(t)), f0 * (f1 / f0) ** u, 2.5) * np.sin(np.pi * u) ** 1.5
    return y / (np.abs(y).max() + 1e-9)
def rumble(d, lo=60, hi=400):
    t = tt(d); y = bp(rng.standard_normal(len(t)), lo, hi) * 1.0
    return y / (np.abs(y).max() + 1e-9)
def wind(d):
    t = tt(d); n = rng.standard_normal(len(t)); f = 900 + 700 * np.sin(2 * np.pi * .9 * t) + 500 * np.sin(2 * np.pi * 2.3 * t)
    y = svf_sweep(n, f, 1.4); return y / (np.abs(y).max() + 1e-9)

def keyclick(f=2200):
    t = tt(.06); return bp(rng.standard_normal(len(t)), 1800, 7000) * np.exp(-t * 900) * .9 + np.sin(2 * np.pi * f * t) * np.exp(-t * 260) * .25
def stretch(d, f0, f1):
    """drag/stretch: soft rising/falling tone + breathy noise"""
    t = tt(d); u = t / d; f = f0 * (f1 / f0) ** u
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * .35 + svf_sweep(rng.standard_normal(len(t)), f * 2.2, 3.0) * .5
    env = np.clip(u / .15, 0, 1) * np.clip((1 - u) / .2, 0, 1)
    return y * env / (np.abs(y * env).max() + 1e-9)
def ticks(d, n, f, accel=1.0, g=1.0):
    y = np.zeros(int(d * SR) + 3000)
    for k in range(n):
        i = int(d * (k / n) ** accel * SR); c = keyclick(f + k * 25) * g; y[i:i + len(c)] += c[:len(y) - i]
    return y

