"""DraBornSurvival müzikleri: köy ve keşif (0.5.0), ana tema ve boss savaşları (0.6.0). Özgün besteler; nota olarak burada yazılıdır, sesleri tools/orkestra.py çalar.
Kullanım: VSCO=<açılmış örnek klasörü> python3 tools/besteler.py [menu ocak day night desert cave win dev firtina ay kaiju]"""
import sys
from multiprocessing import Pool
from orkestra import Eser, akor, kok, nt
YAY = lambda s, c, o, v, ok=4: (s.tut('kemp', c, o, 1, ok, v), s.tut('viyp', c, o, 1, ok - 1, v, ses=(1, 2, 3)), s.tut('celp', c, o, 1, ok - 2, v, ses=(0, 2)))
def ocak():
    """Ejder Ocağı: re majör, sıcak ocak başı ezgisi; arp, tahta üflemeliler, pizzicato"""
    s = Eser(92, 40); A = ['D', 'G', 'Bm', 'A', 'D', 'G', 'Em', 'D']; B = ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'A']
    mA = 'F#4:1 A4:1 D5:1.5 C#5:.5 | B4:2 A4:1 G4:1 | F#4:1.5 G4:.5 A4:1 D4:1 | E4:3 A4:1 | F#4:1 A4:1 D5:1.5 E5:.5 | D5:1.5 B4:.5 G4:2 | G4:1 F#4:1 E4:1 C#4:1 | D4:4'
    kA = 'D4:2 F#4:2 | G4:2 D4:2 | D4:2 F#4:2 | C#4:2 E4:2 | D4:2 F#4:2 | B4:2 D4:2 | B3:2 A3:2 | A3:4'
    mB = 'D5:1.5 C#5:.5 B4:2 | B4:1 C#5:1 D5:2 | A4:1.5 B4:.5 A4:1 F#4:1 | E4:2 C#5:2 | D5:1.5 E5:.5 F#5:2 | G5:1.5 F#5:.5 D5:1 B4:1 | G4:1 B4:1 E5:1 D5:1 | C#5:3 A4:1'
    kB = 'F#4:2 D4:2 | G4:2 B4:2 | F#4:2 D4:2 | C#4:2 A4:2 | F#4:2 B4:2 | D5:2 B4:2 | E4:2 G4:2 | E4:4'
    def zemin(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; YAY(s, c, b, 52 + g * 6); s.ost('arp', [0, 2, 3, 4, 5, 4, 3, 2], c, b, 3, 62 + g * 4, .5, 2.2)
            if g > 0:
                r = kok(c, 2); r = r if r < 45 else r - 12
                for x, q in ((0, r), (2, r + 7)): s.nota('konz', q, s.t(b, x), .8, 78); s.nota('celz', q + 12, s.t(b, x), .7, 72)
                for x in (1, 3): [s.nota('viyz', p, s.t(b, x), .5, 62) for p in akor(c, 3)[1:]]
                s.rit('x...o.x.x...o.o.' if g > 1 else 'x.......o.......', b, lambda t, v: s.per(63, t, 60 * v, 'per2')); s.rit('....x.......x...', b, lambda t, v: s.per(54, t, 52 * v, 'tef'))
            if g > 1: s.rit('....x.o.....x.oo', b, lambda t, v: s.per(53, t, 46 * v, 'tef'))
    zemin(0, ['D', 'G', 'D', 'A'], 0); s.ezgi('cln', 'A5:1 F#5:1 D5:2 | B5:1 G5:1 D5:2 | A5:1 F#5:1 D5:1 E5:1 | C#5:4', 0, 0, 58)
    zemin(4, A, 1); s.ezgi('flt', mA, 4, 0, 84, .98); s.ezgi('kla', kA, 4, 0, 60)
    zemin(12, A, 2); s.ezgi('kem', mA, 12, 0, 80); s.ezgi('flt', mA, 12, 1, 62, .98); s.ezgi('fag', kA, 12, -1, 66); s.ezgi('cln', 'D6:2 A5:2 | G5:4 | F#5:2 B5:2 | A5:4 | D6:2 A5:2 | G5:4 | E5:2 G5:2 | F#5:4', 12, 0, 50)
    zemin(20, B, 2); s.ezgi('obo', mB, 20, 0, 84, .98); s.ezgi('cel', kB, 20, -1, 76); s.ezgi('kor', 'D4:4 | D4:4 | A3:4 | E4:4 | F#4:4 | G4:4 | E4:4 | E4:2 C#4:2', 20, 0, 62)
    zemin(28, A, 2); s.ezgi('kem', mA, 28, 1, 78); s.ezgi('kor', mA, 28, 0, 78); s.ezgi('viy', kA, 28, 0, 70); s.ezgi('flt', kA, 28, 1, 58)
    for i, c in enumerate(['G', 'A', 'D', 'D']): YAY(s, c, 36 + i, 56 - i * 3); s.ost('arp', [0, 2, 3, 4, 5, 4, 3, 2], c, 36 + i, 3, 64 - i * 4, .5, 2.2); s.nota('konz', kok(c, 2) - (12 if kok(c, 2) > 44 else 0), s.t(36 + i), .8, 66)
    s.ezgi('obo', 'B4:1.5 A4:.5 G4:1 B4:1 | A4:2 C#5:2 | D5:4 | A4:4', 36, 0, 66, .98)
    return s.cal('ocak', {'kemp': dict(db=-28, sal=.6), 'viyp': dict(db=-30, sal=.6, pan=.15), 'celp': dict(db=-29, sal=.5, pan=.25), 'arp': dict(db=-23, sal=.55, pan=-.3), 'konz': dict(db=-24, sal=.3, pan=.1), 'celz': dict(db=-26, sal=.35, pan=.25), 'viyz': dict(db=-28, sal=.4, pan=.15), 'flt': dict(db=-21, sal=.55, pan=-.12), 'kla': dict(db=-26, sal=.5, pan=.2), 'fag': dict(db=-26, sal=.45, pan=.25),
        'obo': dict(db=-22, sal=.55, pan=.08), 'kem': dict(db=-22, sal=.55, pan=-.2), 'cel': dict(db=-23, sal=.45, pan=.28), 'viy': dict(db=-25, sal=.5, pan=.15), 'kor': dict(db=-25, sal=.75, pan=-.2), 'cln': dict(db=-31, sal=.7, pan=-.35), 'per2': dict(db=-30, sal=.4, pan=.3), 'tef': dict(db=-37, sal=.4, pan=-.3, tiz=-3)}, 2.2, -18.5, .5)
def day():
    """Keşif: sol majör, ufka bakan korno teması, koşan pizzicato"""
    s = Eser(104, 44); A = ['G', 'D', 'Em', 'C', 'G', 'Bm', 'C', 'D']; B = ['Em', 'C', 'G', 'D', 'Am', 'C', 'D', 'D']
    mA = 'G3:1.5 D4:.5 D4:1 E4:1 | D4:1.5 C4:.5 A3:2 | B3:1.5 E4:.5 E4:1 F#4:1 | G4:2 E4:1 D4:1 | D4:1.5 G4:.5 B4:1 A4:1 | F#4:1.5 E4:.5 D4:2 | E4:1 G4:1 C5:1 B4:1 | A4:4'
    mB = 'B4:2 G4:1 B4:1 | C5:1.5 B4:.5 A4:1 G4:1 | D5:2 B4:1 G4:1 | A4:2 F#4:1 D4:1 | C5:1.5 B4:.5 A4:1 C5:1 | E5:2 D5:1 C5:1 | D5:1.5 C5:.5 B4:1 A4:1 | D5:4'
    kB = 'G4:4 | E4:4 | B4:4 | F#4:4 | E4:4 | G4:4 | F#4:2 G4:2 | F#4:4'
    def zemin(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; YAY(s, c, b, 52 + g * 7); s.ost('arp', [0, 2, 3, 5, 4, 3, 2, 1], c, b, 3, 58 + g * 5, .5, 2); r = kok(c, 2); r = r if r < 44 else r - 12
            if g: s.ost('viyz', [0, 1, 2, 1, 3, 2, 1, 2], c, b, 3, 62 + g * 5, .5, .8); s.nota('konz', r, s.t(b), 1, 80); s.nota('konz', r + 7, s.t(b, 2.5), .7, 66)
            if g > 1: s.ost('kemk', [3, 2, 3, 4, 3, 2, 1, 2], c, b, 4, 60 + g * 5, .5, .9); s.nota('kon', r, s.t(b), s.v * s.b, 72); s.rit('X.....o.x...o...', b, lambda t, v: s.nota('tim', nt('G2') if c in ('G', 'Em', 'C') else nt('D2'), t, 1, 66 * v)); s.rit('..x...x...x...xx', b, lambda t, v: s.per(54, t, 46 * v, 'tef'))
            if g > 2: s.tut('trb', c, b, 1, 3, 66, .95); s.rit('x..xx.x.x..xx.xx', b, lambda t, v: s.per(37, t, 58 * v, 'trm'))
    zemin(0, ['G', 'C', 'G', 'D'], 0); s.ezgi('flt', 'D5:3 B4:1 | C5:2 E5:2 | D5:4 | A4:4', 0, 0, 66, .98)
    zemin(4, A, 1); s.ezgi('kor', mA, 4, 0, 84); s.per(47, s.t(11, 1), 50, 'zil')
    zemin(12, A, 2); s.ezgi('kem', mA, 12, 1, 84); s.ezgi('kor', 'D4:4 | A3:4 | E4:4 | E4:4 | D4:4 | F#4:4 | G4:4 | F#4:4', 12, 0, 66); s.ezgi('flt', 'D5:2 G5:2 | F#5:4 | G5:2 B5:2 | G5:4 | D5:2 G5:2 | F#5:4 | G5:2 E5:2 | F#5:4', 12, 0, 58)
    zemin(20, B, 2); s.ezgi('obo', mB, 20, 0, 80, .98); s.ezgi('cel', kB, 20, -1, 80); s.ezgi('kla', kB, 20, 0, 58); s.per(48, s.t(26, 2), 62, 'zil')
    zemin(28, A, 3); s.per(49, s.t(28), 66, 'zil'); s.ezgi('trp', mA, 28, 0, 78); s.ezgi('kor', mA, 28, 0, 92); s.ezgi('kem', mA, 28, 1, 90, 1, (12,)); s.ezgi('cel', 'G3:4 | F#3:4 | E3:4 | E3:4 | D3:4 | F#3:4 | G3:4 | F#3:4', 28, 0, 78)
    zemin(36, B[:4], 1); s.ezgi('kem', mB[:mB.index('| C5:1.5 B4:.5 A4:1 C5:1')], 36, 0, 66)
    zemin(40, ['C', 'D', 'G', 'D'], 0); s.ezgi('flt', 'E5:2 G5:2 | F#5:2 D5:2 | B4:4 | A4:4', 40, 0, 62, .98)
    return s.cal('day', {'kemp': dict(db=-28, sal=.6), 'viyp': dict(db=-30, sal=.6, pan=.15), 'celp': dict(db=-29, sal=.5, pan=.25), 'arp': dict(db=-26, sal=.55, pan=-.3), 'viyz': dict(db=-27, sal=.4, pan=.18), 'konz': dict(db=-25, sal=.3, pan=.1), 'kon': dict(db=-29, sal=.3, pan=.2), 'kemk': dict(db=-28, sal=.4, pan=-.3), 'kor': dict(db=-21, sal=.75, pan=-.15), 'kem': dict(db=-21.5, sal=.55, pan=-.2), 'cel': dict(db=-24, sal=.45, pan=.28), 'flt': dict(db=-24, sal=.6, pan=-.1), 'obo': dict(db=-22, sal=.55, pan=.1), 'kla': dict(db=-28, sal=.5, pan=.2),
        'trp': dict(db=-25, sal=.6, pan=.15), 'trb': dict(db=-29, sal=.6, pan=.25), 'tim': dict(db=-27, sal=.5), 'tef': dict(db=-39, sal=.4, pan=-.3, tiz=-3), 'trm': dict(db=-36, sal=.5, pan=.1), 'zil': dict(db=-34, sal=.6, pan=.2, tiz=-3)}, 2.4, -18.5, .5)
def vurmali(s, b, i, g, k=0):
    """savaş davulları: g güç 0..3"""
    s.rit([['X.......x.......', 'X.......x...x...'], ['X..x..x.X..x..x.', 'X..x..x.X.x.x.xx'], ['X..xX.x.X..xX.xx', 'X..xX.x.XxXxXXXX'], ['X.xxX.x.X.xxX.xx', 'XxxXxxXxXxxXXXXX']][g][i % 2], b, lambda t, v: s.davul(t, v * (.72 + g * .09), 0))
    if g: s.rit(['..x...x...x...x.', '....x.o.....x.oo', '....X..o.x..X.oo'][g - 1], b, lambda t, v: s.davul(t, v * .72, 9, 2, 'dav2'))
    if g > 1: s.rit('o.o.X.ooo.o.X.oo' if i % 4 < 3 else 'o.o.X.ooXxxxXXXX', b, lambda t, v: s.per(38, t, 88 * v, 'trm'))
KB = {'dav': dict(db=-17.5, sal=.35, hp=36), 'dav2': dict(db=-22, sal=.4, pan=.3), 'trm': dict(db=-28, sal=.4, pan=.1, tiz=-5), 'tim': dict(db=-21, sal=.45, pan=-.1), 'timr': dict(db=-25, sal=.5), 'zil': dict(db=-31, sal=.5, pan=.15, tiz=-5), 'gong': dict(db=-25, sal=.6), 'ors': dict(db=-31, sal=.45, pan=-.35), 'celk': dict(db=-19.5, sal=.3, pan=.25, tiz=2), 'viyk': dict(db=-22, sal=.32, pan=.1, tiz=2), 'kemk': dict(db=-23, sal=.35, pan=-.25), 'konk': dict(db=-19.5, sal=.25, pan=.15, tiz=3), 'kon': dict(db=-23, sal=.3, pan=.15),
    'trbk': dict(db=-21, sal=.4, pan=.25), 'tubk': dict(db=-22, sal=.35, pan=.1), 'kork': dict(db=-23, sal=.5, pan=-.2), 'trpk': dict(db=-24, sal=.45, pan=.15), 'trb': dict(db=-22, sal=.5, pan=.25), 'tub': dict(db=-23.5, sal=.4, pan=.1), 'kor': dict(db=-18.5, sal=.6, pan=-.2), 'trp': dict(db=-20.5, sal=.5, pan=.12), 'kem': dict(db=-19.5, sal=.5, pan=-.25), 'viy': dict(db=-23, sal=.5, pan=.1), 'cel': dict(db=-20.5, sal=.4, pan=.25), 'kemt': dict(db=-26, sal=.5, pan=-.2), 'viyt': dict(db=-27, sal=.5, pan=.15), 'insan': dict(db=-21, sal=.65, gen=1.3), 'insano': dict(db=-23, sal=.7, gen=1.3),
    'can': dict(db=-25, sal=.7, pan=-.2), 'org': dict(db=-25, sal=.6), 'orgp': dict(db=-23, sal=.5), 'arp': dict(db=-26, sal=.6, pan=-.3), 'solo': dict(db=-20, sal=.6, pan=-.1), 'pno': dict(db=-24, sal=.4, pan=-.2, tiz=2), 'cln': dict(db=-31, sal=.7, pan=.3), 'pik': dict(db=-29, sal=.5, pan=-.2), 'flt': dict(db=-26, sal=.5, pan=-.1), 'obo': dict(db=-25, sal=.5, pan=.1), 'kla': dict(db=-27, sal=.5, pan=.2), 'timp': dict(db=-22, sal=.4)}
def kanal(**k): r = {a: dict(b) for a, b in KB.items()}; [r.setdefault(a, {}).update(b) for a, b in k.items()]; return r
# ── modern katman (0.6.0): çan, örs ve gong yok; synth bas, geniş pedler, sinema davulları gerçek orkestrayla birlikte çalar ──
SB = {'r': 0, 'o': 12, 'q': 7, 's': 1, 't': 3, 'd': 5, 'y': 10}
def bas(s, c, tx, r, b, v, adim=.25, uz=.9):
    """onaltılık bas satırı: r kök, o oktav, q beşli, s yarım ses üstü, t minör üçlü, d dörtlü, y yedili, büyük harf vurgulu"""
    for i, h in enumerate(tx.replace(' ', '')):
        if h != '.': s.nota(c, r + SB[h.lower()], s.t(b, i * adim), adim * s.b * uz, v + (14 if h.isupper() else 0))
def rif(s, cs, tx, b, ok, v, kat=()): [s.ezgi(c, tx, b, ok, v, .82, kat) for c in cs.split()]
def ritim(s, b, kik, snr, v=1.): s.rit(kik, b, lambda t, q: s.nota('kik', 36, t, .3, 96 * q * v)); s.rit(snr, b, lambda t, q: (s.nota('snr', 38, t, .3, 92 * q * v), s.per(38, t, 84 * q * v, 'trm')))
def taiko(s, b, tx, v=1., f=0, k=3, c='dav'): s.rit(tx, b, lambda t, q: s.davul(t, q * v, f, k, c))
def dolgu(s, b, v=.8, bas=2): [s.davul(s.t(b, bas + k * .25), v * (.55 + .06 * k), 6 - k % 4 * 2, 3) for k in range(int((s.v - bas) * 4))]
def patla(s, b, v=100): s.nota('drb', 36, s.t(b), 1, v); s.per(49, s.t(b), v, 'zil')
def yuksel(s, b, d, p, v=90): s.nota('yks', p, s.t(b) - d * s.b, d * s.b, v)
def arpej(s, c, b, v, des=(0, 2, 4, 2, 5, 2, 4, 2), ok=3, adim=.25, ac=(1, 1)):
    a = akor(c, ok)[:3]; a = a + [q + 12 for q in a]; n = round(s.v / adim)
    for i in range(n): s.nota('sye', a[des[i % len(des)]], s.t(b, i * adim), adim * s.b, v * (ac[0] + (ac[1] - ac[0]) * i / n) + (10 if i % 4 == 0 else 0))
def alcak(c, ust=36): r = kok(c, 2); return r - 12 if r > ust else r
KB.update(syb=dict(db=-20.5, sal=.08, yan=.3), ree=dict(db=-21.5, sal=.12, yan=.45), alt=dict(db=-22, sal=.02, yan=.5, hp=30), sye=dict(db=-26, sal=.35, yan=.35), syp=dict(db=-26.5, sal=.4, yan=.5), syl=dict(db=-23.5, sal=.45), brm=dict(db=-18.5, sal=.45), drb=dict(db=-19, sal=.5, hp=28), yks=dict(db=-27, sal=.4), kik=dict(db=-18, sal=.06, hp=30), snr=dict(db=-21, sal=.5))
def dev():
    """Devlerin gazabı: mi minör, 150; gitar gibi vuran bas rifi, kırık davul, bakır ve testere ezgi"""
    s = Eser(150, 56); A = ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'F', 'B']; B = ['C', 'D', 'Em', 'G', 'Am', 'C', 'D', 'B']
    R = ['E2:.5 E2:.25 G2:.5 E2:.25 A2:.5 Bb2:.5 A2:.25 G2:.25 E2:.5 D2:.5', 'E2:.5 E2:.25 G2:.5 E2:.25 B2:.5 Bb2:.5 A2:.25 G2:.25 A2:.5 G2:.5', 'C2:.5 C2:.25 E2:.5 C2:.25 G2:.5 G2:.5 E2:.25 C2:.25 E2:.5 C2:.5', 'D2:.5 D2:.25 F#2:.5 D2:.25 A2:.5 A2:.5 F#2:.25 D2:.25 F#2:.5 D2:.5', None, None, 'F2:.5 F2:.25 A2:.5 F2:.25 C3:.5 B2:.5 A2:.25 F2:.25 A2:.5 F2:.5', 'B2:.5 B2:.25 D#3:.5 B2:.25 F#3:.5 F#3:.5 D#3:.25 B2:.25 A2:.5 F#2:.5']; R[4] = R[0]; R[5] = R[1]
    mA = 'E4:2 G4:1.5 F#4:.5 | E4:1 D4:1 B3:2 | C4:1.5 D4:.5 E4:1 G4:1 | F#4:3 D4:1 | E4:2 B4:1.5 A4:.5 | G4:1 F#4:1 E4:2 | F4:1 A4:1 C5:1 A4:1 | B4:2 D#5:2'
    mB = 'E5:1.5 D5:.5 C5:1 G4:1 | F#5:1.5 E5:.5 D5:2 | G5:1.5 F#5:.5 E5:1 B4:1 | D5:2 G5:2 | A5:1.5 G5:.5 E5:1 C5:1 | E5:1 G5:1 C6:2 | B5:1 A5:1 F#5:1 D5:1 | D#5:2 F#5:2'
    kB = 'G4:4 | A4:4 | B4:4 | B4:4 | C5:4 | C5:2 E5:2 | D5:4 | F#5:2 B4:2'
    def davul(b, i, g): ritim(s, b, ['X.........X.....', 'X..x..X...X.....', 'X..X..X...X..X..', 'X..X..X.X.X..X.x'][g], ['........X.......', '....X.......X...', '....X.......X...', '....X.......X..o'][g], .8 + g * .07); taiko(s, b, ['X.....x.....x...', 'X..x..x...x..x..', 'X..x..X.x.X..x.x', 'X.xX.xX.xXX.xXxx'][g], .62 + g * .11); (i % 4 == 3 and dolgu(s, b, .7 + g * .1, 3 if i % 8 < 7 else 2))
    def rifli(o, g):
        for i, c in enumerate(A):
            b = o + i; rif(s, 'syb celk', R[i], b, 0 if g else 0, 88 + g * 5); rif(s, 'konk', R[i], b, 0, 90); s.nota('alt', alcak(c), s.t(b), 3.6 * s.b, 84); davul(b, i, g)
            if g: rif(s, 'trbk', R[i], b, 1, 86 + g * 5); s.tut('syp', c, b, 1, 3, 64 + g * 8); s.ost('viyk', [0, 2, 3, 2], c, b, 3, 72 + g * 6, .25, .9)
            if g > 1: s.tut('insan', c, b, 1, 4, 80 + g * 5); s.ost('kemk', [3, 2, 1, 2, 4, 3, 2, 3], c, b, 4, 76 + g * 5, .25, .9)
    def kosan(o, g, B=B):
        for i, c in enumerate(B):
            b = o + i; r = alcak(c, 38); bas(s, 'syb', 'RrrRrrRrRrrRrrOr', r, b, 86); bas(s, 'konk', 'R..r..R.R..r..R.', r, b, 90); s.nota('alt', r if r > 27 else r + 12, s.t(b), 3.7 * s.b, 86); s.tut('syp', c, b, 1, 4, 76 + g * 5); s.tut('insan', c, b, 1, 4, 82 + g * 5); s.ost('celk', [0, 0, 3, 0, 2, 0, 3, 2], c, b, 3 if r < 34 else 2, 86, .25, .9); s.ost('kemk', [3, 4, 5, 4], c, b, 4, 78, .25, .9)
            for x in (0, 1.5, 3): [s.nota('trbk', p, s.t(b, x), .3, 100) for p in (kok(c, 2), kok(c, 2) + 7)]; s.nota('tubk', kok(c, 2) - (12 if kok(c, 2) > 41 else 0), s.t(b, x), .3, 98)
            davul(b, i, g); arpej(s, c, b, 70 + g * 4)
    for i in range(4): bas(s, 'syb', 'RrrRrrRrRrrRrrRr' if i < 3 else 'RrrRrrRrSssSssSs', 28, i, 70 + i * 6); s.nota('brm', 28 if i < 3 else 29, s.t(i), 3 * s.b, 96) if i % 2 == 0 else None; s.tut('kemt', 'Em' if i < 3 else 'F', i, 1, 4, 54 + i * 8); taiko(s, i, 'X.....x...x.....' if i < 3 else 'X..x..X.x.X.xXXX', .7 + i * .08)
    patla(s, 0, 96); yuksel(s, 4, 4, 64); patla(s, 4, 104); rifli(4, 1); s.ezgi('kor', mA, 4, -1, 92, 1, (12,)); yuksel(s, 12, 4, 64)
    patla(s, 12, 110); rifli(12, 2); s.ezgi('kor', mA, 12, 0, 100); s.ezgi('trp', mA, 12, 0, 92); s.ezgi('kem', mA, 12, 1, 92); s.ezgi('syl', mA, 12, 1, 72); yuksel(s, 20, 4, 64, 96)
    patla(s, 20, 116); s.nota('brm', 24, s.t(20), 3.5 * s.b, 104); kosan(20, 3); s.ezgi('kor', mB, 20, -1, 106); s.ezgi('trp', mB, 20, -1, 98, 1, (12,)); s.ezgi('kem', mB, 20, 0, 100, 1, (12,)); s.ezgi('syl', mB, 20, 0, 88); s.ezgi('cel', kB, 20, -1, 88)
    # nefes: nabız, koro ve solo keman
    for i, c in enumerate(['Em', 'C', 'G', 'D', 'Am', 'C', 'D', 'B']):
        b = 28 + i; s.tut('syp', c, b, 1, 4, 62 + i * 4); s.tut('insano', c, b, 1, 4, 64 + i * 3); s.nota('ree', alcak(c, 38), s.t(b), 3.8 * s.b, 78 + i * 3); arpej(s, c, b, 54 + i * 6); ritim(s, b, 'X.....X.........' if i < 4 else 'X...X...X...X.X.', '................' if i < 6 else '........X.......' if i < 7 else 'x.x.x.x.xxxxXXXX', .7 + i * .04); (i > 3 and s.ost('celk', [0, 0, 2, 0, 3, 0, 2, 0], c, b, 2 if kok(c, 2) > 40 else 3, 62 + i * 5, .25, .9))
    s.ezgi('solo', 'B4:2 E5:2 | G5:1.5 F#5:.5 E5:2 | D5:1.5 C5:.5 B4:1 G4:1 | A4:4 | C5:2 E5:1 A5:1 | G5:2 E5:1 C5:1 | D5:1 F#5:1 A5:2 | B5:4', 28, 0, 90); yuksel(s, 36, 8, 64, 104)
    patla(s, 36, 118); rifli(36, 3); s.nota('brm', 28, s.t(36), 3.5 * s.b, 104); s.ezgi('kor', mA, 36, 0, 106); s.ezgi('trp', mA, 36, 0, 100, 1, (12,)); s.ezgi('kem', mA, 36, 1, 100, 1, (12,)); s.ezgi('syl', mA, 36, 1, 84); yuksel(s, 44, 2, 64, 96)
    patla(s, 44, 118); s.nota('brm', 24, s.t(44), 3.5 * s.b, 108); kosan(44, 3); s.ezgi('kor', mB, 44, -1, 110, 1, (12,)); s.ezgi('trp', mB, 44, -1, 104, 1, (12,)); s.ezgi('kem', mB, 44, 0, 106, 1, (12,)); s.ezgi('syl', mB, 44, 0, 92); s.ezgi('insan', mB, 44, 0, 90); s.ezgi('trb', kB, 44, -1, 96)
    patla(s, 52, 104)
    for i, c in enumerate(['Em', 'Em', 'F', 'B']): rif(s, 'syb celk konk', [R[0], R[1], R[6], R[7]][i], 52 + i, 0, 90 - i * 3); rif(s, 'trbk', [R[0], R[1], R[6], R[7]][i], 52 + i, 1, 92); davul(52 + i, i, 1); s.tut('syp', c, 52 + i, 1, 3, 66)
    return s.cal('boss_dev', kanal(celk=dict(db=-21), kemk=dict(db=-25), dav=dict(db=-19.5)), 2.0, -15.5, .4)
def firtina():
    """Fırtına yutan: do minör, 132, üçlemeli girdap; dönen synth, kesik koro, yükselen bakırlar"""
    s = Eser(132, 48); U = 1 / 3; A = ['Cm', 'Ab', 'Fm', 'G', 'Cm', 'Eb', 'Db', 'G']; B = ['Ab', 'Bb', 'Cm', 'Eb', 'Fm', 'Cm', 'Db', 'G']
    mA = 'G4:3 F4:.5 Eb4:.5 | Eb4:2 C4:2 | F4:2 Ab4:1 G4:1 | D4:3 B3:1 | C4:1 Eb4:1 G4:1 C5:1 | Bb4:2 G4:2 | Ab4:1 F4:1 Db5:2 | B4:2 D5:2'
    mB = 'C5:2 Eb5:2 | D5:1 F5:1 Bb4:2 | Eb5:2 G5:2 | G5:1 F5:1 Eb5:1 Bb4:1 | Ab5:2 G5:1 F5:1 | Eb5:2 C5:2 | F5:1 Ab5:1 Db6:2 | D6:2 B5:2'
    def uc(tx, b, f): [f(s.t(b, i * U), {'X': 1.12, 'o': .5}.get(h, .8)) for i, h in enumerate(tx.replace(' ', '')) if h != '.']
    def zemin(o, ak, g, kes=1):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 38); arpej(s, c, b, 58 + g * 9, (0, 2, 4, 5, 4, 2) if i % 2 else (5, 4, 2, 0, 2, 4), 3, U, (.85, 1.1)); s.nota('alt', r if r > 27 else r + 12, s.t(b), 3.7 * s.b, 78 + g * 4); bas(s, 'syb', 'R.rR.rR.rRrr' if g else 'R..r..R..r..', r, b, 80 + g * 5, U); bas(s, 'konk', 'R..r..R..r.r', r, b, 84 + g * 5, U); s.tut('syp', c, b, 1, 4 if g > 1 else 3, 60 + g * 9)
            uc(['X.........x.', 'X.....X...x.', 'X..x..X..x.x', 'X..X.xX..X.x'][g], b, lambda t, v: s.nota('kik', 36, t, .3, 92 * v)); g and uc('...X.....X..' if g > 1 else '......X.....', b, lambda t, v: (s.nota('snr', 38, t, .3, 90 * v), s.per(38, t, 80 * v, 'trm'))); uc(['X.....x.....', 'X..x..X..x..', 'X.xx.xX.xx.x', 'X.xX.xXxxXxx'][g] if i % 4 < 3 else ['X.....x.x.xx', 'X..x..X.xxxx', 'X.xx.xXxxXXX', 'X.xXxxXXXXXX'][g], b, lambda t, v: s.davul(t, v * (.6 + g * .12), 0))
            if g: s.ost('viyk', [0, 2, 3, 2, 1, 2], c, b, 3, 74 + g * 6, U, .9); s.ost('celk', [0, 0, 3, 0, 0, 2], c, b, 2 if kok(c, 2) > 39 else 3, 80 + g * 6, U, .9)
            if g > 1: s.ost('kemk', [6, 5, 4, 3, 4, 5] if i % 2 else [3, 4, 5, 6, 5, 4], c, b, 4, 74 + g * 6, U, .9); [s.nota('insan', p, s.t(b, x), .22 * s.b, 96 + g * 4) for x in (0, 2 * U, 1, 2, 2 + 2 * U, 3) for p in akor(c, 4)] if kes else s.tut('insan', c, b, 1, 4, 92); [s.nota('trbk', p, s.t(b, x), .3, 96 + g * 4) for x in (0, 2 * U, 2) for p in (kok(c, 2) + 12 * (kok(c, 2) < 40), kok(c, 2) + 7 + 12 * (kok(c, 2) < 40))]; s.nota('tubk', kok(c, 2) - (12 if kok(c, 2) > 41 else 0), s.t(b), .3, 100)
    patla(s, 0, 92); zemin(0, ['Cm', 'Cm', 'Ab', 'G'], 0); s.nota('brm', 24, s.t(0), 3.4 * s.b, 96); s.nota('brm', 32, s.t(2), 3.4 * s.b, 92); [s.tut('kemt', c, i, 1, 4, 52 + i * 9) for i, c in enumerate(['Cm', 'Cm', 'Ab', 'G'])]; yuksel(s, 4, 4, 60)
    patla(s, 4, 104); zemin(4, A, 1); s.ezgi('kor', mA, 4, 0, 96); s.ezgi('cel', mA, 4, -1, 86); yuksel(s, 12, 4, 60)
    patla(s, 12, 110); zemin(12, A, 2); s.ezgi('kor', mA, 12, 0, 100); s.ezgi('trp', mA, 12, 0, 94); s.ezgi('kem', mA, 12, 1, 96); s.ezgi('syl', mA, 12, 1, 76); yuksel(s, 20, 4, 60, 98)
    patla(s, 20, 118); s.nota('brm', 32, s.t(20), 3.5 * s.b, 106); zemin(20, B, 3, 0); s.ezgi('kem', mB, 20, 0, 102); s.ezgi('viy', mB, 20, -1, 92); s.ezgi('kor', mB, 20, -1, 106); s.ezgi('trp', mB, 20, -1, 102); s.ezgi('syl', mB, 20, 0, 90); s.ezgi('trb', 'C4:4 | D4:4 | Eb4:4 | Eb4:4 | F4:4 | G4:4 | Ab4:4 | G4:4', 20, -1, 94)
    for i, c in enumerate(['Cm', 'Ab', 'Eb', 'Bb', 'Fm', 'Ab', 'Db', 'G']):  # girdabın gözü
        b = 28 + i; s.tut('syp', c, b, 1, 4, 60 + i * 4); s.tut('insano', c, b, 1, 4, 64 + i * 3); s.nota('ree', alcak(c, 38), s.t(b), 3.8 * s.b, 76 + i * 3); arpej(s, c, b, 44 + i * 7, (0, 2, 4, 5, 4, 2), 3, U); uc('X...........' if i < 4 else 'X.....X.....' if i < 6 else 'X..X..X..X..' if i < 7 else 'X.XX.XXXXXXX', b, lambda t, v: s.davul(t, v * (.5 + i * .07), 0)); (i > 3 and s.tut('viyt', c, b, 1, 3, 48 + i * 7))
    s.ezgi('solo', 'G4:2 C5:2 | Eb5:1.5 D5:.5 C5:2 | Bb4:2 G5:2 | F5:4 | Ab4:1 C5:1 F5:2 | Eb5:2 C5:2 | Db5:1 F5:1 Ab5:2 | G5:4', 28, 0, 90); yuksel(s, 36, 8, 60, 106)
    patla(s, 36, 118); s.nota('brm', 32, s.t(36), 3.5 * s.b, 110); zemin(36, B, 3); s.ezgi('kem', mB, 36, 0, 108); s.ezgi('viy', mB, 36, -1, 98); s.ezgi('kor', mB, 36, -1, 110, 1, (12,)); s.ezgi('trp', mB, 36, -1, 108); s.ezgi('syl', mB, 36, 0, 96); s.ezgi('trb', 'C4:4 | D4:4 | Eb4:4 | Eb4:4 | F4:4 | G4:4 | Ab4:4 | G4:4', 36, -1, 98)
    patla(s, 44, 108); zemin(44, ['Cm', 'Ab', 'Fm', 'G'], 1); s.ezgi('kor', 'G4:3 F4:.5 Eb4:.5 | Eb4:2 C4:2 | F4:2 Ab4:1 G4:1 | D4:4', 44, 0, 94); s.nota('brm', 24, s.t(44), 3.4 * s.b, 96)
    return s.cal('boss_storm', kanal(sye=dict(db=-23.5), dav=dict(db=-19.5), kemk=dict(db=-25), insan=dict(db=-20.5)), 2.5, -15.5, .45)
