"""Mix the score (score.py) with the SFX bed (make_audio.py with no "music" key).
usage: python3 mix.py music.wav sfx.wav mix.wav [music_gain=0.42] [sfx_gain=0.9]
Prints RMS per second (music / sfx): during action SFX should sit within ~6 dB of the music or above it."""
import sys, numpy as np, soundfile as sf
m, sr = sf.read(sys.argv[1]); s, _ = sf.read(sys.argv[2])
gm = float(sys.argv[4]) if len(sys.argv) > 4 else .42; gs = float(sys.argv[5]) if len(sys.argv) > 5 else .9
n = min(len(m), len(s)); mix = m[:n] * gm + s[:n] * gs
mix = np.tanh(mix * 1.15) / 1.15; mix /= np.abs(mix).max() + 1e-9; mix *= 10 ** (-1 / 20)
sf.write(sys.argv[3], mix, sr)
w = sr; r = lambda x, i: 20 * np.log10(np.sqrt((x[i:i + w] ** 2).mean()) + 1e-9)
print(' '.join(f"{i // sr}:{r(m[:n] * gm, i):.0f}/{r(s[:n] * gs, i):.0f}" for i in range(0, n - w, w)))
print('mix ->', sys.argv[3])
