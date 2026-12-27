"""DraBornSurvival müzikleri (0.7.3): bütün parçalar MMORPG temalı olarak baştan yazıldı. Özgün besteler; nota olarak burada yazılıdır, sesleri tools/orkestra.py çalar.
Kural: çan, zil, gonk, timpani, piyano, marimba yok. Vuruşlar yalnız deri davuldur (gerçek büyük davul + tools/sentez.py tko/dum/tek). Orkestra: yaylı, bakır, tahta üflemeli, koro, gitar, org.
Bütün parçalar 'Köz' motifini paylaşır: re mi fa la | si♭ (menüde açık açık, savaşlarda parçalanmış, keşifte majör, Zeval'de ters).
Kullanım: VSCO=<açılmış örnek klasörü> python3 tools/besteler.py [menu ocak day ...]"""
import re, sys
from itertools import combinations
from multiprocessing import Pool
import numpy as np
from orkestra import Eser, akor, kok, nt
PER = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
def kay(tx, n):
    """ezgi metnini n yarım ses kaydırır"""
    def q(a):
        if ':' not in a or a[0] == '-': return a
        p, d = a.split(':'); m = nt(p) + n; return f'{PER[m % 12]}{m // 12 - 1}:{d}'
    return ' '.join(q(a) for a in tx.split())
def kaya(ak, n): return [PER[(nt(re.match('[A-G][#b]*', c)[0] + '4') + n) % 12] + re.sub('^[A-G][#b]*', '', c) for c in ak]
def alcak(c, ust=36): r = kok(c, 2); return r - 12 if r > ust else r
def sesle(ak, alt, ust, n):
    """akorları en az hareketle birbirine bağlar (gerçek partisyon yürüyüşü)"""
    out, on, orta = [], None, (alt + ust) / 2
    for c in ak:
        pc = {p % 12 for p in akor(c, 4)}; ad = [p for p in range(alt, ust + 1) if p % 12 in pc]; eniyi = None
        for b in combinations(ad, n):
            if any(b[i + 1] - b[i] < 3 or b[i + 1] - b[i] > 10 for i in range(n - 1)): continue
            m = 7 * (min(len(pc), n) - len({p % 12 for p in b})) + .25 * abs(sum(b) / n - orta) + (sum(abs(x - y) for x, y in zip(b, on)) if on else 0)
            if eniyi is None or m < eniyi[0]: eniyi = (m, b)
        on = eniyi[1]; out.append(on)
    return out
def soyle(s, tx, o, kan, ifade=9, bag=1.03):
    """ezgi: cümle içinde kabarıp inen gürlük. kan: {çalgı: (oktav, güç)}"""
    N = [(a, float(d)) for a, d in (q.split(':') for q in tx.split() if q != '|')]; T = sum(d for _, d in N); c4 = 4 * s.v
    for ci, (ok, v) in kan.items():
        x = 0
        for a, d in N:
            if a != '-': u = (x % c4) / c4; s.nota(ci, nt(a) + 12 * ok, s.t(o, x), d * s.b * bag, v - ifade * .4 + ifade * np.sin(np.pi * min(1, u * 1.15)) + (4 if x % s.v == 0 else 0))
            x += d