def ay():
    """Dişli Ay: re minör, 112, yarım tempo; karanlık dönen bas, koro ezgisi, dev trampet"""
    s = Eser(112, 48); A = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A']; B = ['Gm', 'Dm', 'Bb', 'F', 'Gm', 'Bb', 'Eb', 'A']
    mA = 'D4:1.5 E4:.5 F4:2 | F4:1 E4:.5 D4:.5 Bb3:2 | A3:1 C4:1 F4:1.5 G4:.5 | E4:4 | A4:1.5 G4:.5 F4:1 E4:1 | D4:2 Bb4:2 | Bb4:1 A4:1 G4:1 D4:1 | E4:2 C#4:2'
    mB = 'D5:2 Bb4:1 G4:1 | A4:3 F4:1 | D5:1.5 C5:.5 Bb4:1 F4:1 | C5:2 A4:2 | G4:1 Bb4:1 D5:1 G5:1 | F5:2 D5:2 | G5:1.5 F5:.5 Eb5:1 Bb4:1 | A4:2 E5:2'
    def zemin(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 38); s.nota('ree', r, s.t(b), 3.85 * s.b, 84 + g * 4); s.nota('alt', r if r > 27 else r + 12, s.t(b), 3.7 * s.b, 82 + g * 4); arpej(s, c, b, 52 + g * 9, (0, 4, 2, 5, 1, 4, 2, 5), 3); s.tut('syp', c, b, 1, 4 if g > 1 else 3, 62 + g * 8)
            ritim(s, b, ['X.............x.', 'X.....x...X.....', 'X..x..X...X...x.', 'X..X..X..xX..Xx.'][g], ['................', '........X.......', '........X.......', '........X......x'][g], .85 + g * .06); taiko(s, b, ['X...............', 'X.....x.....x...', 'X..x..x.X..x..x.', 'X..x.xX.X.xx.xXx'][g], .62 + g * .11); (i % 4 == 3 and g and dolgu(s, b, .66 + g * .1, 3 if i % 8 < 7 else 2))
            if g: s.ost('celk', [0, 0, 3, 0, 2, 0, 3, 2], c, b, 2 if kok(c, 2) > 40 else 3, 76 + g * 7, .25, .9); bas(s, 'konk', 'R..r..R...R..r..', r if r > 27 else r + 12, b, 84 + g * 5)
            if g > 1: s.ost('viyk', [0, 2, 3, 2, 1, 2, 3, 2], c, b, 3, 76 + g * 6, .25, .9); s.ost('kemk', [3, 4, 5, 4, 6, 5, 4, 5], c, b, 4, 72 + g * 6, .25, .9); s.tut('trb', c, b, 1, 3, 84 + g * 6, .95); s.nota('tub', kok(c, 2) - (12 if kok(c, 2) > 41 else 0), s.t(b), 3.6 * s.b, 90)
    for i, c in enumerate(['Dm', 'Bb', 'Gm', 'A']): s.tut('insano', c, i, 1, 3, 66 + i * 5); s.nota('ree', alcak(c, 38), s.t(i), 3.8 * s.b, 78 + i * 3); arpej(s, c, i, 40 + i * 9, (0, 4, 2, 5, 1, 4, 2, 5), 3); s.tut('viyt', c, i, 1, 3, 50 + i * 8); taiko(s, i, 'X.........x.....', .7)
    patla(s, 0, 100); s.nota('brm', 26, 0, 3 * s.b, 98); s.nota('brm', 31, s.t(2), 3 * s.b, 94); yuksel(s, 4, 4, 62)
    patla(s, 4, 104); zemin(4, A, 1); s.ezgi('insan', mA, 4, 0, 96); s.ezgi('viy', mA, 4, 0, 78); s.ezgi('cel', mA, 4, -1, 84); yuksel(s, 12, 4, 62)
    patla(s, 12, 112); zemin(12, A, 2); s.ezgi('kor', mA, 12, 0, 104); s.ezgi('kem', mA, 12, 1, 98); s.ezgi('insan', mA, 12, 1, 84); s.ezgi('syl', mA, 12, 1, 74); yuksel(s, 20, 4, 62, 98)
    patla(s, 20, 118); s.nota('brm', 31, s.t(20), 3.5 * s.b, 108); zemin(20, B, 3); s.ezgi('insan', mB, 20, 0, 102, 1, (-12,)); s.ezgi('trp', mB, 20, 0, 98); s.ezgi('kor', mB, 20, -1, 106); s.ezgi('kem', mB, 20, 0, 98, 1, (12,)); s.ezgi('syl', mB, 20, 0, 90)
    for i, c in enumerate(['Dm', 'Eb', 'Dm', 'Gm', 'Bb', 'Gm', 'Eb', 'A']):  # ay iner: nabız ve yalnız keman
        b = 28 + i; s.tut('syp', c, b, 1, 4, 58 + i * 5); s.tut('insano', c, b, 1, 4, 62 + i * 4); s.nota('ree', alcak(c, 38), s.t(b), 3.8 * s.b, 78 + i * 3); arpej(s, c, b, 40 + i * 7, (0, 4, 2, 5, 1, 4, 2, 5)); ritim(s, b, 'X..o............' if i < 4 else 'X..oX..oX..oX..o', '................' if i < 6 else '........X.......' if i < 7 else 'x...x...x.x.xXXX', .75 + i * .03); (i > 3 and taiko(s, b, 'X...x...X...x.xx', .5 + i * .05))
    s.ezgi('solo', 'A4:2 D5:2 | Eb5:1.5 D5:.5 Bb4:2 | A4:3 F4:1 | G4:2 D5:2 | F5:2 D5:1 F5:1 | G5:2 D5:1 Bb4:1 | G5:2 Eb5:2 | E5:2 A5:2', 28, 0, 92); yuksel(s, 36, 8, 62, 106)
    patla(s, 36, 120); s.nota('brm', 31, s.t(36), 3.5 * s.b, 112); zemin(36, B, 3); s.ezgi('insan', mB, 36, 0, 108, 1, (-12,)); s.ezgi('trp', mB, 36, 0, 106); s.ezgi('kor', mB, 36, -1, 112, 1, (12,)); s.ezgi('kem', mB, 36, 0, 106, 1, (12,)); s.ezgi('syl', mB, 36, 0, 96); s.ezgi('cel', 'G3:4 | F3:4 | F3:4 | A3:4 | Bb3:4 | D4:4 | Bb3:4 | C#4:4', 36, 0, 94)
    patla(s, 44, 108); zemin(44, ['Dm', 'Bb', 'Gm', 'A'], 1); s.nota('brm', 26, s.t(44), 3.4 * s.b, 98); s.ezgi('kor', 'D4:1.5 E4:.5 F4:2 | F4:1 E4:.5 D4:.5 Bb3:2 | D4:1 G4:1 Bb4:1 A4:1 | E4:4', 44, 0, 94)
    return s.cal('boss_moon', kanal(insan=dict(db=-19), sye=dict(db=-25), dav=dict(db=-19.5), kemk=dict(db=-25.5), snr=dict(db=-19.5, sal=.65)), 2.8, -15.5, .48)
