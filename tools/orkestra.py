"""Gerçek orkestra kayıtlarından çalan küçük örnekleyici.
Kaynak: VSCO 2 Community Edition (Versilian Studios, CC0) Renoise paketi. Açılmış .xrni klasörlerinin yeri VSCO ortam değişkeniyle verilir
(her çalgı: <VSCO>/<Ad>/Instrument.xml + SampleData/*.flac). Koro, MuseScore General (MIT) örneklerinden fluidsynth ile bir kez kaydedilir."""
import glob, os, re, subprocess, tempfile, zlib, numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfilt
import sentez
SR = 44100; VSCO = os.environ.get('VSCO', '/tmp/vsco'); SF = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
def flt(x, t, f, n=2): return sosfilt(butter(n, f, t, fs=SR, output='sos'), x, axis=0)
def raf(x, f, db): return x + flt(x, 'high', f, 1) * (10 ** (db / 20) - 1)
class Ornek:
    __slots__ = ('y', 'taban', 'v0', 'v1', 'alt', 'ust', 'kes')
def _oku(yol): x, sr = sf.read(yol, always_2d=True, dtype='float32'); return x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)
class Calgi:
    """tur: 'uzun' (tutulan ses), 'kisa' (vuruş). Her örnek kendi atağına göre kırpılır ve yüksekliği eşitlenir."""
    kasa = {}
    def __new__(c, ad, uzun=True):
        k = (ad, uzun)
        if k not in c.kasa: c.kasa[k] = o = object.__new__(c); o.kur(ad, uzun)
        return c.kasa[k]
    def kur(s, ad, uzun):
        ad, _, y = ad.partition('#'); yalniz = {int(a) for a in y.split(',')} if y else None  # 'GM-StylePerc#36': yalnız büyük davul kayıtları
        d = f'{VSCO}/{ad}'; x = open(d + '/Instrument.xml', encoding='utf8', errors='replace').read(); ds = sorted(glob.glob(d + '/SampleData/*'), key=lambda f: int(re.search(r'Sample(\d+)', os.path.basename(f))[1])); s.o = []; s.uzun = uzun; s.ad = ad; g = lambda q, t: int(re.search(f'<{t}>([^<]*)</{t}>', q)[1])
        for i, q in enumerate(re.findall(r'<Sample>(.*?)</Sample>', x, re.S)):
            ad1 = re.search('<Name>([^<]*)', q)[1]; assert ad1 in ds[i], (ad1, ds[i])  # 0.7.2'ye kadar 'Sample100' < 'Sample11' sıralaması yüzünden davul yerine örs ve üçgen çalıyordu
            if yalniz and g(q, 'BaseNote') not in yalniz: continue
            o = Ornek(); o.y = ds[i]; o.taban = g(q, 'BaseNote') + (.75 if ad == 'Timpani' and g(q, 'BaseNote') == 46 else 0); o.alt = g(q, 'NoteStart'); o.ust = g(q, 'NoteEnd'); o.v0 = g(q, 'VelocityStart'); o.v1 = g(q, 'VelocityEnd'); o.kes = None; s.o.append(o)
    def yukle(s, o):
        if o.kes is None:
            y = _oku(o.y) if isinstance(o.y, str) else o.y; e = uniform_filter1d(np.abs(y).max(1), 256); m = e.max(); i = int(np.argmax(e > m * (.05 if s.uzun else .035))); i = max(0, i - 130); y = y[i:].copy(); e = e[i:]
            if s.uzun:  # yayların ağır girişi: kararlı düzeyin %45'ine varılan yer 'hızlı giriş' noktasıdır
                o.kes = int(np.argmax(e > m * .45)); r = np.sqrt((y[o.kes:o.kes + 2 * SR] ** 2).mean()); y /= r + 1e-9; y *= .1
            else: o.kes = 0; y /= np.sqrt(uniform_filter1d((y ** 2).mean(1), 2205).max()) + 1e-9; y *= .1
            y -= y.mean(0); y[:110] *= np.linspace(0, 1, 110)[:, None]; o.y = y
        return o
    def sec(s, p, v, rng):
        a = [o for o in s.o if o.v0 <= v <= o.v1] or s.o; m = min(abs(o.taban - p) for o in a); b = [o for o in a if abs(o.taban - p) == m]; return s.yukle(b[int(rng.integers(len(b)))])