def uyum(s, tx, o, ak, kan, n=1):
    """ezginin altına akor sesleriyle ikinci (ve üçüncü) ses"""
    x = 0
    for q in tx.split():
        if q == '|': continue
        a, d = q.split(':'); d = float(d)
        if a != '-':
            m = nt(a); pc = {p % 12 for p in akor(ak[min(len(ak) - 1, int(x // s.v))], 4)}; al = [p for p in range(m - 3, m - 17, -1) if p % 12 in pc][:n]
            for ci, (ok, v) in kan.items(): [s.nota(ci, p + 12 * ok, s.t(o, x), d * s.b * 1.02, v) for p in al]
        x += d
def yatak(s, o, ak, v, ust=True, kan=('celp', 'viyp', 'kemp')):
    """yaylı yatağı: sesler birbirine bağlı yürür"""
    a = sesle(ak, 43, 72, 4)
    for i, b in enumerate(a):
        for k, p in enumerate(b): (k < 3 or ust) and s.nota(kan[0] if k == 0 else kan[1] if k < 3 else kan[2], p, s.t(o + i), s.v * s.b * 1.05, v)
def koro(s, o, ak, v, c='insan', alt=55, ust=76, n=3):
    for i, b in enumerate(sesle(ak, alt, ust, n)): [s.nota(c, p, s.t(o + i), s.v * s.b * 1.02, v) for p in b]
def bakir(s, o, ak, v, bag=.96):
    for i, b in enumerate(sesle(ak, 46, 65, 3)): s.nota('trb', b[0], s.t(o + i), s.v * s.b * bag, v); s.nota('trb', b[1], s.t(o + i), s.v * s.b * bag, v - 3); s.nota('kor', b[2], s.t(o + i), s.v * s.b * bag, v); s.nota('tub', alcak(ak[i], 38), s.t(o + i), s.v * s.b * bag, v)
def orta(s, o, ak, c, v, alt, ust):
    """tek sesli iç yürüyüş (karşı ezgi)"""
    for i, b in enumerate(sesle(ak, alt, ust, 1)): s.nota(c, b[0], s.t(o + i), s.v * s.b * 1.03, v)
def dav(s, t, v, p=40, c='tko', k=2):
    for j in range(k): s.nota(c, p + s.rng.uniform(-.3, .3), t + abs(s.rng.normal(0, .006)), 1, min(118, v) - 7 * j)
def darbe(s, b, v=100):
    """bölüm başı: dev davullar ve derin alt ses birlikte iner"""
    s.nota('drb', 36, s.t(b), 1, v * .88); s.davul(s.t(b), v / 100, -2, 3); dav(s, s.t(b), v, 34, 'tko', 3)
def yuksel(s, b, c, d=1, v=96):
    """bölüm öncesi kabarma: davul yuvarlanışı + titreyen yaylılar, b ölçüsünde patlar"""
    n = int(round(d * s.v / s.dy)); q = d * s.v / n
    for i in range(n): u = i / n; dav(s, s.t(b) - (n - i) * q * s.b, v * (.34 + .62 * u), 40 if i % 2 else 38, 'tko', 1)
    m = 5; a = akor(c, 4)
    for i in range(m): u = i / m; t = s.t(b) - (m - i) * d * s.v / m * s.b; L = d * s.v / m * s.b * 1.15; [s.nota('kemt', p, t, L, 34 + 58 * u) for p in (a[0] + 12, a[2])]; s.nota('viyt', a[1], t, L, 34 + 56 * u); s.nota('celt', a[0] - 12, t, L, 34 + 56 * u)
def karar(s, b, c, v=106, kor=True, d=.8):
    """son akor: bütün topluluk vurur ve salonda söner"""
    darbe(s, b, v); L = d * s.v * s.b; r = alcak(c)
    for q, o in (('trb', 2), ('kor', 3), ('viy', 3), ('kem', 4)): [s.nota(q, p, s.t(b), L, v * .84) for p in akor(c, o)]
    s.nota('kon', r, s.t(b), L, v * .9); s.nota('tub', r, s.t(b), L, v * .84); s.nota('alt', r if r > 28 else r + 12, s.t(b), L, v * .8); kor and [s.nota('insan', p, s.t(b), L, v * .82) for p in akor(c, 4)]
def zemin(s, o, ak, g, R):
    """eşlik: R parçanın kendi ritim dilidir, g yoğunluk (0..4)"""
    N = len(ak); al = lambda k: (R.get(k) or [None] * 5)[g]; ad = R.get('adim', .5); da = R.get('dadim', .25)
    for i, c in enumerate(ak):
        b = o + i; r = alcak(c, 38); vv = 54 + g * 9
        for k, ch, ok in (('cel', 'celk', 2), ('viy', 'viyk', 3), ('kem', 'kemk', 4)):
            p = al(k)
            if p: p = p[i % len(p)] if isinstance(p[0], (list, tuple)) else p; s.ost(ch, p, c, b, R.get('ok', {}).get(k, ok), vv + (4 if k == 'cel' else 0), ad, .9, R.get('vurg', 4))
        for k, ch, ok in (('git', 'git', 3), ('piz', 'viyz', 3), ('cpz', 'celz', 2)):
            p = al(k)
            if p: p = p[i % len(p)] if isinstance(p[0], (list, tuple)) else p; s.ost(ch, p, c, b, R.get('ok', {}).get(k, ok), 58 + g * 5, ad, 1.6, R.get('vurg', 4))
        p = al('bas') or 'u'
        if p == 'u': s.nota('kon', r, s.t(b), s.v * s.b * 1.02, vv); R.get('alt', 1) and s.nota('alt', r if r > 28 else r + 12, s.t(b), s.v * s.b * .97, vv * .92)
        elif p == 'z': s.nota('konz', r if r > 28 else r + 12, s.t(b), 1.2, vv + 8)
        elif p != '-': s.rit(p, b, lambda t, v: (s.nota('konk', r, t, .3, (vv + 14) * v), s.nota('alt', r if r > 28 else r + 12, t, .3 * s.b + .12, vv * .9 * v)), ad)
        for k, ch, pr in (('dav', 'dav', 0), ('tko', 'tko', R.get('pt', 38)), ('tki', 'tko', R.get('pi', 46)), ('dum', 'dum', 43), ('tek', 'tek', 65)):
            p = al(k)
            if not p: continue
            p = p if isinstance(p, str) else p[i % len(p)]
            if i == N - 1 and N >= 4 and g > 1 and k in ('tko', 'tki') and R.get('dolgu'): p = R['dolgu'][k == 'tki']
            f = 62 + g * 11
            if ch == 'dav': s.rit(p, b, lambda t, v: s.davul(t, f * v / 104, 0, 2 + (g > 2)), da)
            else: s.rit(p, b, lambda t, v: dav(s, t, f * v * (.86 if k == 'tki' else 1), pr, ch, 1 if ch != 'tko' else 1 + (g > 2)), da)
        p = al('bak')
        if p:
            a = akor(c, 2); a = [q if q > 40 else q + 12 for q in a]; s.rit(p, b, lambda t, v: ([s.nota('trbk', q, t, .3, (76 + g * 7) * v) for q in a[:2]], s.nota('kork', a[2] + 12 if a[2] < 50 else a[2], t, .3, (74 + g * 7) * v), s.nota('tubk', r if r > 28 else r + 12, t, .3, (74 + g * 7) * v)), ad)
# varsayılan karışım: 0 dB = tam, ses yönleri orkestra oturuşuna göre
KB = {'dav': dict(db=-18, sal=.35, hp=36), 'tko': dict(db=-18.5, sal=.42, hp=40), 'dum': dict(db=-23, sal=.4, pan=.1), 'tek': dict(db=-31, sal=.4, pan=-.25, tiz=-6), 'drb': dict(db=-20, sal=.3, tiz=-6), 'alt': dict(db=-25, sal=0),
    'celk': dict(db=-20.5, sal=.32, pan=.25, tiz=1), 'viyk': dict(db=-23.5, sal=.34, pan=.1, tiz=1), 'kemk': dict(db=-24.5, sal=.38, pan=-.25), 'konk': dict(db=-20.5, sal=.25, pan=.15, tiz=2), 'kon': dict(db=-24, sal=.32, pan=.15),
    'trbk': dict(db=-22, sal=.42, pan=.25), 'tubk': dict(db=-23, sal=.35, pan=.1), 'kork': dict(db=-23, sal=.5, pan=-.2), 'trb': dict(db=-23, sal=.5, pan=.25), 'tub': dict(db=-24.5, sal=.4, pan=.1), 'kor': dict(db=-19, sal=.6, pan=-.2), 'trp': dict(db=-20.7, sal=.52, pan=.12, tiz=-1.5),
    'kem': dict(db=-17.8, sal=.52, pan=-.25), 'viy': dict(db=-23, sal=.5, pan=.1), 'cel': dict(db=-20.5, sal=.42, pan=.25), 'kemt': dict(db=-27, sal=.5, pan=-.2), 'viyt': dict(db=-28, sal=.5, pan=.15), 'celt': dict(db=-27, sal=.45, pan=.2), 'viyp': dict(db=-28, sal=.6, pan=.12), 'celp': dict(db=-28, sal=.5, pan=.25), 'kemp': dict(db=-28.5, sal=.6, pan=-.2),
    'insan': dict(db=-21.5, sal=.68, gen=1.3), 'insano': dict(db=-25, sal=.72, gen=1.3), 'insan2': dict(db=-21, sal=.65, gen=1.2), 'org': dict(db=-27, sal=.6), 'orgp': dict(db=-25, sal=.5), 'solo': dict(db=-20.5, sal=.6, pan=-.1), 'git': dict(db=-23, sal=.4, pan=-.18), 'konz': dict(db=-23, sal=.3, pan=.1), 'celz': dict(db=-24, sal=.35, pan=.25), 'viyz': dict(db=-26, sal=.4, pan=.1),
    'flt': dict(db=-23.5, sal=.6, pan=-.1), 'obo': dict(db=-23, sal=.55, pan=.1), 'kla': dict(db=-24, sal=.55, pan=.2), 'fag': dict(db=-23.5, sal=.42, pan=.2), 'kav': dict(db=-23, sal=.7), 'ney': dict(db=-22.5, sal=.7)}
def kanal(**k): r = {a: dict(b) for a, b in KB.items()}; [r.setdefault(a, {}).update(b) for a, b in k.items()]; return r
def eser(bpm, olcu, v=4, dy=.25): s = Eser(bpm, olcu, v); s.dy = dy; return s
KOZ = 'D4:1.5 E4:.5 F4:1 A4:1 | Bb4:2 A4:1 F4:1 | C5:1.5 Bb4:.5 A4:1 F4:1 | G4:3 A4:1 | A4:1.5 D5:.5 D5:1 E5:1 | F5:2 D5:1 Bb4:1 | Bb4:1 A4:1 G4:1 Bb4:1 | A4:3 C#5:1'
KOZ2 = 'D5:2 C5:.5 D5:.5 F5:1 | E5:1.5 D5:.5 C5:1 G4:1 | A4:1 D5:1 F5:1 E5:.5 D5:.5 | C5:3 A4:1 | Bb4:1 D5:1 G5:1.5 F5:.5 | F5:1 E5:1 D5:1 A4:1 | G5:2 F5:1 Eb5:1 | E5:2 C#5:2'
D4 = 'X.......x.x.....'

def menu():
    """Külden Doğanlar: re minör, 92. Çello ve koroyla uyanan Köz teması; kornolar, sonra bütün orkestra; son doruk mi minörde"""
    s = eser(92, 36); A = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A']; B = ['Bb', 'C', 'Dm', 'F', 'Gm', 'Dm', 'Eb', 'A']
    R = dict(adim=.25, vurg=4, cel=[None, [0, None, 0, 1, 0, None, 2, 0, 0, None, 0, 1, 2, 1, 0, 1], [0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0, 2, 1, 0, 1], [0, 0, 1, 0, 2, 0, 1, 0, 3, 0, 2, 0, 1, 0, 2, 1], [0, 0, 1, 0, 2, 0, 1, 0, 3, 0, 2, 0, 1, 0, 2, 1]], viy=[None, None, [2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 3, 2], [3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 4, 3, 2, 1], [3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 4, 3, 2, 1]], kem=[None, None, None, None, [2, 3, 4, 3, 2, 3, 4, 5, 4, 3, 2, 3, 4, 3, 5, 4]],
        dav=[None, 'X...............', 'X.......X.......', 'X.....x.X.......', 'X.....x.X...x...'], tko=[None, None, ['X..x..x.X..x....', 'X..x..x.X.x.x.x.'], ['X..xx.x.X..xx.xx', 'X..xx.x.X.xxX.xx'], ['X.xxX.xxX.xxX.xx', 'X.xxX.xxX.xxXXXX']], tki=[None, None, None, '....x.......x.xx', '..x.x..x..x.x.xx'], dolgu=('X.xxX.xxX.X.XxXx', '..x.x.x..x.xx.xx'), bak=[None, None, None, 'X..x..x.........', 'X..x..x.X..x....'])
    ks, bk = 'Dm Bb Gm A'.split(), kaya(B, 2); yatak(s, 0, ks, 48); koro(s, 0, ks, 44, 'insano'); soyle(s, 'D4:1.5 E4:.5 F4:1 A4:1 | Bb4:3 A4:1 | G4:2 Bb4:2 | A4:4', 0, {'cel': (-1, 86)}); [s.nota('kon', alcak(c, 38), s.t(i), s.v * s.b, 58) for i, c in enumerate(ks)]
    zemin(s, 4, A, 1, R); yatak(s, 4, A, 48); soyle(s, KOZ, 4, {'kor': (0, 88)}); orta(s, 4, A, 'cel', 62, 45, 60); koro(s, 8, A[4:], 46, 'insano'); yuksel(s, 12, 'A')
    darbe(s, 12, 98); zemin(s, 12, B, 2, R); soyle(s, KOZ2, 12, {'kem': (0, 96), 'viy': (-1, 84)}); orta(s, 12, B, 'kor', 74, 50, 65); koro(s, 12, B, 66); yuksel(s, 20, 'A', 1, 104)
    darbe(s, 20, 108); zemin(s, 20, A, 3, R); soyle(s, KOZ, 20, {'trp': (0, 96), 'kor': (0, 100), 'kem': (1, 94)}); uyum(s, KOZ, 20, A, {'trb': (-1, 82)}); bakir(s, 20, A, 80); koro(s, 20, A, 80); yuksel(s, 28, 'B', 1.5, 110)
    m = kay(KOZ2, 2); m6 = ' '.join(m.split('|')[:6]); darbe(s, 28, 116); zemin(s, 28, bk[:6], 4, R); soyle(s, m6, 28, {'kem': (0, 108), 'trp': (0, 98), 'kor': (-1, 104)}); soyle(s, m6, 28, {'kem': (1, 88)}); uyum(s, m6, 28, bk, {'trb': (-1, 86)}); bakir(s, 28, bk[:6], 86); koro(s, 28, bk[:6], 94, 'insan', 60, 79)
    karar(s, 34, 'Em', 112); soyle(s, 'E4:1.5 F#4:.5 G4:1 B4:1', 35, {'solo': (0, 74)}); [s.nota('viyp', p, s.t(35), 4 * s.b, 44) for p in (52, 59, 64)]
    return s.cal('menu', kanal(), 2.8, -16.5, .5, bit=4.2)

def ocak():
    """Ocak Başı: fa majör, üç vuruşlu. Gitar, kaval, keman ve ılık yaylılarla yuva sıcaklığı"""
    s = eser(112, 48, 3); A = ['F', 'C', 'Dm', 'Bb', 'F', 'Gm', 'C', 'F']; B = ['Dm', 'Am', 'Bb', 'F', 'Gm', 'Dm', 'Bb', 'C']
    mA = 'A4:1.5 Bb4:.5 C5:1 | G4:2 C5:1 | D5:1.5 C5:.5 A4:1 | Bb4:2 D5:1 | C5:1 A4:1 F4:1 | G4:1.5 A4:.5 Bb4:1 | A4:1 G4:1 E4:1 | F4:3'
    mB = 'F5:1.5 E5:.5 D5:1 | E5:2 C5:1 | D5:1.5 C5:.5 Bb4:1 | C5:2 A4:1 | Bb4:1 D5:1 G5:1 | F5:1.5 E5:.5 D5:1 | D5:1 C5:1 Bb4:1 | C5:2 G4:1'
    G = [0, 2, 3, 4, 3, 2]; R = dict(adim=.5, vurg=6, alt=0, git=[G, G, [0, 3, 2, 4, 3, 5], G, G], piz=[None, None, [None, None, 1, None, 2, None], [None, None, 1, 2, 2, 1], [None, None, 1, 2, 2, 1]], cpz=[None, [0, None, None, None, None, None], [0, None, 2, None, 2, None], [0, None, 2, None, 3, None], [0, None, 2, None, 3, None]], bas=['-', '-', 'z', 'z', 'z'], dum=[None, None, 'X.......x...', 'X.....x.x...', 'X.....x.x.x.'], tek=[None, None, None, '....x.....x.', '....x...x.x.'])
    zemin(s, 0, A[:3] + ['C'], 0, R); s.nota('celp', nt('F2'), 0, 11 * s.b, 40)
    zemin(s, 4, A, 1, R); yatak(s, 4, A, 40, False); soyle(s, mA, 4, {'kav': (0, 80)})
    zemin(s, 12, A, 2, R); yatak(s, 12, A, 46); soyle(s, mA, 12, {'solo': (0, 84)}); soyle(s, 'C5:3 | E5:3 | F5:3 | F5:3 | A5:3 | G5:3 | E5:3 | C5:3', 12, {'flt': (0, 58)})
    zemin(s, 20, B, 3, R); yatak(s, 20, B, 52); soyle(s, mB, 20, {'kem': (0, 82), 'obo': (0, 66)}); orta(s, 20, B, 'kor', 62, 53, 65); orta(s, 20, B, 'cel', 64, 45, 57)
    zemin(s, 28, A, 3, R); yatak(s, 28, A, 54); soyle(s, mA, 28, {'kem': (1, 78), 'flt': (1, 66), 'kor': (0, 70)}); uyum(s, mA, 28, A, {'kla': (0, 64)}); orta(s, 28, A, 'insano', 52, 60, 72)
    zemin(s, 36, B, 1, R); yatak(s, 36, B, 42, False); soyle(s, mB, 36, {'kla': (-1, 74)}); orta(s, 40, B[4:], 'flt', 54, 72, 84)
    zemin(s, 44, ['F', 'Bb', 'C'], 0, R); soyle(s, 'A4:1.5 Bb4:.5 C5:1 | D5:2 C5:1 | G4:2 E4:1 | F4:3', 44, {'kav': (0, 66)}); [s.nota(c, p, s.t(47), 2.8 * s.b, 48) for c, p in (('git', 41), ('git', 53), ('git', 57), ('git', 60), ('viyp', 53), ('viyp', 57), ('celp', 41))]
    return s.cal('ocak', kanal(git=dict(db=-21), kav=dict(db=-20.5), solo=dict(db=-20), dum=dict(db=-27), tek=dict(db=-37)), 1.9, -18.5, .42, '128k', bit=4)

def day():
    """Ufuk Yolu: re majör, 100. Köz motifinin güneşli hâli; yürüyen yaylılar üstünde kornolar"""
    s = eser(100, 36); A = ['D', 'C', 'G', 'D', 'Bm', 'G', 'Em', 'A']; B = ['G', 'D', 'Em', 'Bm', 'G', 'D', 'C', 'A']
    mA = 'D4:1.5 E4:.5 F#4:1 A4:1 | G4:1.5 A4:.5 G4:1 E4:1 | D4:1 G4:1 B4:1.5 A4:.5 | A4:3 F#4:1 | B4:1.5 C#5:.5 D5:1 B4:1 | G4:1 B4:1 D5:2 | E5:1.5 D5:.5 B4:1 G4:1 | A4:4'
    mB = 'B4:2 D5:2 | F#5:1.5 E5:.5 D5:1 A4:1 | G5:2 F#5:1 E5:1 | D5:3 B4:1 | B4:1 D5:1 G5:1 F#5:.5 E5:.5 | F#5:2 D5:1 A4:1 | E5:1.5 D5:.5 C5:1 E5:1 | C#5:2 E5:2'
    R = dict(adim=.5, vurg=4, piz=[[0, None, 2, None, 1, None, 2, None], [0, 2, 1, 2, 3, 2, 1, 2], [0, 2, 1, 2, 3, 2, 1, 2], None, None], cpz=[None, [0, None, None, 2, 0, None, 2, None], [0, None, None, 2, 0, None, 2, None], None, None], cel=[None, None, None, [0, 2, 0, 2, 3, 2, 0, 2], [0, 2, 0, 2, 3, 2, 0, 2]], viy=[None, None, None, [2, 1, 3, 1, 2, 1, 3, 2], [2, 1, 3, 1, 2, 1, 3, 2]], kem=[None, None, [2, None, 3, None, 2, None, 4, 3], [3, 2, 4, 2, 3, 2, 5, 4], [3, 2, 4, 2, 3, 2, 5, 4]], bas=['-', 'z', 'u', 'u', 'u'], dav=[None, None, 'X...............', 'X.......x.......', 'X.......x.......'], tko=[None, None, 'x.....x...x.....', 'X..x..x.x..x..x.', 'X..x..x.x..x..x.'], tki=[None, None, None, '....x.......x.x.', '....x.......x.x.'], dolgu=('X..x..x.x.x.x.xx', '....x....x..x.xx'))
    ks = ['D', 'G', 'D', 'A']; zemin(s, 0, ks, 0, R); yatak(s, 0, ks, 44); soyle(s, 'A5:2 F#5:1 D5:1 | E5:1 D5:1 B4:2 | A5:2 F#5:2 | E5:4', 0, {'flt': (0, 64)})
    zemin(s, 4, A, 1, R); yatak(s, 4, A, 48); soyle(s, mA, 4, {'kor': (0, 82)}); orta(s, 4, A, 'fag', 58, 45, 57)
    zemin(s, 12, A, 2, R); yatak(s, 12, A, 52); soyle(s, mA, 12, {'kem': (1, 84), 'viy': (0, 72)}); orta(s, 12, A, 'kor', 66, 50, 64); soyle(s, '-:2 A5:1 F#5:1 | G5:4 | -:2 D5:1 G5:1 | F#5:4 | -:2 F#5:1 D5:1 | B5:4 | G5:2 E5:2 | E5:4', 12, {'flt': (0, 58)}); yuksel(s, 20, 'A', .5, 74)
    darbe(s, 20, 74); zemin(s, 20, B, 3, R); yatak(s, 20, B, 56); soyle(s, mB, 20, {'kem': (0, 92), 'trp': (0, 72), 'kor': (-1, 88)}); soyle(s, mB, 20, {'kem': (1, 70)}); uyum(s, mB, 20, B, {'viy': (0, 76)}); koro(s, 24, B[4:], 58); orta(s, 20, B, 'trb', 64, 45, 57)
    zemin(s, 28, A[:4], 1, R); yatak(s, 28, A[:4], 46); soyle(s, ' '.join(mA.split('|')[:4]), 28, {'obo': (0, 78)}); zemin(s, 32, ['Bm', 'G', 'A'], 0, R); yatak(s, 32, ['Bm', 'G', 'A', 'D'], 44); soyle(s, 'D5:1.5 C#5:.5 B4:2 | B4:1 D5:1 G5:2 | F#5:2 E5:2 | D5:4', 32, {'flt': (0, 66), 'kla': (-1, 60)}); s.nota('kon', nt('D2'), s.t(35), 4 * s.b, 58)
    return s.cal('day', kanal(kor=dict(db=-20), dav=dict(db=-24), tko=dict(db=-25), drb=dict(db=-27), trp=dict(db=-25)), 2.4, -18.5, .5, '128k', bit=4)

def night():
    """Yıldız Külü: la minör, 63. Yatakta yaylılar ve uzak koro; klarinet, sonra keman söyler"""
    s = eser(63, 22); A = ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E']; B = ['F', 'G', 'Em', 'Am', 'F', 'C', 'Dm', 'E']
    mA = 'E4:3 D4:.5 C4:.5 | A3:2 C4:2 | E4:2 G4:1.5 F4:.5 | D4:4 | E4:1.5 A4:.5 C5:2 | A4:2 F4:1 G4:1 | F4:2 D4:1 F4:1 | E4:3 G#4:1'
    mB = 'A4:2 C5:1 A4:1 | B4:3 G4:1 | G4:1 B4:1 E5:2 | C5:3 B4:.5 A4:.5 | A4:1 C5:1 F5:2 | E5:2 C5:1 G4:1 | F5:1 E5:1 D5:1 A4:1 | B4:3 G#4:1'
    R = dict(adim=.5, alt=0, cpz=[[0, None, 2, None, 3, None, 2, None], [0, None, 2, 3, 4, None, 3, None], [0, 2, 3, 4, 5, 4, 3, 2], None, None], dav=[None, 'o...............', 'o.......o.......', None, None])
    ks = ['Am', 'F']; zemin(s, 0, ks, 0, R); yatak(s, 0, ks, 42); koro(s, 0, ks, 36, 'insano')
    zemin(s, 2, A, 1, R); yatak(s, 2, A, 46); soyle(s, mA, 2, {'kla': (0, 76)}); koro(s, 6, A[4:], 42, 'insano')
    zemin(s, 10, B, 2, R); yatak(s, 10, B, 52); soyle(s, mB, 10, {'solo': (0, 82)}); orta(s, 10, B, 'cel', 64, 45, 60); koro(s, 10, B, 48, 'insano'); soyle(s, mB, 14 - 4, {'kemp': (1, 52)})
    ks = ['Am', 'F', 'Dm', 'Am']; zemin(s, 18, ks[:3], 0, R); yatak(s, 18, ks, 44); soyle(s, 'E4:3 D4:.5 C4:.5 | A3:2 C4:2 | D4:2 F4:1 E4:1 | A3:4', 18, {'cel': (0, 72)}); koro(s, 18, ks, 40, 'insano'); s.nota('kon', nt('A1'), s.t(21), 4 * s.b, 54)
    return s.cal('night', kanal(kla=dict(db=-20.5), celz=dict(db=-25, sal=.6), dav=dict(db=-29, sal=.7), solo=dict(db=-19.5), cel=dict(db=-21), insano=dict(db=-26)), 3.6, -19.5, .62, '128k', bit=5)

def desert():
    """Kızıl Kum: mi hicaz, 96. Ney ve obua, el davulu, gitar bordunu"""
    s = eser(96, 34); A = ['E', 'E', 'F', 'E', 'Am', 'Dm', 'F', 'E']; B = ['Am', 'G', 'F', 'E', 'Am', 'G', 'F', 'E']
    mA = 'B4:1 C5:.5 B4:.5 A4:.5 G#4:.5 A4:1 | B4:3 -:1 | C5:1 D5:.5 C5:.5 B4:.5 A4:.5 C5:1 | B4:2.5 A4:.5 G#4:1 | A4:1 B4:.5 C5:.5 E5:2 | F5:1 E5:.5 D5:.5 C5:1 D5:1 | C5:1 B4:.5 C5:.5 A4:1 F4:1 | G#4:1 F4:.5 G#4:.5 E4:2'
    mB = 'E5:2 D5:.5 C5:.5 B4:1 | D5:2 C5:.5 B4:.5 G4:1 | C5:2 B4:.5 A4:.5 F4:1 | B4:1.5 C5:.5 B4:1 G#4:1 | A4:.5 B4:.5 C5:1 E5:1 A5:1 | G5:1.5 F5:.5 D5:2 | F5:1 E5:.5 D5:.5 C5:1 A4:1 | G#4:.5 A4:.5 B4:1 E5:2'
    R = dict(adim=.5, vurg=8, git=[[0, 2, 3, 2, 0, 2, 3, 2], [0, 2, 3, 2, 0, 2, 3, 4], [0, 2, 3, 2, 0, 2, 3, 4], [0, 2, 3, 4, 0, 2, 3, 2], None], cel=[None, None, None, [0, None, 0, 2, 0, None, 2, 0], None], viy=[None, None, None, [2, 1, 2, 3, 2, 1, 2, 1], None], bas=['-', 'z', 'z', 'u', 'u'], dum=[None, 'X...........x...', 'X.......X...x...', 'X.....x.X...x...', None], tek=[None, '....x.......x...', '..x...x.....x.x.', '..x.x.x...x.x.xx', None], dav=[None, None, None, 'X.......x.......', None])
    zemin(s, 0, ['E', 'E'], 0, R); s.nota('celp', nt('E2'), 0, 8 * s.b, 46); s.nota('viyp', nt('B3'), 0, 8 * s.b, 40)
    zemin(s, 2, A, 1, R); yatak(s, 2, A, 40, False); soyle(s, mA, 2, {'ney': (0, 84)})
    zemin(s, 10, A, 2, R); yatak(s, 10, A, 46); soyle(s, mA, 10, {'obo': (0, 80), 'viy': (-1, 62)}); orta(s, 10, A, 'cel', 60, 45, 57)
    zemin(s, 18, B, 3, R); yatak(s, 18, B, 52); soyle(s, mB, 18, {'kem': (0, 88), 'ney': (0, 70)}); orta(s, 18, B, 'kor', 72, 50, 64); koro(s, 22, B[4:], 50, 'insano')
    zemin(s, 26, A[:6], 1, R); yatak(s, 26, A[:6], 42, False); soyle(s, ' '.join(mA.split('|')[:6]), 26, {'solo': (0, 78)}); soyle(s, 'C5:1 B4:.5 C5:.5 A4:1 F4:1 | G#4:1 F4:.5 G#4:.5 E4:2', 32, {'ney': (0, 76)}); s.nota('celp', nt('E2'), s.t(32), 8 * s.b, 48); s.nota('viyp', nt('B3'), s.t(32), 8 * s.b, 42)
    return s.cal('desert', kanal(ney=dict(db=-20), obo=dict(db=-20.5), git=dict(db=-24), dum=dict(db=-23), tek=dict(db=-32), dav=dict(db=-24)), 2.2, -18.5, .48, '128k', bit=4)

def cave():
    """Derin Karanlık: do diyez minör, 54. Dipte yaylılar, uzaktan kabaran koro, bas klarinet ezgisi"""
    s = eser(54, 18); A = ['C#m', 'C#m', 'D', 'C#m', 'A', 'F#m', 'D', 'G#m']
    R = dict(adim=.5, alt=1, cpz=[[0, None, None, None, None, None, 2, None], [0, None, None, 2, None, None, 3, None], None, None, None], dav=[None, 'o...............', None, None, None])
    for o, g in ((0, 0), (8, 1)): zemin(s, o, A, g, R); yatak(s, o, A, 42 + g * 6)
    soyle(s, 'C#4:3 D#4:1 | E4:2 C#4:2 | D4:3 A3:1 | G#3:4 | C#4:2 E4:2 | F#4:3 C#4:1 | D4:2 F#4:2 | D#4:4', 0, {'kla': (-1, 74)}); koro(s, 4, A[4:], 40, 'insano', 52, 70)
    soyle(s, 'G#4:3 F#4:1 | E4:4 | F#4:2 A4:2 | G#4:4 | C#5:2 B4:1 A4:1 | A4:2 F#4:2 | F#4:1 A4:1 D5:2 | B4:4', 8, {'cel': (-1, 74), 'insano': (0, 46)}); koro(s, 12, A[4:], 46, 'insano', 52, 70)
    yatak(s, 16, ['C#m', 'C#m'], 40); s.nota('kon', nt('C#2'), s.t(16), 8 * s.b, 56); soyle(s, 'C#4:3 D#4:1 | C#4:4', 16, {'kla': (-1, 60)}); [dav(s, s.t(o, v), 40, 34, 'tko', 1) for o, v in ((3, 2), (7, 3), (11, 1), (15, 2))]
    return s.cal('cave', kanal(kla=dict(db=-21.5, sal=.85), cel=dict(db=-22, sal=.7), celz=dict(db=-25, sal=.9), insano=dict(db=-24.5, sal=.9), dav=dict(db=-27, sal=.8), tko=dict(db=-29, sal=.9)), 4.4, -20, .72, '128k', bit=5.5)

def win():
    """Zafer: re majör borazan, koro ve dev davullar"""
    s = eser(116, 5); m = 'A4:.5 A4:.25 A4:.25 D5:1 E5:.5 F#5:.5 A5:1 | G5:1 F#5:1 E5:1 G5:1 | F#5:4'; ak = ['D', 'A', 'D']; soyle(s, m, 0, {'trp': (0, 98), 'kem': (0, 96), 'kor': (-1, 104)}); uyum(s, m, 0, ak, {'trb': (-1, 90), 'viy': (0, 80)}, 2); koro(s, 0, ak, 84, 'insan', 60, 78); darbe(s, 0, 88)
    [dav(s, s.t(0, v), 84, 40) for v in (1, 1.5, 2, 3, 3.5)]; [dav(s, s.t(1, i * .25), 50 + i * 3.4, 38 + i % 2 * 4) for i in range(16)]; karar(s, 2, 'D', 110); s.nota('kem', nt('D6'), s.t(2), 3 * s.b, 90); [s.nota('kon', nt(p), s.t(i), 4 * s.b, 84) for i, p in enumerate(('D2', 'A1'))]
    return s.cal('win', kanal(), 2.6, -16, .55, bit=4)

def savas(ad, s, B, R, M, **k):
    """savaş parçası kurucusu. B: [(akorlar, yoğunluk, [ezgi, {çalgı: (oktav, güç)}, ikinci ses?], seçenekler)]"""
    o = 0; seda = k.pop('seda', 2.4)
    for ak, g, ez, *se in B:
        se = se[0] if se else {}; v = 88 + g * 7
        if se.get('yuk'): yuksel(s, o, se.get('yc', ak[0]), se['yuk'], v)
        if se.get('dar', o > 0 or g > 1): darbe(s, o, v)
        zemin(s, o, ak, g, R)
        for tx, kan in ez or []: soyle(s, tx, o, kan)
        if se.get('uy'): uyum(s, ez[0][0], o, ak, se['uy'], se.get('un', 1))
        if se.get('bak'): bakir(s, o, ak, se['bak'])
        if se.get('koro'): koro(s, o, ak, se['koro'], 'insan', *se.get('ka', (55, 76)))
        if se.get('koroo'): koro(s, o, ak, se['koroo'], 'insano')
        if se.get('yat'): yatak(s, o, ak, se['yat'])
        for c, a in (se.get('ic') or {}).items(): orta(s, o, ak, c, *a)
        o += len(ak)
    karar(s, o, M, 114); return s.cal(ad, kanal(**k), seda, -16, .46, bit=3.6)

def dev():
    """Devlerin Yürüyüşü: re minör, 140. Köz motifi bakırlarda yere basar, koro göğü açar; ikinci tur mi minör"""
    s = eser(140, 44); A = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'F', 'Eb', 'A']; B = ['Bb', 'C', 'Dm', 'Dm', 'Gm', 'Bb', 'Eb', 'A']; A2, B2 = kaya(A, 2), kaya(B, 2)
    mA = 'D4:3 A3:1 | D4:1 E4:1 F4:2 | F4:1.5 E4:.5 D4:1 Bb3:1 | C#4:3 A3:1 | D4:1 F4:1 A4:2 | C5:2 A4:1 F4:1 | G4:1.5 F4:.5 Eb4:1 G4:1 | A4:4'
    mB = 'F5:3 D5:1 | E5:3 C5:1 | D5:1.5 E5:.5 F5:1 A5:1 | F5:4 | G5:2 F5:1 D5:1 | D5:1 C5:1 Bb4:2 | Bb4:1 Eb5:1 G5:2 | E5:2 C#5:2'
    R = dict(adim=.5, vurg=4, cel=[[0, 0, 1, 0, 2, 0, 1, 0]] + [[0, 0, 1, 0, 2, 1, 0, 1]] * 4, viy=[None, [2, 0, 1, 0, 2, 0, 1, 0]] + [[3, 2, 1, 2, 3, 2, 1, 2]] * 3, kem=[None, None, None, [2, 1, 2, 3, 2, 1, 2, 3], [3, 2, 4, 3, 5, 4, 3, 2]], bas=['X...X...', 'X..xX..x', 'X..xX..x', 'X.xxX.xx', 'X.xxX.xx'],
        dav=['X.......X.......', 'X.......X.......', 'X.....x.X.......', 'X.....x.X.....x.', 'X.....x.X...x.x.'], tko=[None, ['X..x..x.X..x..x.', 'X..x..x.X.x.x.xx'], ['X..x..x.X..x..x.', 'X..x..x.X.x.xxxx'], ['X.xx..xxX.xx..xx', 'X.xx..xxX.xxXxXx'], ['X.xxX.xxX.xxX.xx', 'X.xxX.xxXxXxXXXX']], tki=[None, None, '....x.......x...', '....x..x....x.xx', '..x.x..x..x.x.xx'], dolgu=('X.x.X.x.XxXxXXXX', '..x...x..x.x.x.x'), bak=[None, None, 'X..X..X.', 'X..X..X.', 'X..X..X.'])
    return savas('boss_dev', s, [(['Dm', 'Dm', 'Bb', 'A'], 1, [('-:4 | -:4 | D3:4 | E3:4', {'trb': (0, 78), 'kor': (0, 74)})], dict(dar=True, yat=46)),
        (A, 2, [(mA, {'kor': (0, 102), 'trb': (-1, 94)})], dict(yuk=1, yc='A', yat=54)), (B, 3, [(mB, {'kem': (0, 102), 'viy': (-1, 88), 'insan2': (-1, 90)})], dict(yuk=1, yc='A', bak=78, koro=78)),
        (['Dm', 'Eb', 'Dm', 'Eb', 'Bb', 'B'], 1, [('A4:4 | G4:4 | F4:4 | G4:4 | F4:2 D5:2 | D#5:4', {'insan2': (0, 86), 'viyt': (0, 60)})], dict(koroo=64, yat=52)),
        (A2, 3, [(kay(mA, 2), {'kor': (0, 108), 'trp': (0, 92), 'trb': (-1, 98)})], dict(yuk=1.5, yc='B', koro=82)), (B2, 4, [(kay(mB, 2), {'kem': (0, 110), 'trp': (-1, 96), 'insan2': (-1, 100)}), (kay(mB, 2), {'kor': (-1, 100)})], dict(yuk=1, yc='B', bak=88, koro=90, uy={'viy': (0, 86)}))], R, 'Em')

def firtina():
    """Göğü Yutan: mi minör, altı vuruşlu dörtnala. Rüzgâr gibi dönen yaylılar, yükselen keman teması"""
    s = eser(276, 60, 6, .5); A = ['Em', 'Em', 'C', 'D', 'Em', 'G', 'Am', 'B']; B = ['C', 'G', 'Am', 'Em', 'C', 'G', 'F#', 'B']; A2 = kaya(A, 1); B2 = kaya(B, 1)
    mA = 'B4:3 E5:2 F#5:1 | G5:3 F#5:2 E5:1 | E5:3 C5:3 | D5:2 E5:1 F#5:3 | G5:3 B5:2 A5:1 | G5:3 D5:3 | C5:2 E5:1 A5:2 G5:1 | F#5:3 D#5:3'
    mB = 'E5:2 G5:1 C6:3 | B5:3 G5:3 | A5:2 G5:1 E5:3 | G5:3 E5:3 | E5:2 G5:1 C6:2 B5:1 | B5:3 D6:3 | C#6:2 A#5:1 F#5:3 | D#5:3 F#5:3'
    R = dict(adim=1, dadim=.5, vurg=3, cel=[[0, 1, 2, 0, 1, 2]] * 2 + [[0, 1, 2, 3, 2, 1]] * 3, viy=[None, [2, 1, 0, 2, 1, 0], [2, 3, 4, 3, 2, 1], [2, 3, 4, 5, 4, 3], [2, 3, 4, 5, 4, 3]], kem=[None, None, None, [3, 4, 5, 4, 3, 2], [3, 4, 5, 6, 5, 4]], bas=['X..X..', 'X..X..', 'X..X..', 'X.xX.x', 'X.xX.x'], dav=['X...........', 'X...........', 'X.....x.....', 'X.....X.....', 'X.....X...x.'], tko=[None, 'X..x..X..x..', ['X...x.X...x.', 'X...x.X.x.x.'], ['X.x.x.X.x.x.', 'X.x.x.X.xxxx'], ['X.xxx.X.xxx.', 'X.xxx.XxXxXx']], tki=[None, None, None, '....x.....x.', '..x.x...x.x.'], dolgu=('X.x.X.x.X.XX', '..x...x.x.xx'), bak=[None, None, None, 'X..X.x', 'X..X.x'])
    return savas('boss_storm', s, [(['Em', 'C', 'Em', 'B'], 1, [('E4:6 | G4:6 | B4:6 | D#5:6', {'viyt': (0, 74), 'kemt': (1, 66)})], dict(koroo=54)), (A, 2, [(mA, {'kem': (0, 98), 'viy': (-1, 82)})], dict(yuk=1, yc='B', yat=50, ic={'kor': (80, 50, 64)})),
        (A, 3, [(mA, {'trp': (0, 92), 'kor': (-1, 104), 'insan2': (-1, 88)})], dict(yuk=1, yc='B', bak=78, uy={'viy': (0, 80)})), (B, 3, [(mB, {'kem': (0, 104), 'insan2': (-1, 94), 'trp': (-1, 86)})], dict(yuk=1, yc='B', koro=78, bak=80)),
        (['Em', 'F', 'Em', 'F', 'Am', 'B', 'B', 'C'], 1, [('B3:6 | C4:6 | B3:6 | A3:6 | C4:6 | B3:6 | D#4:6 | E4:6', {'trb': (0, 84), 'cel': (0, 80)})], dict(koroo=62, yat=50)),
        (A2, 3, [(kay(mA, 1), {'kem': (0, 106), 'trp': (0, 90), 'kor': (-1, 104)})], dict(yuk=2, yc='C', bak=84, koro=82)), (B2, 4, [(kay(mB, 1), {'kem': (0, 112), 'trp': (-1, 98), 'insan2': (-1, 104)}), (kay(mB, 1), {'kor': (-1, 100)})], dict(yuk=1, yc='C', bak=90, koro=90)),
        (['Fm', 'Fm', 'Db', 'C'], 4, [('F5:6 | Ab5:6 | Ab5:3 F5:3 | G5:6', {'kem': (0, 108), 'insan': (0, 90)})], dict(bak=90))], R, 'Fm')

def ay():
    """Ayın Gazabı: do minör, 120. Koro önde; do minörden la bemol minöre düşen soğuk akorlar"""
    s = eser(120, 42); A = ['Cm', 'Abm', 'Cm', 'Abm', 'Fm', 'Db', 'Ab', 'G']; B = ['Cm', 'Eb', 'Fm', 'Ab', 'Cm', 'Ab', 'Db', 'G']; B2 = kaya(B, 2)
    mA = 'G4:3 Eb4:1 | B4:3 Ab4:1 | G4:2 C5:2 | Eb5:3 B4:1 | C5:2 Ab4:1 F4:1 | F4:1 Ab4:1 Db5:2 | C5:3 Eb5:1 | D5:4'
    mB = 'C5:1.5 D5:.5 Eb5:1 G5:1 | G5:2 F5:1 Eb5:1 | F5:1.5 Eb5:.5 C5:1 Ab4:1 | C5:2 Eb5:2 | G5:1.5 F5:.5 Eb5:1 C5:1 | Eb5:1 C5:1 Ab5:2 | F5:2 Ab5:1 F5:1 | G5:2 B4:2'
    R = dict(adim=.5, vurg=2, cel=[[0, None, 0, None, 0, None, 0, None], [0, 0, 2, 0, 1, 0, 2, 0]] + [[0, 0, 2, 0, 1, 0, 2, 1]] * 3, viy=[None, None, [2, 2, 1, 2, 0, 2, 1, 2], [3, 2, 1, 2, 3, 2, 1, 2], [3, 2, 1, 2, 3, 2, 1, 2]], kem=[None, None, None, [4, 3, 2, 3, 4, 3, 2, 3], [4, 3, 2, 3, 5, 4, 3, 2]], bas=['u', 'u', 'X...x...', 'X..xX.x.', 'X..xX.x.'], dav=['X...............', 'X.........x.....', 'X.........x.....', 'X.....x...X.....', 'X.....x.X.X.....'], tko=[None, '........X.......', 'x...x...X...x.xx', ['X...x.x.X..x..xx', 'X...x.x.X.xxX.xx'], ['X.xxx.x.X.xxx.xx', 'X.xxx.x.XxXxXXXX']], tki=[None, None, None, '....x...x...x...', '..x.x.x...x.x.x.'], dolgu=('X.x.X.x.X.xxXxXX', '....x..x..x.x.xx'), bak=[None, None, None, 'X.....X.', 'X..X..X.'])
    return savas('boss_moon', s, [(['Cm', 'Abm', 'Cm', 'G'], 0, [('G4:4 | Ab4:4 | C5:4 | B4:4', {'insano': (0, 74), 'kemt': (1, 52)})], dict(dar=True, yat=48)), (A, 2, [(mA, {'insan2': (0, 96), 'viy': (0, 74)})], dict(yuk=1, yc='G', ic={'kor': (76, 50, 63), 'cel': (74, 43, 55)}, yat=50)),
        (B, 3, [(mB, {'kem': (0, 104), 'trp': (0, 84), 'viy': (-1, 88)})], dict(yuk=1, yc='G', bak=80, koro=80)), (['Abm', 'Cm', 'Abm', 'Em'], 1, [('Eb5:4 | Eb5:3 D5:1 | B4:4 | B4:2 E5:2', {'solo': (0, 90), 'insano': (0, 62)})], dict(yat=52)),
        (kaya(A, 2), 3, [(kay(mA, 2), {'kor': (0, 106), 'insan2': (0, 98), 'trb': (-1, 92)})], dict(yuk=1.5, yc='A', koro=76)), (B2, 4, [(kay(mB, 2), {'kem': (0, 110), 'trp': (0, 96), 'insan2': (0, 98)}), (kay(mB, 2), {'kor': (-1, 104)})], dict(yuk=1, yc='A', bak=88, koro=88, uy={'viy': (0, 84)}))], R, 'Dm')

def kaiju():
    """Diş ve Deprem: fa diyez frigyen, yedi vuruşlu (2+2+3). Aksak adımlarla yürüyen bir dağ"""
    s = eser(300, 58, 7, .5); A = ['F#m', 'F#m', 'G', 'F#m', 'F#m', 'A', 'G', 'C#']; B = ['D', 'A', 'Bm', 'F#m', 'D', 'E', 'G', 'C#']
    mA = 'F#4:4 C#4:3 | F#4:2 G#4:2 A4:3 | B4:4 G4:3 | F#4:7 | C#5:4 A4:3 | E5:2 D5:2 C#5:3 | D5:4 B4:3 | C#5:4 G#4:3'
    mB = 'F#5:4 D5:3 | E5:4 C#5:3 | D5:2 E5:2 F#5:3 | C#5:7 | A5:4 F#5:3 | G#5:4 E5:3 | D5:2 G5:2 B5:3 | G#5:4 E#5:3'
    R = dict(adim=1, dadim=.5, vurg=7, cel=[[0, None, 0, None, 0, 0, 1]] + [[0, 0, 1, 0, 2, 0, 1]] * 4, viy=[None, None, [2, 1, 2, 1, 3, 2, 1], [2, 1, 2, 1, 3, 2, 1], [3, 2, 3, 2, 4, 3, 2]], kem=[None, None, None, None, [3, 2, 4, 2, 5, 4, 3]], bas=['X.X.X..', 'X.X.X..', 'X.X.X.x', 'X.X.X.x', 'X.XxX.x'], dav=['X...X...X.....', 'X.......X.....', 'X...x...X.....', 'X...X...X.....', 'X...X...X...x.'], tko=[None, 'X...x...X...x.', ['X...x...X...x.', 'X...x...X.x.x.'], ['X.x.X.x.X.x.x.', 'X.x.X.x.X.xxxx'], ['X.xxX.xxX.xxxx', 'X.xxX.xxXxXxXX']], tki=[None, None, None, '..x...x...x.x.', '..x.x.x...x.xx'], dolgu=('X.X.X.X.XxXxXX', '..x...x...xxxx'), bak=[None, None, 'X.X.X..', 'X.X.X..', 'X.X.X.x'], pt=36)
    return savas('boss_kaiju', s, [(['F#m', 'F#m', 'G', 'F#m'], 0, [('F#3:7 | F#3:7 | G3:7 | F#3:7', {'trb': (0, 88), 'fag': (0, 80)})], dict(dar=True)), (A, 2, [(mA, {'kor': (0, 102), 'trb': (-1, 100)})], dict(yuk=1, yc='C#', yat=46)), (B, 3, [(mB, {'kem': (0, 100), 'insan2': (-1, 92), 'viy': (-1, 84)})], dict(yuk=1, yc='C#', bak=80, koro=76)),
        (A, 3, [(mA, {'trp': (0, 96), 'kor': (0, 104), 'trb': (-1, 100)})], dict(yuk=1, yc='C#', koro=80)), (['Bm', 'F#m', 'G', 'F#m', 'Bm', 'D', 'G', 'C#'], 1, [('D5:7 | C#5:7 | B4:7 | A4:7 | D5:7 | F#5:7 | G5:4 F#5:3 | E#5:7', {'insano': (0, 74), 'cel': (-1, 82)})], dict(yat=50)),
        (A, 3, [(mA, {'kor': (0, 108), 'trp': (0, 96), 'trb': (-1, 102)})], dict(yuk=2, yc='C#', koro=84)), (B, 4, [(mB, {'kem': (0, 110), 'trp': (-1, 100), 'insan2': (-1, 104)}), (mB, {'kor': (-1, 102)})], dict(yuk=1, yc='C#', bak=90, koro=88)), (['F#m', 'G', 'F#m', 'G'], 4, [('F#4:2 F#4:2 A4:3 | G4:2 G4:2 B4:3 | C#5:2 C#5:2 F#5:3 | D5:2 D5:2 G5:3', {'kor': (0, 108), 'trp': (0, 98), 'trb': (-1, 104)})], dict(koro=88))], R, 'F#m', tko=dict(db=-17.5))

def kral():
    """Tahtsız Kral: sol minör, 126. Org ve koroyla ağıt; inen bas üstünde barok kemanlar"""
    s = eser(126, 44); A = ['Gm', 'F', 'Eb', 'D', 'Gm', 'Cm', 'Eb', 'D']; B = ['Cm', 'Gm', 'D', 'Gm', 'Eb', 'Bb', 'Cm', 'D']
    mA = 'G4:2 Bb4:1 A4:1 | C5:2 A4:1 F4:1 | G4:1 Bb4:1 Eb5:2 | D5:3 C5:1 | Bb4:1 D5:1 G5:2 | Eb5:1.5 D5:.5 C5:1 G4:1 | Bb4:1 G4:1 Eb5:2 | D5:2 F#4:2'
    mB = 'Eb5:2 G5:1 Eb5:1 | D5:3 Bb4:1 | A4:1 D5:1 F#5:2 | G5:3 D5:1 | Eb5:1 G5:1 Bb5:2 | F5:2 D5:1 Bb4:1 | C5:1 D5:.5 Eb5:.5 G5:2 | F#5:2 A5:2'
    K = [2, 3, 4, 3, 2, 3, 4, 5, 4, 3, 2, 3, 4, 3, 2, 1]; R = dict(adim=.25, vurg=4, cel=[None, [0, None, 0, None, 1, None, 0, None, 2, None, 0, None, 1, None, 0, None]] + [[0, None, 0, 0, 1, None, 0, 0, 2, None, 0, 0, 1, None, 2, 1]] * 3, viy=[None, None] + [[2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 1]] * 3, kem=[None, None, None, K, K], bas=['u', 'X...X...X...X...', 'X...X...X...X...', 'X...X.x.X...X.x.', 'X...X.x.X...X.x.'], dav=[None, 'X.......X.......', 'X.......X.......', 'X.....x.X.......', 'X.....x.X...x...'], tko=[None, None, 'X...x...X...x.x.', ['X..xx.x.X..xx.x.', 'X..xx.x.X.xxX.xx'], ['X.xxX.xxX.xxX.xx', 'X.xxX.xxX.xxXXXX']], tki=[None, None, None, '....x.......x...', '..x.x..x..x.x..x'], dolgu=('X.x.X.xxX.x.XxXx', '....x..x....x.xx'), bak=[None, None, None, 'X.....X.X.....X.', 'X..X..X.X..X..X.'])
    def org(o, ak, v): [([s.nota('org', p, s.t(o + i), s.v * s.b * .98, v) for p in b], s.nota('orgp', alcak(ak[i], 42), s.t(o + i), s.v * s.b * .98, v)) for i, b in enumerate(sesle(ak, 55, 77, 4))]
    ks = ['Gm', 'Cm', 'Eb', 'D']; org(0, ks, 78); org(4, A, 70); org(12, B, 82); org(20, ['Eb', 'Bb', 'Cm', 'Gm', 'Ab', 'D'], 64); org(26, A, 84); org(34, B, 92)
    return savas('boss_kral', s, [(ks, 0, [('D5:3 C5:1 | Eb5:3 D5:1 | C5:2 Bb4:2 | A4:4', {'insano': (0, 78)})], dict(dar=True)), (A, 2, [(mA, {'kor': (0, 98), 'viy': (0, 80)})], dict(yuk=1, yc='D', ic={'cel': (76, 43, 57)})), (B, 3, [(mB, {'insan2': (0, 98), 'kem': (0, 96), 'trp': (0, 80)})], dict(yuk=1, yc='D', bak=78)),
        (['Eb', 'Bb', 'Cm', 'Gm', 'Ab', 'D'], 1, [('G4:3 Bb4:1 | F4:3 D4:1 | Eb4:2 G4:2 | D4:4 | C5:2 Ab4:2 | A4:2 F#4:2', {'solo': (1, 92)})], dict(yat=52)), (A, 3, [(mA, {'trp': (0, 98), 'kor': (0, 104), 'trb': (-1, 96)})], dict(yuk=1.5, yc='D', koro=84)),
        (B, 4, [(mB, {'kem': (0, 110), 'insan2': (0, 104), 'trp': (0, 94)}), (mB, {'kor': (-1, 104)})], dict(yuk=1, yc='D', bak=90, koro=88, uy={'viy': (0, 84)}))], R, 'Gm', org=dict(db=-24), orgp=dict(db=-23), kemk=dict(db=-23.5))

def agac():
    """Kadim Kök: si minör, üç vuruşlu orman ayini. Kaval ve bas yaylılar, kabile davulları"""
    s = eser(132, 62, 3); A = ['Bm', 'Bm', 'G', 'A', 'Bm', 'D', 'Em', 'F#']; B = ['Em', 'Bm', 'C', 'G', 'Em', 'Bm', 'G', 'F#']; A2, B2 = kaya(A, 1), kaya(B, 1)
    mA = 'F#5:2 E5:1 | D5:1 C#5:1 B4:1 | D5:2 B4:1 | C#5:1 E5:2 | F#5:1.5 G5:.5 F#5:1 | A5:2 F#5:1 | G5:1 F#5:1 E5:1 | F#5:3'
    mB = 'G5:2 B5:1 | F#5:2 D5:1 | E5:1 G5:1 C6:1 | B5:3 | G5:1 F#5:1 E5:1 | D5:2 F#5:1 | B4:1 D5:1 G5:1 | F#5:2 A#4:1'
    R = dict(adim=.5, dadim=.25, vurg=6, cel=[[0, None, 0, 0, 1, 0]] + [[0, 0, 2, 0, 1, 0]] * 4, viy=[None, None, [2, 1, 2, 3, 2, 1], [2, 1, 2, 3, 2, 1], [3, 2, 1, 2, 3, 4]], kem=[None, None, None, None, [4, 3, 2, 3, 4, 5]], bas=['X.....', 'X..x..', 'X..xx.', 'X..xx.', 'X.xxx.'], dav=['X...........', 'X...........', 'X.....x.....', 'X.....x.x...', 'X.....X.x...'], tko=['x..x..x.x...', ['X..x..x.x...', 'X..x..x.x.x.'], ['X..x..X.x...', 'X..x..X.xxx.'], ['X.xx..X.x.xx', 'X.xx..X.xxxx'], ['X.xxX.xxX.xx', 'X.xxX.xxXXXX']], tki=[None, '......x...x.', '..x...x.x.x.', '..x.x.x.x.xx', '..x.x.xxx.xx'], dum=[None, 'X.x.x.X.x.x.', 'X.xxx.X.xxx.', 'X.xxx.X.xxx.', None], dolgu=('X.x.X.x.XXXX', '..x...x.x.xx'), bak=[None, None, None, 'X..X.x', 'X..X.x'])
    return savas('boss_agac', s, [(['Bm', 'Bm', 'G', 'F#'], 0, [('B3:3 | D4:3 | G3:3 | A#3:3', {'fag': (0, 82), 'cel': (-1, 80)})], dict(dar=True, koroo=50)), (A, 1, [(mA, {'kav': (0, 96)})], dict(yat=48)), (A, 2, [(mA, {'kem': (0, 96), 'kav': (0, 80), 'viy': (-1, 82)})], dict(yuk=1, yc='F#', ic={'kor': (80, 50, 64)}, yat=50)), (B, 3, [(mB, {'kem': (0, 102), 'insan2': (-1, 92)})], dict(yuk=1, yc='F#', bak=78, koro=78)),
        (['Bm', 'C', 'Bm', 'C', 'Em', 'G', 'G#'], 1, [('B4:3 | C5:3 | D5:3 | E5:3 | G5:3 | B5:3 | C6:3', {'insano': (-1, 80), 'kav': (0, 76)})], dict(yat=50)), (A2, 3, [(kay(mA, 1), {'kor': (-1, 106), 'trp': (0, 90), 'kem': (0, 98)})], dict(yuk=2, yc='G', bak=84, koro=82)), (B2, 4, [(kay(mB, 1), {'kem': (0, 110), 'trp': (-1, 98), 'insan2': (-1, 102)}), (kay(mB, 1), {'kor': (-1, 100)})], dict(yuk=1, yc='G', bak=90, koro=88)), (kaya(['Bm', 'G', 'Em', 'F#'], 1) * 2, 4, [(kay('B4:1 D5:1 F#5:1 | G5:3 | E5:1 G5:1 B5:1 | A#5:3 | B4:1 D5:1 F#5:1 | B5:3 | G5:1 E5:1 B4:1 | C#5:3', 1), {'kem': (0, 106), 'kor': (-1, 104), 'insan2': (-1, 96)})], dict(bak=86))], R, 'Cm', kav=dict(db=-20))

def anka():
    """Küllerin Kanadı: la minör, 152. Yükselen motif, koşan kemanlar, meydan okuyan trompetler"""
    s = eser(152, 54); A = ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E']; B = ['F', 'G', 'Am', 'C', 'F', 'G', 'Dm', 'E']; A2, B2 = kaya(A, 2), kaya(B, 2)
    mA = 'A4:1 C5:1 E5:2 | F5:1.5 E5:.5 C5:1 A4:1 | G4:1 C5:1 E5:1 G5:1 | D5:3 B4:1 | C5:1 E5:1 A5:2 | A5:1 G5:.5 F5:.5 C5:2 | D5:1 F5:1 A5:1 F5:1 | E5:2 G#5:2'
    mB = 'C5:1 F5:1 A5:2 | B5:2 G5:1 D5:1 | C6:2 B5:1 A5:1 | G5:3 E5:1 | A5:1.5 G5:.5 F5:1 C5:1 | D5:1 G5:1 B5:2 | A5:1 F5:1 D5:2 | E5:2 B5:1 G#5:1'
    R = dict(adim=.5, vurg=4, cel=[[0, 0, 0, 0, 0, 0, 0, 0]] + [[0, 0, 2, 0, 1, 0, 2, 0]] * 4, viy=[None, [2, 1, 2, 1, 2, 1, 2, 1], [2, 1, 3, 2, 2, 1, 3, 2], [2, 3, 4, 3, 2, 3, 4, 3], [2, 3, 4, 3, 2, 3, 4, 3]], kem=[None, None, [2, 3, 4, 3, 2, 3, 4, 5], [2, 3, 4, 5, 4, 3, 4, 5], [2, 3, 4, 5, 6, 5, 4, 3]], bas=['X.x.X.x.', 'X.x.X.x.', 'X..xX..x', 'X.xxX.xx', 'X.xxX.xx'], dav=['X.......X.......', 'X.......X.......', 'X.......X.....x.', 'X.....x.X.....x.', 'X.....x.X..x..x.'], tko=[None, 'X..x..x.X..x..x.', ['X..x..x.X..x..x.', 'X..x..x.x.x.x.x.'], ['X.x.X.x.X.xxX.x.', 'X.x.X.x.XxXxX.xx'], ['X.xxX.xxX.xxX.xx', 'X.xxX.xxXXXXXXXX']], tki=[None, None, '....x.......x...', '....x.......x.x.', '..x.x..x..x.x.xx'], dolgu=('X.x.X.xxX.xxXXXX', '..x...x...x.x.xx'), bak=[None, None, None, 'X..X..X.', 'X..X..X.'])
    return savas('boss_anka', s, [(['Am', 'Am', 'F', 'E'], 1, [('-:4 | A4:1 B4:1 C5:1 E5:1 | F5:4 | E5:2 G#5:2', {'kemt': (0, 80), 'viyt': (-1, 76)})], dict(dar=True, koroo=54)), (A, 2, [(mA, {'kem': (0, 98), 'viy': (-1, 84)})], dict(yuk=1, yc='E', ic={'kor': (82, 50, 64)}, yat=50)), (A, 3, [(mA, {'trp': (0, 98), 'kor': (-1, 104)})], dict(yuk=1, yc='E', koro=78, uy={'trb': (-1, 86)})), (B, 3, [(mB, {'kem': (0, 106), 'insan2': (-1, 96), 'viy': (-1, 88)})], dict(yuk=1, yc='E', bak=82, koro=80)),
        (['Am', 'Em', 'F', 'C', 'Dm', 'Am', 'Bb', 'F#'], 1, [('C5:3 B4:1 | G4:4 | A4:2 C5:2 | G4:4 | F5:3 E5:1 | C5:4 | D5:2 F5:2 | C#5:4', {'solo': (0, 94), 'insano': (0, 60)})], dict(yat=54)), (A2, 3, [(kay(mA, 2), {'trp': (0, 102), 'kor': (-1, 106), 'kem': (0, 98)})], dict(yuk=2, yc='F#', bak=84, koro=84)), (B2, 4, [(kay(mB, 2), {'kem': (0, 112), 'trp': (-1, 100), 'insan2': (-1, 106)}), (kay(mB, 2), {'kor': (-1, 102)})], dict(yuk=1, yc='F#', bak=90, koro=90))], R, 'Bm')

def zeval():
    """Kara Güneş: si bemol minör, 112. Tutulma nabzı, koro ayini, tersine dönmüş Köz motifi; yedi basamak boyunca büyür"""
    s = eser(112, 46); A = ['Bbm', 'Bbm', 'Gb', 'F', 'Bbm', 'C#m', 'Gb', 'F']; B = ['Gb', 'Ab', 'Bbm', 'Db', 'Ebm', 'Bbm', 'B', 'F']; A2, B2 = kaya(A, 1), kaya(B, 1)
    mA = 'Bb4:1 Bb4:.5 C5:.5 Db5:2 | C5:1 Bb4:.5 A4:.5 Bb4:2 | Db5:1 Bb4:.5 Db5:.5 Gb5:2 | F5:1 Eb5:.5 C5:.5 A4:2 | F5:1 F5:.5 Gb5:.5 F5:1 Db5:1 | E5:1 Db5:1 Ab5:2 | Gb5:1 F5:.5 Eb5:.5 Db5:1 Bb4:1 | C5:2 A4:2'
    mB = 'Bb5:2 Gb5:1 Db5:1 | C6:2 Ab5:1 Eb5:1 | Db6:1.5 C6:.5 Bb5:1 F5:1 | Ab5:3 F5:1 | Gb5:1 Ab5:.5 Bb5:.5 Bb5:2 | F5:1 Db5:1 Bb4:2 | Eb5:1 Gb5:1 B5:2 | A5:2 F5:2'
    N = 'X..x............'; R = dict(adim=.25, vurg=4, cel=[None, [0, None, None, 0, 0, None, None, 0, 1, None, None, 1, 0, None, None, 0], [0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 1, 0], [0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 1, 0], [0, 0, 1, 0, 2, 0, 1, 0, 3, 0, 2, 0, 1, 0, 2, 1]], viy=[None, None, None, [2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1], [3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2]], kem=[None, None, None, None, [4, 3, 2, 3, 4, 3, 2, 3, 5, 4, 3, 4, 5, 4, 3, 2]], bas=['u', 'u', 'X.....x.X.......', 'X.....x.X...x...', 'X...X...X...X.x.'], dav=[N, N, 'X..x....X..x....', 'X..x....X..x....', 'X..x..x.X..x..x.'], tko=[None, None, ['X.....x.X.....x.', 'X.....x.X.x.x.xx'], ['X..x..x.X..x..xx', 'X..x..x.X.xxXxXx'], ['X.xxX.xxX.xxX.xx', 'X.xxX.xxXxXxXXXX']], tki=[None, None, None, '....x.......x...', '..x.x..x..x.x.xx'], dolgu=('X...X.x.X.xxXXXX', '....x...x.x.x.xx'), bak=[None, None, None, 'X.......X..X..X.', 'X..X..X.X..X..X.'], pt=36)
    def org(o, ak, v): [([s.nota('org', p, s.t(o + i), s.v * s.b * .98, v) for p in b], s.nota('orgp', alcak(ak[i], 42), s.t(o + i), s.v * s.b * .98, v)) for i, b in enumerate(sesle(ak, 53, 74, 4))]
    org(4, A, 56); org(20, B, 82); org(36, B2, 92)
    return savas('boss_zeval', s, [(['Bbm', 'Em', 'Bbm', 'F'], 0, [('F5:4 | E5:4 | Db5:2 C5:2 | A4:4', {'insano': (0, 72), 'kemt': (1, 50)}), ('Bb2:4 | B2:4 | Bb2:4 | A2:4', {'trb': (0, 82), 'tub': (0, 78)})], dict(dar=True)), (A, 1, [(mA, {'insan2': (0, 86)})], dict(yat=46, ic={'cel': (70, 41, 55)})), (A, 3, [(mA, {'insan2': (0, 98), 'kor': (0, 100), 'trb': (-1, 94)})], dict(yuk=1, yc='F', uy={'insan': (0, 80)})), (B, 3, [(mB, {'kem': (0, 104), 'trp': (-1, 90), 'viy': (-1, 88)})], dict(yuk=1, yc='F', bak=84, koro=86)),
        (['Bbm', 'E', 'Bbm', 'F#'], 0, [('Db5:4 | B4:4 | F5:4 | F#5:4', {'solo': (0, 88), 'insano': (0, 66)})], dict(yat=48)), (A2[:4], 3, [(' '.join(kay(mA, 1).split('|')[:4]), {'insan2': (0, 106), 'kor': (0, 106), 'trp': (0, 94), 'trb': (-1, 100)})], dict(yuk=1, yc='F#', bak=86, koro=88)), (B2, 4, [(kay(mB, 1), {'kem': (0, 112), 'trp': (-1, 102), 'insan2': (-1, 108)}), (kay(mB, 1), {'kor': (-1, 106)})], dict(yuk=1, yc='F#', bak=94, koro=96, uy={'viy': (0, 86)}))], R, 'Bm', org=dict(db=-24.5), orgp=dict(db=-22.5), insan2=dict(db=-18.5), drb=dict(db=-18.5), seda=3)

def afet():
    """Yıkım Rüzgârı: fa minör, 132. Durmayan yaylı nabzı, iki notalık korno alarmı"""
    s = eser(132, 38); A = ['Fm', 'Fm', 'Db', 'C', 'Fm', 'Ab', 'Bbm', 'C']; mA = 'C5:3 Ab4:1 | F4:2 G4:1 Ab4:1 | Db5:2 C5:1 Ab4:1 | G4:3 E4:1 | Ab4:1 C5:1 F5:2 | Eb5:2 C5:1 Ab4:1 | Db5:1.5 C5:.5 Bb4:1 Db5:1 | C5:2 E5:2'
    R = dict(adim=.25, vurg=4, cel=[[0, None, 0, 0, 0, None, 0, 0, 0, None, 0, 0, 1, None, 0, 0]] * 2 + [[0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 1, 0]] * 3, viy=[None, None, [2, 1, 2, 1, 2, 1, 2, 1, 3, 2, 3, 2, 3, 2, 1, 2], [2, 1, 2, 1, 2, 1, 2, 1, 3, 2, 3, 2, 3, 2, 1, 2], [2, 3, 4, 3, 2, 3, 4, 3, 2, 3, 4, 3, 5, 4, 3, 2]], kem=[None, None, None, [4, 3, 2, 3, 4, 3, 2, 3, 5, 4, 3, 4, 5, 4, 3, 2], [4, 3, 2, 3, 4, 3, 2, 3, 5, 4, 3, 4, 5, 4, 3, 2]], dav=['X...............', 'X.......x.......', 'X.....x.X.......', 'X.....x.X.....x.', 'X.....x.X.....x.'], tko=[None, 'X.....x...x.....', ['X..x..x.X..x..x.', 'X..x..x.X.x.x.xx'], ['X.xxX.xxX.xxX.xx', 'X.xxX.xxXxXxXXXX'], None], tki=[None, None, '....x.......x...', '..x.x..x..x.x.xx', None], dolgu=('X.x.X.x.X.xxXxXx', '....x..x..x.x.xx'), bak=[None, None, None, 'X..X..X.........', None])
    return savas('afet', s, [(['Fm', 'Fm', 'Db', 'C'], 1, [('C5:.5 Db5:3.5 | C5:4 | F5:.5 Ab5:3.5 | G5:4', {'kemt': (0, 70), 'viyt': (-1, 66)})], dict(dar=True)), (A, 2, [(mA, {'kor': (0, 98), 'cel': (-1, 80)})], dict(yuk=1, yc='C', yat=48)), (A, 3, [(mA, {'kem': (1, 98), 'trp': (0, 90), 'insan2': (0, 88)})], dict(yuk=1, yc='C', bak=80)), (['Db', 'Bbm', 'Gb', 'C'], 1, [('Ab4:4 | Bb4:4 | Bb4:2 Db5:2 | C5:4', {'insano': (0, 76), 'viy': (0, 70)})], dict(yat=50)), (kaya(A, 2), 3, [(kay(mA, 2), {'kem': (1, 104), 'kor': (0, 106), 'trp': (0, 98), 'insan2': (0, 96)})], dict(yuk=1, yc='D', bak=88, koro=84)), (kaya(['Fm', 'Db', 'Bbm', 'C'], 2), 3, [(kay('F5:4 | F5:2 Ab5:2 | Bb5:2 F5:2 | G5:4', 2), {'kem': (0, 106), 'insan2': (0, 98), 'kor': (-1, 100)})], dict(bak=88))], R, 'Gm')

def safak():
    """Şafak Roketi: re majör, 96. Kırk saniyelik geri sayım yükselişi; ateşlemede bütün orkestra ve koro"""
    s = eser(96, 28); K = ['D', 'D', 'G', 'D', 'Bm', 'G', 'Em', 'A']; B = ['D', 'A', 'Bm', 'G', 'D', 'Bb', 'C', 'A']
    mB = 'D5:1.5 E5:.5 F#5:1 A5:1 | E5:3 C#5:1 | D5:1.5 E5:.5 F#5:1 B5:1 | B5:2 A5:1 G5:1 | A5:1.5 F#5:.5 D5:1 A5:1 | Bb5:2 F5:1 D5:1 | E5:1 G5:1 C6:2 | C#6:2 A5:2'
    R = dict(adim=.25, vurg=4, cel=[None, [0, None, 0, None, 2, None, 0, None, 3, None, 2, None, 0, None, 2, None], [0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 2, 0, 3, 0, 2, 0], None, [0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 2, 0, 3, 0, 2, 0]], viy=[None, None, [2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3], None, [2, 3, 4, 3, 2, 3, 4, 3, 2, 3, 4, 3, 2, 3, 4, 3]], kem=[None, None, None, None, [3, 4, 5, 4, 3, 4, 5, 4, 3, 4, 5, 4, 6, 5, 4, 3]], dav=[None, 'x...............', 'X.......x.......', None, 'X.......X.....x.'], tko=[None, None, ['x.....x.x.....x.', 'x.....x.x.x.x.xx'], None, ['X..x..xxX..x..xx', 'X..x..xxX.xxXxXx']], tki=[None, None, None, None, '....x.......x.x.'], dolgu=('X.x.X.xxX.xxXxXX', '..x...x.x.x.x.xx'), bak=[None, None, None, None, 'X.....X.X.......'])
    zemin(s, 0, K, 1, R); yatak(s, 0, K, 46); soyle(s, 'D4:1.5 E4:.5 F#4:1 A4:1 | A4:4 | B4:1.5 A4:.5 G4:1 D4:1 | F#4:4 | D4:1.5 E4:.5 F#4:1 B4:1 | B4:2 D5:2 | G4:1 B4:1 E5:2 | C#5:4', 0, {'kor': (0, 82)}); koro(s, 4, K[4:], 46, 'insano')
    zemin(s, 8, K, 2, R); yatak(s, 8, K, 56); soyle(s, 'F#5:3 A5:1 | F#5:4 | G5:3 B5:1 | A5:4 | B5:2 F#5:2 | D5:2 G5:2 | B5:3 G5:1 | A5:2 C#6:2', 8, {'kem': (0, 88)}); orta(s, 8, K, 'kor', 80, 50, 66); koro(s, 8, K, 62); yuksel(s, 16, 'A', 2, 110)
    darbe(s, 16, 118); zemin(s, 16, B, 4, R); soyle(s, mB, 16, {'kem': (0, 110), 'trp': (0, 96), 'kor': (-1, 106)}); uyum(s, mB, 16, B, {'viy': (0, 84), 'trb': (-1, 86)}); bakir(s, 16, B, 88); koro(s, 16, B, 96, 'insan', 60, 79)
    karar(s, 24, 'D', 112, True, 1.9); yatak(s, 26, ['G', 'D'], 46); soyle(s, 'B4:1.5 A4:.5 G4:1 D4:1 | F#4:4', 26, {'kor': (0, 70)}); s.nota('kon', nt('D2'), s.t(27), 4 * s.b, 56)
    return s.cal('safak', kanal(), 3, -16.5, .55, '128k', bit=5)

def yolculuk():
    """Demir Yol: sol majör, 116. Tekerlek nabzıyla giden yaylılar, pencereden bakan keman"""
    s = eser(116, 38); A = ['G', 'F', 'C', 'G', 'Em', 'C', 'Am', 'D']; B = ['C', 'D', 'G', 'Em', 'C', 'D', 'F', 'D']
    mA = 'D5:1.5 B4:.5 G4:1 B4:1 | C5:1.5 A4:.5 F4:1 A4:1 | G4:1 C5:1 E5:1.5 D5:.5 | D5:3 B4:1 | E5:1.5 D5:.5 B4:1 G4:1 | C5:1 E5:1 G5:2 | E5:1 D5:.5 C5:.5 A4:1 C5:1 | D5:2 A4:2'
    mB = 'E5:2 G5:2 | F#5:1.5 E5:.5 D5:2 | B5:2 G5:1 D5:1 | E5:3 B4:1 | C5:1 E5:1 G5:1 E5:1 | D5:1 F#5:1 A5:2 | A5:1.5 G5:.5 F5:1 C5:1 | D5:2 F#5:2'
    T = [0, None, 0, 2, 0, None, 0, 2, 0, None, 0, 2, 0, None, 3, 2]; R = dict(adim=.25, vurg=4, alt=0, cel=[T] * 5, viy=[None, None, [None, None, 2, None, None, None, 1, None] * 2, [2, None, 1, 2, 3, None, 1, 2] * 2, None], git=[None, [0, None, 2, None, 3, None, 2, None, 4, None, 3, None, 2, None, 3, None], [0, None, 2, None, 3, None, 2, None, 4, None, 3, None, 2, None, 3, None], None, None], bas=['-', 'z', 'z', 'u', 'u'], dum=['x...x...x...x...', 'x...x...x...x...', 'X...x..xx...x...', 'X...x..xX...x.x.', None], dav=[None, None, None, 'X.......x.......', None], tek=[None, None, '..x...x...x...x.', '..x...x...x...x.', None])
    zemin(s, 0, ['G', 'G'], 0, R); s.nota('celp', nt('G2'), 0, 8 * s.b, 42); zemin(s, 2, A, 1, R); yatak(s, 2, A, 42, False); soyle(s, mA, 2, {'solo': (0, 84)})
    zemin(s, 10, A, 2, R); yatak(s, 10, A, 48); soyle(s, mA, 10, {'flt': (0, 74), 'kem': (0, 72)}); orta(s, 10, A, 'kor', 64, 52, 65); zemin(s, 18, B, 3, R); yatak(s, 18, B, 54); soyle(s, mB, 18, {'kem': (0, 92), 'kor': (-1, 86)}); uyum(s, mB, 18, B, {'viy': (0, 76)}); koro(s, 22, B[4:], 52, 'insano')
    zemin(s, 26, A, 2, R); yatak(s, 26, A, 48); soyle(s, mA, 26, {'obo': (0, 80)}); orta(s, 26, A, 'cel', 64, 45, 60); zemin(s, 34, ['C', 'G', 'D'], 0, R); yatak(s, 34, ['C', 'G', 'D', 'G'], 44); soyle(s, 'E5:1.5 D5:.5 C5:1 G4:1 | B4:2 D5:2 | A4:2 F#4:2 | G4:4', 34, {'solo': (0, 74)}); s.nota('kon', nt('G1'), s.t(37), 4 * s.b, 54)
    return s.cal('yolculuk', kanal(celk=dict(db=-25), viyk=dict(db=-27), dum=dict(db=-26), tek=dict(db=-37), solo=dict(db=-19.5), dav=dict(db=-25)), 2.1, -18.5, .45, '128k', bit=4)
def acilis():
    """Açılış ekranı: re, 80. Üç saniyelik yükseliş; logo tam ikinci ölçünün başında (3,0. saniye) iner"""
    s = eser(80, 2); yatak(s, 0, ['Dm'], 40); s.nota('kon', nt('D1'), 0, 3.1, 62); soyle(s, 'D4:1 F4:1 G4:1 A4:.5 C5:.5', 0, {'kor': (0, 92), 'trb': (-1, 84)}); koro(s, 0, ['Bb'], 46, 'insano'); yuksel(s, 1, 'A', 1, 112); dav(s, 0, 74, 34, 'tko', 2); dav(s, s.t(0, 2), 84, 34, 'tko', 2)
    karar(s, 1, 'D', 116, True, .95); s.nota('kem', nt('D6'), s.t(1), 3 * s.b, 88); s.nota('trp', nt('A5'), s.t(1), 3.2 * s.b, 92); [dav(s, s.t(1, v), g, 36, 'tko', 2) for v, g in ((1.5, 70), (2, 88))]
    return s.cal('acilis', kanal(), 3, -15.5, .6, '160k', bit=2)

HEPSI = ['menu', 'ocak', 'day', 'night', 'desert', 'cave', 'win', 'dev', 'firtina', 'ay', 'kaiju', 'kral', 'agac', 'anka', 'zeval', 'afet', 'safak', 'yolculuk', 'acilis']
if __name__ == '__main__':
    a = sys.argv[1:] or HEPSI
    with Pool(min(3, len(a))) as h: [print(r.get(), flush=True) for r in [h.apply_async(globals()[x]) for x in a]]
