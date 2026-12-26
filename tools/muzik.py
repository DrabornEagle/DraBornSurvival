"""DraBornSurvival destansı müzikleri: ana tema ve dev savaşları.
Besteler burada nota olarak yazılıdır. Orkestra sesleri MuseScore General (MIT) ile, davul, bas, "braam", nabız ve geçiş sesleri aşağıdaki
sentezle üretilir. Her çalgı ayrı kanalda işlenir; bas telefon hoparlöründe de duyulsun diye harmonikle zenginleştirilir, çıkış kırpılmadan sınırlanır.
Kullanım: python3 tools/muzik.py [menu dev firtina ay]"""
import mido, os, re, subprocess, sys, tempfile, warnings, numpy as np
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, lfilter, sosfilt
warnings.filterwarnings("ignore"); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'public', 'audio'); SF = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'; SR = 44100
AD = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def nt(s): m = re.match(r'([A-G])([#b]*)(-?\d)', s); return AD[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)
def hz(p): return 440 * 2 ** ((p - 69) / 12)
AK = {'': (0, 4, 7), 'm': (0, 3, 7), '5': (0, 7, 12), 'd': (0, 3, 6), 's': (0, 5, 7), 'M7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), '7': (0, 4, 7, 10), 'b': (0, 1, 7)}
def akor(s, o): m = re.match(r'([A-G][#b]?)(.*)', s); r = nt(m[1] + str(o)); return [r + i for i in AK[m[2]]]
def flt(x, t, f, n=2): return sosfilt(butter(n, f, t, fs=SR, output='sos'), x, axis=0)
def raf(x, f, db):
    """üst raf: f üstünü db kadar açar"""
    return x + flt(x, 'high', f, 1) * (10 ** (db / 20) - 1)
def testere(f, n, ph):
    dt = f / SR; p = (ph + np.arange(n) * dt) % 1; y = 2 * p - 1; a = p < dt; y[a] -= -(p[a] / dt - 1) ** 2; b = p > 1 - dt; y[b] -= ((p[b] - 1) / dt + 1) ** 2; return y
def zarf(n, a, r): e = np.ones(n); A = min(n, max(1, int(a * SR))); R = min(n, max(1, int(r * SR))); e[:A] *= np.linspace(0, 1, A) ** .8; e[-R:] *= np.linspace(1, 0, R) ** 1.4; return e[:, None]
G = np.random.default_rng(7); _ir = {}
def yanki(s):
    """salon: tizler basdan önce söner"""
    if s not in _ir:
        n = int(s * SR); t = np.arange(n) / SR; ir = np.zeros((n, 2)); g = np.random.default_rng(3); ham = g.normal(size=(n, 2))
        for a, b, k in ((160, 500, 1.1), (500, 1600, 1), (1600, 4500, .74), (4500, 11000, .42)): ir += flt(ham, 'band', [a, b]) * np.exp(-6.9 * t / (s * k))[:, None]
        ir[:int(.022 * SR)] *= .12
        for d, v in ((.013, .5), (.019, .42), (.027, .36), (.037, .28)): ir[int(d * SR), 0] += v * 9; ir[int((d + .004) * SR), 1] += v * 9
        _ir[s] = ir / np.sqrt((ir ** 2).sum(0))
    return _ir[s]
def usta(y, ad, lufs=-14.5, sonme=2.5):
    """ana çıkış: telefon hoparlörünü titreten derin bas ve çamur alınır, açıklık eklenir, hafif sıkıştırılır, kırpmadan sınırlanır"""
    y = flt(y, 'high', 44, 4); y -= flt(y, 'low', 75, 1) * .22; y -= flt(y, 'band', [230, 430], 1) * .2; y = raf(y, 3200, 2.2); y = raf(y, 8000, 1.6); en = np.sqrt(lfilter([.0006], [1, -.9994], (y ** 2).mean(1))) + 1e-9; hed = np.percentile(en, 82) * .8; y *= (np.minimum(1, (hed / en)) ** .4)[:, None]
    def lk(z): q = flt(raf(z, 1500, 4), 'high', 40); p = np.array([(q[i:i + 17640] ** 2).mean(0).sum() for i in range(0, len(q) - 17640, 8820)]); L = -.691 + 10 * np.log10(p + 1e-12); p = p[L > -60]; L = L[L > -60]; m = -.691 + 10 * np.log10(p.mean()); return -.691 + 10 * np.log10(p[L > m - 10].mean())
    TV = 10 ** (-1.6 / 20)
    for _ in range(3): y *= 10 ** ((lufs - lk(y)) / 20); pk = maximum_filter1d(np.abs(y).max(1), 221); g = np.minimum(1, TV / (pk + 1e-9)); g = uniform_filter1d(np.minimum(g, maximum_filter1d(-g, 441) * -1), 221); y *= g[:, None]
    y = np.clip(y, -TV, TV); k = int(sonme * SR); y[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5; y[:90] *= np.linspace(0, 1, 90)[:, None]
    with tempfile.TemporaryDirectory() as d: wavfile.write(d + '/b.wav', SR, (y * 32767).astype(np.int16)); f = f'{OUT}/{ad}.mp3'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/b.wav', '-codec:a', 'libmp3lame', '-b:a', '128k', '-cutoff', '17000', '-map_metadata', '-1', f], check=True)
    return f'{ad} {len(y) / SR:.0f}s {os.path.getsize(f) // 1024}KB'
_ses = {}
def sakla(k, n, f):
    """vuruş sesini bir kez üretir; tekdüze olmasın diye n değişik kopya arasından seçer"""
    k = (*k, int(G.integers(n)))
    if k not in _ses: _ses[k] = f()
    return _ses[k]
class Parca:
    def __init__(s, bpm, olcu, vurus=4): s.b = 60 / bpm; s.v = vurus; s.n = int((olcu * vurus * s.b + 5.5) * SR); s.cal = {}; s.kat = {}; s.pomp = np.zeros(s.n); s.bpm = bpm
    def t(s, olcu, vur=0): return (olcu * s.v + vur) * s.b
    # ── orkestra (nota olayları) ──
    def nota(s, c, p, t, d, v): s.cal.setdefault(c, []).append((t, d, p, v))
    def ezgi(s, c, tx, olcu, o=0, v=96, bag=1.0, kat=()):
        x = 0
        for q in tx.split():
            if q == '|': continue
            a, d = q.split(':'); d = float(d)
            if a != '-':
                for i in (0, *kat): s.nota(c, nt(a) + 12 * o + i, s.t(olcu, x), d * s.b * bag, v + (5 if x % s.v == 0 else 0))
            x += d
    def tut(s, c, ak, olcu, d=1, o=4, v=70, bag=1.02):
        for p in akor(ak, o): s.nota(c, p, s.t(olcu), d * s.v * s.b * bag, v)
    # ── sentez katmanları ──
    def koy(s, k, y, t, v=1, pan=0):
        i = int(t * SR); b = s.kat.setdefault(k, np.zeros((s.n, 2)))
        if y.ndim == 1: y = np.stack([y, y], 1)
        y = y[:max(0, s.n - i)]; b[i:i + len(y)] += y * v * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
    def davul(s, t, v=1, f=62, pan=0, k='dav'):
        def f_():
            n = int(1.5 * SR); u = np.arange(n) / SR; y = np.zeros((n, 2))
            for j in range(4):  # dört davulcu: küçük zaman ve akort farkları
                d = int(abs(G.normal(0, .006)) * SR); q = f * G.uniform(.96, 1.05); fr = q * (1 + 1.5 * np.exp(-u * 34)); a = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-u * G.uniform(4.2, 5.6)); a += .4 * np.sin(2 * np.pi * np.cumsum(fr * 1.59) / SR) * np.exp(-u * 9) + .22 * np.sin(2 * np.pi * np.cumsum(fr * 2.3) / SR) * np.exp(-u * 14)
                z = flt(G.normal(size=n), 'band', [350, 3800]) * np.exp(-u * 62) * .85 + flt(G.normal(size=n), 'high', 3000) * np.exp(-u * 150) * .4; a = np.tanh((a + z) * 1.5) * .5; p = G.uniform(-.5, .5); y[d:, 0] += a[:n - d] * (1 - p) * .5; y[d:, 1] += a[:n - d] * (1 + p) * .5
            return y
        f = round(f / 2) * 2; y = sakla(('dav', f), 3, f_)
        s.koy(k, y, t, v, pan)
    def vur(s, t, v=1):
        """gövdeli kick: pompayı da sürer"""
        n = int(.5 * SR); u = np.arange(n) / SR; y = sakla(('kik',), 1, lambda: np.tanh(np.sin(2 * np.pi * np.cumsum(47 + 150 * np.exp(-u * 46)) / SR) * np.exp(-u * 7) * 1.9) * .7 + flt(G.normal(size=n), 'high', 2500) * np.exp(-u * 260) * .25); s.koy('kik', y, t, v); i = int(t * SR); m = int(.3 * SR); e = np.exp(-np.arange(m) / SR * 11) * v; s.pomp[i:i + m] = np.maximum(s.pomp[i:i + m], e[:len(s.pomp[i:i + m])])
    def trampet(s, t, v=1):
        n = int(.6 * SR); u = np.arange(n) / SR; y = sakla(('tra',), 3, lambda: np.stack([flt(G.normal(size=n), 'band', [900, 9000]) * (np.exp(-u * 17) * .8 + np.exp(-u * 70)) for _ in (0, 1)], 1) * .5 + (np.sin(2 * np.pi * np.cumsum(185 + 90 * np.exp(-u * 50)) / SR) * np.exp(-u * 18) * .6)[:, None]); s.koy('tra', np.tanh(y * 1.4), t, v)
    def zil(s, t, v=1, a=False, pan=.2): n = int((.32 if a else .07) * SR); u = np.arange(n) / SR; s.koy('zil', sakla(('zil', a), 4, lambda: flt(G.normal(size=n), 'high', 7500) * np.exp(-u * (11 if a else 62))), t, v, pan)
    def carp(s, t, v=1):
        """büyük vuruş: alçalan alt bas, kaya gürültüsü, metal"""
        n = int(4 * SR); u = np.arange(n) / SR; y = np.tanh(np.sin(2 * np.pi * np.cumsum(29 + 95 * np.exp(-u * 5)) / SR) * np.exp(-u * 1.5) * 2.2)[:, None] * .75; z = G.normal(size=(n, 2)); y = y + flt(z, 'low', 1500) * np.exp(-u * 4.6)[:, None] * 1.1 + flt(z, 'band', [2000, 9000]) * np.exp(-u * 3.1)[:, None] * .2
        for q in (211, 317, 463, 688, 1013): y = y + (np.sin(2 * np.pi * q * u + G.uniform(0, 6)) * np.exp(-u * (1.6 + q / 420)) * .045)[:, None]
        s.koy('crp', y, t, v)
    def yuksel(s, t0, t1, v=1):
        """gerilim yükselişi: açılan gürültü ve tırmanan testereler, son anda susar"""
        n = int((t1 - t0) * SR); u = np.linspace(0, 1, n); z = G.normal(size=(n, 2)); y = sum(flt(z, 'band', [a, a * 2]) * np.exp(-((u - c) / .3) ** 2)[:, None] for a, c in ((400, .2), (900, .48), (2000, .76), (4400, 1.0))); ph = np.cumsum(110 * 2 ** (u * 2)) / SR
        for d in (.994, 1, 1.007): y += (((ph * d) % 1 * 2 - 1) * u ** 2 * .22)[:, None]
        k = int(.05 * SR); e = u ** 2.2; e[-k:] *= np.linspace(1, 0, k); s.koy('yuk', y * e[:, None], t0, v)
    def braam(s, p, t, d, v=1):
        n = int((d + 1.1) * SR); u = np.arange(n) / SR; y = np.zeros((n, 2))
        for m, a in ((0, 1), (-12, .85), (7, .4), (12, .42)):
            for j in range(4): f = hz(p + m) * (1 + G.normal(0, .0045)); q = testere(f, n, G.uniform()) * a; w = G.uniform(-.8, .8); y[:, 0] += q * (1 - w); y[:, 1] += q * (1 + w)
        e = np.minimum(1, u / .035) * np.exp(-u * (1.2 / d)) * np.clip((d + 1.1 - u) / 1.1, 0, 1); ac = np.exp(-u * (2.6 / d)); y = np.tanh(y * .34); y = flt(y, 'low', 520, 3) * .9 + flt(y, 'band', [420, 2300]) * ac[:, None] * 1.15 + flt(y, 'band', [2300, 7500]) * (ac ** 2.2)[:, None] * .6; s.koy('bra', y * e[:, None], t, v)
    def bas(s, p, t, d, v=1, sert=False):
        def f_():
            n = int(d * SR); u = np.arange(n) / SR; f = hz(p); y = np.sin(2 * np.pi * f * u) + .45 * np.sin(4 * np.pi * f * u) + .22 * np.sin(6 * np.pi * f * u)
            if sert: w = testere(f, n, .1) + testere(f * 1.006, n, .6) + testere(f * 2.01, n, .3) * .5; y = y * .7 + np.tanh(flt(w, 'low', 850) * 1.6 + flt(w, 'band', [700, 3200]) * np.exp(-u * 9) * 1.5) * .8
            return np.tanh(y * .9)[:, None] * zarf(n, .006, .05)
        s.koy('bas', sakla(('bas', p, round(d, 3), sert), 1, f_), t, v)
    def nabiz(s, p, t, d, v=1, ac=.5, pan=0, k='nab'):
        """kısa parlak sentez vuruşu (arpej ve ostinato)"""
        ac = round(ac * 20) / 20
        def f_(): n = int(max(d, .24) * SR); u = np.arange(n) / SR; f = hz(p); w = testere(f * .997, n, .2) + testere(f * 1.004, n, .7) + .5 * testere(f * 2, n, .4); return (flt(w, 'low', 950) * np.exp(-u * 8) + flt(w, 'band', [900, 4200]) * np.exp(-u * (30 - 20 * ac)) * (.4 + ac))[:, None] * zarf(n, .003, .06) * .4
        s.koy(k, sakla(('nab', p, ac), 1, f_), t, v, pan)
    def yaygin(s, ps, t, d, v=1):
        """geniş testere pedi"""
        n = int((d + .5) * SR); y = np.zeros((n, 2))
        for p in ps:
            for j in range(5): q = testere(hz(p) * (1 + (j - 2) * .0042), n, G.uniform()); w = (j - 2) * .45; y[:, 0] += q * (1 - w); y[:, 1] += q * (1 + w)
        s.koy('ped', (flt(y, 'low', 1300) + flt(y, 'band', [1300, 6500]) * .45) * zarf(n, .22, .5) * .1, t, v)
    # ── miks ──
    def orkestra(s, c, prog, bank=0):
        with tempfile.TemporaryDirectory() as d:
            m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000)); ev = []; r = np.random.default_rng(len(c) + prog)
            for t, dr, p, v in s.cal[c]: t = max(0, t + r.normal(0, .005)); v = int(np.clip(v + r.normal(0, 3), 1, 127)); ev += [(t, 1, mido.Message('note_on', note=int(p), velocity=v)), (t + dr, 0, mido.Message('note_off', note=int(p)))]
            tr.append(mido.Message('control_change', control=0, value=bank)); tr.append(mido.Message('program_change', program=prog)); tr.append(mido.Message('control_change', control=7, value=110)); son = 0
            for t, _, e in sorted(ev, key=lambda e: (e[0], e[1])): k = int(t * 1920); tr.append(e.copy(time=max(0, k - son))); son = max(son, k)
            m.save(d + '/a.mid'); subprocess.run(['fluidsynth', '-ni', '-r', str(SR), '-g', '0.6', '-R', '0', '-C', '0', '-O', 'float', '-T', 'wav', '-F', d + '/a.wav', SF, d + '/a.mid'], check=True, capture_output=True); _, x = wavfile.read(d + '/a.wav'); x = x.astype(np.float64); x = x if np.abs(x).max() < 8 else x / 2147483648; y = np.zeros((s.n, 2)); k = min(len(x), s.n); y[:k] = x[:k]; return y
    def bitir(s, ad, seda, kanal, lufs=-14.5, sonme=2.5):
        kuru = np.zeros((s.n, 2)); isl = np.zeros((s.n, 2)); duc = 1 - .55 * uniform_filter1d(s.pomp, 180)
        with ThreadPoolExecutor(2) as h: ork = dict(zip(s.cal, h.map(lambda c: s.orkestra(c, kanal[c]['p'], kanal[c].get('b', 0)), s.cal)))
        for c, a in kanal.items():
            x = ork.pop(c) if c in ork else s.kat.get(c)
            if x is None: continue
            x = flt(x, 'high', a.get('hp', 35)); g = np.sqrt((x ** 2).mean(1)); act = g[g > g.max() * .02]; x = x / (np.sqrt((act ** 2).mean()) + 1e-9) * 10 ** (a['db'] / 20)
            if 'tiz' in a: x = raf(x, a.get('tf', 3000), a['tiz'])
            if 'sur' in a: q = a['sur'] / (10 ** (a['db'] / 20) * 3); x = np.tanh(x * q) / q
            if a.get('gen'): o = x.mean(1, keepdims=True); x = o + (x - o) * a['gen']
            if a.get('pan'): x = x * np.array([1 - max(0, a['pan']), 1 + min(0, a['pan'])])
            if a.get('eko'): k = int(s.b * a['eko'] * SR); e = np.zeros_like(x); q = x[:, ::-1] * .42; [e.__setitem__(slice(k * i, None), e[k * i:] + (q if i % 2 else q[:, ::-1])[:s.n - k * i] * .5 ** (i - 1)) for i in (1, 2, 3)]; x = x + e
            if a.get('pompa'): x = x * (1 - (1 - duc) * a['pompa'])[:, None]
            kuru += x; isl += x * a.get('sal', .3)
        ir = yanki(seda); w = np.stack([fftconvolve(flt(isl[:, i], 'high', 170), ir[:, i])[:s.n] for i in (0, 1)], 1); y = kuru + w * .62
        return usta(y, ad, lufs, sonme)