def kaiju():
    """Derinlerden gelen dev: do frigyen, 84; her adımda yer sarsılır. Dev boru sesleri, ağır rif, ağır bakır ezgi"""
    s = Eser(84, 36); A = ['Cm', 'Fm', 'Db', 'G', 'Cm', 'Db', 'Gb', 'G']; B = ['Ab', 'Eb', 'Fm', 'Db', 'Ab', 'Eb', 'Db', 'G']
    mA = 'C3:2 Db3:.5 C3:.5 G3:1 | Ab3:1.5 G3:.5 F3:2 | Db4:2 C4:1 Bb3:1 | G3:4 | C4:1.5 Db4:.5 Eb4:1 Db4:1 | Ab3:2 F4:2 | Gb4:1.5 F4:.5 Db4:1 Ab3:1 | G3:2 B3:2'
    mB = 'Eb5:2 C5:1 Ab4:1 | Bb4:3 G4:1 | Ab4:1 C5:1 F5:2 | F5:1.5 Eb5:.5 Db5:2 | Eb5:1 Ab5:2 G5:1 | G5:1.5 F5:.5 Eb5:2 | F5:1 Ab5:1 Db5:1 F5:1 | D5:2 B4:2'
    def rf(c): r = kok(c, 2); r = r - 12 if r > 38 else r; return r
    def agir(b, c, v):  # ağır rif: çalkantılı onaltılıklar
        r = rf(c)
        for x, d, q in ((0, .7, 0), (.75, .2, 0), (1, .45, 1), (1.5, .45, 0), (2, .45, 6), (2.5, .45, 5), (3, .45, 1), (3.5, .45, 0)): s.nota('syb', r + q, s.t(b, x), d * s.b, v + (12 if x in (0, 2) else 0)); s.nota('celk', r + q + (12 if r + q < 36 else 0), s.t(b, x), d * s.b, v); s.nota('trbk', r + q + 12, s.t(b, x), d * s.b, v)
    def adim(b, v=1): s.nota('drb', 36, s.t(b), 1, 92 * v); s.davul(s.t(b), 1.05 * v, -7, 4, 'dev'); s.davul(s.t(b, 2), .95 * v, -5, 4, 'dev')
    def zemin(o, ak, g, r=1):
        for i, c in enumerate(ak):
            b = o + i; k = rf(c); adim(b, .8 + g * .07); s.nota('ree', k, s.t(b), 3.85 * s.b, 84 + g * 4); s.nota('alt', k if k > 27 else k + 12, s.t(b), 3.7 * s.b, 84); s.nota('tub', kok(c, 2) - (12 if kok(c, 2) > 41 else 0), s.t(b), 1.8 * s.b, 92 + g * 4); s.nota('tub', kok(c, 2) - (12 if kok(c, 2) > 41 else 0), s.t(b, 2), 1.8 * s.b, 88 + g * 4); r and agir(b, c, 84 + g * 5)
            ritim(s, b, ['X.......X.......', 'X.......X..x....', 'X..x..x.X..x..x.', 'X..x..x.X.xx..xx'][g], ['................', '....X.......X...', '....X.......X...', '....X.......X..x'][g], .85 + g * .05); s.tut('syp', c, b, 1, 3, 62 + g * 8)
            if g: taiko(s, b, ['', '....x.....x.x...', '..x.x.x...x.x.xx', '..xxX.xx..xxX.xx'][g], .66 + g * .08, 6, 2, 'dav2'); s.ost('viyk', [0, 1, 2, 3, 2, 1], c, b, 3, 72 + g * 7, .25, .92, 6); (i % 4 == 3 and dolgu(s, b, .7 + g * .1, 3 if i % 8 < 7 else 2))
            if g > 1: s.tut('insan', c, b, 1, 4, 84 + g * 5); s.ost('kemk', [3, 4, 5, 4, 6, 5, 4, 3], c, b, 4, 74 + g * 6, .25, .92); arpej(s, c, b, 58 + g * 6)
    for i in range(4): c = 'Cm' if i % 2 == 0 else 'Db'; adim(i, .8 + i * .06); s.nota('brm', 24 + i % 2, s.t(i), 2.6 * s.b, 96 + i * 4); s.nota('ree', 24 + i % 2, s.t(i), 3.8 * s.b, 80); s.tut('celt', c, i, 1, 3, 54 + i * 9, ses=(0, 1)); s.tut('insano', c, i, 1, 3, 58 + i * 7); s.nota('trb', nt('C3') + i % 2, s.t(i), 2.6 * s.b, 92 + i * 4)
    yuksel(s, 4, 4, 60); patla(s, 4, 108); zemin(4, A, 1); s.ezgi('trb', mA, 4, 0, 104); s.ezgi('kor', mA, 4, 0, 100); s.ezgi('cel', mA, 4, 0, 90); yuksel(s, 12, 4, 60)
    patla(s, 12, 114); s.nota('brm', 24, s.t(12), 3 * s.b, 106); zemin(12, A, 2); s.ezgi('trb', mA, 12, 0, 106); s.ezgi('kor', mA, 12, 1, 106); s.ezgi('trp', mA, 12, 1, 98); s.ezgi('kem', mA, 12, 2, 92); s.ezgi('syl', mA, 12, 1, 80); s.nota('brm', 24, s.t(16), 3 * s.b, 102); yuksel(s, 20, 4, 60, 100)
    patla(s, 20, 120); s.nota('brm', 32, s.t(20), 3.4 * s.b, 110); zemin(20, B, 3, 0); [bas(s, 'syb', 'R..rR..rR..rR.rr', rf(c), 20 + i, 88) for i, c in enumerate(B)]; s.ezgi('kem', mB, 20, 0, 104, 1, (12,)); s.ezgi('trp', mB, 20, 0, 104); s.ezgi('kor', mB, 20, -1, 108); s.ezgi('insan', mB, 20, 0, 94); s.ezgi('syl', mB, 20, 0, 92)
    for i, c in enumerate(['Cm', 'Db', 'Cm', 'G']):  # sırt plakaları dolar
        b = 28 + i; adim(b, .8 + i * .07); s.tut('kemt', c, b, 1, 4 + (i > 1), 58 + i * 14); s.tut('insano', c, b, 1, 4, 64 + i * 10); s.tut('syp', c, b, 1, 4, 64 + i * 9); s.nota('ree', rf(c), s.t(b), 3.8 * s.b, 82 + i * 5); arpej(s, c, b, 46 + i * 14); taiko(s, b, ['X...............', 'X.......X.......', 'X...X...X...X...', 'X.X.X.X.XXXXXXXX'][i], .6 + i * .1)
    yuksel(s, 32, 12, 60, 110); patla(s, 32, 120); s.nota('brm', 24, s.t(32), 3.4 * s.b, 114); zemin(32, ['Cm', 'Db', 'Gb', 'G'], 3); s.ezgi('trb', 'C4:1.5 Db4:.5 Eb4:1 Db4:1 | Ab3:2 F4:2 | Gb4:1.5 F4:.5 Db4:1 Ab3:1 | G3:2 B3:2', 32, 0, 112); s.ezgi('kor trp syl', 'C4:1.5 Db4:.5 Eb4:1 Db4:1 | Ab3:2 F4:2 | Gb4:1.5 F4:.5 Db4:1 Ab3:1 | G3:2 B3:2', 32, 1, 104); s.ezgi('kem', 'C4:1.5 Db4:.5 Eb4:1 Db4:1 | Ab3:2 F4:2 | Gb4:1.5 F4:.5 Db4:1 Ab3:1 | G3:2 B3:2', 32, 2, 102)
    k = kanal(trb=dict(db=-19.5), tub=dict(db=-21.5), brm=dict(db=-16.5), drb=dict(db=-18)); k['dev'] = dict(db=-17, sal=.45, hp=38); k['celt'] = dict(db=-25, sal=.5, pan=.2); return s.cal('boss_kaiju', k, 2.8, -15.5, .48)