def oran(y, r, n):
    """kübik ara değerle perde kaydırma; n çıktı örneği"""
    t = np.arange(n) * r; t = t[t < len(y) - 3]; i = t.astype(np.int64); f = (t - i).astype(np.float32)[:, None]; a = y[np.maximum(i - 1, 0)]; b = y[i]; c = y[i + 1]; d = y[i + 2]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
GM = {'KoroAh': (52, 36, 85, 7), 'KoroOh': (53, 36, 85, 7), 'Gitar': (24, 40, 86, 5), 'Kaval': (75, 55, 92, 6), 'Ney': (77, 50, 86, 6)}
class Koro(Calgi):
    """MuseScore General (MIT) çalgısının perde perde kaydı: koro, klasik gitar, kaval, ney"""
    def kur(s, ad, uzun):
        s.ad = ad; s.uzun = uzun; s.o = []; prog, p0, p1, sn = GM[ad]; import mido
        ps = list(range(p0, p1, 3)); yol = f'{VSCO}/_{ad}.wav'; ar = sn + 1.5
        if not os.path.exists(yol):
            with tempfile.TemporaryDirectory() as d:
                m = mido.MidiFile(ticks_per_beat=1000); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=1000000)); t.append(mido.Message('program_change', program=prog))
                for p in ps: t.append(mido.Message('note_on', note=p, velocity=100)); t.append(mido.Message('note_off', note=p, time=sn * 1000)); t.append(mido.Message('note_off', note=p, time=1500))
                m.save(d + '/a.mid'); subprocess.run(['fluidsynth', '-ni', '-r', str(SR), '-g', '.5', '-R', '0', '-C', '0', '-O', 'float', '-T', 'wav', '-F', yol, SF, d + '/a.mid'], check=True, capture_output=True)
        x = _oku(yol)
        for i, p in enumerate(ps): o = Ornek(); o.taban = p; o.v0 = 0; o.v1 = 127; o.alt = o.ust = p; o.kes = None; o.y = x[int(i * ar * SR):int((i * ar + sn) * SR)]; s.o.append(o)
_ir = {}
def salon(s):
    """konser salonu: erken yansımalar + tizleri erken sönen kuyruk"""
    if s not in _ir:
        n = int(s * SR); t = np.arange(n) / SR; g = np.random.default_rng(3); ham = g.normal(size=(n, 2)); ir = np.zeros((n, 2))
        for a, b, k in ((140, 450, 1.05), (450, 1500, 1), (1500, 4000, .72), (4000, 9000, .4)): ir += flt(ham, 'band', [a, b]) * np.exp(-6.9 * t / (s * k))[:, None]
        ir *= np.minimum(1, t / .035)[:, None] ** .7
        for d, v in ((.017, .5), (.023, .45), (.031, .38), (.043, .3), (.057, .24)): ir[int(d * SR), 0] += v * 7; ir[int((d + .005) * SR), 1] += v * 7
        _ir[s] = ir / np.sqrt((ir ** 2).sum(0))
    return _ir[s]
