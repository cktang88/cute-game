"""Cuts music and beds from the original downloads: python3 tools/audio/make.py <downloads> music|beds [names]. Needs ffmpeg with libmp3lame.
Music comes out at -18 LUFS, beds at -26, true peak under -2 dB. MP3 because every browser plays it, Safari and test browsers included, so one file is enough."""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); src, kind = sys.argv[1:3]; out = os.path.join(here, '../../public/audio', kind); os.makedirs(out, exist_ok=True); L = -18 if kind == 'music' else -26
R = {k: v for k, v in json.load(open(os.path.join(here, kind + '.json'))).items() if k != '_' and (len(sys.argv) < 4 or k in sys.argv[3:])}
def loud(f, af):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', af + ',ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
def make(k):
    r = R[k]; q = ['-q:a', '7']; f = os.path.join(src, r['src']); n = (r['out'] - r['in']) / r.get('tempo', 1)
    af = f"atrim={r['in']}:{r['out']},asetpts=PTS-STARTPTS" + (f",atempo={r['tempo']}" if 'tempo' in r else '')
    if r.get('hp'): af += f",highpass=f={r['hp']}:p=2"
    if r.get('lp'): af += f",lowpass=f={r['lp']}:p=2"
    if r.get('squeeze'): af += ',acompressor=threshold=-30dB:ratio=1.8:attack=60:release=900:knee=8:detection=rms'
    af += f",afade=t=in:d={r.get('fin', 0.05)},afade=t=out:st={n - r.get('fout', 0.05):.2f}:d={r.get('fout', 0.05)}"
    i, _ = loud(f, af); g = L - i; o = os.path.join(out, k + '.mp3')
    for t in range(5): # the limiter and the encoder both move things a little: measure what came out and correct
        lim = 10 ** ((-2.6 - 0.4 * t) / 20); a = f'{af},volume={g:.2f}dB,aresample=176400,alimiter=limit={lim:.4f}:attack=4:release=120:level=false,aresample=44100'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f, '-vn', '-af', a, '-map_metadata', '-1', '-c:a', 'libmp3lame', *(q if kind == 'music' else ['-b:a', '72k']), '-ar', '44100', '-ac', '2', o], check=True)
        if kind == 'music' and q[0] == '-q:a' and os.path.getsize(o) * 8 / n > 116e3: q = ['-b:a', '112k']; continue # some recordings hiss, and the encoder would spend twice the room on it
        i, p = loud(o, 'anull')
        if abs(i - L) < 0.4 and p < -2: break
        g += L - i
    return f'{k:20} {n:6.1f} s  {i:6.1f} LUFS  peak {p:5.1f}  {os.path.getsize(o) / 1e6:5.2f} MB'
with ThreadPoolExecutor(4) as x:
    for l in x.map(make, R): print(l, flush=True)
