"""Cuts the single sounds out of longer recordings and lays them on one strip: python3 tools/audio/fx.py <downloads/bsb> [sheet.png]
Finds each footfall, drop or call by its onset, throws out the ones that touch a neighbour, keeps those nearest the middle of the lot, sets them to one level.
Writes public/audio/fx/strip.mp3 and src/ui/audio/strip.json. The strip opens with a tick, so the game can find where a decoder put the start."""
import json, subprocess, sys, os
import numpy as np
from concurrent.futures import ThreadPoolExecutor
SR = 44100; D = sys.argv[1]
# name: files, how many, seconds each, seconds kept before the peak's onset, cut below Hz, whole: the file is one call
G = {
 'step-grass': (['1253', '0854', '0855'], 9, .34, .03, 110, 0), 'step-dirt': (['0510', '3216', '0085'], 8, .32, .03, 90, 0), 'step-stone': (['0606'], 7, .34, .02, 80, 0), 'step-wood': (['1515', '1517', '0165'], 8, .34, .02, 60, 0),
 'leaves': (['0137', '2889'], 6, .55, .05, 150, 0), 'twig': (['1299', '1300', '1301'], 4, .3, .015, 200, 0), 'splash': (['1529', '1530', '1531', '1532', '1533', '1534'], 5, 1.1, .03, 70, 0), 'dig': (['1305'], 6, .75, .05, 70, 0),
 'coin': (['0193', '0194'], 6, .45, .01, 400, 0), 'drip': (['1384', '1385', '1386', '1387'], 7, .45, .01, 200, 0),
 'blackbird': (['3474', '3478', '3483', '3486', '3493', '3499'], 6, 4.2, .05, 900, 1), 'robin': (['1667', '1669', '1671', '1673'], 4, 3.2, .05, 1500, 1), 'blackcap': (['3467', '3469', '3470'], 3, 5, .05, 1200, 1),
 'owl': (['1763', '1764', '3459', '3460'], 4, 6, .1, 250, 1), 'toad': (['1053', '1054'], 5, .5, .03, 600, 0), 'ting': (['0292', '0294'], 2, 2, .01, 300, 1), 'flap': (['1787', '1788', '1790'], 3, 1.2, .02, 60, 1), 'cloth': (['0013', '1104'], 4, .4, .04, 150, 0), 'paper': (['0785'], 5, .45, .03, 200, 0), 'click': (['1435'], 7, .1, .006, 150, 0), 'cup': (['1190', '1189'], 5, .4, .01, 200, 0), 'jingle': (['0585'], 6, .7, .03, 700, 0), 'creak': (['0518'], 6, .6, .05, 90, 0), 'ice': (['2123', '2124', '2125', '2126', '2127', '2128'], 6, .6, .01, 300, 1), 'crack': (['2206', '2207', '2208'], 3, 1.1, .01, 300, 1), 'glass': (['1204'], 5, .45, .01, 90, 0), 'raven': (['3464', '3462', '3461', '3465'], 4, 2.2, .03, 250, 1), 'bleat': (['2345', '2348', '2350', '2346'], 4, .8, .03, 110, 1), 'rope': (['3417'], 7, .8, .04, 120, 0), 'step-snow': (['2890', '3363'], 8, .42, .03, 110, 0), 'spoon': (['0411'], 7, .22, .008, 400, 0),
}
# cut by hand: name: file, cut below Hz, pieces [from, to] joined by a quarter of a second of crossfade, seconds of fade in and out
H = { 'beans': ('0201', 150, [[1.02, 1.95]], .01, .35), 'post-bell': ('0479', 300, [[0, 3.2]], .001, 2.4), 'bell': ('0135', 60, [[9.985, 16.6]], .002, 3.5), 'kettle': ('1351', 500, [[20.2, 21.4], [40.6, 43.2]], .4, .8), 'mailbox': ('1528', 90, [[1.42, 2.28]], .02, .15), 'wave': ('1447', 60, [[32.2, 38.2]], .9, 1.6), 'match': ('1271', 150, [[4.17, 5.0]], .01, .4) }
# held sounds: file, cut below Hz, from, seconds. The end is folded over the beginning, so they go round without a seam
O = { 'grind': ('0834', 90, 3, 6), 'pump': ('3047', 60, 10, 5), 'steam': ('0805', 200, 40, 5), 'pour': ('1155', 120, 3.3, 2.8), 'whisk': ('0651', 150, 15.9, 1.9), 'oven': ('2856', 40, 20, 6), 'wheels': ('1285', 70, 5, 6), 'fizz': ('0665', 1500, 45, 3) }
def load(i, hp):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/{i}.ogg', '-af', f'highpass=f={hp}:p=2' + (',lowpass=f=5200' if i in ('1053', '1054') else ''), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).copy()
def env(x, w=220): n = len(x) // w; return np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)) + 1e-7
def fade(x, a, b): x = x.copy(); a = int(a * SR); b = min(int(b * SR), len(x) // 2); x[:a] *= np.linspace(0, 1, a) ** 2; x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2; return x
def level(x, peak=.7): # loudest 50 ms at -20 dB, peak capped
    e = env(x, 2205).max(); g = .1 / e; return x * min(g, peak / np.abs(x).max())
def cut(name):
    ids, n, length, pre, hp, whole = G[name]; got = []
    for i in ids:
        x = load(i, hp)
        if whole == 1:
            e = env(x); on = np.flatnonzero(e > e.max() * .06); a = max(0, on[0] * 220 - int(pre * SR)); b = min(len(x), on[-1] * 220 + int(.25 * SR), a + int(length * SR)); got.append((0, x[a:b], i)); continue
        e = env(x); floor = np.percentile(e, 15); q = np.sort(e)[-max(20, len(e) // 60)]; t = 0
        while t < len(e):
            if e[t] > max(q * .5, floor * 4):
                s = t
                while s > 0 and e[s - 1] > max(floor * 1.6, e[t] * .06) and t - s < 14: s -= 1
                a = s * 220 - int(pre * SR); b = a + int(length * SR); before = e[max(0, s - 24):s]
                if a > 0 and b < len(x) and len(before) and env(x[a:b]).argmax() * 220 < min(.13, length * .35) * SR: # it must answer the foot at once
                    seg = x[a:b]; se = env(seg); pk = se.max(); tail = se[-12:].mean() / pk; clean = before.mean() / pk
                    sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2; f = np.fft.rfftfreq(len(seg), 1 / SR); got.append((clean * 2 + tail * 1.5, seg, i, np.log((sp * f).sum() / sp.sum())))
                t = b // 220 + 4
            else: t += 1
    if not whole:
        mid = np.median([g[3] for g in got]); got.sort(key=lambda g: g[0] + abs(g[3] - mid) * .5)
    pick = got[:n]; return name, [fade(level(p[1]), .004 if pre < .04 else .02, .25 if whole else length * .35) for p in pick], len(got), [round(float(p[0]), 2) for p in pick]
with ThreadPoolExecutor(4) as ex: res = list(ex.map(cut, G))
def join(a, b, x): x = int(x * SR); u = np.linspace(0, np.pi / 2, x); return np.concatenate([a[:-x], a[-x:] * np.cos(u) + b[:x] * np.sin(u), b[x:]])
for k, (i, hp, ps, a, b) in H.items():
    x = load(i, hp); y = x[int(ps[0][0] * SR):int(ps[0][1] * SR)]
    for p in ps[1:]: y = join(y, x[int(p[0] * SR):int(p[1] * SR)], .25)
    G[k] = ([i],); res.append((k, [fade(level(y), a, b)], 1, []))
loops = {}
for k, (i, hp, a, n) in O.items():
    x = load(i, hp)[int(a * SR):int((a + n + .4) * SR)]; m, f = int(n * SR), int(.4 * SR); u = np.linspace(0, np.pi / 2, f); y = x[:m].copy(); y[:f] = y[:f] * np.sin(u) + x[m:m + f] * np.cos(u); y *= .1 / np.sqrt((y ** 2).mean()); y *= min(1, .8 / np.abs(y).max()); loops[k] = y; G[k] = ([i],)
strip = [np.zeros(int(.1 * SR))]; strip[0][-1] = .9; strip.append(np.zeros(int(.4 * SR))); at = sum(map(len, strip)); T0 = .1; table = {}
for name, segs, found, score in res:
    table[name] = []
    for s in segs: table[name].append([round(at / SR - T0, 4), round(len(s) / SR, 3)]); strip += [s, np.zeros(int(.08 * SR))]; at += len(s) + int(.08 * SR)
    print(f'{name:13} {len(segs)} of {found:3}  {sum(map(len, segs)) / SR:5.1f} s  {score}')
held = {}
for k, y in loops.items(): # a twentieth of a second of itself on either side, so the encoder meets no edge
    e = int(.05 * SR); held[k] = [round((at + e) / SR - T0, 5), round(len(y) / SR, 5)]; z = np.concatenate([y[-e:], y, y[:e], np.zeros(int(.08 * SR))]); strip.append(z); at += len(z)
x = np.concatenate(strip).astype(np.float32); os.makedirs('public/audio/fx', exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', 'public/audio/fx/strip.mp3'], input=x.tobytes(), check=True)
json.dump({'from': {k: v[0] for k, v in G.items()}, 'at': table, 'loops': held}, open('src/ui/audio/strip.json', 'w'), separators=(',', ':')); print(f'{len(x) / SR:.1f} s, {os.path.getsize("public/audio/fx/strip.mp3") / 1e6:.2f} MB')
if len(sys.argv) > 2:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(len(res), 1, figsize=(16, 2 * len(res)))
    for a, (name, segs, _, _) in zip(ax, res): y = np.concatenate([np.concatenate([s, np.zeros(1500)]) for s in segs]); a.specgram(y + 1e-6 * np.random.randn(len(y)), NFFT=512, Fs=SR, noverlap=256, vmin=-120, vmax=-50, cmap='magma'); a.set_ylabel(name, fontsize=8); a.set_ylim(0, 14000); a.set_xticks([])
    plt.tight_layout(); plt.savefig(sys.argv[2], dpi=70)