def gurluk(z):
    q = flt(raf(z, 1500, 4), 'high', 40); w = 17640; c = np.cumsum((q ** 2).sum(1)); p = (c[w::w // 2] - c[:-w][::w // 2][:len(c[w::w // 2])]) / w; L = -.691 + 10 * np.log10(p + 1e-12); p = p[L > -60]; m = -.691 + 10 * np.log10(p.mean()); p = p[(-.691 + 10 * np.log10(p)) > m - 10]; return -.691 + 10 * np.log10(p.mean())
def sinir(y, tv):
    """ileri bakan yumuşak sınırlayıcı: kırpma ve distorsiyon yok"""
    g = np.minimum(1, tv / (maximum_filter1d(np.abs(y).max(1), 441, mode='wrap') + 1e-9)); g = -maximum_filter1d(-g, 881, mode='wrap'); g = uniform_filter1d(uniform_filter1d(g, 441, mode='wrap'), 441, mode='wrap'); return y * g[:, None]

AD = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def nt(s): m = re.match(r'([A-G])([#b]*)(-?\d)', s); return AD[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)
AK = {'': (0, 4, 7), 'm': (0, 3, 7), '5': (0, 7, 12), 'd': (0, 3, 6), 's': (0, 5, 7), 'M7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), '7': (0, 4, 7, 10), 'b': (0, 1, 7), '9': (0, 4, 7, 14), 't': (0, 6, 12), '+': (0, 4, 8)}
def akor(s, o): m = re.match(r'([A-G][#b]?)(.*)', s); r = nt(m[1] + str(o)); return [r + i for i in AK[m[2]]]
def kok(s, o): return akor(s, o)[0]
# çalgı adı: (örnek kümesi, uzun mu, bırakma süresi)
CAL = {'kem': ('ViolinEnsSusVib', 1, .22), 'kemp': ('ViolinEnsSusVib-Quiet', 1, .3), 'kemk': ('ViolinEnsSpic', 0, .12), 'kemt': ('ViolinEnsTrem', 1, .25), 'kemz': ('ViolinEnsPizz', 0, .3), 'viy': ('ViolaEnsSusVib', 1, .22), 'viyp': ('ViolaEnsSusVib-Quiet', 1, .3), 'viyk': ('ViolaEnsSpic', 0, .12), 'viyt': ('ViolaEnsTrem', 1, .25), 'viyz': ('ViolaEnsPizz', 0, .3),
    'cel': ('CelloEnsSusVib', 1, .22), 'celp': ('CelloEnsSusVib-Quiet', 1, .3), 'celk': ('CelloEnsSpic', 0, .14), 'celz': ('CelloEnsPizz', 0, .35), 'celt': ('CelloEnsTrem', 1, .25), 'kon': ('ContrabassSusVB', 1, .22), 'konk': ('ContrabassSpic', 0, .16), 'kont': ('ContrabassTrem', 1, .3), 'solo2': ('SViolinVib', 1, .16), 'insan2': ('KoroAh', 1, .3), 'konz': ('ContrabassPizz', 0, .4), 'solo': ('SViolinVib', 1, .16),
    'kor': ('FHornSus', 1, .18), 'kork': ('FHornStac', 0, .2), 'trp': ('TrumpetSusVib', 1, .12), 'trpk': ('TrumpetStac', 0, .14), 'trb': ('TromboneSus', 1, .14), 'trbk': ('TromboneStac', 0, .16), 'tub': ('TubaSus', 1, .14), 'tubk': ('TubaStac', 0, .18), 'flt': ('FluteSusVib', 1, .12), 'fltk': ('FluteStac', 0, .12), 'obo': ('OboeSusVib', 1, .12), 'kla': ('ClarinetSus', 1, .12), 'klak': ('ClarinetStac', 0, .12), 'fag': ('BassoonVib', 1, .12), 'fagk': ('BassoonStac', 0, .14), 'pik': ('PiccoloSus', 1, .1),
    'arp': ('Harp', 0, 1.6), 'cln': ('Glockenspiel', 0, 1.5), 'can': ('TubularBells', 0, 4), 'mar': ('Marimba', 0, .5), 'pno': ('UprightPiano', 0, .5), 'org': ('OrganLoud', 1, .3), 'orgp': ('OrganLoudPedal', 1, .3), 'tim': ('Timpani', 0, 1.6), 'timr': ('TimpaniRolls', 1, .5), 'per': ('GM-StylePerc', 0, 3), 'per2': ('GM-StylePerc', 0, 3), 'dav': ('GM-StylePerc#36', 0, 2.2), 'dav2': ('GM-StylePerc#36', 0, 1.6), 'git': ('Gitar', 0, .7), 'kav': ('Kaval', 1, .16), 'ney': ('Ney', 1, .2), 'insan': ('KoroAh', 1, .3), 'insano': ('KoroOh', 1, .35)}
# Müzikte yasak: madeni ya da çınlayan her kayıt. Davullar yalnız büyük davul kaydından çalar; perdesi kaysa da başka kayda düşmez.
MADENI = {'cln', 'can', 'mar', 'pno', 'tim', 'timr', 'per', 'per2', 'arp', 'zil', 'gong', 'ors', 'tef', 'trm', 'tom'}
class Eser:
    """Notaları toplar, gerçek örneklerle çalar, salon ekler; kuyruk başa sarıldığı için döngü dikişsizdir."""
    def __init__(s, bpm, olcu, vurus=4): s.b = 60 / bpm; s.v = vurus; s.L = int(round(olcu * vurus * s.b * SR)); s.n = s.L + int(6.5 * SR); s.k = {}; s.oto = {}
    def t(s, o, v=0): return (o * s.v + v) * s.b
    def nota(s, c, p, t, d, v): s.k.setdefault(c, []).append((t, p, d, v))
    def ezgi(s, c, tx, o, ok=0, v=90, bag=1.0, kat=()):
        for ci in c.split():
            x = 0
            for q in tx.split():
                if q == '|': continue
                a, d = q.split(':'); d = float(d)
                if a != '-':
                    for i in (0, *kat): s.nota(ci, nt(a) + 12 * ok + i, s.t(o, x), d * s.b * bag, v + (5 if x % s.v == 0 else 0))
                x += d
    def tut(s, c, ak, o, d=1, ok=4, v=70, bag=1.0, ses=None):
        for p in (akor(ak, ok) if ses is None else [akor(ak, ok)[i % 3] + 12 * (i // 3) for i in ses]): s.nota(c, p, s.t(o), d * s.v * s.b * bag, v)
    def ost(s, c, des, ak, o, ok=3, v=88, adim=.5, bag=.9, vur=4, bas=0, son=None):
        a = akor(ak, ok)[:3]; a = a + [q + 12 for q in a] + [q + 24 for q in a]
        for i in range(int((son or s.v) / adim)):
            q = des[i % len(des)]
            if q is not None: s.nota(c, a[q], s.t(o, bas + i * adim), adim * s.b * bag, v + (12 if i % vur == 0 else 0))
    def rit(s, tx, o, f, adim=.25, v=1):
        for i, c in enumerate(tx.replace(' ', '')):
            if c != '.': f(s.t(o, i * adim), v * {'X': 1.12, 'o': .5}.get(c, .8))
    def per(s, p, t, v=90, c='per'): s.nota(c, p, t, 3, v)
    def davul(s, t, v=1, f=0, k=3, c='dav'):
        """davul topluluğu: aynı vuruş k davulcuda birkaç ms ve küçük akort farkıyla"""
        for j in range(k): s.nota(c, 36 + f + s.rng.uniform(-.35, .35), t + abs(s.rng.normal(0, .007)), 2.2, 118 * min(1.08, v) - 6 * j)
    rng = np.random.default_rng(11)
    def nabiz(s, der=.42, son=.16):
        """vuruş geldikçe pedleri ve bası kısan modern soluk"""
        g = np.ones(s.n); m = int(.6 * SR); e = np.exp(-np.arange(m) / SR / son); e[:220] *= np.linspace(0, 1, 220)
        for t, _, _, v in s.k.get('kik', []): i = int(t * SR); g[i:i + m] = np.minimum(g[i:i + m], 1 - der * min(1, v / 100) * e[:max(0, s.n - i)][:len(g[i:i + m])])
        return g[:, None]
    def ses(s, c):
        if c in sentez.CALGI:
            y = np.zeros((s.n, 2), np.float32)
            for t, p, d, v in s.k[c]: i = int(max(0, t) * SR); w = sentez.cal(c, p, d, v)[:s.n - i]; y[i:i + len(w)] += w
            return y
        ad, uz, brk = CAL[c]; k = (Koro if ad in GM else Calgi)(ad, bool(uz)); y = np.zeros((s.n, 2), np.float32); rng = np.random.default_rng(zlib.crc32(c.encode()))
        for t, p, d, v in sorted(s.k[c]):
            t = max(0, t + rng.normal(0, .006 if uz else .004)); v = float(np.clip(v + rng.normal(0, 3), 8, 127)); q = p + rng.normal(0, .025); o = k.sec(round(p), v, rng); r = 2 ** ((q - o.taban) / 12); g = (v / 100) ** 1.7; bi = brk; i = int(t * SR)
            if uz:
                hiz = d < 1.3; bas = max(0, int(o.kes - (.07 if hiz else .22) * SR)); z = o.y[bas:]; n = int((d + bi) * SR); az = int((.035 if hiz else .09) * SR); w = oran(z, r, n)
                while len(w) < n:  # uzun nota: örnek kendi içinde yumuşak geçişle uzatılır
                    m = int(.6 * SR); e = oran(z[int(.8 * SR):], r, n - len(w) + m)
                    if len(w) < m * 2 or len(e) < m * 1.5: break
                    u = np.linspace(0, 1, m)[:, None]; w = np.concatenate([w[:-m], w[-m:] * np.sqrt(1 - u) + e[:m] * np.sqrt(u), e[m:]])
                w = w.copy(); az = min(az, len(w)); w[:az] *= np.sin(np.linspace(0, np.pi / 2, az))[:, None]
            else: w = oran(o.y, r, int((max(d, .05) + bi) * SR)).copy()
            m = min(len(w), int(bi * SR)); w[-m:] *= (np.cos(np.linspace(0, np.pi, m)) * .5 + .5)[:, None]; w = w[:s.n - i]; y[i:i + len(w)] += w * g
        return y
    def cal(s, ad, kanal, seda=2.6, lufs=-16.5, oda=.55, hiz='144k', bit=0):
        """bit: saniye. Verilirse parça ortasından başa sarılmaz; son akor bu süre içinde salonda söner ve döngü sessizlikten başlar (telefonlarda döngü yerindeki kesinti duyulmaz)."""
        from concurrent.futures import ThreadPoolExecutor
        out = np.zeros((s.n, 2)); isl = np.zeros((s.n, 2)); eks = set(s.k) - set(kanal); assert not eks, eks; assert not set(s.k) & MADENI, 'müzikte madeni ses olmaz'
        for c, a in kanal.items():
            if c not in s.k: continue
            x = flt(s.ses(c), 'high', a.get('hp', 32)); g = np.sqrt((x ** 2).mean(1)); act = g[g > g.max() * .03]; x = x / (np.sqrt((act ** 2).mean()) + 1e-9) * 10 ** (a['db'] / 20)
            if 'yan' in a: x = x * s.nabiz(a['yan'])
            if 'oto' in a: x *= np.interp(np.arange(s.n) / SR, [s.t(o) for o, _ in a['oto']], [10 ** (q / 20) for _, q in a['oto']])[:, None]
            if 'tiz' in a: x = raf(x, a.get('tf', 3000), a['tiz'])
            if 'bas' in a: x = x + flt(x, 'low', 110, 1) * (10 ** (a['bas'] / 20) - 1)
            o = x.mean(1, keepdims=True); x = o + (x - o) * a.get('gen', 1); p = a.get('pan', 0); x = x * np.array([1 - max(0, p), 1 + min(0, p)]); out += x; isl += x * a.get('sal', .5)
        ir = salon(seda); w = np.stack([fftconvolve(flt(isl[:, i], 'high', 130), ir[:, i])[:s.n] for i in (0, 1)], 1); y = out + w * oda
        if bit: m = min(s.n, s.L + int(bit * SR)); y = y[:m].copy(); w = min(m, int(bit * .8 * SR)); y[-w:] *= (np.cos(np.linspace(0, np.pi, w)) * .5 + .5)[:, None]
        else: y = np.concatenate([y[s.L:] , np.zeros((max(0, 2 * s.L - s.n), 2))])[:s.L] + y[:s.L]  # kuyruk başa sarılır
        y = flt(np.concatenate([y[-SR:], y]), 'high', 38, 3)[SR:]; y -= flt(y, 'band', [220, 420], 1) * .14; y = raf(y, 5200, 1.2)
        # hafif, yavaş düzey eşitleme (parça içi uçurumları azaltır, pompalamaz)
        en = np.sqrt(np.maximum(0, uniform_filter1d((y ** 2).mean(1), SR, mode='wrap'))) + 1e-6; hed = np.percentile(en, 80); y *= np.clip((hed / en) ** .28, .75, 1.0 if bit else 1.35)[:, None]
        for _ in range(3): y *= 10 ** ((lufs - gurluk(y)) / 20); y = sinir(y, 10 ** (-1.5 / 20))
        return yaz(y, ad, hiz)
def yaz(y, ad, hiz='144k', OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'public', 'audio')):
    with tempfile.TemporaryDirectory() as d: sf.write(d + '/b.wav', y, SR, subtype='PCM_24'); f = f'{OUT}/{ad}.mp3'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/b.wav', '-codec:a', 'libmp3lame', '-b:a', hiz, f], check=True)
    return f'{ad} {len(y) / SR:.0f}s {os.path.getsize(f) // 1024}KB gürlük {gurluk(y):.1f} tepe {20 * np.log10(np.abs(y).max()):.1f}'
