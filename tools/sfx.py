"""DraBornSurvival ses efektleri (0.5.0; 0.7.3'te maden, çan ve kılıç çınlamaları çıkarıldı, tren/roket/Zeval sesleri eklendi): gerçek saha/foley kayıtlarının katmanlanmasıyla kurulur; hepsi CC0 (liste: tools/web/lisanslar.txt).
Kullanım: KAYNAK=<opengameart klasörleri> VSCO=<açılmış VSCO 2 CE> python3 tools/sfx.py
Çıktı: client/public/audio/sfx.mp3 + client/src/data/sfx.json (ad → [başlangıç, süre]) ve ruzgar.mp3 / yagmur.mp3 ortam kayıtları."""
import glob, json, os, subprocess, sys, tempfile, numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt
import orkestra as O, sentez
SR = 44100; K = os.environ['KAYNAK']; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client'); g = np.random.default_rng(5); _d = {}
def f(x, t, a, n=2): return sosfilt(butter(n, a, t, fs=SR, output='sos'), x)
def ham(yol):
    if yol not in _d:
        kl, ad = yol.split('/'); b = [p for p in glob.glob(f'{K}/{kl}*/**/*', recursive=True) if os.path.basename(p) == ad or os.path.basename(p).split('.mp3.')[0] == ad]; assert b, yol
        _d[yol] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', b[0], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    return _d[yol]
