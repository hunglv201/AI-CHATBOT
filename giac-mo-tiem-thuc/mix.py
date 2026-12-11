"""Score, foley and voice → out/mix.wav (48 kHz stereo). Reads events.json (exported from the page) so every sound sits on its frame."""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ.get('LIB', '/home/user/lemomo-ai/lemo-opuscar')
sys.path.insert(0, LIB + '/core/audio')
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add, compress, limit
import pluck as PL

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(HERE + '/events.json'))
DUR = ev['dur']; E = ev['ev']
N = int(DUR * SR) + SR
voice = np.zeros((N, 2)); music = np.zeros((N, 2)); fx = np.zeros((N, 2))
rng = np.random.default_rng(5)

# ── scale: D major pentatonic (D E F# A B), the "hò" colour
SEMI = [0, 2, 4, 7, 9]
def note(k, base=62): return base + SEMI[k % 5] + 12 * (k // 5)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

# ── voice
LN = [(0.8, 'l1'), (5.5, 'l2'), (17.5, 'l3'), (26.5, 'l4'), (36.2, 'l5'), (41.6, 'l6')]
vmask = np.zeros(N)
for t0, k in LN:
    x, sr = sf.read(f'{HERE}/voice/{k}.wav'); x = x.astype(np.float32)
    x = resample_poly(x, SR, sr) if sr != SR else x
    x = x - np.mean(x); x = compress(x / max(1e-6, np.abs(x).max()), thr=.22, ratio=3.0)
    s = int(t0 * SR); voice[s:s + len(x), 0] += x; voice[s:s + len(x), 1] += x
    vmask[s:s + len(x)] = np.maximum(vmask[s:s + len(x)], np.abs(x))
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2))
voice *= 0.19 / rms(voice[:, 0])

# ── instruments
def kalimba(m, d=1.4, v=1.0):
    f = hz(m); tt = t_(d)
    y = sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / tau) for r, a, tau in [(1, 1, .5), (2.76, .25, .12), (5.4, .1, .05)])
    return norm(y) * v * np.minimum(1, tt / .002)
def marimba(m, v=1.0):
    f = hz(m); d = .5; tt = t_(d)
    y = np.sin(2 * np.pi * f * tt) * np.exp(-tt / .18) + .35 * np.sin(2 * np.pi * f * 4 * tt) * np.exp(-tt / .04) + .2 * hp(noise(d), 3000) * np.exp(-tt / .004)
    return norm(y) * v
def glock(m, v=1.0):
    f = hz(m); d = 1.6; tt = t_(d)
    y = sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / tau) for r, a, tau in [(1, 1, .7), (2.0, .4, .35), (3.0, .2, .2), (4.2, .12, .1)])
    return norm(y) * v * np.minimum(1, tt / .002)
def drum(v=1.0, f=95):
    d = 1.0; tt = t_(d); fr = f * (1 + 1.2 * np.exp(-tt / .03))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    y = np.sin(ph) * np.exp(-tt / .22) + .5 * bp(noise(d), 300, 1500) * np.exp(-tt / .06) + .25 * lp(noise(d), 500) * np.exp(-tt / .4)
    return norm(y) * v
def tap(v=1.0):
    d = .12; tt = t_(d); y = bp(noise(d), 500, 2500) * np.exp(-tt / .015) + .5 * np.sin(2 * np.pi * 170 * tt) * np.exp(-tt / .03)
    return norm(y) * v
def cloth(v=1.0):
    d = .45; tt = t_(d); y = bp(noise(d), 600, 3500) * np.sin(np.pi * np.minimum(1, tt / d)) ** 2
    return norm(y) * v * .6
def popblip(i, v=1.0):
    d = .22; tt = t_(d); f = hz(note(i % 10, 74)); y = np.sin(2 * np.pi * (f * (1 + .6 * np.exp(-tt / .05))) * tt) * np.exp(-tt / .08)
    return norm(y) * v * .5
def sweep(dur, v=1.0):
    d = dur; tt = t_(d); y = noise(d); fc = np.linspace(500, 4000, len(tt))
    out = np.zeros_like(y); y1 = bp(y, 600, 2400); out = y1 * np.sin(np.pi * tt / d) ** 1.5
    return norm(out) * v * .5
def bellsnd(i, v=1.0):
    d = 4.0; tt = t_(d); f = hz(note(i * 5 + 2, 62))
    y = sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / tau) for r, a, tau in [(1, 1, 2.0), (2.01, .5, 1.2), (3.02, .25, .8), (4.2, .12, .4)])
    return norm(y) * v * np.minimum(1, tt / .004)

