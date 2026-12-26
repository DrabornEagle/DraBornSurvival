"""DraBornSurvival müzikleri (0.5.0): köy, keşif ve boss savaşları. Özgün besteler; nota olarak burada yazılıdır, sesleri tools/orkestra.py çalar.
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
def dev():
    """Devlerin gazabı: mi minör, 144 vuruş; koşan yaylar, bakır çığlıkları, koro"""
    s = Eser(144, 56); A = ['Em', 'C', 'Am', 'B', 'Em', 'G', 'C', 'B']; B = ['C', 'D', 'Em', 'G', 'Am', 'Em', 'F', 'B']
    m1 = 'E4:3 B4:1 | C5:1.5 B4:.5 G4:2 | A4:1.5 B4:.5 C5:1 A4:1 | B4:3 F#4:1 | G4:3 E5:1 | D5:1.5 B4:.5 G4:2 | E4:1 G4:1 C5:1 E5:1 | D#5:4'
    m2 = 'G4:1.5 E4:.5 G4:1 C5:1 | D5:2 A4:2 | B4:1.5 G4:.5 B4:1 E5:1 | D5:2 B4:2 | C5:1.5 A4:.5 C5:1 E5:1 | G5:2 E5:1 B4:1 | A4:1 C5:1 F5:1 E5:1 | D#5:2 F#5:2'
    k2 = 'E4:4 | F#4:4 | G4:4 | G4:4 | E4:4 | G4:4 | F4:4 | F#4:2 D#4:2'
    def zemin(o, ak, g, vk=1):
        for i, c in enumerate(ak):
            b = o + i; r = kok(c, 2); r = r if r < 44 else r - 12; s.ost('celk', [0, 0, 2, 0, 3, 0, 2, 0] if g < 2 else [0, 0, 3, 0, 2, 0, 1, 2], c, b, 2 if kok(c, 2) >= 40 else 3, 86 + g * 6, .5 if g < 1 else .25, .9)
            if g: s.ost('viyk', [0, 2, 1, 2, 3, 2, 1, 2], c, b, 3, 80 + g * 6, .5 if g < 2 else .25, .9)
            if g > 1: s.ost('kemk', [3, 2, 1, 2, 4, 3, 2, 3], c, b, 4, 76 + g * 6, .5, .9)
            s.rit('X.x.x.x.X.x.x.x.' if g else 'X.......X.....x.', b, lambda t, v: s.nota('konk', r, t, .2, 96 * v))
            if vk:
                for x in ([0, 1.5, 3] if i % 2 == 0 else [0, 1.5, 2.5, 3, 3.5]): [s.nota('trbk', p, s.t(b, x), .25, 92 + g * 6) for p in (r + 12, r + 19)]; s.nota('tubk', r, s.t(b, x), .25, 94 + g * 5); (g > 1 and [s.nota('kork', p, s.t(b, x), .25, 90 + g * 5) for p in akor(c, 3)])
            vurmali(s, b, i, g); s.nota('tim', nt('E2') if c not in ('B', 'D', 'G') else nt('B2'), s.t(b), 1.4, 90 + g * 6)
            if g > 1: s.tut('insan', c, b, 1, 4, 74 + g * 7); s.nota('kon', r, s.t(b), s.v * s.b, 84)
    s.per(46, 0, 90, 'gong'); zemin(0, ['Em', 'Em', 'F', 'F', 'Em', 'Em', 'C', 'B'], 0); [s.nota('trb', nt(p), s.t(b), s.b * 7.6, 88) for b, p in ((0, 'E2'), (0, 'B2'), (2, 'F2'), (2, 'C3'), (4, 'E2'), (4, 'B2'))]; s.tut('kemt', 'Em', 4, 2, 4, 66); s.tut('kemt', 'C', 6, 1, 4, 74); s.tut('kemt', 'B', 7, 1, 4, 82); s.per(48, s.t(6, 1), 96, 'zil')
    s.per(49, s.t(8), 96, 'zil'); zemin(8, A, 1); s.ezgi('kor', m1, 8, -1, 100, 1, (12,)); s.per(47, s.t(15, 1.5), 90, 'zil')
    s.per(49, s.t(16), 100, 'zil'); zemin(16, A, 2); s.ezgi('kem', m1, 16, 1, 96); s.ezgi('kem', m1, 16, 0, 84); s.ezgi('trp', m1, 16, 0, 92); s.ezgi('cel', 'E3:4 | E3:4 | A3:4 | F#3:4 | G3:4 | B3:4 | C4:4 | B3:4', 16, 0, 88)
    s.per(49, s.t(24), 104, 'zil'); s.per(46, s.t(24), 80, 'gong'); zemin(24, B, 3); s.ezgi('kor', m2, 24, 0, 104); s.ezgi('trp', m2, 24, 0, 98); s.ezgi('kem', m2, 24, 1, 96); s.ezgi('viy', k2, 24, 0, 88)
    # nefes: solo keman ve koro, davullar geride
    for i, c in enumerate(['Em', 'C', 'G', 'D', 'Am', 'Em', 'F', 'B']):
        b = 32 + i; s.tut('insano', c, b, 1, 4, 62 + i * 3); s.tut('viyt', c, b, 1, 3, 58 + i * 4); s.nota('kon', kok(c, 2) - (12 if kok(c, 2) > 43 else 0), s.t(b), s.v * s.b, 72); s.rit('X.....x.........' if i < 4 else 'X.....x...x.x.xx', b, lambda t, v: s.davul(t, v * (.5 + i * .06), 0)); (i > 3 and s.ost('celk', [0, 0, 2, 0, 3, 0, 2, 0], c, b, 3, 60 + i * 5, .5, .9))
    s.ezgi('solo', 'B4:2 E5:2 | E5:1.5 D5:.5 C5:2 | D5:1.5 C5:.5 B4:1 G4:1 | A4:4 | C5:2 A4:1 C5:1 | B4:2 G4:1 E4:1 | F4:1 A4:1 C5:1 F5:1 | F#5:4', 32, 0, 88); s.per(50, s.t(37, 2), 100, 'zil'); [s.davul(s.t(39, 2 + k * .25), .5 + k * .07, 5) for k in range(8)]
    s.per(49, s.t(40), 112, 'zil'); s.per(46, s.t(40), 100, 'gong'); zemin(40, A, 3); s.ezgi('kor', m1, 40, 0, 108); s.ezgi('trp', m1, 40, 0, 104, 1, (12,)); s.ezgi('kem', m1, 40, 1, 104, 1, (12,)); s.ezgi('insan', m1, 40, 0, 92)
    s.per(49, s.t(48), 104, 'zil'); zemin(48, ['Em', 'F', 'Em', 'F', 'Am', 'C', 'B', 'B'], 2); s.ezgi('trp', 'E5:1.5 D5:.5 B4:2 | C5:1.5 B4:.5 A4:2 | E5:1.5 D5:.5 B4:2 | F5:1.5 E5:.5 C5:2 | A4:1 B4:1 C5:1 E5:1 | G5:2 E5:2 | F#5:2 D#5:2 | B4:4', 48, 0, 96); s.ezgi('kor', 'E4:4 | F4:4 | G4:4 | A4:4 | C4:4 | E4:4 | D#4:4 | F#4:4', 48, 0, 92)
    return s.cal('boss_dev', kanal(), 2.0, -15.5, .42)
def firtina():
    """Fırtına yutan: do minör, 12/8 girdap; dönen kemanlar, org, koro"""
    s = Eser(132, 60, 3); A = ['Cm', 'Cm', 'Ab', 'Ab', 'Fm', 'Fm', 'G', 'G']; B = ['Ab', 'Bb', 'Cm', 'Cm', 'Fm', 'Eb', 'Dd', 'G']
    # her 'ölçü' 3 vuruş; vuruşlar 4'e bölünür: girdap
    m1 = 'C4:2 Eb4:1 | G4:3 | Ab4:2 G4:1 | Eb4:3 | F4:2 Ab4:1 | C5:2 Ab4:1 | G4:2 B4:1 | D5:3'
    m2 = 'C5:2 Ab4:1 | Bb4:2 D5:1 | Eb5:2 D5:1 | C5:3 | Ab4:1 C5:1 F5:1 | Eb5:2 Bb4:1 | Ab4:1 D5:1 F5:1 | G5:3'
    def zemin(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = kok(c, 2); r = r if r < 44 else r - 12; s.ost('kemk' if g else 'viyk', [3, 4, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6] if i % 2 else [6, 5, 4, 3, 4, 5, 4, 3, 2, 3, 4, 5], c, b, 4 if g else 3, 72 + g * 7, .25, 1)
            if g: s.ost('viyk', [0, 2, 1, 2], c, b, 3, 70 + g * 6, .25, 1)
            s.ost('celk', [0, 0, 3, 0, 2, 0], c, b, 3 if kok(c, 2) < 40 else 2, 80 + g * 7, .5, .95); s.nota('kon', r, s.t(b), s.v * s.b, 78 + g * 6)
            s.rit(['X.......x...', 'X.....x.x...', 'X..x..X.x.x.', 'X.xx..X.xxxx'][g] if i % 2 == 0 else ['X...........', 'X...x...x.x.', 'X..x..X..xxx', 'X.xxX.xxXXXX'][g], b, lambda t, v: s.davul(t, v * (.7 + g * .1), 0)); g and s.rit('....x...x.o.', b, lambda t, v: s.davul(t, v * .7, 9, 2, 'dav2')); g > 1 and s.rit('o...X.o.X.oo', b, lambda t, v: s.per(38, t, 84 * v, 'trm'))
            s.nota('tim', nt('C2') if c not in ('G', 'Bb', 'Dd') else nt('G2'), s.t(b), 1.3, 88 + g * 6)
            if g > 1: s.tut('insan', c, b, 1, 4, 76 + g * 6); [s.nota('trbk', p, s.t(b, x), .3, 96 + g * 4) for x in (0, 2) for p in (r + 12, r + 19)]; s.nota('tubk', r, s.t(b), .3, 100)
            if g > 2: s.tut('org', c, b, 1, 4, 80); s.nota('orgp', r + (12 if r < 36 else 0), s.t(b), s.v * s.b, 90)
    s.per(46, 0, 84, 'gong'); s.tut('org', 'Cm', 0, 4, 3, 66); s.tut('insano', 'Cm', 2, 2, 4, 58); zemin(0, ['Cm', 'Cm', 'Cm', 'Cm'], 0); s.per(50, s.t(1, 1), 96, 'zil')
    s.per(49, s.t(4), 90, 'zil'); zemin(4, A, 1); s.ezgi('kor', m1, 4, 0, 96); s.ezgi('cel', m1, 4, -1, 84)
    s.per(49, s.t(12), 96, 'zil'); zemin(12, A, 2); s.ezgi('trp', m1, 12, 0, 92); s.ezgi('kor', m1, 12, 0, 96); s.ezgi('kem', m1, 12, 1, 92); s.per(47, s.t(19, .5), 96, 'zil')
    s.per(49, s.t(20), 108, 'zil'); s.per(46, s.t(20), 90, 'gong'); zemin(20, B, 3); s.ezgi('kem', m2, 20, 0, 98, 1, (12,)); s.ezgi('kor', m2, 20, -1, 100); s.ezgi('trp', m2, 20, 0, 94); s.ezgi('insan', m2, 20, 0, 88)
    for i, c in enumerate(['Cm', 'Ab', 'Eb', 'Bb', 'Fm', 'Cm', 'Dd', 'G']):  # girdabın gözü
        b = 28 + i; s.tut('kemt', c, b, 1, 5, 54 + i * 4); s.tut('insano', c, b, 1, 4, 62 + i * 3); s.ost('arp', [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1], c, b, 3, 66, .25, 3); s.nota('kon', kok(c, 2) - (12 if kok(c, 2) > 43 else 0), s.t(b), s.v * s.b, 72); s.davul(s.t(b), .5 + i * .05, 0); (i > 3 and s.rit('X...x...x.x.', b, lambda t, v: s.davul(t, v * (.3 + i * .06), 0)))
    s.ezgi('solo', 'G4:2 C5:1 | Eb5:2 C5:1 | Bb4:2 G4:1 | F4:3 | Ab4:1 C5:1 F5:1 | Eb5:2 C5:1 | D5:2 F5:1 | G5:3', 28, 0, 86); s.ezgi('can', 'C5:3 | Ab4:3 | Bb4:3 | F4:3 | F4:3 | C5:3 | D5:3 | G4:3', 28, 0, 66); s.per(50, s.t(33), 104, 'zil')
    s.per(49, s.t(36), 112, 'zil'); s.per(46, s.t(36), 100, 'gong'); zemin(36, A, 3); s.ezgi('kor', m1, 36, 0, 106); s.ezgi('trp', m1, 36, 0, 100, 1, (12,)); s.ezgi('kem', m1, 36, 1, 100, 1, (12,)); s.ezgi('insan', m1, 36, 1, 84)
    s.per(49, s.t(44), 108, 'zil'); zemin(44, B, 3); s.ezgi('kem', m2, 44, 1, 100); s.ezgi('trp', m2, 44, 0, 100); s.ezgi('kor', m2, 44, 0, 104)
    zemin(52, ['Cm', 'Db', 'Cm', 'Db', 'Fm', 'Ab', 'G', 'G'], 2); s.ezgi('trb', 'C3:3 | Db3:3 | C3:3 | Db3:2 F3:1 | F3:3 | Ab3:3 | G3:3 | B2:3', 52, 0, 98, 1, (12,)); s.ezgi('kem', 'G5:2 Eb5:1 | F5:3 | G5:2 C5:1 | Ab5:3 | F5:2 C5:1 | Eb5:3 | D5:3 | B4:3', 52, 0, 88)
    return s.cal('boss_storm', kanal(kemk=dict(db=-21), viyk=dict(db=-23), org=dict(db=-26)), 2.8, -15.5, .5)
def ay():
    """Dişli Ay: re minör ağıt marşı; çanlar, fısıldayan koro, sonra kıyamet"""
    s = Eser(108, 48); A = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'F', 'Eb', 'A']; B = ['Bb', 'C', 'Dm', 'Dm', 'Gm', 'Bb', 'Eb', 'A']
    m1 = 'D4:2 A4:1.5 Bb4:.5 | A4:1 F4:1 D4:2 | Bb3:1 D4:1 G4:1 F4:1 | E4:3 C#4:1 | D4:2 A4:1.5 C5:.5 | C5:1 A4:1 F4:2 | G4:1 Bb4:1 Eb5:1 D5:1 | C#5:4'
    m2 = 'D5:3 Bb4:1 | E5:3 C5:1 | F5:2 E5:1 D5:1 | A4:4 | Bb4:1.5 C5:.5 D5:1 G5:1 | F5:2 D5:2 | Eb5:1.5 D5:.5 Bb4:1 G4:1 | A4:2 C#5:2'
    def zemin(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = kok(c, 2); r = r if r < 44 else r - 12; s.nota('kon', r, s.t(b), s.v * s.b, 78 + g * 6); s.ost('celk', [0, 0, 2, 0, 3, 0, 2, 1], c, b, 3 if kok(c, 2) < 41 else 2, 80 + g * 7, .5 if g < 2 else .25, .95)
            if g: s.ost('pno', [0, None, 3, None, 2, None, 4, 3], c, b, 3, 72 + g * 5, .5, 1.2); s.ost('viyk', [0, 2, 3, 2], c, b, 3, 72 + g * 7, .5 if g < 2 else .25, .95)
            if g > 1: s.ost('kemk', [5, 4, 3, 4, 5, 6, 5, 4], c, b, 4, 74 + g * 5, .25, .95); s.tut('insan', c, b, 1, 4, 78 + g * 6); [s.nota('trbk', p, s.t(b, x), .3, 94 + g * 5) for x in (0, 1.5, 2, 3.5) for p in (r + 12, r + 19)]; [s.nota('tubk', r, s.t(b, x), .3, 98) for x in (0, 2)]
            if g > 2: s.tut('org', c, b, 1, 3, 80); s.nota('orgp', r + (12 if r < 36 else 0), s.t(b), s.v * s.b, 92)
            vurmali(s, b, i, g); s.nota('tim', nt('D2') if c not in ('A', 'C', 'F') else nt('A2'), s.t(b), 1.5, 90 + g * 6); s.nota('tim', nt('A2'), s.t(b, 3), 1, 70 + g * 6)
    s.per(46, 0, 96, 'gong'); s.ezgi('can', 'D5:4 | A4:4 | Bb4:4 | A4:4', 0, 0, 84)
    for i, c in enumerate(['Dm', 'Dm', 'Bb', 'A']): s.tut('insano', c, i, 1, 3, 62 + i * 5); s.tut('viyt', c, i, 1, 3, 56 + i * 7); s.nota('kon', kok(c, 1) if kok(c, 1) > 27 else kok(c, 2), s.t(i), s.v * s.b, 72); s.rit('X...........x...', i, lambda t, v: s.davul(t, v * .8, 0))
    s.per(50, s.t(1, 2), 104, 'zil'); s.per(49, s.t(4), 96, 'zil'); zemin(4, A, 1); s.ezgi('cel', m1, 4, -1, 94); s.ezgi('kor', m1, 4, 0, 88); s.ezgi('can', 'D5:4 | -:4 | -:4 | A4:4 | D5:4 | -:4 | -:4 | A4:4', 4, 0, 74)
    s.per(49, s.t(12), 104, 'zil'); zemin(12, A, 2); s.ezgi('kem', m1, 12, 1, 96); s.ezgi('kem', m1, 12, 0, 80); s.ezgi('trp', m1, 12, 0, 92)
    s.per(49, s.t(20), 110, 'zil'); s.per(46, s.t(20), 96, 'gong'); zemin(20, B, 3); s.ezgi('kor', m2, 20, -1, 104, 1, (12,)); s.ezgi('trp', m2, 20, 0, 98); s.ezgi('kem', m2, 20, 1, 96); s.ezgi('insan', m2, 20, 0, 90)
    for i, c in enumerate(['Dm', 'Eb', 'Dm', 'Gm', 'Bb', 'Gm', 'Eb', 'A']):  # ay iner: sessizlik ve nabız
        b = 28 + i; s.tut('kemt', c, b, 1, 5, 52 + i * 5); s.tut('insano', c, b, 1, 4, 60 + i * 4); s.ost('arp', [0, 2, 4, 5, 4, 2, 1, 2], c, b, 3, 62, .5, 3); s.nota('kon', kok(c, 2) - (12 if kok(c, 2) > 41 else 0), s.t(b), s.v * s.b, 74); s.rit('X..o............' if i < 4 else 'X..oX..oX.x.xxxx', b, lambda t, v: s.davul(t, v * (.55 + i * .05), 0))
    s.ezgi('solo', 'A4:2 D5:2 | Eb5:1.5 D5:.5 Bb4:2 | A4:3 F4:1 | G4:4 | D5:2 F5:1 D5:1 | Bb4:2 D5:1 G5:1 | G5:2 Eb5:2 | E5:4', 28, 0, 90); s.ezgi('cln', 'D6:4 | Eb6:4 | D6:4 | Bb5:4 | F6:4 | D6:4 | Eb6:4 | C#6:4', 28, 0, 56); s.per(50, s.t(34), 110, 'zil')
    s.per(49, s.t(36), 114, 'zil'); s.per(46, s.t(36), 104, 'gong'); zemin(36, A, 3); s.ezgi('kor', m1, 36, 0, 106); s.ezgi('trp', m1, 36, 0, 102, 1, (12,)); s.ezgi('kem', m1, 36, 1, 104, 1, (12,)); s.ezgi('insan', m1, 36, 1, 84); s.ezgi('can', 'D5:4 | Bb4:4 | G4:4 | A4:4 | D5:4 | F4:4 | Eb5:4 | A4:4', 36, 0, 92)
    zemin(44, ['Dm', 'Eb', 'Dm', 'A'], 2); s.ezgi('trb', 'D3:4 | Eb3:4 | D3:4 | C#3:4', 44, 0, 100, 1, (12,)); s.ezgi('kem', 'F5:2 D5:2 | G5:2 Eb5:2 | F5:2 A5:2 | E5:4', 44, 0, 92)
    return s.cal('boss_moon', kanal(pno=dict(db=-25)), 3.0, -15.5, .5)
def kaiju():
    """Derinlerden gelen dev: do frigyen, 88 vuruş; her adımda yer sarsılır. Alçak bakırlar, örs, gong, yükselen küçük dokuzlu motifi"""
    s = Eser(88, 40); A = ['Cm', 'Db', 'Cm', 'Bbm', 'Cm', 'Ab', 'Db', 'G']; B = ['Fm', 'Db', 'Ab', 'Eb', 'Fm', 'Gb', 'Db', 'G']
    m1 = 'C3:1 G3:.5 C4:.5 Db4:2 | F3:1 Ab3:.5 Db4:.5 Eb4:1 Db4:1 | C4:1.5 Bb3:.5 G3:2 | F3:1 Gb3:.5 F3:.5 Db3:2 | C3:1 G3:.5 C4:.5 Eb4:2 | Ab3:1 C4:.5 Eb4:.5 Ab4:1 G4:1 | F4:1.5 Eb4:.5 Db4:1 F4:1 | G4:4'
    m2 = 'C5:3 Ab4:1 | F5:2 Eb5:1 Db5:1 | Eb5:3 C5:1 | Bb4:4 | C5:2 F5:1 Ab5:1 | Gb5:2 F5:1 Db5:1 | F5:1.5 Eb5:.5 Db5:1 Ab4:1 | B4:2 D5:2'
    def adim(b, v=1): s.davul(s.t(b), 1.05 * v, -7, 4, 'dev'); s.davul(s.t(b, 2), .95 * v, -5, 4, 'dev'); s.per(68, s.t(b), 104 * v, 'ors'); s.per(67, s.t(b, 2), 92 * v, 'ors')
    def zemin(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = kok(c, 2); r = r if r < 42 else r - 12; adim(b); s.nota('kon', r, s.t(b), s.v * s.b, 84 + g * 5); s.nota('tub', r, s.t(b), 1.7 * s.b, 92 + g * 4); s.nota('tub', r, s.t(b, 2), 1.7 * s.b, 86 + g * 4)
            s.ost('celk', [0, 0, 0, 3, 0, 0, 2, 0], c, b, 2 if r >= 36 else 3, 82 + g * 7, .5 if g < 1 else .25, .95)
            if g: [s.nota('trbk', p, s.t(b, x), .4, 98 + g * 4) for x in (0, 2, 2.75, 3.5) for p in (r + 12, r + 19)]; s.ost('viyk', [0, 1, 2, 3, 2, 1], c, b, 3, 74 + g * 7, .25, .95, 6); s.rit(['....x.....x.x...', '..x.x.x...x.x.xx', '..xxX.xx..xxX.xx'][g - 1], b, lambda t, v: s.davul(t, v * .8, 6, 2, 'dav2'))
            if g > 1: s.tut('insan', c, b, 1, 4, 80 + g * 5); s.ost('kemk', [3, 4, 5, 4, 6, 5, 4, 3], c, b, 4, 74 + g * 6, .25, .95); s.rit('X.ooX.ooX.ooXxxx', b, lambda t, v: s.per(38, t, 84 * v, 'trm'))
            if g > 2: s.tut('org', c, b, 1, 3, 82); s.nota('orgp', r + (12 if r < 36 else 0), s.t(b), s.v * s.b, 94)
            s.nota('tim', nt('C2') if c in ('Cm', 'Fm', 'Ab', 'Eb') else nt('G2') if c == 'G' else nt('Db2'), s.t(b), 1.6, 96)
    s.per(46, 0, 112, 'gong')
    for i in range(4): adim(i, .8 + i * .07); s.nota('kon', nt('C2'), s.t(i), s.v * s.b, 80); s.tut('celt', 'Cm' if i < 2 else 'Db', i, 1, 2, 56 + i * 8, ses=(0, 2)); s.nota('tub', nt('C2') + (i > 1), s.t(i), 3.4 * s.b, 88 + i * 4); s.tut('insano', 'Cm' if i < 2 else 'Db', i, 1, 3, 56 + i * 7)
    s.per(50, s.t(1, 2), 112, 'zil'); s.per(49, s.t(4), 104, 'zil'); zemin(4, A, 1); s.ezgi('trb', m1, 4, 0, 104); s.ezgi('kor', m1, 4, 0, 98); s.ezgi('cel', m1, 4, 0, 88)
    s.per(49, s.t(12), 110, 'zil'); s.per(46, s.t(12), 90, 'gong'); zemin(12, A, 2); s.ezgi('trb', m1, 12, 0, 104); s.ezgi('kor', m1, 12, 1, 104); s.ezgi('trp', m1, 12, 1, 96); s.ezgi('kem', 'G5:2 Ab5:2 | F5:4 | Eb5:2 G5:2 | F5:4 | G5:2 C6:2 | Ab5:4 | F5:2 Ab5:2 | B5:4', 12, 0, 88)
    s.per(49, s.t(20), 114, 'zil'); s.per(46, s.t(20), 104, 'gong'); zemin(20, B, 3); s.ezgi('kem', m2, 20, 0, 100, 1, (12,)); s.ezgi('trp', m2, 20, 0, 102); s.ezgi('kor', m2, 20, -1, 104, 1, (12,)); s.ezgi('insan', m2, 20, 0, 92)
    for i, c in enumerate(['Cm', 'Db', 'Cm', 'G']):  # sırt plakaları dolar
        b = 28 + i; adim(b, .8 + i * .06); s.tut('kemt', c, b, 1, 4 + (i > 1), 60 + i * 13); s.tut('viyt', c, b, 1, 3, 60 + i * 12); s.tut('insano', c, b, 1, 4, 62 + i * 10); s.nota('kon', kok(c, 2) - (12 if c == 'G' else 0), s.t(b), s.v * s.b, 82); s.ost('pno', [0, 3, 2, 3, 1, 3, 2, 3], c, b, 3 + i // 2, 66 + i * 8, .25, 1.2)
    s.per(50, s.t(30), 118, 'zil'); [s.davul(s.t(31, k * .25), .5 + k * .04, 2) for k in range(16)]
    s.per(49, s.t(32), 118, 'zil'); s.per(46, s.t(32), 114, 'gong'); zemin(32, A, 3); s.ezgi('trb', m1, 32, 0, 110); s.ezgi('kor', m1, 32, 1, 108); s.ezgi('trp', m1, 32, 1, 106, 1, (12,)); s.ezgi('kem', m1, 32, 2, 104); s.ezgi('insan', m1, 32, 1, 94)
    k = kanal(ors=dict(db=-27), trb=dict(db=-19.5), tub=dict(db=-21)); k['dev'] = dict(db=-16, sal=.45, hp=38); k['celt'] = dict(db=-25, sal=.5, pan=.2); return s.cal('boss_kaiju', k, 3.0, -15.5, .5)
def menu():
    """Ana tema: re minör; arp ve solo sesle sakin açılış, büyüyen yaylar, iki büyük doruk"""
    s = Eser(94, 44); A = ['Dm', 'F', 'C', 'Gm', 'Bb', 'F', 'Gm', 'A']; B = ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'F', 'A']
    mA = 'D4:3 A4:1 | C5:1.5 A4:.5 F4:2 | E4:1.5 F4:.5 G4:1 E4:1 | D4:3 C4:1 | D4:1.5 F4:.5 Bb4:2 | A4:1.5 G4:.5 F4:2 | G4:1 A4:1 Bb4:1 D5:1 | C#5:3 A4:1'
    mB = 'F4:2 D4:1 F4:1 | E4:1.5 D4:.5 C4:1 E4:1 | D4:1 A3:2 D4:1 | F4:2 E4:1 D4:1 | D4:1.5 F4:.5 Bb4:2 | G4:1.5 A4:.5 G4:1 E4:1 | F4:2 A4:2 | A4:3 C#4:1'
    kB = 'A4:2 Bb4:1 A4:1 | G4:2 E4:1 G4:1 | F4:3 F4:1 | A4:2 G4:1 F4:1 | F4:2 D5:2 | E5:2 D5:1 C5:1 | C5:2 F5:2 | E5:3 E5:1'
    def zemin(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = kok(c, 2); r = r if r < 44 else r - 12; YAY(s, c, b, 54 + g * 8); s.nota('kon', r, s.t(b), s.v * s.b, 62 + g * 10); s.ost('arp', [0, 1, 2, 3, 4, 3, 2, 1], c, b, 4, 62, .5, 2.4)
            if g: s.ost('viyk', [0, 2, 3, 2, 4, 2, 3, 2], c, b, 3, 62 + g * 9, .5, .9); s.ost('celk', [0, 0, 2, 0, 3, 0, 2, 0], c, b, 3 if kok(c, 2) < 41 else 2, 62 + g * 9, .5, .9); s.tut('insan', c, b, 1, 4, 50 + g * 12); s.nota('tim', nt('D2') if c in ('Dm', 'Bb', 'Gm') else nt('A2'), s.t(b), 1.4, 64 + g * 10)
            if g > 1: s.rit(['X.....o.X..o....', 'X.....o.X.o.x.oo'][i % 2], b, lambda t, v: s.davul(t, v * (.5 + g * .13), 0)); s.ost('kemk', [3, 2, 4, 2, 5, 4, 3, 2], c, b, 4, 62 + g * 9, .25, .9); s.tut('trb', c, b, 1, 3, 70 + g * 6, .96); s.nota('tub', r, s.t(b), s.v * s.b * .96, 76 + g * 6)
            if g > 2: s.rit('..o.x.o...o.x.oo', b, lambda t, v: s.davul(t, v * .62, 8, 2, 'dav2')); s.rit('o...x...o...x.oo', b, lambda t, v: s.per(38, t, 80 * v, 'trm'))
    zemin(0, ['Dm', 'Bb', 'F', 'C'], 0); s.ezgi('cln', 'A5:2 D6:2 | Bb5:4 | A5:2 C6:2 | G5:4', 0, 0, 56); s.tut('insano', 'Dm', 2, 1, 4, 48); s.tut('insano', 'C', 3, 1, 4, 54)
    zemin(4, A, 0); s.ezgi('solo', mA, 4, 0, 84); s.ezgi('insano', mA, 4, 0, 52); s.per(50, s.t(10, 2), 84, 'zil')
    s.per(49, s.t(12), 84, 'zil'); zemin(12, A, 1); s.ezgi('kor', mA, 12, 0, 94); s.ezgi('cel', mA, 12, -1, 84); s.ezgi('flt', mA, 12, 1, 60); s.per(50, s.t(18), 104, 'zil')
    s.per(49, s.t(20), 104, 'zil'); s.per(46, s.t(20), 84, 'gong'); zemin(20, B, 2); s.ezgi('kor', mB, 20, 0, 102, 1, (12,)); s.ezgi('kem', kB, 20, 1, 92); s.ezgi('insan', mB, 20, 1, 82); s.per(48, s.t(26, 2), 104, 'zil')
    s.per(49, s.t(28), 112, 'zil'); s.per(46, s.t(28), 100, 'gong'); zemin(28, A, 3); s.ezgi('trp', mA, 28, 0, 98, 1, (12,)); s.ezgi('kor', mA, 28, 0, 104); s.ezgi('kem', mA, 28, 1, 100, 1, (12,)); s.ezgi('insan', mA, 28, 1, 86); s.ezgi('can', 'D5:4 | F4:4 | C5:4 | G4:4 | Bb4:4 | F4:4 | G4:4 | A4:4', 28, 0, 74)
    zemin(36, ['Bb', 'Gm', 'Dm', 'C'], 1); s.per(49, s.t(36), 90, 'zil'); s.ezgi('kor', 'F4:2 D4:1 F4:1 | G4:2 Bb4:1 A4:1 | A4:4 | G4:3 E4:1', 36, 0, 82); zemin(40, ['Bb', 'C', 'Dm', 'Dm'], 0); s.ezgi('obo', 'F4:2 D4:1 F4:1 | E4:1.5 D4:.5 C4:1 E4:1 | D4:4 | A4:4', 40, 0, 72, .98)
    return s.cal('menu', kanal(kemp=dict(db=-28, sal=.6), viyp=dict(db=-30, sal=.6, pan=.15), celp=dict(db=-28, sal=.5, pan=.25), arp=dict(db=-24), solo=dict(db=-21), dav=dict(db=-19), celk=dict(db=-24), viyk=dict(db=-26), kemk=dict(db=-26), cln=dict(db=-31), flt=dict(db=-27), insano=dict(db=-25)), 2.8, -16.5, .5)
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