def menu():
    """Ana tema 'Dişli Ayın Altında': si minör, 96; açılan synth nabzı, çello ve koro ezgisi, iki büyük doruk"""
    s = Eser(96, 48); A = ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'F#']; B = ['G', 'A', 'Bm', 'Bm', 'G', 'A', 'D', 'F#']
    mA = 'B3:1.5 C#4:.5 D4:2 | D4:1 E4:.5 D4:.5 B3:2 | A3:1.5 B3:.5 D4:1 F#4:1 | E4:3 C#4:1 | B3:1.5 C#4:.5 D4:1 F#4:1 | G4:1.5 F#4:.5 D4:2 | E4:1 G4:1 F#4:1 E4:1 | F#4:3 C#4:1'
    mB = 'D5:1.5 B4:.5 G4:1 D5:1 | E5:1.5 C#5:.5 A4:2 | F#5:1.5 E5:.5 D5:1 C#5:1 | B4:3 F#4:1 | G4:.5 A4:.5 B4:1 D5:2 | E5:1 D5:1 C#5:1 E5:1 | F#5:2 A5:2 | F#5:1 E5:.5 D5:.5 C#5:2'
    kB = 'B4:4 | C#5:4 | D5:4 | D5:2 C#5:2 | B4:2 G4:2 | A4:4 | A4:2 D5:2 | A#4:2 F#4:2'
    def zemin(o, ak, g, ac=None):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 38); arpej(s, c, b, (50 + g * 8) if ac is None else ac[0] + (ac[1] - ac[0]) * i / len(ak), (0, 2, 4, 2, 5, 2, 4, 2)); s.tut('syp', c, b, 1, 4 if g > 1 else 3, 54 + g * 9); s.nota('alt', r if r > 27 else r + 12, s.t(b), 3.7 * s.b, 66 + g * 7); s.tut('viyp', c, b, 1, 3, 58 + g * 6, ses=(1, 2, 3)); s.tut('celp', c, b, 1, 2, 58 + g * 6, ses=(0, 2))
            if g: s.ost('celk', [0, 0, 2, 0, 3, 0, 2, 0], c, b, 2 if kok(c, 2) > 40 else 3, 66 + g * 8, .5 if g < 2 else .25, .9); ritim(s, b, ['', 'X.........X.....', 'X.....X...X.....', 'X..x..X...X..x..'][g], ['', '................', '........X.......', '........X......o'][g], .72 + g * .08); taiko(s, b, ['', 'X...............', 'X.....x.....x...', 'X..x..x.X..x.xxx'][g], .5 + g * .13); s.tut('insano', c, b, 1, 4, 56 + g * 7)
            if g > 1: s.ost('viyk', [0, 2, 3, 2, 4, 2, 3, 2], c, b, 3, 68 + g * 7, .25, .9); s.tut('insan', c, b, 1, 4, 70 + g * 8); s.nota('ree', r, s.t(b), 3.85 * s.b, 74 + g * 5); s.tut('trb', c, b, 1, 3, 72 + g * 7, .96); s.nota('tub', kok(c, 2) - (12 if kok(c, 2) > 41 else 0), s.t(b), 3.7 * s.b, 78 + g * 6); (i % 4 == 3 and dolgu(s, b, .6 + g * .1, 3 if i % 8 < 7 else 2))
            if g > 2: s.ost('kemk', [3, 2, 4, 2, 5, 4, 3, 2], c, b, 4, 88, .25, .9); bas(s, 'syb', 'R..rR..rR..rR.rr', r, b, 80)
    zemin(0, ['Bm', 'G', 'D', 'A'], 0, (34, 58)); s.tut('insano', 'Bm', 0, 1, 3, 46); s.tut('insano', 'D', 2, 1, 3, 50); s.tut('insano', 'A', 3, 1, 3, 54); s.nota('drb', 36, 0, 1, 72)
    zemin(4, A, 0, (56, 66)); s.ezgi('cel', mA, 4, 0, 84); s.ezgi('viy', mA, 4, 0, 60); yuksel(s, 12, 4, 59, 74)
    patla(s, 12, 86); zemin(12, A, 1); s.ezgi('kor', mA, 12, 0, 94); s.ezgi('cel', mA, 12, 0, 84); s.ezgi('kem', mA, 12, 1, 72); yuksel(s, 20, 8, 59, 96)
    patla(s, 20, 110); s.nota('brm', 31, s.t(20), 3.4 * s.b, 92); zemin(20, B, 2); s.ezgi('kor', mB, 20, -1, 104, 1, (12,)); s.ezgi('kem', mB, 20, 0, 96); s.ezgi('syl', mB, 20, 0, 78); s.ezgi('viy', kB, 20, 0, 82)
    for i, c in enumerate(['Em', 'G', 'D', 'F#']):  # nefes: yalnız keman
        b = 28 + i; s.tut('syp', c, b, 1, 4, 58 + i * 6); s.tut('insano', c, b, 1, 4, 58 + i * 6); s.nota('ree', alcak(c, 38), s.t(b), 3.8 * s.b, 68 + i * 6); arpej(s, c, b, 40 + i * 12); taiko(s, b, ['X...............', 'X...............', 'X.......X.......', 'X...X...X.X.XXXX'][i], .5 + i * .11)
    s.ezgi('solo', 'G4:1 B4:1 E5:2 | D5:1.5 C#5:.5 B4:2 | A4:1 D5:1 F#5:2 | E5:1 C#5:1 F#5:2', 28, 0, 88); yuksel(s, 32, 8, 59, 104)
    patla(s, 32, 118); s.nota('brm', 31, s.t(32), 3.4 * s.b, 104); zemin(32, B, 3); s.ezgi('kor', mB, 32, -1, 110, 1, (12,)); s.ezgi('trp', mB, 32, 0, 98); s.ezgi('kem', mB, 32, 0, 104, 1, (12,)); s.ezgi('syl', mB, 32, 0, 90); s.ezgi('insan', mB, 32, 0, 92); s.ezgi('viy', kB, 32, 0, 88)
    patla(s, 40, 92); zemin(40, ['Bm', 'G', 'D', 'A'], 1); s.ezgi('kor', 'B3:1.5 C#4:.5 D4:2 | D4:1 E4:.5 D4:.5 B3:2 | A3:1.5 B3:.5 D4:1 F#4:1 | E4:4', 40, 0, 84); zemin(44, ['Bm', 'G', 'Em', 'F#'], 0, (62, 36)); s.ezgi('cel', 'B3:1.5 C#4:.5 D4:2 | G4:1.5 F#4:.5 D4:2 | E4:1 G4:1 F#4:1 E4:1 | F#4:4', 44, 0, 74, .98)
    return s.cal('menu', kanal(viyp=dict(db=-30, sal=.6, pan=.15), celp=dict(db=-28, sal=.5, pan=.25), dav=dict(db=-20), kik=dict(db=-20), snr=dict(db=-22, sal=.65), celk=dict(db=-24), viyk=dict(db=-26), kemk=dict(db=-26), insano=dict(db=-24), solo=dict(db=-20.5), sye=dict(db=-25), syp=dict(db=-25.5), cel=dict(db=-19.5), brm=dict(db=-20)), 2.8, -16.5, .5)
