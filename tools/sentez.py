"""Modern katman: synth bas, geniş testere dişi pedler, sinema vuruşları. Ses kayıt değil, hesapla üretilir; bütün sesler özgündür.
Süzgeç, harmoniklerin genliğini zamanla değiştirerek kurulur: katlanma (aliasing) ve cızırtı oluşmaz."""
import zlib, numpy as np
from scipy.signal import butter, sosfilt
SR = 44100
def flt(x, t, f, n=2): return sosfilt(butter(n, f, t, fs=SR, output='sos'), x, axis=0)
hz = lambda p: 440 * 2 ** ((p - 69) / 12)
def kose(n, atak, birak): e = np.ones(n); a = max(8, min(n // 2, int(atak * SR))); r = max(8, min(n // 2, int(birak * SR))); e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2; e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2; return e
def testere(p, n, kes, ses=5, ayar=.1, en=1., tur='s', q=.0, tiz=7000, tit=0, faz=0):
    """ses kadar hafif akortsuz testere (s) ya da kare (k) dalga; kes: zamanla değişen alçak geçiren köşe (Hz)"""
    rng = np.random.default_rng(zlib.crc32(f'{p:.2f}{ses}{faz}'.encode())); t = np.arange(n) / SR; m = max(8, n // 128); u = np.linspace(0, n - 1, m); kc = kes(u / SR); out = np.zeros((n, 2), np.float32); ny = min(tiz, 16000)
    for i in range(ses):
        o = 0 if ses == 1 else (i / (ses - 1) * 2 - 1); f = hz(p + o * ayar + rng.uniform(-.008, .008)); fi = 2 * np.pi * f * t + rng.uniform(0, 6.28)
        if tit: fi = fi + tit * np.sin(2 * np.pi * 5.1 * t + i) * np.minimum(1, t / .5)
        z = np.exp(1j * fi).astype(np.complex64); w = np.ones(n, np.complex64); y = np.zeros(n, np.float32)
        for k in range(1, int(ny / f) + 1):
            w = w * z
            if tur == 'k' and k % 2 == 0: continue
            r = k * f / kc; g = 1 / np.sqrt(1 + r ** 4) * (1 + q * np.exp(-((r - 1) * 4) ** 2)) / k
            if g.max() * k < 4e-3: break
            y += w.imag * np.interp(np.arange(n), u, g).astype(np.float32)
        s = o * en * (1 if i % 2 else -1); out[:, 0] += y * np.sqrt((1 - s) / 2); out[:, 1] += y * np.sqrt((1 + s) / 2)
    return out / np.sqrt(ses)
def sus(d): return lambda t: d
def dus(a, b, h): return lambda t: b + (a - b) * np.exp(-t / h)
def gur(n, tohum): return np.random.default_rng(tohum).normal(size=(n, 2)).astype(np.float32)
# her çalgı: f(perde, süre sn, güç 0..1.3) -> stereo
def syb(p, d, v):  # nabız gibi atan bas
    n = int((d + .06) * SR); y = testere(p, n, dus(500 + 1900 * v, 210, .09), 3, .06, .35, q=.5, tiz=3600) + .55 * testere(p, n, dus(420, 170, .1), 1, 0, 0, 'k', tiz=900); return np.tanh(y * .75) * kose(n, .003, .05)[:, None] * v
def ree(p, d, v):  # uzun, dönen karanlık bas
    n = int((d + .18) * SR); t0 = .5 * d; y = testere(p, n, lambda t: 260 + 520 * v * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2, 4, .16, .7, q=.3, tiz=2600); return np.tanh(y * .7) * kose(n, .03, .16)[:, None] * v
def syp(p, d, v):  # geniş ped
    n = int((d + .5) * SR); return testere(p, n, lambda t: 500 + 1500 * v * np.minimum(1, t / max(.4, d * .6)), 7, .15, 1, tiz=5200) * kose(n, .3, .5)[:, None] * v
def syl(p, d, v):  # ezgi testeresi
    n = int((d + .16) * SR); return testere(p, n, dus(4200, 2300, .3), 7, .13, .9, tiz=6500, tit=.12) * kose(n, .018, .15)[:, None] * v
def sye(p, d, v):  # onaltılık nabız
    n = int((max(d, .1) + .14) * SR); t = np.arange(n) / SR; return testere(p, n, dus(350 + 3200 * v * v, 260, .07), 5, .11, .95, q=.35, tiz=6000) * (kose(n, .004, .1) * np.exp(-t / .2))[:, None] * v
def alt(p, d, v):  # alt bas: telefonda da duyulsun diye üst harmonikli
    n = int((d + .1) * SR); t = np.arange(n) / SR; x = 2 * np.pi * hz(p) * t; y = np.sin(x) + .32 * np.sin(2 * x) + .16 * np.sin(3 * x) + .06 * np.sin(4 * x); return np.repeat((y * kose(n, .012, .1) * v)[:, None], 2, 1)
def brm(p, d, v):  # boru gibi yükselip çöken dev ses
    n = int((d + .5) * SR); f = lambda t: 160 + 1500 * v * np.minimum(1, t / .11) * np.exp(-np.maximum(0, t - .11) / (d * .55)); y = testere(p, n, f, 6, .17, .8, q=.3, tiz=4200) + .8 * testere(p + 12, n, f, 5, .13, 1, tiz=4200) + .5 * testere(p + 7, n, f, 4, .1, .6, tiz=3000); return np.tanh(y * .8) * kose(n, .035, .6)[:, None] * v
def drb(p, d, v):  # darbe: yere inen alt ses ve boğuk patlama
    n = int(3.2 * SR); t = np.arange(n) / SR; f = 34 + 78 * np.exp(-t / .16); x = 2 * np.pi * np.cumsum(f) / SR; y = (np.sin(x) + .3 * np.sin(2 * x)) * np.exp(-t / .75); g = flt(gur(n, 5), 'low', 620, 2) * np.exp(-t / .22)[:, None] * 1.7 + flt(gur(n, 6), 'band', [500, 2600], 1) * np.exp(-t / .05)[:, None] * .5; return (y[:, None] + g) * kose(n, .002, .5)[:, None] * v
def yks(p, d, v):  # yükseliş: darbe öncesi soluk
    n = int((d + .03) * SR); u = np.linspace(0, 1, n); out = np.zeros((n, 2)); g = gur(n, 9)
    for f, m in ((300, .15), (600, .35), (1100, .55), (1900, .75), (3000, .95)): out += flt(g, 'band', [f * .7, f * 1.35], 1) * np.exp(-((u - m) / .2) ** 2)[:, None]
    y = testere(p, n, lambda t: 250 + 2600 * (t / d) ** 2, 5, .2, 1, tiz=4500); return (out * 1.1 + y * .55) * (u ** 2.2 * kose(n, .02, .03))[:, None] * v
def kik(p, d, v):  # derin, kısa vuruş
    n = int(.5 * SR); t = np.arange(n) / SR; f = 47 + 135 * np.exp(-t / .028); x = 2 * np.pi * np.cumsum(f) / SR; y = np.tanh((np.sin(x) * np.exp(-t / .16)) * 1.7) + .28 * flt(gur(n, 3)[:, 0], 'band', [900, 3600], 1) * np.exp(-t / .006); return np.repeat((y * kose(n, .001, .1) * v)[:, None], 2, 1)
def snr(p, d, v):  # büyük, kalın trampet
    n = int(.75 * SR); t = np.arange(n) / SR; f = 172 + 60 * np.exp(-t / .02); x = 2 * np.pi * np.cumsum(f) / SR; y = np.sin(x) * np.exp(-t / .1) * .9 + np.sin(x * 1.6) * np.exp(-t / .06) * .35; g = flt(gur(n, 4), 'band', [700, 4600], 1); g = g / g.std() * .42 * (np.exp(-t / .13) * .8 + .3 * np.exp(-t / .3))[:, None]; return (y[:, None] + g) * kose(n, .001, .3)[:, None] * v
def tko(p, d, v):  # dev deri davul (taiko): zarın kendi kipleri çabuk söner, geriye çınlama kalmaz
    n = int(1.15 * SR); t = np.arange(n) / SR; f = hz(p) * (1 + .5 * np.exp(-t / .016)); x = 2 * np.pi * np.cumsum(f) / SR; y = np.sin(x) * np.exp(-t / .26) + .42 * np.sin(1.59 * x) * np.exp(-t / .085) + .2 * np.sin(2.14 * x) * np.exp(-t / .045); g = flt(gur(n, 21 + round(p)), 'band', [160, 1500], 1) * np.exp(-t / .02)[:, None] * 1.1 + flt(gur(n, 22), 'low', 420, 2) * np.exp(-t / .09)[:, None] * .9; return (np.tanh(y * 1.25)[:, None] + g) * kose(n, .0012, .3)[:, None] * v
def dum(p, d, v):  # el davulu, orta vuruş
    n = int(.55 * SR); t = np.arange(n) / SR; f = hz(p) * (1 + .3 * np.exp(-t / .02)); x = 2 * np.pi * np.cumsum(f) / SR; y = np.sin(x) * np.exp(-t / .12) + .3 * np.sin(1.59 * x) * np.exp(-t / .04); g = flt(gur(n, 31), 'band', [140, 1100], 1) * np.exp(-t / .014)[:, None] * .7; return (y[:, None] + g) * kose(n, .0012, .2)[:, None] * v
def tek(p, d, v):  # el davulu, kenar vuruşu: parmak ve deri, maden yok
    n = int(.22 * SR); t = np.arange(n) / SR; y = np.sin(2 * np.pi * hz(p) * t) * np.exp(-t / .022); g = flt(gur(n, 33), 'band', [500, 2400], 1) * np.exp(-t / .024)[:, None] * 1.2; return (y[:, None] * .7 + g) * kose(n, .001, .08)[:, None] * v
CALGI = {k: globals()[k] for k in ('tko', 'dum', 'tek', 'syb', 'ree', 'syp', 'syl', 'sye', 'alt', 'brm', 'drb', 'yks', 'kik', 'snr')}
_kasa = {}
def cal(c, p, d, v):
    k = (c, round(p, 2), round(d, 3), round(v / 6)); y = _kasa.get(k)
    if y is None: y = _kasa[k] = CALGI[c](p, d, (round(v / 6) * 6 / 100) ** 1.4).astype(np.float32)
    return y