# ── foley from events
for e in E:
    t0, ty = e['t'], e['type']
    pan = np.clip((e.get('i', 0) % 9 - 4) / 6, -.6, .6)
    if ty == 'pop': add(fx, popblip(e.get('i', 0)), t0, .20, pan)
    elif ty == 'clasp': add(fx, tap(.8), t0, .30, pan); add(fx, kalimba(note(e.get('pitch', e.get('i', 0)), 74), 1.4), t0, .22, pan)
    elif ty == 'ping': add(fx, glock(note(e.get('i', 0) + 5, 74)), t0, .20, pan)
    elif ty == 'sweep': add(fx, sweep(e.get('d', 1.5)), t0, .18, 0)
    elif ty == 'drop': add(fx, drum(.7, 70), t0, .28, 0)
    elif ty == 'whoosh': add(fx, sfx.whoosh(.35), t0, .26, 0)
    elif ty == 'tap': add(fx, tap(), t0, .30, 0)
    elif ty == 'marimba': add(fx, marimba(note(e.get('i', 0) % 10 + 3, 62)), t0, .24, np.clip((e['i'] % 6 - 2.5) / 4, -.5, .5))
    elif ty == 'drum': add(fx, drum(e.get('v', 1.0)), t0, .55, 0)
    elif ty == 'thud': add(fx, sfx.thump(1.0, 55), t0, .55, 0); add(fx, cloth(1.0), t0 - .05, .3, 0)
    elif ty == 'cloth': add(fx, cloth(), t0, .30, 0)
    elif ty == 'bell': add(fx, bellsnd(e.get('i', 0)), t0, .30, 0)
    elif ty == 'tick': add(fx, tap(.5), t0, .22, .1)
    elif ty == 'step': add(fx, sfx.step(.8), t0, .30, 0)
    elif ty == 'click': add(fx, sfx.click(1.0, .9), t0, .40, .2); add(fx, kalimba(note(e.get('i', 0) % 5 + 12, 62), .5), t0, .06, .2)

# ── score: 84 bpm, plucked strings (pipa melody, guqin bass), silences at 33.4–34.4 and 41.0–42.3
BEAT = 60 / 66
SIL = [(25.6, 26.5), (45.0, 47.5)]
def silent(t): return any(a <= t <= b for a, b in SIL)
def dens(t):
    if t < 5.5: return 0.3
    if t < 17.5: return 0.35
    if t < 26.5: return 0.45
    if t < 36.2: return 0.25
    if t < 41.6: return 0.4
    return 0.25
k = 7; n = 0
while n * BEAT < 47.7:
    t = n * BEAT
    if not silent(t) and t < 42.1:
        if n % 4 == 0:
            m = [50, 57, 50, 55][(n // 4) % 4]   # D3 A3 D3 G3 (all in key)
            add(music, PL.pluck('guqin', m, 2.6, vel=.55), t, .5, -.2)
        if rng.random() < dens(t):
            k = int(np.clip(k + rng.choice([-2, -1, 1, 2, 3]), 3, 13)); add(music, PL.pluck('pipa', note(k, 62), 1.6, vel=.5 + .2 * rng.random()), t, .40, .25)
            if dens(t) > .8 and rng.random() < .5: add(music, PL.pluck('pipa', note(k + 1, 62), 1.2, vel=.45), t + BEAT / 2, .30, .3)
    n += 1
# closing chord (soft), then silence
for j, m_ in enumerate([50, 57, 62, 66]): add(music, PL.pluck('pipa' if j else 'guqin', m_, 3.2, vel=.4), 42.6 + j * .1, .3, (j - 1.5) * .12)
# silences: fade the score right out and in again
g = np.ones(N)
for a, b in SIL:
    ia, ib = int(a * SR), int(b * SR); g[ia:ib] = 0; fi = int(.25 * SR); g[ia - fi:ia] = np.linspace(1, 0, fi)
music *= g[:, None]
# sidechain: music gives way under the voice
from scipy.ndimage import uniform_filter1d
duck = 1 - .55 * np.clip(uniform_filter1d(vmask, int(.18 * SR)) * 4, 0, 1)
music *= duck[:, None]
music *= .16 / max(1e-6, rms(music[:, 0] + 1e-9)) if rms(music[:, 0]) > 0 else 1
fx_r = rms(fx[:, 0]); fx *= (.12 / fx_r) if fx_r > 0 else 1
# gentle wind bed (not during the two silences)
wind = lp(noise(N / SR), 700)[:N]; wind *= (0.5 + .5 * np.sin(np.linspace(0, 9 * np.pi, N))) ** 2 * .012
wind *= g
mix = voice + music + fx + np.stack([wind, wind], 1)
for c in range(2): mix[:, c] = limit(mix[:, c], .89)
os.makedirs(HERE + '/out', exist_ok=True)
sf.write(HERE + '/out/mix.wav', mix[:int(DUR * SR)].astype(np.float32), SR)
print('mix ok', mix.shape, 'peak', float(np.abs(mix).max()))
