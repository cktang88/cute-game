"""Finds the bars of the two dances so that the dancers can keep step: python3 tools/audio/bars.py. Writes src/ui/audio/bars.json: seconds at which each bar begins. Needs librosa.
The second dance was played to a clock, so a grid fits it; the waltz breathes, so its beats are followed one by one."""
import json, numpy as np, librosa
out = {}
def onset(f): y, sr = librosa.load(f'public/audio/music/{f}.mp3', sr=22050); return librosa.onset.onset_strength(y=y, sr=sr, hop_length=128), sr / 128, len(y) / sr
o, fr, n = onset('garden-dance'); t = np.arange(len(o)) / fr; z = lambda p: (o * np.exp(-2j * np.pi * t / p)).sum()
ps = np.arange(.500, .510, .00002); p = ps[np.argmax([abs(z(x)) for x in ps])]; ph = -np.angle(z(p)) / 2 / np.pi * p % p
def strength(b, k): i = np.round(b[k:] * fr).astype(int); i = i[i < len(o) - 4]; return np.mean([o[max(0, j - 3):j + 4].max() for j in i])
b = np.arange(ph, n - 2, p); s = [np.mean([o[max(0, int(x * fr) - 3):int(x * fr) + 4].max() for x in b[k::4]]) for k in range(4)]; k = int(np.argmax(s)); print('garden-dance: beat %.4f s, bar %.4f s, weight of each beat' % (p, p * 4), np.round(np.array(s) / np.mean(s), 2)); out['garden-dance'] = [round(float(x), 3) for x in b[k::4]]
o, fr, n = onset('waltz-with-me'); _, b = librosa.beat.beat_track(onset_envelope=o, sr=22050, hop_length=128, start_bpm=89, tightness=120); b = b / fr; s = [np.mean([o[max(0, int(x * fr) - 3):int(x * fr) + 4].max() for x in b[k::3]]) for k in range(3)]; k = int(np.argmax(s)); d = np.diff(b); print('waltz: %d beats, bar %.3f s on average, %.0f %% of beats within 12 %% of the middle, weight' % (len(b), d.mean() * 3, 100 * np.mean(abs(d / np.median(d) - 1) < .12)), np.round(np.array(s) / np.mean(s), 2)); out['waltz-with-me'] = [round(float(x), 3) for x in b[k::3]]
for f in ('pendulum-waltz', 'valse-orchestrale'): # quick waltzes, played to a clock: two of their bars to one of the dancers'
    o, fr, n = onset(f); t = np.arange(len(o)) / fr; z = lambda p: (o * np.exp(-2j * np.pi * t / p)).sum(); ps = np.arange(.330, .343, .00002); p = ps[np.argmax([abs(z(x)) for x in ps])]; ph = -np.angle(z(p)) / 2 / np.pi * p % p
    b = np.arange(ph, n - 2, p); s = [np.mean([o[max(0, int(x * fr) - 3):int(x * fr) + 4].max() for x in b[k::6]]) for k in range(6)]; k = int(np.argmax(s)); print(f, 'beat %.4f s, step bar %.4f s, weight of each beat' % (p, p * 6), np.round(np.array(s) / np.mean(s), 2)); out[f] = [round(float(x), 3) for x in b[k::6]]
json.dump(out, open('src/ui/audio/bars.json', 'w'), separators=(',', ':'))