def al(yol, v=1, hiz=1, bas=None, sure=None, lp=11000, hp=45, son=.03, gir=.002, kapi=.02):
    """kaydı kırpar, hızını değiştirir, taban gürültüsünü kapıyla keser, tepeyi v yapar"""
    x = ham(yol); x = x[int((bas or 0) * SR):]; x = x[:int(sure * SR)] if sure else x; e = np.abs(x); m = e.max(); i = 0 if bas is not None else max(0, int(np.argmax(e > m * .06)) - 60); x = x[i:]
    if hiz != 1: t = np.arange(int(len(x) / hiz)) * hiz; x = np.interp(t, np.arange(len(x)), x)
    x = f(f(x, 'high', hp), 'low', min(lp, 20000)); e = np.sqrt(np.maximum(0, uniform_filter1d(x ** 2, 882))); m = e.max(); assert m > 0, (yol, bas, len(x)); x = x * uniform_filter1d(np.clip(e / (m * kapi) - .5, 0, 1), 441); z = np.nonzero(e > m * .012)[0]; x = x[:min(len(x), z[-1] + 900)].copy()
    a = min(len(x) // 4, int(gir * SR)); b = min(len(x) // 2, int(son * SR)); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 1.5; return x / np.abs(x).max() * v
def kat(*a):
    """(zaman, ses) katmanlarını toplar"""
    n = max(int(t * SR) + len(x) for t, x in a); y = np.zeros(n)
    for t, x in a: i = int(t * SR); y[i:i + len(x)] += x
    return y
def oda(x, s=.7, v=.25): ir = O.salon(s).mean(1); w = fftconvolve(x, ir / np.sqrt((ir ** 2).sum())); w[:len(x)] += x / v; return w * v
def tini(cal, *notalar, son=2.0):
    """orkestra çalgısıyla kısa işaret sesi: (zaman, nota, süre, şiddet)"""
    y = np.zeros(int((max(t for t, *_ in notalar) + son + 1) * SR)); ad = O.CAL[cal][0]; k = (O.Koro if ad in O.GM else O.Calgi)(ad, bool(O.CAL[cal][1])); r = np.random.default_rng(3)
    for t, p, d, v in notalar: p = O.nt(p) if isinstance(p, str) else p; o = k.sec(round(p), v, r); w = O.oran(o.y, 2 ** ((p - o.taban) / 12), int((d + .6) * SR)).mean(1); m = min(len(w), int(.6 * SR)); w = w.copy(); w[-m:] *= np.linspace(1, 0, m) ** 2; i = int(t * SR); w = w[:len(y) - i]; y[i:i + len(w)] += w * v / 100
    return y / np.abs(y).max()
def vur(cal, p, v=112, s=1.2): return tini(cal, (0, p, s, v), son=s)
def snt(c, p, d=.4, v=100): return sentez.CALGI[c](p, d, v / 100).mean(1).astype(float)  # hesapla üretilen deri davul
def zarfla(x, *n): return x * np.interp(np.arange(len(x)) / SR, [a for a, _ in n], [b for _, b in n])
def uzat(x, s, gec=.18):
    """kaydı kendi içinde yumuşak geçişle s saniyeye uzatır"""
    m = int(gec * SR); u = np.sin(np.linspace(0, np.pi / 2, m)); y = x.copy()
    while len(y) < s * SR: z = x.copy(); z[:m] *= u; q = np.zeros(len(y) + len(x) - m); q[:len(y)] = y; q[len(y) - m:len(y)] *= u[::-1]; q[len(y) - m:] += z; y = q
    return y[:int(s * SR)]
S = {}
R8, R1, R2, CR, CR2, BF, PU, AG, SW, CL, SH, KE, FZ, FW = '80-cc0-rpg', '100-cc0-sfx', '100-cc0-sfx-2', '80-cc0-creature', '80-cc0-creture', '75-cc0', '37-hits', 'fantasy-weapons', '20-sword', '20-sword', 'swishes', '50-rpg', 'fantozzis', '25-cc0'
MR, TR, AR = 'cc0-deep-monster', 'big-scary', 'monster-or-beast'
# ── adımlar ve kazma ──
for i in range(3):
    n = i + 1; S[f'step_grass{i}'] = kat((0, al(f'{FZ}/Fantozzi-Sand{"LRL"[i]}{n}.flac', .55, .92, lp=5200)), (0, al(f'different/leaves0{1 + i % 2}.ogg', .4, .9 + i * .1, lp=6500))); S[f'step_stone{i}'] = kat((0, al(f'{FZ}/Fantozzi-Stone{"LRL"[i]}{n}.flac', .7, .95, lp=7000)), (0, al(f'{KE}/footstep0{i}.ogg', .5)))
    S[f'step_wood{i}'] = kat((0, al(f'{R2}/sfx100v2_footstep_wood_0{n}.ogg', .9, lp=5000)), (0, al(f'{KE}/footstep0{5 + i}.ogg', .45))); S[f'step_sand{i}'] = al(f'{FZ}/Fantozzi-Sand{"RLR"[i]}{n}.flac', .8, .85, lp=6000); S[f'step_snow{i}'] = kat((0, al(f'{FZ}/Fantozzi-Sand{"RLR"[i]}{n}.flac', .8, .66, lp=3800)), (.02, al(f'{FZ}/Fantozzi-Sand{"LRL"[i]}{n}.flac', .4, .6, lp=3200)))
    S[f'dig_stone{i}'] = kat((0, al(f'{R8}/stones_0{[1, 4, 3][i]}.ogg', .8, .9, sure=.4, lp=8000)), (0, al(f'{BF}/bfh1_rock_hit_01.ogg', .7, .8 + i * .1)), (0, al(f'{BF}/bfh1_hit_0{[6, 7, 8][i]}.ogg', .55, .9)), (.03, al(f'{BF}/bfh1_rock_falling_0{[4, 6, 8][i]}.ogg', .35)))
    S[f'dig_wood{i}'] = kat((0, al(f'{KE}/chop.ogg', .8, .85 + i * .1)), (0, al(f'{BF}/bfh1_wood_hit_0{n}.ogg', .8, .9)), (.02, al(f'{BF}/bfh1_wood_breaking_0{n}.ogg', .35))); S[f'dig_soft{i}'] = kat((0, al(f'{FZ}/Fantozzi-Sand{"RLR"[i]}{n}.flac', .7, .6 + i * .06, lp=4200)), (0, al('different/gravel.ogg', .6, .9 + i * .1, sure=.35, lp=4500)), (0, al(f'{BF}/bfh1_hit_07.ogg', .5, .8 + i * .1)))
# ── silahlar ──
for i in range(5):
    S[f'swing{i}'] = kat((0, al(f'{SH}/swish-{[9, 7, 4, 8, 3][i]}.wav', 1, [.8, .78, .7, .74, .7][i], son=.06)), (.01, al(f'{SH}/swish-{[12, 13, 11, 10, 12][i]}.wav', .55, .85, son=.05)))
    S[f'hit{i}'] = kat((0, al(f'{PU}/hit{[19, 24, 34, 36, 21][i]}', 1, 1.05, son=.08)), (.0, al(f'{BF}/bfh1_hit_0{[6, 8, 3, 7, 2][i]}.ogg', .5)), (.01, al(f'{BF}/bfh1_wood_hit_0{1 + i % 3}.ogg', .3, .8, sure=.3, son=.12, lp=3800)))
for i in range(3):
    S[f'swing_heavy{i}'] = kat((0, al(f'{SH}/swish-{[9, 7, 8][i]}.wav', 1, [.52, .48, .55][i], son=.1)), (.03, al(f'{SH}/swish-{[11, 10, 12][i]}.wav', .5, .55, son=.08))); S[f'swing_fast{i}'] = kat((0, al(f'{SH}/swish-{[10, 11, 12][i]}.wav', 1, [.8, .74, .7][i], son=.04)))
    S[f'stab{i}'] = kat((0, al(f'{SH}/swish-{[13, 12, 10][i]}.wav', .9, .75)), (.05, al(f'{PU}/hit{[25, 32, 12][i]}', .5, 1.2, sure=.3)))
    S[f'crit{i}'] = kat((0, al(f'{PU}/hit{[35, 27, 20][i]}', 1, .9)), (0, snt('tko', 40 + i * 2) * .55), (.01, al(f'{BF}/bfh1_wood_breaking_0{i + 1}.ogg', .4, .7, sure=.5, son=.2, lp=4500)), (.0, al(f'{R1}/slam_0{[4, 2, 6][i]}.ogg', .7)))
    S[f'parry{i}'] = kat((0, al('35-wooden/impactwood07', .9, 1.05 + i * .08, sure=.6, son=.3, lp=5200)), (0, snt('tko', 43 + i * 2) * .5), (0, al(f'{PU}/hit{[19, 24, 34][i]}', .7, .8)), (0, al(f'{R1}/slam_04.ogg', .5)))
for i in range(2): S[f'slam{i}'] = kat((0, al('battle/cannon_hit_1.ogg', .9, .95 + i * .1, sure=1.5, son=.7, lp=5200)), (0, al(f'{PU}/hit19', .8, .7)), (.03, al(f'35-wooden/impactwood{["07", "24"][i]}', .5, .8, sure=.8, son=.3)), (.12, al(f'{BF}/bfh1_rock_falling_0{[3, 9][i]}.ogg', .35, .8)))
S['bow_draw'] = kat((0, al(f'{AG}/sheath-squeeze-04.wav', .5, .9, sure=.7, son=.2, lp=5000)), (.05, al(f'{KE}/creak3.ogg', .3, .7)))
for i in range(3): S[f'bow{i}'] = kat((0, al(f'{SH}/swish-{[13, 12, 11][i]}.wav', .8, .8)), (0, tini('celz', (0, ['E2', 'F2', 'D2'][i], .12, 120), son=.25) * .75), (.01, al(f'{AG}/arrow-feathers-03.wav', .35)), (.0, al(f'{R2}/sfx100v2_wood_hit_02.ogg', .35, 1.3))); S[f'arrow_hit{i}'] = kat((0, al(f'{BF}/bfh1_wood_hit_0{i + 1}.ogg', .9, 1.1, sure=.3)), (0, al(f'{AG}/arrow-return-to-quiver-0{[1, 3, 7][i]}.wav', .4, sure=.18)), (.01, al(f'{BF}/bfh1_wood_breaking_01.ogg', .3)))
S['shoot'] = kat((0, al(f'{R8}/spell_01.ogg', .7, 1.15, lp=7000)), (0, al(f'{SH}/swish-9.wav', .9, .6)))
# ── büyü ve patlama ──
S['cast'] = oda(kat((0, al('magic-spell/magical_3.ogg', .7, 1.15, sure=1.3, son=.5, lp=8000)), (0, al(f'{R8}/spell_02.ogg', .55, .9, lp=8000))), .8, .3)
S['fire'] = kat((0, al(f'{R8}/spell_fire_06.ogg', .8, .85, lp=6500, son=.25, kapi=.05)), (0, al('catching-fire/flame_0.ogg', .8, .8)), (.02, al(f'{R8}/spell_fire_03.ogg', .4, 1, sure=1.1, son=.4, lp=5500, kapi=.05)))
S['ice'] = oda(kat((0, al('freeze-spell/freeze.wav', .8, 1.25, bas=.35, sure=1.5, son=.5, lp=8500, kapi=.05)), (.1, al(f'{BF}/bfh1_glass_breaking_02.ogg', .45, 1.1)), (.25, al(f'{BF}/bfh1_glass_falling_03.ogg', .35))), .7, .3)
t = np.arange(int(.5 * SR)) / SR; ark = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(95 + 40 * f(g.normal(size=len(t)), 'low', 30) * 8) / SR)) * (np.interp(t, np.linspace(0, .5, 26), g.random(26) ** 1.5)) * np.exp(-t * 6)
S['zap'] = kat((0, f(f(ark, 'low', 5200), 'high', 300) * .6), (0, al(f'{R8}/spell_01.ogg', .7, 1.35)), (0, al(f'{BF}/bfh1_hit_05.ogg', .5)))
S['heal'] = oda(kat((0, zarfla(tini('insano', (0, 'D4', 1, 80), (.08, 'A4', 1, 84), (.16, 'D5', 1, 88), (.24, 'F#5', .9, 84), son=1), (0, .5), (.3, 1), (1.6, 0))), (0, tini('viyp', (0, 'D4', 1, 76), (.1, 'F#4', .9, 76), (.2, 'A4', .8, 80), son=1) * .6), (.1, al('magic-spell/magical_2.ogg', .3, 1.2, sure=1, son=.4, lp=7000))), 1.2, .35)
S['explode'] = kat((0, al('chunky/Chunky_Explosion.mp3', 1, 1, bas=.36, sure=2.2, son=1, lp=8000)), (0, al('explosion-0/explosion.wav', .6, .8, lp=6000, son=.4)), (.0, al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', .9, 1.2, sure=1.5, son=.7)), (.25, al(f'{R8}/stones_03.ogg', .25, .8)))
# ── canavar sesleri ──
S['roar_storm'] = oda(kat((0, al(f'{MR}/monster_roar.wav', 1, .72, bas=.2, sure=2.6, son=.8, lp=5500)), (.1, al(f'{AR}/Demon Growl.wav', .6, .7, sure=2, son=.8, lp=4000)), (0, al('battle/ship_destroyed_short.ogg', .4, .8, bas=2, sure=2.4, son=1, gir=.4, lp=1800))), 2, .35)
S['roar_moon'] = oda(kat((0, al(f'{TR}/troll-roars_0.ogg', .9, .72, bas=1.95, sure=1.5, son=.5, lp=6500)), (.03, al(f'{AR}/Beast Growl 2.wav', .8, .6, lp=5500, son=.6)), (0, al(f'{CR2}/roar_05.ogg', .7, .55, son=.4))), 2, .32)
S['roar_beast'] = oda(kat((0, al(f'{CR2}/monster_20.ogg', .9, .78, lp=6500, son=.3)), (.02, al(f'{CR2}/roar_06.ogg', .8, .7)), (.05, al(f'{AR}/Beast Growl 3.wav', .45, .85, sure=1.6, son=.5))), 1.1, .3)
S['howl'] = oda(kat((0, al(f'{CR}/howl.ogg', .9, .42, son=.5, gir=.08)), (.1, al(f'{CR}/howl.ogg', .5, .53, son=.4, gir=.1)), (.05, al(f'{AR}/Demon Call One Voice.wav', .35, 1.1, bas=9.6, sure=1.8, son=.7, gir=.4, lp=2600))), 2.4, .4)
for i in range(3):
    S[f'zombie{i}'] = oda(kat((0, al(f'{CR2}/grunt_0{[6, 7, 9][i]}.ogg', .9, .8 + i * .05, lp=5000)), (.05, al(f'{CR}/troll_0{i + 1}.ogg', .5, .8, lp=5000))), .5, .4); S[f'spider{i}'] = kat((0, al(f'{CR2}/bug_{["05", "12", "08"][i]}.ogg', .8, .8, lp=8500)), (.05, al(f'{CR2}/bug_{["10", "13", "11"][i]}.ogg', .5, .7, lp=8000)))
    S[f'hurt{i}'] = kat((0, al(f'{CR}/hurt_0{[3, 5, 4][i]}.ogg', .9, [1, .95, .9][i], lp=7000)), (0, al(f'{PU}/hit{[33, 28, 22][i]}', .6, 1.1, sure=.35, son=.12))); S[f'animal{i}'] = oda(al(f'{CR}/cute_{["01", "08", "10"][i]}.ogg', .8, [.8, .85, .75][i], lp=6000), .5, .45); S[f'gurr{i}'] = oda(al(f'{AR}/Beast Growl {[5, 3, 4][i]}.wav', .9, .8, sure=1.7, son=.5, lp=4500), .9, .35)
S['die'] = oda(kat((0, al(f'{CR2}/die_03.ogg', .9, .85, lp=6500)), (.28, al(f'{PU}/hit26', .6, .8)), (.3, al(f'{KE}/dropLeather.ogg', .5))), .9, .35)
S['drake'] = oda(kat((0, al(f'{CR2}/monster_17.ogg', .8, .72, lp=8000)), (.02, al(f'{CR2}/roar_04.ogg', .8, .8))), 1.2, .3)
for i in range(2): S[f'wing{i}'] = kat((0, al(f'{KE}/cloth{[1, 3][i]}.ogg', .9, .85, lp=5000)), (.04, al(f'{SH}/swish-{[7, 9][i]}.wav', .6, .35, son=.12)))
# ── ortam olayları ──
S['pull'] = zarfla(kat((0, uzat(al('windy-ambient/windy_ambiance_0.ogg', .8, .7, bas=11, sure=2.4, lp=1400, hp=60, kapi=0), 2.8)), (0, al('cave-in/cave_in_-_starninjas_0.ogg', .45, .55, sure=2.4, lp=1500, son=.6)), (0, zarfla(tini('celt', (0, 'C2', 2.6, 90), (0, 'G2', 2.6, 80))[:int(2.8 * SR)], (0, .3), (2.8, .3)))), (0, 0), (1.3, 1), (2, .9), (2.8, 0))
S['warn'] = kat((0, snt('tko', 36) * .8), (.18, snt('tko', 36, .4, 84) * .7), (0, snt('drb', 36) * .5), (0, tini('trb', (0, 'D2', .9, 110), (0, 'Ab2', .9, 100), son=1.4) * .8))
S['thunder'] = kat((0, al(f'{R2}/sfx100v2_thunder_01.ogg', 1, .95, bas=.85, sure=3.8, son=1.5, lp=6500)), (.02, al('rain-long/rain-thunder.ogg', .8, .95, bas=22.3, sure=3.6, son=1.8, lp=900)))
S['splash'] = kat((0, al('40-cc0-water/splash_02.ogg', .8, lp=8000)), (.03, al('40-cc0-water/splash_11.ogg', .6, .9, lp=8000)))
S['dash'] = kat((0, al(f'{SH}/swish-9.wav', 1, .6, son=.12)), (.03, al(f'{SH}/swish-11.wav', .5, .5, son=.1)), (.02, al(f'{R2}/sfx100v2_air_03.ogg', .3, .8, lp=6000)))
S['chirp'] = (lambda t: np.sin(2 * np.pi * np.cumsum(3100 + 700 * np.sin(2 * np.pi * 13 * t) - 500 * t) / SR) * np.sin(np.pi * np.minimum(1, t / .32)) * (np.sin(2 * np.pi * 6.5 * t) > -.2) * .6)(np.arange(int(.32 * SR)) / SR); S['chirp'] = f(uniform_filter1d(S['chirp'], 60), 'high', 1500)
# ── arayüz ve eşya ──
S['click'] = kat((0, al(f'{R1}/switch_01.ogg', .6, 1.2, lp=6000)), (0, snt('tek', 62, .1, 80) * .35)); S['open'] = kat((0, al(f'{KE}/bookOpen.ogg', .6)), (.03, snt('dum', 55, .1, 70) * .4)); S['close'] = kat((0, al(f'{KE}/bookClose.ogg', .7)), (.02, snt('dum', 50, .1, 70) * .4)); S['error'] = kat((0, snt('dum', 46, .2) * .8), (.12, snt('dum', 42, .2) * .8), (0, tini('fagk', (0, 'C3', .1, 90), (.12, 'Ab2', .16, 90), son=.4) * .6))
S['pickup'] = kat((0, al(f'{R1}/plop_01.ogg', .5, 1.1)), (.05, al(f'{R1}/plop_02.ogg', .4, 1.35)), (.02, tini('viyz', (0, 'A4', .1, 80), son=.3) * .3)); S['coin'] = kat((0, al(f'{R8}/item_coins_02.ogg', .7, .8, lp=4200, son=.2)), (0, al(f'{KE}/dropLeather.ogg', .6))); S['chest'] = kat((0, al(f'{R1}/wooded_box_open.ogg', .8, .85)), (.08, al(f'{KE}/creak2.ogg', .5, .9)), (.1, al('35-wooden/impactwood07', .35, 1.2, sure=.3, son=.15, lp=4000)))
S['level'] = oda(kat((0, snt('tko', 38) * .7), (.3, snt('tko', 38) * .9), (0, tini('trp', (0, 'A4', .14, 96), (.15, 'A4', .13, 98), (.3, 'D5', .9, 108), son=1.3) * .7), (.3, tini('insan', (0, 'D4', .9, 96), (0, 'F#4', .9, 96), (0, 'A4', .9, 96), son=1.3) * .6), (.3, tini('kor', (0, 'D4', .9, 100), (0, 'A4', .9, 100), (0, 'F#4', .9, 95), son=1.3) * .9)), 1.6, .4)
S['quest'] = oda(kat((0, tini('kor', (0, 'D3', .5, 96), (0, 'A3', .5, 92), (.2, 'D4', .9, 104), (.2, 'A3', .9, 98), (.2, 'F#4', .9, 96), son=1.2)), (0, tini('celk', (0, 'D3', .2, 96), (.1, 'D3', .2, 88), (.2, 'D4', .4, 104), son=.8) * .7)), 1.2, .4)
S['craft'] = kat((0, al('35-wooden/impactwood07', .7, 1.2, sure=.35, son=.15, lp=5000)), (.17, al('35-wooden/impactwood07', .8, 1.05, sure=.45, son=.2, lp=5000)), (.17, al(f'{BF}/bfh1_rock_hit_01.ogg', .4, 1.1, lp=6000)), (0, al(f'{R1}/slam_04.ogg', .5)), (.17, al(f'{R1}/slam_04.ogg', .5, 1.1))); S['upgrade'] = oda(kat((0, S['craft'] / np.abs(S['craft']).max() * .8), (.3, tini('kor', (0, 'E3', .8, 100), (0, 'B3', .8, 98), (.12, 'E4', .8, 104), (.12, 'G#4', .8, 100), son=1.2) * .8), (.3, tini('insan', (0, 'E4', .9, 90), (.12, 'B4', .8, 92), son=1.2) * .5), (.3, snt('tko', 40) * .7)), 1.2, .4)
S['eat'] = kat((0, al(f'{CR}/eat_01.ogg', .8, lp=7000)), (.3, al(f'{CR}/eat_04.ogg', .6, lp=7000))); S['drink'] = kat(*[(j * .19, al(f'40-cc0-water/bubble_0{1 + j % 2}.ogg', .8, 1.5 + j * .08, sure=.3, son=.1)) for j in range(3)]); S['pop'] = al(f'{R1}/plop_02.ogg', .8, 1.2)
# ── Volkarth: dev ──
S['dev_kukre'] = oda(kat((0, al(f'{MR}/monster_roar.wav', 1, .5, bas=.1, sure=2.3, son=1, lp=4600)), (.06, al(f'{TR}/troll-roars_0.ogg', .75, .44, bas=1.9, sure=1.6, son=.8, gir=.08, lp=4200)), (.1, al('monster-snarls/monster-snarls_0.ogg', .5, .5, bas=9.9, sure=1.6, son=.7, gir=.1, lp=3600)), (0, al('battle/ship_ram_ship_shortened.ogg', .5, .7, bas=.3, sure=2.6, son=1.2, gir=.2, lp=1100))), 2.8, .38)
S['dev_hirilti'] = oda(kat((0, al(f'{AR}/Beast Growl 4.wav', .9, .6, sure=1.8, son=.8, lp=2600, gir=.1)), (.1, al(f'{CR2}/grunt_06.ogg', .6, .5, lp=2600))), 1.4, .4)
S['dev_adim'] = kat((0, al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', 1, 1.35, sure=1.1, son=.5)), (0, al(f'{CR2}/stomp_01.ogg', .9, .8)), (0, al(f'{PU}/hit19', .5, .55)), (.05, al(f'{BF}/bfh1_rock_falling_02.ogg', .3, .7)))
S['dev_kuyruk'] = kat((0, al(f'{SH}/swish-9.wav', 1, .3, son=.3)), (0, al(f'{SH}/swish-7.wav', .8, .42, son=.2)), (.5, al('35-wooden/impactwood07', .8, .65, sure=1, son=.5)), (.5, al(f'{PU}/hit34', .7, .6)))
S['dev_isir'] = kat((0, al(f'{BF}/bfh1_rock_breaking_03.ogg', .6, .6, lp=6000)), (0, al(f'{PU}/hit24', 1, .6)), (.02, al(f'{CR}/eat_02.ogg', .7, .6)))
# ── Mordahan: ruhsuz kral ──
_gul = np.arange(int(2.7 * SR)) / SR; _gul = .3 + .7 * np.clip(np.sin(2 * np.pi * (4.4 * _gul - .32 * _gul ** 2)) * 1.6 + .4, 0, 1); _g = al(f'{AR}/Demon Growl.wav', 1, .78, sure=2.4, son=.8, lp=5200); _g = _g[:len(_gul)] * _gul[:len(_g)]
S['kral_gul'] = oda(kat((0, _g), (.02, al(f'{AR}/Demon Call.wav', .5, .72, sure=2, lp=4200, son=.9)[:int(2.7 * SR)]), (.05, al(f'{AR}/Demon Call One Voice.wav', .35, .6, sure=1.7, lp=3600, son=.8)), (0, tini('kor', (0, 'C2', 1.6, 96), (0, 'G2', 1.6, 90), son=2.2) * .25)), 2.4, .42)
S['kral_inilti'] = oda(kat((0, al(f'{AR}/Demon Growl.wav', 1, .7, sure=1.6, son=.7, lp=3400, gir=.08)), (.1, al(f'{CR2}/breath_02.ogg', .5, .6, lp=5200, son=.4))), 1.8, .4)
S['kilic_agir'] = kat((0, al(f'{SH}/swish-9.wav', 1, .42, son=.25)), (.02, al(f'{SH}/swish-7.wav', .7, .5, son=.2)), (.16, al(f'{PU}/hit19', .55, .6)), (.05, al(f'{AR}/Spirit Shout.wav', .22, .7, sure=.8, son=.5, lp=3800, gir=.1)))
# ── Ulukoru: kadim ağaç ──
S['agac_kukre'] = oda(kat((0, al(f'{TR}/troll-roars_0.ogg', 1, .5, bas=1.95, sure=1.5, son=.7, lp=3400, gir=.06)), (0, al('battle/ship_ram_ship_shortened.ogg', .8, .62, bas=.2, sure=2.4, son=1.1, gir=.12, lp=2400)), (.15, al(f'{KE}/creak2.ogg', .5, .4, lp=3000))), 2.6, .36)
S['agac_inilti'] = oda(kat((0, al(f'{KE}/creak2.ogg', 1, .38, lp=3200, gir=.05)), (.2, al(f'{KE}/creak2.ogg', .7, .3, lp=2200, gir=.1)), (0, al(f'{AR}/Beast Growl 4.wav', .45, .42, sure=1.4, son=.7, lp=1500, gir=.2))), 1.8, .34)
for j, c in enumerate(('crack02', 'crack03', 'crack05')): S[f'agac_kir{j}'] = kat((0, al(f'35-wooden/{c}', 1, .72, sure=1.2, son=.5)), (.03, al('35-wooden/impactwood07', .8, .6, sure=.9, son=.5)), (0, al(f'{PU}/hit19', .5, .55)), (.12, al(f'{BF}/bfh1_wood_falling_01.ogg', .4, .8, sure=1, son=.4)))
S['yurek_at'] = kat((0, vur('dav', 36, 112, .7) * 1), (0, al(f'{CR2}/stomp_01.ogg', .6, .6, lp=700)), (.24, vur('dav', 36, 90, .8) * .75), (.24, al(f'{CR2}/stomp_01.ogg', .4, .7, lp=700)))
# ── Alazka: anka ──
S['anka_cig'] = oda(kat((0, al(f'{CR}/scream_02.ogg', 1, .62, lp=8200, son=.5)), (.03, al(f'{CR}/scream_01.ogg', .55, .5, lp=6500, son=.5)), (.06, al(f'{MR}/monster_roar.wav', .45, .95, bas=.2, sure=1.6, son=.7, lp=5200)), (0, al(f'{SH}/swish-9.wav', .4, .3, son=.3))), 2.4, .38)
for j in range(2): S[f'kanat_cirp{j}'] = kat((0, al(f'{SH}/swish-{9 - j * 2}.wav', 1, .27, lp=2600, son=.3, gir=.06)), (.04, al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', .5, 1.9, sure=.6, son=.4, lp=900)))
# ── afetler ──
S['deprem'] = zarfla(kat((0, uzat(al('cave-in/cave_in_-_starninjas_0.ogg', .9, .5, lp=2400), 7.2)), (0, uzat(al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', 1, .5, bas=.1, sure=2.4, lp=420, kapi=0), 7.2)), (.8, al('battle/ship_destroyed_1.ogg', .5, .7, bas=3, sure=4, son=2, gir=.6, lp=1500)), *[(1.1 + j * .55, al(f'{BF}/bfh1_rock_falling_0{1 + j}.ogg', .3 + .1 * (j % 3), .6 + .05 * j)) for j in range(8)]), (0, .25), (.9, 1), (4.2, .9), (7.4, 0))
S['goktas_in'] = zarfla(kat((0, uzat(al('fire-crackling/fire-1.wav', .5, .8, kapi=0), 2.4)), (0, uzat(al('wind1/wind2.wav', 1, 1.7, bas=20, sure=6, hp=140, lp=5200, kapi=0), 2.4)), (1.2, al(f'{SH}/swish-9.wav', .8, .22, son=.3, gir=.3))), (0, 0), (.4, .12), (1.7, .7), (2.15, 1), (2.4, 0))
S['goktas_vur'] = oda(kat((0, al('chunky/Chunky_Explosion.mp3', 1, .85, sure=3, son=1.6)), (0, al('explosion-0/explosion.wav', .9, .6)), (.1, al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', .9, .7, sure=2.6, son=1.4)), *[(.35 + j * .17, al(f'{BF}/bfh1_rock_falling_0{1 + j}.ogg', .4 - j * .04, .75 + .08 * j)) for j in range(6)]), 2, .28)
def ton(s, fs, kay): t = np.arange(int(s * SR)) / SR; return sum(np.sin(2 * np.pi * np.cumsum(q * kay(t / s)) / SR + i) / (1 + i * .5) for i, q in enumerate(fs))
S['dev_dolum'] = zarfla(kat((0, ton(2.6, (73.4, 110, 146.8, 220.6, 293), lambda u: .5 + 1.0 * u ** 1.6) * .3), (0, al('earth-element/Earth_Element_Magic_Spell_0.flac', .5, .72, lp=2600)), (.3, uzat(al(f'{R8}/spell_fire_05.ogg', .5, .8, lp=3600, kapi=0), 2.2) * np.linspace(.1, 1, int(2.2 * SR))), (.2, al('magic-spell/magical_4.ogg', .4, 1.0, lp=5000))), (0, 0), (.4, .35), (2.3, 1), (2.62, 0))
S['dev_nefes'] = zarfla(kat((0, uzat(al(f'{R8}/spell_fire_06.ogg', .8, .6, bas=.08, sure=.9, lp=5200, kapi=0), 3, .4)), (0, uzat(al('fire-crackling/fire-1.wav', .8, .8, bas=.4, sure=1.9, lp=1600, kapi=0), 3)), (0, f(np.tanh(ton(3, (110, 110.8, 164.8, 220.9, 329), lambda u: 1 + .012 * np.sin(u * 60)) * 1.2), 'low', 1800) * .32), (0, al('battle/cannon_hit_1.ogg', .8, .7, sure=2.4, son=1.2, lp=2500))), (0, 0), (.05, 1), (2.4, .85), (3, 0))
# ── tren ──
def hava(n, lo, hi, s=1): return f(f(np.random.default_rng(s).normal(size=int(n * SR)), 'high', lo), 'low', hi)
S['ray'] = kat((0, snt('dum', 33, .3, 90) * .8), (.13, snt('dum', 31, .3, 100)), (0, al(f'{CR2}/stomp_01.ogg', .35, .9, lp=420)), (.13, al(f'{CR2}/stomp_01.ogg', .4, .8, lp=420)))
S['duduk'] = oda(zarfla(kat((0, tini('trb', *[(0, p, 1.9, 92) for p in ('D3', 'F3', 'A3', 'C4')], son=1.2)), (0, tini('kla', *[(0, p, 1.9, 96) for p in ('D4', 'F4', 'A4')], son=1.2) * .45), (0, hava(2.2, 500, 2600, 4) * .05)), (0, 0), (.09, 1), (.5, .82), (1.6, .95), (1.95, .6), (2.3, 0)), 1.8, .34)
S['fren'] = zarfla(kat((0, hava(2.4, 260, 2200, 5) * .5), (0, uzat(al('cave-in/cave_in_-_starninjas_0.ogg', .5, .5, lp=700), 2.4))), (0, 0), (.25, .7), (1.2, 1), (2.0, .35), (2.4, 0))
S['kapi'] = kat((0, zarfla(hava(.75, 380, 2600, 6) * .4, (0, 0), (.03, 1), (.3, .45), (.75, 0))), (.5, al('35-wooden/impactwood07', .6, .75, sure=.4, son=.2, lp=1800)), (.5, snt('dum', 36, .2, 80) * .5))
# ── roket ──
S['geri'] = kat((0, snt('tko', 38) * .9), (0, tini('trbk', (0, 'D3', .12, 100), (0, 'A2', .12, 100), son=.6) * .6))
S['patla'] = kat((0, al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', 1, .9, sure=1.8, son=.9)), (0, snt('drb', 36) * .5), (.03, zarfla(hava(1.2, 300, 1800, 7) * .25, (0, 0), (.05, 1), (1.2, 0))))
S['atesle'] = oda(zarfla(kat((0, al('chunky/Chunky_Explosion.mp3', 1, .6, sure=4, son=2, lp=5200)), (.1, al('explosion-0/explosion.wav', .8, .45, lp=3600)), (.2, uzat(al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', 1, .42, bas=.15, sure=2.6, lp=420, kapi=0), 5.4)), (.3, uzat(al('fire-crackling/fire-1.wav', .7, .55, kapi=0, lp=3000), 5.2)), (.2, hava(5.4, 90, 1500, 8) * .22)), (0, .7), (.4, 1), (3.6, .85), (5.6, 0)), 2.6, .32)
# ── Zeval: kara güneş ──
_z = kat((0, al(f'{AR}/Demon Call One Voice.wav', 1, .5, bas=9.4, sure=1.9, son=1.4, gir=.25, lp=3000)), (.1, al(f'{MR}/monster_roar.wav', .9, .36, bas=.1, sure=1.6, son=1.4, gir=.2, lp=2600)), (.25, al(f'{AR}/Demon Growl.wav', .6, .42, sure=1.6, son=1.2, gir=.3, lp=2200)), (0, zarfla(tini('insan', *[(0, p, 3.2, 104) for p in ('Bb2', 'B2', 'F3', 'E4')], son=2), (0, 0), (1.1, 1), (3.0, .8), (4.6, 0)) * .55), (0, zarfla(tini('trb', (0, 'Bb1', 3, 112), (0, 'E2', 3, 104), son=2), (0, .2), (.8, 1), (4.4, 0)) * .6), (.55, snt('drb', 36) * .6))
S['zeval_kukre'] = oda(_z[:int(4.6 * SR)], 3.4, .36)
YUK = {'ray': -22, 'kapi': -21, 'fren': -21, 'duduk': -17, 'geri': -17, 'click': -25, 'open': -24, 'close': -24, 'error': -21, 'pickup': -22, 'coin': -23, 'chirp': -27, 'animal': -22, 'step_': -22, 'dig_': -17, 'level': -18, 'quest': -18, 'heal': -19, 'pop': -22, 'eat': -20, 'drink': -20, 'swing': -17, 'bow_draw': -22, 'chest': -18, 'cast': -17, 'wing': -19, 'upgrade': -18, 'craft': -18}
def usta(k, x):
    """en yüksek 80 ms'lik düzeyi türüne göre eşitler, tepeyi yumuşakça sınırlar"""
    x = f(np.asarray(x, float), 'high', 35); r = 20 * np.log10(np.sqrt(uniform_filter1d(x ** 2, 3528).max()) + 1e-9); h = next((v for a, v in YUK.items() if k.startswith(a)), -13.5); x = x * 10 ** ((h - r) / 20); x = np.concatenate([x, np.zeros(400)])
    q = np.minimum(1, .92 / (maximum_filter1d(np.abs(x), 265) + 1e-9)); x = x * uniform_filter1d(-maximum_filter1d(-q, 265), 177); z = np.nonzero(np.abs(x) > .0012)[0]; x = x[:z[-1] + 200]; e = min(500, len(x) // 4); x[-e:] *= np.linspace(1, 0, e); return x
def ortam(x, L, seviye):
    """uzun ortam kaydı: yavaş dalgalanma düzleştirilir (dikişsiz döngüyü oyun, çalarken geçişle kurar)"""
    e = np.sqrt(uniform_filter1d(x ** 2, SR * 2, mode='reflect')); x = x * np.clip(e.mean() / (e + 1e-9), .5, 2) ** .8; y = x[:int(L * SR)]; return y / np.sqrt((y ** 2).mean()) * 10 ** (seviye / 20)
def yazmp3(y, yol, hiz, sr=SR):
    with tempfile.TemporaryDirectory() as d: sf.write(d + '/a.wav', np.clip(y, -.99, .99), SR, subtype='PCM_24'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/a.wav', '-ac', '1', '-ar', str(sr), '-codec:a', 'libmp3lame', '-b:a', hiz, yol], check=True)
if __name__ == '__main__':
    pos = 0; buf = []; tab = {}
    for k, x in S.items(): x = usta(k, x); tab[k] = [round(pos / SR, 4), round(len(x) / SR, 4)]; pad = np.zeros(int(.07 * SR)); buf += [x, pad]; pos += len(x) + len(pad)
    yazmp3(np.concatenate(buf), f'{OUT}/public/audio/sfx.mp3', '112k'); json.dump(tab, open(f'{OUT}/src/data/sfx.json', 'w')); print(len(S), f'{pos / SR:.0f}s', os.path.getsize(f'{OUT}/public/audio/sfx.mp3') // 1024, 'KB')
    w = ham('windy-ambient/windy_ambiance_0.ogg'); w = f(f(w, 'high', 70), 'low', 1500); a = ortam(w[20 * SR:], 52, -20); r = ham('rain-loopable/3.ogg'); r = f(f(r, 'high', 180), 'low', 7500); b = ortam(r, 44, -20)
    yazmp3(a, f'{OUT}/public/audio/ruzgar.mp3', '64k', 32000); yazmp3(b, f'{OUT}/public/audio/yagmur.mp3', '96k', 32000); 
    # hortum: yük treni gibi alçak uğultu, üstünde hışırdayan enkaz; tipi: çatlaklardan ıslık çalan fırtına
    n = 44 * SR; g = lambda y, hz, bas: np.interp(np.arange(n) * hz + bas * SR, np.arange(len(y)), y); w3, w5, m1 = ham('wind1/wind3.wav'), ham('wind1/wind5.wav'), ham('windy-ambient/windy_ambiance_0.ogg'); cv = f(uzat(al('cave-in/cave_in_-_starninjas_0.ogg', 1, .45, lp=1600), 46, .8), 'low', 900)[:n]; bd = f(uzat(al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', 1, .42, bas=.15, sure=2.6, lp=260, kapi=0), 46, .9), 'low', 240)[:n]
    b1 = lambda x: x / np.sqrt((x ** 2).mean() + 1e-12); t = np.arange(n) / SR; tur = 1 + .28 * np.sin(2 * np.pi * t * .43) + .16 * np.sin(2 * np.pi * t * 1.07 + 1)
    h = b1(f(g(w3, 1.1, 4), 'low', 900)) * .8 + b1(f(g(m1, .62, 40), 'low', 420)) * .9 + b1(bd) * .55 + b1(cv) * .3 + b1(f(f(g(w5, 1.45, 2), 'high', 900), 'low', 5200)) * .3 * tur; yazmp3(ortam(h * tur, 44, -17), f'{OUT}/public/audio/kasirga.mp3', '96k', 32000)
    h = b1(f(f(g(w5, 1.02, 6), 'high', 160), 'low', 3800)) + b1(f(f(g(w3, 1.7, 3) if len(w3) > 1.7 * n else g(w3, 1.2, 3), 'high', 500), 'low', 4200)) * .45; yazmp3(ortam(h, 42, -19), f'{OUT}/public/audio/tipi.mp3', '80k', 32000)
    print('rüzgâr', len(a) // SR, 's, yağmur', len(b) // SR, 's')
    # tren: tekerlek uğultusu (tınısı düz, vuruşsuz); roket: motor gürlemesi. Oyun döngüyü çapraz geçişle, uzaklığı alçak geçirenle kurar
    n = 24 * SR; t = np.arange(n) / SR; hv = lambda lo, hi, s: b1(f(f(np.random.default_rng(s).normal(size=n), 'high', lo), 'low', hi)); w3, m1 = ham('wind1/wind3.wav'), ham('windy-ambient/windy_ambiance_0.ogg'); g = lambda y, hz, bas: np.interp((np.arange(n) * hz + bas * SR) % (len(y) - 2), np.arange(len(y)), y)
    h = hv(38, 130, 1) * .9 + hv(110, 420, 2) * .55 * (1 + .22 * np.sin(2 * np.pi * 3.1 * t)) + b1(f(g(m1, .7, 30), 'low', 700)) * .4 + hv(500, 2400, 3) * .1 * (1 + .4 * np.sin(2 * np.pi * 3.1 * t + 1)); yazmp3(ortam(h, 24, -18), f'{OUT}/public/audio/tren.mp3', '72k', 32000)
    ct = b1(f(uzat(al('fire-crackling/fire-1.wav', 1, .5, kapi=0, lp=4200), 25), 'high', 200)[:n]); bd = b1(f(uzat(al('muffled/NenadSimic_-_Muffled_Distant_Explosion.wav', 1, .42, bas=.15, sure=2.6, lp=320, kapi=0), 25, .9), 'low', 320)[:n]); dal = 1 + .3 * b1(f(np.random.default_rng(9).normal(size=n), 'low', 9)) * .5
    h = (hv(36, 160, 4) * 1.0 + bd * .7 + hv(120, 900, 5) * .6 + ct * .35 + hv(800, 4200, 6) * .16) * dal; yazmp3(ortam(h, 24, -15), f'{OUT}/public/audio/roket.mp3', '80k', 32000)