def ost(s, c, des, ak, olcu, o=3, v=92, adim=.5, bag=.62):
    """akor üstünde koşan yay ostinatosu; des: akor basamakları"""
    a = akor(ak, o); a = a + [a[0] + 12, a[1] + 12, a[2] + 12]
    for i in range(int(s.v / adim)):
        k = des[i % len(des)]
        if k is not None: s.nota(c, a[k], s.t(olcu, i * adim), adim * s.b * bag, v + (14 if i % 4 == 0 else 0))
def rit(s, tx, olcu, f, adim=.25, v=1):
    for i, c in enumerate(tx.replace(' ', '')):
        if c != '.': f(s.t(olcu, i * adim), v * (1.15 if c == 'X' else .5 if c == 'o' else .8))
# ── besteler ──
def menu():
    """Ejder Ocağı: re minör ana tema; sakin açılış, büyüyen ostinato, iki büyük doruk"""
    s = Parca(94, 46); A = ['Dm', 'F', 'C', 'Gm', 'Bb', 'F', 'Gm', 'A']; B = ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'F', 'A']; kok = lambda c, o: akor(c, o)[0]
    mA = 'D4:3 A4:1 | C5:1.5 A4:.5 F4:2 | E4:1.5 F4:.5 G4:1 E4:1 | D4:3 C4:1 | D4:1.5 F4:.5 Bb4:2 | A4:1.5 G4:.5 F4:2 | G4:1 A4:1 Bb4:1 D5:1 | C#5:3 A4:1'
    mB = 'F4:2 D4:1 F4:1 | E4:1.5 D4:.5 C4:1 E4:1 | D4:1 A3:2 D4:1 | F4:2 E4:1 D4:1 | D4:1.5 F4:.5 Bb4:2 | G4:1.5 A4:.5 G4:1 E4:1 | F4:2 A4:2 | A4:3 C#4:1'
    kB = 'A4:2 Bb4:1 A4:1 | G4:2 E4:1 G4:1 | F4:3 F4:1 | A4:2 G4:1 F4:1 | F4:2 D5:2 | E5:2 D5:1 C5:1 | C5:2 F5:2 | E5:3 E5:1'
    s.carp(0, .8); s.braam(nt('D2'), 0, 3.2, .8)
    for i, c in enumerate(['Dm', 'Bb', 'F', 'C']):  # açılış
        s.tut('yay', c, i, 1, 3, 50); s.tut('kor', c, i, 1, 4, 52); ost(s, 'arp', [0, 1, 2, 3, 4, 3, 2, 1], c, i, 4, 66, .5, 1.6); ost(s, 'pno', [0, None, 2, None, 3, None, 2, None], c, i, 4, 56, .5, 1.8)
        for k in range(8): s.nabiz(kok(c, 3) + (12 if k % 4 == 2 else 0), s.t(i, k * .5), .2, .4 + i * .08, .15 + i * .05, -.3 + .6 * (k % 2))
    s.yuksel(s.t(3), s.t(4), .55)
    def bolum(o, ak, g):  # g: güç 0..3
        for i, c in enumerate(ak):
            b = o + i; s.tut('yay', c, b, 1, 4, 54 + g * 8); s.tut('cel', c[0] + (c[1] if c[1:2] in ('b', '#') else '') + '5', b, 1, 2, 66 + g * 7); ost(s, 'sta', [0, 2, 3, 2, 4, 2, 3, 2] if g < 2 else [0, 0, 2, 0, 3, 0, 2, 4], c, b, 3, 70 + g * 9); s.bas(kok(c, 1) if kok(c, 1) > 27 else kok(c, 2), s.t(b), s.v * s.b * .98, .7 + g * .1)
            for k in range(16 if g > 1 else 8): st = .25 if g > 1 else .5; s.nabiz(akor(c, 4)[[0, 2, 1, 2][k % 4]], s.t(b, k * st), .16, .5 + (.3 if k % 4 == 0 else 0), .25 + g * .14, -.45 + .3 * (k % 4))
            if g >= 1: rit(s, ['X.....o.X..o....', 'X.....o.X.o.x.oo'][i % 2], b, lambda t, v: s.davul(t, v * (.55 + g * .15), 60)); s.tut('kor', c, b, 1, 4, 56 + g * 12)
            if g >= 2: rit(s, '..o.x.o...o.x.oo', b, lambda t, v: s.davul(t, v * .5, 104, .35, 'dav2')); rit(s, 'X.........x.....', b, s.vur); rit(s, '........X.......', b, s.trampet); rit(s, 'x.o.x.o.x.o.x.o.', b, lambda t, v: s.zil(t, v * .5)); s.tut('trb', c, b, 1, 3, 66 + g * 8, .9); s.yaygin(akor(c, 3) + [kok(c, 4)], s.t(b), s.v * s.b, .6 + g * .12)
        if g >= 2:
            for k in range(8): s.davul(s.t(o + 7, 2 + k * .25), .4 + k * .09, 74 + k * 3)
    bolum(4, A, 0); s.ezgi('obo', mA, 4, 0, 84); s.ezgi('kor', mA, 4, 0, 50); s.yuksel(s.t(11), s.t(12), .7)
    s.carp(s.t(12), .85); bolum(12, A, 1); s.ezgi('hrn', mA, 12, 0, 98); s.ezgi('cel', mA, 12, -1, 84); s.ezgi('kem', mA, 12, 1, 60); s.yuksel(s.t(18), s.t(20), .95)
    s.carp(s.t(20), 1.1); s.braam(nt('Bb1'), s.t(20), 2, .75); bolum(20, B, 2); s.ezgi('hrn', mB, 20, 1, 108); s.ezgi('trp', mB, 20, 0, 92); s.ezgi('kem', kB, 20, 1, 88); s.ezgi('kor', mB, 20, 1, 84); s.yuksel(s.t(27), s.t(28), .8)
    s.carp(s.t(28), 1.2); s.braam(nt('D2'), s.t(28), 2.2, .8); bolum(28, A, 3); s.ezgi('trp', mA, 28, 0, 104, 1, (12,)); s.ezgi('hrn', mA, 28, 0, 112); s.ezgi('kem', mA, 28, 1, 102, 1, (12,)); s.ezgi('kor', mA, 28, 0, 96); s.ezgi('can', 'D4:4 | F4:4 | C4:4 | G4:4 | Bb4:4 | F4:4 | G4:4 | A4:4', 28, 0, 70)
    s.carp(s.t(36), 1.1); s.braam(nt('Bb1'), s.t(36), 2.6, .8)
    for i, c in enumerate(['Bb', 'Gm', 'Dm', 'C', 'Bb', 'C', 'Dm', 'Dm']):  # iniş: tema yalnızlaşır, açılışa bağlanır
        b = 36 + i; s.tut('yay', c, b, 1, 4, 72 - i * 5); s.tut('kor', c, b, 1, 4, 74 - i * 5); ost(s, 'arp', [0, 1, 2, 3, 4, 3, 2, 1], c, b, 4, 70 - i * 2, .5, 1.6); s.bas(kok(c, 2) if kok(c, 2) < 40 else kok(c, 1), s.t(b), s.v * s.b, .6 - i * .05)
        if i < 4: rit(s, 'X.......o.....o.', b, lambda t, v: s.davul(t, v * (.7 - i * .14), 58))
        for k in range(8): s.nabiz(kok(c, 3) + (12 if k % 4 == 2 else 0), s.t(b, k * .5), .2, .55 - i * .04, .3 - i * .03, -.3 + .6 * (k % 2))
    s.ezgi('hrn', 'F4:2 D4:1 F4:1 | G4:2 Bb4:1 A4:1 | A4:4 | G4:3 E4:1', 36, 0, 84); s.ezgi('pno', 'F4:2 D4:1 F4:1 | E4:1.5 D4:.5 C4:1 E4:1 | D4:4 | A4:4', 40, 1, 62)
    return s.bitir('menu', 2.9, {'yay': dict(p=48, db=-24, sal=.5, tiz=2, gen=1.3, pompa=.5), 'sta': dict(p=48, db=-20, sal=.28, tiz=5, tf=2200, pan=-.25), 'cel': dict(p=42, db=-23, sal=.32, tiz=2, pan=.25), 'kor': dict(p=52, db=-22, sal=.6, tiz=4, gen=1.4), 'hrn': dict(p=60, db=-18.5, sal=.45, tiz=4, tf=1800, pan=-.12), 'trp': dict(p=56, db=-23, sal=.4, tiz=2, pan=.2), 'trb': dict(p=57, db=-24, sal=.35, tiz=4, tf=1500), 'kem': dict(p=48, db=-21, sal=.45, tiz=3, pan=-.2), 'obo': dict(p=68, db=-22, sal=.55, tiz=1), 'arp': dict(p=46, db=-23, sal=.5, tiz=3, pan=.3, eko=.75), 'pno': dict(p=0, db=-24, sal=.5, tiz=3, eko=.75), 'can': dict(p=14, db=-27, sal=.6), 'dav': dict(db=-15.5, sal=.34, tiz=3), 'dav2': dict(db=-23, sal=.35, tiz=2), 'kik': dict(db=-15, sal=.04), 'tra': dict(db=-22, sal=.3), 'zil': dict(db=-34, sal=.1), 'crp': dict(db=-15, sal=.4), 'yuk': dict(db=-23, sal=.3), 'bra': dict(db=-17, sal=.35, sur=1.6), 'bas': dict(db=-18, sal=0, sur=2.2, pompa=.9), 'nab': dict(db=-24, sal=.25, eko=.75, tiz=2, pompa=.7), 'ped': dict(db=-25, sal=.3, gen=1.4, pompa=.9)})