def night():
    """Gece: la minör ninni; klarnet, arp, uzak yaylar"""
    s = Eser(66, 24); A = ['Am', 'F', 'Dm', 'E', 'Am', 'C', 'F', 'G']; m = 'E4:3 C4:1 | D4:2 F4:2 | E4:1.5 D4:.5 C4:2 | B3:4 | A3:2 E4:2 | G4:1.5 F4:.5 E4:2 | F4:2 D4:1 C4:1 | B3:4'
    for i in range(24):
        c = A[i % 8]; YAY(s, c, i, 46 + (i > 15) * 6); s.ost('arp', [0, 2, 4, 3] if i < 8 else [0, 2, 3, 4, 5, 4, 3, 2], c, i, 3, 54, 1 if i < 8 else .5, 3); s.nota('kon', kok(c, 2) - (12 if kok(c, 2) > 43 else 0), s.t(i), s.v * s.b, 54); s.nota('cln', akor(c, 5)[i % 3], s.t(i, 1.5), 2, 46)
    s.ezgi('kla', m, 8, 0, 72, .98); s.ezgi('cel', m, 16, 0, 72); s.ezgi('flt', m, 16, 1, 50, .98); [s.tut('insano', A[i], 16 + i, 1, 4, 44) for i in range(8)]
    return s.cal('night', {'kemp': dict(db=-29, sal=.7), 'viyp': dict(db=-31, sal=.7, pan=.15), 'celp': dict(db=-29, sal=.6, pan=.25), 'arp': dict(db=-23, sal=.65, pan=-.3), 'kon': dict(db=-29, sal=.4, pan=.15), 'cln': dict(db=-34, sal=.8, pan=.35), 'kla': dict(db=-21, sal=.6), 'cel': dict(db=-21, sal=.55, pan=.15), 'flt': dict(db=-28, sal=.7, pan=-.2), 'insano': dict(db=-31, sal=.8)}, 3.4, -20, .6, '128k')