def dev():
    """Devlerin gazabı: mi minör, 142 vuruş; kesik koro, sert bas, dört nala ostinato"""
    s = Parca(142, 52); A = ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'C', 'B']; B = ['C', 'D', 'Em', 'Em', 'Am', 'C', 'F#d', 'B']; kok = lambda c, o: akor(c, o)[0]
    m1 = 'E4:1.5 F#4:.5 G4:1 B4:1 | A4:1.5 G4:.5 F#4:1 E4:1 | G4:1.5 A4:.5 E4:2 | F#4:1.5 G4:.5 A4:1 F#4:1 | E4:1.5 F#4:.5 G4:1 B4:1 | E5:2 D5:1 B4:1 | C5:1.5 B4:.5 G4:1 E4:1 | D#4:2 F#4:1 B4:1'
    m2 = 'G4:3 E4:1 | A4:2 F#4:1 A4:1 | B4:3 G4:1 | E5:2 D5:1 B4:1 | C5:2 A4:1 C5:1 | E5:2 D5:1 C5:1 | A4:2 C5:1 E5:1 | D#5:4'
    s.carp(0, 1); s.braam(nt('E2'), 0, 2.4, 1); s.braam(nt('F2'), s.t(2), 1.5, .85); s.yuksel(s.t(1), s.t(4), 1)
    for b in range(4): ost(s, 'sta', [0, 0, 2, 0, 1, 0, 2, 0], 'Em', b, 3, 76 + b * 6); rit(s, 'X..x..x...x.x.xx' if b == 3 else 'X.......x.....x.', b, lambda t, v: s.davul(t, v * .8, 58))
    def bolum(o, ak, g, chant=True):
        for i, c in enumerate(ak):
            b = o + i; r = kok(c, 2) if kok(c, 2) < 41 else kok(c, 1); ost(s, 'sta', [0, 0, 2, 0, 3, 0, 2, 1], c, b, 3, 88 + g * 5); ost(s, 'st2', [3, 2, 1, 2, 4, 2, 1, 2], c, b, 4, 72 + g * 6)
            for k, z in enumerate('X.xX.xX.xX.xX.xx' if g > 1 else 'X.x.X.x.X.x.X.xx'):
                if z != '.': s.bas(r + (12 if k in (6, 15) else 0), s.t(b, k * .25), s.b * .24, 1 if z == 'X' else .75, True)
            rit(s, 'X.....x...x.....' if i % 2 == 0 else 'X.....x...x..x..', b, s.vur); rit(s, '....X.......X...' if g > 1 else '........X.......', b, s.trampet); rit(s, ['X..x..x.X..x..x.', 'X..x..x.X.xx.xxx'][i % 2], b, lambda t, v: s.davul(t, v * .85, 62)); rit(s, '..o.o.o.x.o.oxoo', b, lambda t, v: s.davul(t, v * .55, 112, -.4, 'dav2')); rit(s, 'x.xox.xox.xox.xo', b, lambda t, v: s.zil(t, v * .6)); rit(s, '..x...x...x...x.', b, lambda t, v: s.zil(t, v * .35, True, -.2))
            for k in range(16): s.nabiz(akor(c, 4)[[0, 1, 2, 1, 0, 2, 1, 2][k % 8]] + (12 if k % 8 == 5 else 0), s.t(b, k * .25), .1, .6 + (.35 if k % 4 == 0 else 0), .45, -.5 + (k % 5) * .25)
            if chant:  # kesik koro ve üflemeliler
                for x, d in ((0, .4), (.75, .4), (1.5, .4), (2.5, .4), (3, .7)):
                    for p in akor(c, 4) + [kok(c, 3)]: s.nota('kor', p, s.t(b, x), d * s.b, 96 + g * 6)
                    for p in akor(c, 3): s.nota('trb', p, s.t(b, x), d * s.b, 88 + g * 8)
            else: s.tut('kor', c, b, 1, 4, 88 + g * 6); s.tut('trb', c, b, 1, 3, 78 + g * 6, .9)
            if g > 1: s.yaygin(akor(c, 3) + [kok(c, 4)], s.t(b), s.v * s.b, .8)
            s.tut('tre', c, b, 1, 5, 56 + g * 8)
        for k in range(12): s.davul(s.t(o + len(ak) - 1, 1 + k * .25), .35 + k * .07, 70 + k * 4)
    s.carp(s.t(4), 1.1); bolum(4, A, 0); s.ezgi('hrn', m1, 4, 0, 100); s.yuksel(s.t(11), s.t(12), .8)
    s.carp(s.t(12), 1.1); bolum(12, A, 1); s.ezgi('hrn', m1, 12, 0, 110); s.ezgi('trp', m1, 12, 0, 98); s.ezgi('kem', m1, 12, 1, 84); s.yuksel(s.t(18), s.t(20), 1)
    s.carp(s.t(20), 1.2); s.braam(nt('C2'), s.t(20), 1.5, .8); bolum(20, B, 2, False); s.ezgi('hrn', m2, 20, 0, 114); s.ezgi('trp', m2, 20, 0, 104); s.ezgi('kem', m2, 20, 1, 100, 1, (12,)); s.ezgi('kor', m2, 20, 0, 100)
    for i, c in enumerate(['Em', 'F', 'Em', 'Dm', 'Em', 'F', 'G', 'B']):  # soluk: canavar yürür
        b = 28 + i; s.braam(kok(c, 2) if kok(c, 2) < 42 else kok(c, 1), s.t(b), 1.35, .8); s.davul(s.t(b), 1.1, 52); s.davul(s.t(b, 1.5), .5, 56); s.davul(s.t(b, 2), .95, 52); s.tut('tre', c, b, 1, 4, 62 + i * 5); s.tut('kor', c, b, 1, 3, 70 + i * 4); ost(s, 'pno', [3, 4, 3, 5, 3, 4, 3, 2], c, b, 4, 74); s.zil(s.t(b, 3), .6, True)
        for k in range(8): s.nabiz(kok(c, 3), s.t(b, k * .5), .15, .6 + i * .05, .2 + i * .07, .3 - .6 * (k % 2))
    s.carp(s.t(28), 1); s.yuksel(s.t(32), s.t(36), 1.1); s.carp(s.t(36), 1.3); s.braam(nt('E2'), s.t(36), 1.6, .9); bolum(36, A, 2); s.ezgi('hrn', m1, 36, 0, 116); s.ezgi('trp', m1, 36, 0, 108, 1, (12,)); s.ezgi('kem', m1, 36, 1, 106, 1, (12,)); s.yuksel(s.t(43), s.t(44), .8)
    s.carp(s.t(44), 1.3); s.braam(nt('C2'), s.t(44), 1.6, .9); bolum(44, B, 3, False); s.ezgi('hrn', m2, 44, 0, 120); s.ezgi('trp', m2, 44, 0, 112, 1, (12,)); s.ezgi('kem', m2, 44, 1, 110, 1, (12,)); s.ezgi('kor', m2, 44, 0, 110, 1, (12,))
    s.carp(s.t(52), 1.4); s.braam(nt('E2'), s.t(52), 2.6, 1); return s.bitir('boss_dev', 2.1, SAVAS)