def desert():
    """Çöl: re hicaz; obua, pizzicato, el davulları"""
    s = Eser(96, 36); m = 'A4:1.5 Bb4:.25 A4:.25 G4:1 F#4:1 | G4:.5 F#4:.5 Eb4:.5 F#4:.5 D4:2 | F#4:1 G4:.5 A4:.5 Bb4:1 A4:.5 G4:.5 | A4:4 | D5:1.5 C5:.25 Bb4:.25 C5:1 A4:1 | Bb4:.5 A4:.5 G4:.5 F#4:.5 G4:2 | F#4:.5 G4:.5 F#4:.5 Eb4:.5 F#4:1 Eb4:1 | D4:4'
    r1 = 'D3:.5 D3:.25 Eb3:.25 F#3:.5 Eb3:.5 D3:.5 D3:.5 A3:1'
    for i in range(36):
        c = ['D', 'D', 'Gm', 'D', 'D', 'Cm', 'Eb', 'D'][i % 8]; r = kok(c, 2); s.nota('konz', r if r < 45 else r - 12, s.t(i), 1.5, 76); s.ezgi('celz', r1 if c == 'D' else ' '.join(f'{x}:{d}' for x, d in zip({'Gm': ['G2', 'G2', 'A2', 'Bb2', 'A2', 'G2', 'G2', 'D3'], 'Cm': ['C3', 'C3', 'D3', 'Eb3', 'D3', 'C3', 'C3', 'G3'], 'Eb': ['Eb3', 'Eb3', 'F3', 'G3', 'F3', 'Eb3', 'Eb3', 'Bb3']}[c], (.5, .25, .25, .5, .5, .5, .5, 1))), i, 0, 72)
        s.rit('X..x.xo.X..x.x.x' if i > 3 else 'X.......X.......', i, lambda t, v: s.per(65, t, 78 * v, 'per2')); (i > 3 and s.rit('..o...o...o.x.oo', i, lambda t, v: s.per(61, t, 70 * v, 'per2'))); (i > 11 and s.rit('....x.......x.x.', i, lambda t, v: s.per(54, t, 50 * v, 'tef'))); (i > 11 and s.tut('viyt', c[0] + ('b' if 'b' in c else '') + '5', i, 1, 3, 48)); (i > 19 and i < 28 and s.ost('viyz', [0, 2, 1, 2, 3, 2, 1, 2], c, i, 3, 60, .5))
    s.ezgi('obo', m, 4, 0, 84, .98); s.ezgi('solo', m, 12, 0, 84); s.ezgi('kla', m, 20, 0, 76, .98); s.ezgi('cel', m, 20, -1, 62); s.ezgi('kem', m, 28, 1, 76); s.ezgi('obo', m, 28, 0, 72, .98)
    return s.cal('desert', {'konz': dict(db=-23, sal=.3), 'celz': dict(db=-22, sal=.4, pan=.25), 'per2': dict(db=-25, sal=.4, pan=-.15), 'tef': dict(db=-42, sal=.4, pan=.3, tiz=-6), 'viyt': dict(db=-31, sal=.6), 'viyz': dict(db=-28, sal=.5, pan=-.3), 'obo': dict(db=-20.5, sal=.55), 'solo': dict(db=-21.5, sal=.6, pan=-.1), 'kla': dict(db=-23, sal=.5, pan=.1), 'cel': dict(db=-27, sal=.5, pan=.25), 'kem': dict(db=-23, sal=.6, pan=-.2)}, 2.2, -18.5, .5, '128k')
def cave():
    """Mağara: si frigyen; derin yaylar, damlayan marimba, uzak çan"""
    s = Eser(60, 22); g = s.rng.__class__(__import__('numpy').random.PCG64(5)); D = [59, 60, 62, 64, 66, 67, 69, 71, 72, 74]
    for i in range(22):
        c = ['Bm', 'Bm', 'C', 'Bm', 'G', 'F#m', 'C', 'Bm'][i % 8]; s.tut('celp', c, i, 1, 2, 50, 1, (0, 2)); s.tut('viyp', c, i, 1, 3, 44); s.nota('kon', nt('B1'), s.t(i), s.v * s.b, 58)
        for k in range(int(g.integers(2, 5))): s.nota('mar', D[int(g.integers(10))] + 12 * int(g.integers(0, 2)), s.t(i, float(g.choice([0, .5, 1, 1.5, 2, 2.75, 3.5]))), 1, 40 + int(g.integers(28)))
        if i % 4 == 2: s.nota('can', nt('F#4'), s.t(i, 1), 4, 46)
        if i % 2 and i > 5: s.nota('arp', akor(c, 4)[i % 3], s.t(i, 2), 3, 50); s.nota('arp', akor(c, 5)[(i + 1) % 3], s.t(i, 2.5), 3, 44)
        if i % 4 == 3: s.tut('insano', c, i, 1, 3, 46)
        if i % 8 == 5: s.davul(s.t(i), .45, -4)
    s.ezgi('solo', 'F#4:3 G4:1 | F#4:2 D4:2 | E4:4 | D4:2 B3:2', 12, 0, 58); s.ezgi('kla', 'B3:3 C4:1 | B3:4 | G3:2 A3:2 | B3:4', 4, 0, 56)
    return s.cal('cave', {'celp': dict(db=-25, sal=.7, pan=.2), 'viyp': dict(db=-29, sal=.7, pan=-.2), 'kon': dict(db=-25, sal=.5), 'mar': dict(db=-25, sal=.9, gen=1.3), 'can': dict(db=-33, sal=1), 'arp': dict(db=-27, sal=.8, pan=-.3), 'insano': dict(db=-29, sal=.9), 'dav': dict(db=-25, sal=.8), 'solo': dict(db=-25, sal=.8, pan=-.1), 'kla': dict(db=-25, sal=.8, pan=.15)}, 4.2, -20, .7, '128k')