SAVAS = {'sta': dict(p=48, db=-18.5, sal=.2, tiz=6, tf=2000, pan=-.25, sur=1.5), 'st2': dict(p=48, db=-22.5, sal=.22, tiz=5, tf=2400, pan=.3), 'tre': dict(p=44, db=-27, sal=.4, tiz=2, gen=1.4, pompa=.6), 'kor': dict(p=52, db=-20, sal=.5, tiz=5, gen=1.3), 'hrn': dict(p=60, db=-17.5, sal=.35, tiz=5, tf=1600, pan=-.1), 'trp': dict(p=56, db=-21.5, sal=.33, tiz=2, pan=.18), 'trb': dict(p=57, db=-20.5, sal=.28, tiz=5, tf=1400, sur=1.6), 'kem': dict(p=48, db=-21, sal=.35, tiz=3, pan=-.15), 'pno': dict(p=0, db=-22, sal=.45, tiz=3, eko=.75), 'can': dict(p=14, db=-24, sal=.6), 'org': dict(p=19, db=-21.5, sal=.45, tiz=3, gen=1.3, pompa=.4), 'dav': dict(db=-15, sal=.28, tiz=4, sur=1.5), 'dav2': dict(db=-21, sal=.3, tiz=3), 'kik': dict(db=-13.5, sal=.03, tiz=3), 'tra': dict(db=-18.5, sal=.28), 'zil': dict(db=-31, sal=.1), 'crp': dict(db=-15, sal=.35), 'yuk': dict(db=-22, sal=.3), 'bra': dict(db=-15.5, sal=.3, sur=2), 'bas': dict(db=-15.5, sal=.02, sur=2.4, pompa=.9), 'nab': dict(db=-23, sal=.18, eko=.75, tiz=2, pompa=.7), 'ped': dict(db=-24, sal=.25, gen=1.4, pompa=1)}
def firtina():
    """Oburgök: do minör, 12/8 dört nala; her bölüm bir evre daha büyür, evre arasında gök yarılır"""
    s = Parca(138, 50); A = ['Cm', 'Ab', 'Fm', 'G', 'Cm', 'Eb', 'Ab', 'G']; B = ['Ab', 'Bb', 'Cm', 'Cm', 'Fm', 'Ab', 'Ddim', 'G']; B = [c.replace('Ddim', 'Dd') for c in B]; kok = lambda c, o: akor(c, o)[0]; u = 1 / 3
    m1 = 'C4:2 G4:1 Eb4:1 | C5:2 Bb4:1 Ab4:1 | Ab4:1.333 G4:.667 F4:1 C5:1 | B4:3 G4:1 | C5:2 Eb5:1 D5:1 | Bb4:2 G4:1 Bb4:1 | Ab4:1.333 G4:.667 F4:1 Eb4:1 | D4:2 G4:1 B4:1'
    m2 = 'C5:3 Eb5:1 | D5:2 Bb4:1 F5:1 | Eb5:3 C5:1 | G5:2 F5:1 Eb5:1 | F5:2 C5:1 F5:1 | Eb5:2 C5:1 Ab4:1 | D5:2 F5:1 Ab5:1 | G5:4'
    def uc(tx, b, f, v=1): [f(s.t(b, i * u), v * (1.15 if c == 'X' else .5 if c == 'o' else .8)) for i, c in enumerate(tx) if c != '.']
    def bolum(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = kok(c, 2) if kok(c, 2) < 41 else kok(c, 1); a = akor(c, 3); a = a + [q + 12 for q in a]
            for k in range(12): s.nota('sta', a[[0, 2, 3, 0, 4, 3, 0, 5, 4, 3, 2, 1][k]], s.t(b, k * u), s.b * .22, 88 + g * 5 + (14 if k % 3 == 0 else 0)); s.nabiz(a[[3, 4, 5][k % 3]] + (12 if g > 1 and k % 6 == 5 else 0), s.t(b, k * u), .1, .6 + (.35 if k % 3 == 0 else 0), .3 + g * .12, -.5 + .5 * (k % 3))
            for k, z in enumerate('X.xX.xX.xXxx'):
                if z != '.': s.bas(r, s.t(b, k * u), s.b * .3, 1 if z == 'X' else .75, True)
            uc('X..X.xX..X.x' if i % 2 else 'X..X..X..X.x', b, lambda t, v: s.davul(t, v * .9, 60)); uc('..o.xo..o.xo', b, lambda t, v: s.davul(t, v * .55, 108, .4, 'dav2')); uc('X.....x.....' if g < 2 else 'X..x..X..x..', b, s.vur); uc('...X.....X..' if g > 1 else '......X.....', b, s.trampet); uc('xoxxoxxoxxox', b, lambda t, v: s.zil(t, v * .55)); s.tut('tre', c, b, 1, 5, 58 + g * 9); s.tut('trb', c, b, .5, 3, 88 + g * 7, .9); s.tut('kor', c, b, 1, 4, 74 + g * 9)
            for q in akor(c, 3): s.nota('trb', q, s.t(b, 3), s.b * .6, 84 + g * 8)
            if g > 1: s.yaygin(akor(c, 3) + [kok(c, 4)], s.t(b), s.v * s.b, .8); s.tut('org', c, b, 1, 3, 70)
        for k in range(9): s.davul(s.t(o + len(ak) - 1, 1 + k * u), .35 + k * .09, 66 + k * 5)
    def yarik(b, n):  # evre geçişi
        s.yuksel(s.t(b), s.t(b + n), 1.2); s.tut('tre', 'Cb', b, n, 5, 84); s.tut('kor', 'Cb', b, n, 4, 88)
        for k in range(n * 2): s.davul(s.t(b, k * 2), .9 + k * .05, 50); s.braam(nt('C2') + [0, 1, 0, 3][k % 4], s.t(b, k * 2), .75, .75)
    s.carp(0, 1.2); yarik(0, 4); s.carp(s.t(4), 1.2); bolum(4, A, 0); s.ezgi('hrn', m1, 4, 0, 104); s.yuksel(s.t(11), s.t(12), .8)
    s.carp(s.t(12), 1.2); bolum(12, A, 1); s.ezgi('hrn', m1, 12, 0, 112); s.ezgi('trp', m1, 12, 0, 100); s.ezgi('kem', m1, 12, 1, 92)
    s.carp(s.t(20), 1.2); yarik(20, 4); s.carp(s.t(24), 1.3); bolum(24, B, 2); s.ezgi('hrn', m2, 24, 0, 116); s.ezgi('trp', m2, 24, 0, 104); s.ezgi('kem', m2, 24, 0, 104, 1, (12,)); s.ezgi('kor', m2, 24, 0, 100)
    s.carp(s.t(32), 1.2); yarik(32, 2); s.carp(s.t(34), 1.3); s.braam(nt('C2'), s.t(34), 1.6, .9); bolum(34, A, 3); s.ezgi('hrn', m1, 34, 0, 118); s.ezgi('trp', m1, 34, 0, 110, 1, (12,)); s.ezgi('kem', m1, 34, 1, 108, 1, (12,)); s.ezgi('can', 'C4:4 | Ab4:4 | F4:4 | G4:4 | C4:4 | Eb4:4 | Ab4:4 | G4:4', 34, 0, 88); s.yuksel(s.t(41), s.t(42), .8)
    s.carp(s.t(42), 1.4); bolum(42, B, 3); s.ezgi('hrn', m2, 42, 0, 122); s.ezgi('trp', m2, 42, 0, 114, 1, (-12,)); s.ezgi('kem', m2, 42, 0, 112, 1, (12,)); s.ezgi('kor', m2, 42, 0, 112, 1, (-12,)); s.carp(s.t(50), 1.4); s.braam(nt('C2'), s.t(50), 2.8, 1); return s.bitir('boss_storm', 2.4, SAVAS)
def ay():
    """Ay canavarları: fa diyez minör; çanlar, org ve fısıldayan koro, yarım tempo ezici davullar"""
    s = Parca(120, 44); A = ['F#m', 'G', 'F#m', 'D', 'Bm', 'G', 'C#', 'C#7']; B = ['D', 'E', 'F#m', 'F#m', 'Bm', 'D', 'G', 'C#']; kok = lambda c, o: akor(c, o)[0]; pn = [3, 4, 3, 5, 3, 4, 3, 2]
    m1 = 'F#4:2 C#5:2 | B4:1.5 A4:.5 G4:2 | A4:1.5 G#4:.5 F#4:1 C#4:1 | D4:3 F#4:1 | B4:2 D5:1 C#5:1 | B4:1.5 A4:.5 G4:1 B4:1 | G#4:2 E#4:0 F4:2 | C#5:3 B4:1'.replace('E#4:0 ', '')
    m2 = 'A4:2 F#4:1 A4:1 | G#4:1.5 A4:.5 B4:1 E5:1 | C#5:3 A4:1 | F#5:2 E5:1 C#5:1 | D5:2 B4:1 D5:1 | F#5:2 E5:1 D5:1 | B4:2 D5:1 G5:1 | F5:3 C#5:1'
    def bolum(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = kok(c, 2) if kok(c, 2) < 41 else kok(c, 1); ost(s, 'pno', pn, c, b, 4, 78 + g * 6, .5, 1.3); ost(s, 'sta', [0, 0, 2, 0, 0, 2, 0, 3] * 2, c, b, 3, 78 + g * 8, .25, .7); s.tut('org', c, b, 1, 3, 64 + g * 10); s.tut('kor', c, b, 1, 4, 70 + g * 11); s.tut('tre', c, b, 1, 5, 52 + g * 9)
            for x, d in ((0, 1.4), (1.5, .4), (2, .9), (3, .45), (3.5, .45)): s.bas(r + (1 if x == 3.5 and i % 2 else 0), s.t(b, x), d * s.b, 1, True)
            rit(s, 'X..x....X.....x.' if i % 2 == 0 else 'X..x....X..x.xxx', b, lambda t, v: s.davul(t, v, 54)); rit(s, 'o.x.o.xoo.x.oxoo', b, lambda t, v: s.davul(t, v * (.3 + g * .1), 118, -.4, 'dav2')); rit(s, 'X......x..x.....', b, s.vur); rit(s, '........X.......', b, s.trampet); rit(s, 'x.o.x.o.x.o.x.oo', b, lambda t, v: s.zil(t, v * .5))
            if i % 2 == 0: s.nota('can', kok(c, 4), s.t(b), 6 * s.b, 96)
            for k in range(16): s.nabiz(akor(c, 4)[[0, 1, 2][k % 3]], s.t(b, k * .25), .1, .55 + (.35 if k % 4 == 0 else 0), .2 + g * .15, -.5 + .5 * (k % 3))
            if g: s.tut('trb', c, b, 1, 3, 80 + g * 9, .92)
            if g > 1: s.yaygin(akor(c, 3) + [kok(c, 4)], s.t(b), s.v * s.b, .85)
        for k in range(8): s.davul(s.t(o + len(ak) - 1, 2 + k * .25), .4 + k * .1, 60 + k * 5)
    s.carp(0, 1.1)
    for i, c in enumerate(['F#m', 'G', 'F#m', 'C#']): s.nota('can', kok(c, 4), s.t(i), 5 * s.b, 100); s.nota('can', kok(c, 4) + 7, s.t(i, 2), 4 * s.b, 78); s.tut('org', c, i, 1, 3, 60 + i * 6); s.tut('kor', c, i, 1, 3, 72 + i * 6); ost(s, 'pno', pn, c, i, 5, 66 + i * 5, .5, 1.5); s.braam(kok(c, 2) if kok(c, 2) < 42 else kok(c, 1), s.t(i), 1.5, .7); s.davul(s.t(i), 1, 48); s.tut('tre', c, i, 1, 5, 50 + i * 8)
    s.yuksel(s.t(2), s.t(4), 1); s.carp(s.t(4), 1.2); bolum(4, A, 0); s.ezgi('hrn', m1, 4, 0, 102); s.yuksel(s.t(11), s.t(12), .8); s.carp(s.t(12), 1.2); bolum(12, A, 1); s.ezgi('hrn', m1, 12, 0, 112); s.ezgi('trp', m1, 12, 0, 98); s.ezgi('kem', m1, 12, 1, 94); s.yuksel(s.t(18), s.t(20), 1)
    s.carp(s.t(20), 1.3); bolum(20, B, 2); s.ezgi('hrn', m2, 20, 0, 116); s.ezgi('trp', m2, 20, 0, 104); s.ezgi('kem', m2, 20, 0, 106, 1, (12,)); s.ezgi('kor', m2, 20, 0, 104)
    for i, c in enumerate(['F#m', 'G', 'F#m', 'C#7']): b = 28 + i; s.nota('can', kok(c, 4), s.t(b), 5 * s.b, 100); s.tut('kor', c, b, 1, 4, 78 + i * 6); s.tut('org', c, b, 1, 3, 62 + i * 8); ost(s, 'pno', pn, c, b, 5, 74 + i * 5, .5, 1.5); s.braam(kok(c, 2) if kok(c, 2) < 42 else kok(c, 1), s.t(b), 1.5, .85); s.davul(s.t(b), 1.1, 48); s.davul(s.t(b, 2.5), .7, 52)
    s.carp(s.t(28), 1.1); s.yuksel(s.t(29), s.t(32), 1.2); s.carp(s.t(32), 1.4); bolum(32, B, 3); s.ezgi('hrn', m2, 32, 0, 120); s.ezgi('trp', m2, 32, 0, 112, 1, (-12,)); s.ezgi('kem', m2, 32, 0, 112, 1, (12,)); s.ezgi('kor', m2, 32, 0, 112, 1, (-12,))
    s.carp(s.t(40), 1.4); s.braam(nt('F#1'), s.t(40), 3.4, 1); s.tut('org', 'F#m', 40, 2, 3, 90); s.tut('kor', 'F#m', 40, 2, 4, 96); [s.nota('can', nt('F#4'), s.t(40 + i), 5 * s.b, 96 - i * 14) for i in range(3)]; return s.bitir('boss_moon', 3, SAVAS, sonme=3)
HEPSI = {'menu': menu, 'dev': dev, 'firtina': firtina, 'ay': ay}
def go(k): return HEPSI[k]()
if __name__ == '__main__':
    os.environ.setdefault('OMP_NUM_THREADS', '1')
    with Pool(2) as p:
        for r in p.imap_unordered(go, sys.argv[1:] or list(HEPSI)): print(r, flush=True)