def win():
    """Zafer: kısa borazan"""
    s = Eser(112, 5); s.ezgi('trp', 'D4:.33 D4:.33 D4:.34 A4:1 G4:.5 A4:.5 | D5:4', 0, 0, 104, 1, (12,)); s.ezgi('kor', 'F#3:1 A3:1 B3:.5 C#4:.5 | F#4:4', 0, 0, 100) ; s.ezgi('trb', 'D3:1 D3:1 G3:1 | D3:4', 0, 0, 98, 1, (7,)); s.tut('kem', 'D', 1, 1, 5, 96); s.tut('insan', 'D', 1, 1, 4, 88)
    s.nota('tim', nt('D2'), 0, 1, 100); s.nota('tim', nt('A2'), s.t(0, 1), 1, 96); s.nota('tim', nt('D2'), s.t(1), 2, 112); s.davul(s.t(1), 1); s.per(49, s.t(1), 104, 'zil'); s.ost('arp', [0, 1, 2, 3, 4, 5, 6, 7], 'D', 1, 4, 74, .125, 6, son=1); s.nota('can', nt('D5'), s.t(1), 3, 84)
    return s.cal('win', kanal(), 2.4, -16, .5)
if __name__ == '__main__':
    a = sys.argv[1:] or ['menu', 'ocak', 'day', 'night', 'desert', 'cave', 'win', 'dev', 'firtina', 'ay', 'kaiju']
    with Pool(min(3, len(a))) as h: [print(r.get(), flush=True) for r in [h.apply_async(globals()[x]) for x in a]]
