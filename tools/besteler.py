"""DraBornSurvival müzikleri: keşif (0.5.0); ana tema, Ana Üs, boss savaşları ve afet (0.7.0). Özgün besteler; nota olarak burada yazılıdır, sesleri tools/orkestra.py çalar.
Kullanım: VSCO=<açılmış örnek klasörü> python3 tools/besteler.py [menu ocak day night desert cave win dev firtina ay kaiju kral agac anka afet]"""
import re, sys
from multiprocessing import Pool
from orkestra import Eser, akor, kok, nt
YAY = lambda s, c, o, v, ok=4: (s.tut('kemp', c, o, 1, ok, v), s.tut('viyp', c, o, 1, ok - 1, v, ses=(1, 2, 3)), s.tut('celp', c, o, 1, ok - 2, v, ses=(0, 2)))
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
KB = {'dav': dict(db=-17.5, sal=.35, hp=36), 'dav2': dict(db=-22, sal=.4, pan=.3), 'trm': dict(db=-28, sal=.4, pan=.1, tiz=-5), 'tim': dict(db=-21, sal=.45, pan=-.1), 'timr': dict(db=-25, sal=.5), 'zil': dict(db=-31, sal=.5, pan=.15, tiz=-5), 'gong': dict(db=-25, sal=.6), 'ors': dict(db=-31, sal=.45, pan=-.35), 'celk': dict(db=-19.5, sal=.3, pan=.25, tiz=2), 'viyk': dict(db=-22, sal=.32, pan=.1, tiz=2), 'kemk': dict(db=-23, sal=.35, pan=-.25), 'konk': dict(db=-19.5, sal=.25, pan=.15, tiz=3), 'kon': dict(db=-23, sal=.3, pan=.15),
    'trbk': dict(db=-21, sal=.4, pan=.25), 'tubk': dict(db=-22, sal=.35, pan=.1), 'kork': dict(db=-23, sal=.5, pan=-.2), 'trpk': dict(db=-24, sal=.45, pan=.15), 'trb': dict(db=-22, sal=.5, pan=.25), 'tub': dict(db=-23.5, sal=.4, pan=.1), 'kor': dict(db=-18.5, sal=.6, pan=-.2), 'trp': dict(db=-20.5, sal=.5, pan=.12), 'kem': dict(db=-19.5, sal=.5, pan=-.25), 'viy': dict(db=-23, sal=.5, pan=.1), 'cel': dict(db=-20.5, sal=.4, pan=.25), 'kemt': dict(db=-26, sal=.5, pan=-.2), 'viyt': dict(db=-27, sal=.5, pan=.15), 'insan': dict(db=-21, sal=.65, gen=1.3), 'insano': dict(db=-23, sal=.7, gen=1.3),
    'can': dict(db=-25, sal=.7, pan=-.2), 'org': dict(db=-25, sal=.6), 'orgp': dict(db=-23, sal=.5), 'arp': dict(db=-26, sal=.6, pan=-.3), 'solo': dict(db=-20, sal=.6, pan=-.1), 'pno': dict(db=-24, sal=.4, pan=-.2, tiz=2), 'cln': dict(db=-31, sal=.7, pan=.3), 'pik': dict(db=-29, sal=.5, pan=-.2), 'flt': dict(db=-26, sal=.5, pan=-.1), 'obo': dict(db=-25, sal=.5, pan=.1), 'kla': dict(db=-27, sal=.5, pan=.2), 'timp': dict(db=-22, sal=.4)}
def kanal(**k): r = {a: dict(b) for a, b in KB.items()}; [r.setdefault(a, {}).update(b) for a, b in k.items()]; return r
# ── 0.7.0: ana tema, Ana Üs, bosslar ve afet baştan yazıldı. Synth testere, çan, zil ve gonk yoktur: yalnız gerçek yaylı, bakır, koro, gitar, org ve davullar. Her parça salonda sönerek biter, sessizlikten başlar.
PER = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
def kay(tx, n):
    """ezgi metnini n yarım ses kaydırır"""
    def q(a):
        if ':' not in a or a[0] == '-': return a
        p, d = a.split(':'); m = nt(p) + n; return f'{PER[m % 12]}{m // 12 - 1}:{d}'
    return ' '.join(q(a) for a in tx.split())
def kaya(ak, n): return [PER[(nt(re.match('[A-G][#b]*', c)[0] + '4') + n) % 12] + re.sub('^[A-G][#b]*', '', c) for c in ak]
def alcak(c, ust=36): r = kok(c, 2); return r - 12 if r > ust else r
def davul(s, b, tx, v=1., f=0, k=3, c='dav', adim=.25): s.rit(tx, b, lambda t, q: s.davul(t, q * v, f, k, c), adim)
def vur(s, b, v=100, p=None):
    """bölüm başı darbesi: dev davul, timpani ve derin alt ses"""
    s.nota('drb', 36, s.t(b), 1, v * .9); s.davul(s.t(b), v / 92, -5, 4)
    if p: s.nota('tim', p + 12 if p < 38 else p, s.t(b), 1.5, v)
def kabar(s, b, p, d=1, v=88):
    """bölüm öncesi timpani yükselişi (b ölçüsünde biter)"""
    n = 6; q = d * s.v / n; [s.nota('timr', p, s.t(b) - (n - i) * q * s.b, q * s.b * 1.12, v * (.42 + .1 * i)) for i in range(n)]
def yatak(s, c, b, v, d=1, ust=1):
    """yaylı yatağı"""
    s.tut('viyp', c, b, d, 3, v, ses=(1, 2, 3)); s.tut('celp', c, b, d, 2, v, ses=(0, 2)); ust and s.tut('kemp', c, b, d, 4, v)
def dip(s, c, b, v, d=1): r = alcak(c, 38); s.nota('kon', r, s.t(b), d * s.v * s.b, v); s.nota('alt', r if r > 28 else r + 12, s.t(b), d * s.v * s.b * .96, v * .9)
def karar(s, b, c, v=108, koro=True):
    """son akor: bütün topluluk vurur ve salonda söner"""
    vur(s, b, v, alcak(c)); d = s.v * .8
    for q, o in (('trb', 2), ('kor', 3), ('viy', 3), ('kem', 4)): [s.nota(q, p, s.t(b), d * s.b, v * .86) for p in akor(c, o)]
    s.nota('kon', alcak(c), s.t(b), d * s.b, v * .9); s.nota('tub', alcak(c), s.t(b), d * s.b, v * .85); koro and [s.nota('insan', p, s.t(b), d * s.b, v * .84) for p in akor(c, 4)]
YK = dict(viyp=dict(db=-28, sal=.6, pan=.15), celp=dict(db=-27, sal=.5, pan=.25), kemp=dict(db=-28, sal=.6, pan=-.2), alt=dict(db=-25, sal=0), drb=dict(db=-19, sal=.3, tiz=-4), git=dict(db=-21, sal=.4, pan=-.15), kav=dict(db=-22, sal=.7), ney=dict(db=-22, sal=.7), mar=dict(db=-23, sal=.45, pan=-.3), fag=dict(db=-22, sal=.4, pan=.2), konz=dict(db=-22, sal=.3, pan=.1), celz=dict(db=-23, sal=.35, pan=.25), viyz=dict(db=-25, sal=.4, pan=.1), kemz=dict(db=-26, sal=.4, pan=-.25), per2=dict(db=-27, sal=.35, pan=-.2), tom=dict(db=-22, sal=.4, pan=.2), celt=dict(db=-25, sal=.45, pan=.2), kont=dict(db=-24, sal=.35), insan2=dict(db=-22, sal=.6, gen=1.3), solo2=dict(db=-22, sal=.6, pan=.2))
def takim(**k): r = kanal(**{a: dict(b) for a, b in YK.items()}); [r.setdefault(a, {}).update(b) for a, b in k.items()]; return r
def menu():
    """Kül ve Taç: sol minör 6/8. Piyanoyla uyanan çello ezgisi, atlı yaylılar, koro ve bakırla doruk; son doruk la minöre yükselir"""
    s = Eser(202, 47, 6); A = ['Gm', 'Eb', 'Bb', 'F', 'Gm', 'Eb', 'Cm', 'D']; B = ['Eb', 'F', 'Gm', 'Bb', 'Eb', 'F', 'Cm', 'D']; K = ['Eb', 'Bb', 'Cm', 'Gm', 'F', 'E']
    mA = 'D4:3 G4:2 A4:1 | Bb4:3 G4:3 | F4:3 Bb4:2 C5:1 | A4:6 | D4:3 G4:2 A4:1 | Bb4:2 C5:1 D5:3 | Eb5:3 D5:2 C5:1 | A4:4 F#4:2'
    mB = 'G5:3 F5:2 Eb5:1 | F5:3 C5:3 | D5:3 Bb4:2 C5:1 | D5:6 | G5:3 Bb5:2 A5:1 | A5:2 G5:1 F5:3 | Eb5:3 G5:2 F5:1 | D5:3 F#5:3'; kB = 'Bb4:6 | A4:6 | Bb4:6 | F4:6 | G4:6 | A4:6 | G4:3 C5:3 | A4:6'
    kA = 'Bb3:6 | G3:6 | D4:6 | C4:6 | Bb3:6 | G3:3 Bb3:3 | C4:6 | D4:6'
    def piy(o, ak, v): [s.ost('pno', [0, 2, 3, 4, 3, 2], c, o + i, 3, v, 1, 3.2, 3) or s.nota('pno', kok(c, 2), s.t(o + i), s.v * s.b, v) for i, c in enumerate(ak)]
    def at(o, ak, g):  # dörtnala yaylılar
        for i, c in enumerate(ak):
            b = o + i; s.ost('celk', [0, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 0], c, b, 2, 66 + g * 9, .5, .9, 6); s.ost('viyk', [0, 1, 2, 1, 0, 1, 2, 1, 3, 2, 1, 0], c, b, 3, 60 + g * 9, .5, .9, 6); dip(s, c, b, 62 + g * 8)
            if g > 1: s.ost('kemk', [3, 2, 4, 3, 5, 4, 3, 2, 4, 3, 2, 1], c, b, 3, 62 + g * 8, .5, .9, 6)
            davul(s, b, [['X...........', 'X.....o.....'], ['X.....x...x.', 'X.....x.x.xx'], ['X..x..X.x.x.', 'X..x..X.xxXx'], ['X.xx.xX.xx.x', 'X.xx.xXxXxXX']][g][i % 2], .74 + g * .08, 0, 3, 'dav', .5)
            if g > 1: davul(s, b, 'o.x.o.o.x.x.', .7 + g * .08, 8, 2, 'dav2', .5); s.nota('tim', alcak(c) + (12 if alcak(c) < 33 else 0), s.t(b), 1, 84 + g * 6)
            if g > 2: [s.nota('trb', p, s.t(b), 5.6 * s.b, 88) for p in akor(c, 2)]
    piy(0, ['Gm', 'Eb', 'Bb', 'F'], 56); [yatak(s, c, i, 44, 1, 0) for i, c in enumerate(['Gm', 'Eb', 'Bb', 'F'])]
    piy(4, A, 62); [yatak(s, c, 4 + i, 50, 1, 0) for i, c in enumerate(A)]; s.ezgi('cel', mA, 4, -1, 88, .99); s.ezgi('insano', kA, 4, 0, 50); kabar(s, 12, nt('D3'))
    vur(s, 12, 92, nt('G2')); at(12, A, 1); piy(12, A, 58); s.ezgi('kor', mA, 12, 0, 92); s.ezgi('viy', mA, 12, 0, 76); s.ezgi('cel', kA, 12, 0, 74); kabar(s, 20, nt('D3'), 1.5, 100)
    vur(s, 20, 108, nt('Eb3')); at(20, B, 2); s.ezgi('kem', mB, 20, 0, 100); s.ezgi('kor', mB, 20, -1, 102); s.ezgi('insan', mB, 20, -1, 94); s.ezgi('trp', kB, 20, 0, 84); s.ezgi('viy', kB, 20, 0, 82)
    piy(28, K, 58); [yatak(s, c, 28 + i, 52 + i * 3) for i, c in enumerate(K)]; s.ezgi('solo', 'Bb4:3 G4:3 | F4:3 Bb4:2 D5:1 | Eb5:3 D5:2 C5:1 | D5:6 | C5:3 F5:3 | E5:6', 28, 0, 90, .99); s.ezgi('insano', 'G4:6 | F4:6 | G4:6 | G4:6 | A4:6 | G#4:6', 28, 0, 58); s.ezgi('cel', 'Eb3:6 | D3:6 | C3:6 | Bb2:6 | A2:6 | G#2:6', 28, 0, 70); kabar(s, 34, nt('E3'), 2, 108)
    B2 = kaya(B, 2); m2 = kay(mB, 2); k2 = kay(kB, 2); vur(s, 34, 118, nt('F2')); at(34, B2, 3); s.ezgi('kem', m2, 34, 0, 108, 1, (-12,)); s.ezgi('trp', m2, 34, -1, 104); s.ezgi('kor', m2, 34, -1, 108); s.ezgi('insan', m2, 34, 0, 96, 1, (-12,)); s.ezgi('viy', k2, 34, 0, 92); s.ezgi('kork', k2, 34, 0, 80)
    piy(42, ['F', 'G', 'Am', 'F', 'Am'], 56); [yatak(s, c, 42 + i, 54 - i * 4) for i, c in enumerate(['F', 'G', 'Am', 'F'])]; s.ezgi('cel', 'A3:3 G3:2 F3:1 | G3:3 D3:3 | E3:3 C3:2 D3:1 | E3:6', 42, 0, 82, .99); s.ezgi('insano', 'C4:6 | B3:6 | C4:6 | C4:6 | A3:6', 42, 0, 52); yatak(s, 'Am', 46, 40); s.nota('kon', nt('A1'), s.t(46), 5 * s.b, 62); s.nota('cel', nt('A2'), s.t(46), 5 * s.b, 66)
    return s.cal('menu', takim(pno=dict(db=-21.5, sal=.45, pan=-.1, tiz=0), celk=dict(db=-23), viyk=dict(db=-25), kemk=dict(db=-26), dav=dict(db=-18.5), cel=dict(db=-19), insano=dict(db=-25), solo=dict(db=-20)), 2.8, -16.5, .5, bit=4.2)
def ocak():
    """Ocak Başı: fa majör 3/4. Parmakla çalınan klasik gitar, solo keman, kaval ve sıcak yaylılar"""
    s = Eser(106, 54, 3); A = ['F', 'C', 'Dm', 'Bb', 'F', 'Am', 'Bb', 'C']; A2 = A[:6] + ['Bb', 'F']; B = ['Dm', 'Bb', 'F', 'C', 'Gm', 'Dm', 'Bb', 'C']
    mA = 'A4:1.5 C5:.5 F5:1 | E5:2 C5:1 | D5:1.5 C5:.5 A4:1 | Bb4:3 | A4:1.5 Bb4:.5 C5:1 | E5:1 C5:2 | D5:1 C5:1 Bb4:1 | G4:3'; mA2 = mA[:mA.index('| D5:1 C5:1 Bb4:1')] + '| D5:1 C5:.5 Bb4:.5 G4:1 | F4:3'
    mB = 'F5:1.5 E5:.5 D5:1 | F5:2 D5:1 | C5:1.5 D5:.5 C5:1 | G4:3 | Bb4:1 D5:1 G5:1 | F5:1.5 E5:.5 D5:1 | D5:1 F5:1 D5:1 | E5:3'; kA = 'C4:3 | G4:3 | F4:3 | D4:3 | C4:3 | E4:3 | F4:3 | E4:3'; kB = 'A4:3 | D4:3 | F4:3 | E4:3 | D4:3 | A4:3 | F4:3 | G4:3'
    def gitar(o, ak, v=78):
        for i, c in enumerate(ak):
            a = akor(c, 3)[:3]; a = [q - 12 if a[0] > 57 else q for q in a]; r = kok(c, 2); r = r if r > 39 else r + 12; s.nota('git', r, s.t(o + i), 3 * s.b, v + 6)
            for j, q in enumerate([a[0] + 7 if False else a[2], a[0] + 12, a[1] + 12, a[0] + 12, a[2]] if i % 2 == 0 else [a[1], a[2], a[0] + 12, a[2], a[1]]): s.nota('git', q, s.t(o + i, .5 + j * .5), 2 * s.b, v - 8 + (4 if j == 1 else 0))
    def ritm(o, n, g):
        for i in range(n): davul(s, o + i, 'X.....o...o.' if i % 2 else 'X.......o...', .5 + g * .1, 6, 2); s.rit('....x...x.o.', o + i, lambda t, v: s.per(64, t, (50 + g * 8) * v, 'per2'))
    def sicak(o, ak, v, u=1): [yatak(s, c, o + i, v, 1, u) or s.nota('konz', kok(c, 2) - (12 if kok(c, 2) > 44 else 0), s.t(o + i), 1.2, v + 18) for i, c in enumerate(ak)]
    gitar(0, ['F', 'C', 'Bb', 'C'], 74); gitar(4, A, 76); s.ezgi('kav', mA, 4, 0, 80, .98); s.ezgi('celp', 'F3:3 | E3:3 | D3:3 | D3:3 | C3:3 | C3:3 | Bb2:3 | C3:3', 4, 0, 52)
    gitar(12, A2, 74); sicak(12, A2, 46, 0); s.ezgi('solo', mA2, 12, 0, 86, .99); s.ezgi('kla', kA, 12, 0, 58); ritm(12, 8, 0)
    gitar(20, B, 72); sicak(20, B, 50); s.ezgi('cel', mB, 20, -1, 88, .99); s.ezgi('flt', kB, 20, 1, 56, .98); ritm(20, 8, 1)
    gitar(28, A2, 76); sicak(28, A2, 56); s.ezgi('kem', mA2, 28, 0, 84); s.ezgi('kav', mA2, 28, 0, 70, .98); s.ezgi('kor', kA, 28, 0, 66); ritm(28, 8, 2)
    gitar(36, B, 74); sicak(36, B, 58); s.ezgi('kem', mB, 36, 0, 90); s.ezgi('viy', mB, 36, -1, 76); s.ezgi('kor', kB, 36, 0, 72); s.ezgi('insano', kB, 36, 0, 54); ritm(36, 8, 2)
    gitar(44, A2, 72); sicak(44, A2, 44, 0); s.ezgi('solo', mA2, 44, 0, 80, .99); s.ezgi('kla', kA, 44, 0, 54)
    gitar(52, ['Bb'], 64); yatak(s, 'Bb', 52, 40); yatak(s, 'F', 53, 38); [s.nota('git', nt(p), s.t(53, i * .12), 4 * s.b, 74 - i * 2) for i, p in enumerate(('F2', 'C3', 'F3', 'A3', 'C4', 'F4'))]
    return s.cal('ocak', takim(git=dict(db=-19.5), solo=dict(db=-21), kav=dict(db=-22.5), cel=dict(db=-21.5), kem=dict(db=-22.5), dav=dict(db=-26, sal=.4), per2=dict(db=-33), kor=dict(db=-25), viyp=dict(db=-29), celp=dict(db=-28), kemp=dict(db=-29), flt=dict(db=-27), kla=dict(db=-26)), 2.2, -18, .5, bit=4)
def dev():
    """Demir Adım: fa diyez minör 7/8 (2+2+3). Zincir gibi ilerleyen alçak yaylı ve bakır, üstünde uzun korno ezgisi"""
    s = Eser(328, 65, 7); A = ['F#m', 'F#m', 'D', 'E', 'F#m', 'F#m', 'Bm', 'C#']; B = ['D', 'E', 'F#m', 'A', 'D', 'E', 'C#', 'C#']
    mA = 'F#4:4 A4:3 | B4:4 A4:2 G#4:1 | A4:4 F#4:3 | G#4:7 | F#4:4 A4:3 | C#5:4 B4:2 A4:1 | D5:4 B4:3 | C#5:4 E#5:3'; mB = 'F#5:4 E5:2 D5:1 | E5:4 B4:3 | C#5:4 A4:2 B4:1 | C#5:7 | A5:4 F#5:3 | G#5:4 E5:3 | E#5:4 C#5:3 | G#5:7'; kB = 'A4:7 | G#4:7 | A4:7 | E4:7 | F#4:7 | B4:7 | G#4:7 | E#4:7'
    def yuru(o, ak, g, ince=1):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 40); rf = 'X.x.X.x.X.xx..' if i % 2 == 0 else 'X.x.X.xxX.x.x.'
            s.rit(rf, b, lambda t, v: [s.nota(q, r + k, t, .24, (84 + g * 8) * v) for q, k in (('konk', 0), ('celk', 12), ('tubk', 0))] + ([s.nota('trbk', r + 12, t, .2, (78 + g * 9) * v), s.nota('kork', r + 19, t, .2, (70 + g * 9) * v)] if g > 0 else []), .5)
            davul(s, b, ['X.....X.......', 'X...X...X.x...', 'X.x.X...X.xx.x', 'X.xxX.x.X.xxXx'][g], .74 + g * .08, 0, 3, 'dav', .5); s.nota('alt', r if r > 28 else r + 12, s.t(b), 3.6 * s.b, 78); s.nota('alt', r if r > 28 else r + 12, s.t(b, 4), 2.6 * s.b, 74)
            if g and ince: s.ost('viyk', [0, 1, 2, 1, 3, 2, 1], c, b, 3, 70 + g * 7, 1, .7, 7); g > 1 and s.ost('kemk', [3, 4, 5, 4, 6, 5, 4], c, b, 3, 70 + g * 7, 1, .7, 7)
            if g > 1: davul(s, b, 'o.x.o.x.o.xoxo' if i % 4 < 3 else 'o.x.x.x.xxXXXX', .84, 9, 2, 'dav2', .5); s.nota('tim', nt('F#2') if c in ('F#m', 'D', 'Bm') else nt('C#3'), s.t(b), 1, 92)
            if g > 2: [s.nota('trb', p, s.t(b), 6.6 * s.b, 86) for p in akor(c, 2 if kok(c, 2) > 44 else 3)]
    yuru(0, ['F#m'] * 4, 0); kabar(s, 4, nt('F#2')); vur(s, 4, 100, 30); yuru(4, A, 1, 0); s.ezgi('trb', mA, 4, -1, 92); s.ezgi('cel', mA, 4, -1, 84)
    vur(s, 12, 106, 30); yuru(12, A, 2); s.ezgi('kor', mA, 12, 0, 102); s.ezgi('viy', mA, 12, 0, 88); s.ezgi('trp', mA, 12, 0, 82); kabar(s, 20, nt('C#3'), 2, 100)
    vur(s, 20, 114, 38); yuru(20, B, 3); s.ezgi('kem', mB, 20, 0, 104); s.ezgi('kor', mB, 20, -1, 108); s.ezgi('insan', mB, 20, -1, 98); s.ezgi('trp', kB, 20, 0, 88)
    for i, c in enumerate(['F#m', 'D', 'A', 'E', 'Bm', 'D', 'C#', 'C#']): yatak(s, c, 28 + i, 54 + i * 3); dip(s, c, 28 + i, 62 + i * 3); davul(s, 28 + i, 'X.......o.x...' if i < 6 else 'X.x.X.x.XxXxXX', .6 + i * .04, 0, 3, 'dav', .5)
    s.ezgi('solo', 'C#5:4 A4:3 | F#4:4 A4:3 | C#5:4 E5:2 D5:1 | B4:7 | D5:4 F#5:3 | A5:4 F#5:2 E5:1 | E#5:7 | G#5:7', 28, 0, 92); s.ezgi('insano', 'A4:7 | A4:7 | E4:7 | G#4:7 | F#4:7 | F#4:7 | G#4:7 | G#4:7', 28, 0, 62); kabar(s, 36, nt('C#3'), 2, 108)
    vur(s, 36, 112, 30); yuru(36, A, 3); s.ezgi('kor', mA, 36, 0, 108); s.ezgi('trp', mA, 36, 0, 100); s.ezgi('insan', mA, 36, 0, 96, 1, (-12,)); s.ezgi('kem', mA, 36, 1, 98); kabar(s, 44, nt('C#3'), 2, 108)
    vur(s, 44, 120, 38); yuru(44, B, 3); s.ezgi('kem', mB, 44, 0, 110, 1, (-12,)); s.ezgi('trp', mB, 44, -1, 106); s.ezgi('kor', mB, 44, -1, 112); s.ezgi('insan', mB, 44, 0, 100, 1, (-12,)); s.ezgi('viy', kB, 44, 0, 92)
    vur(s, 52, 108, 30); yuru(52, A, 1); s.ezgi('trb', mA, 52, -1, 98); s.ezgi('cel', mA, 52, 0, 90); yuru(60, ['D', 'E', 'C#', 'C#'], 3); s.ezgi('kor kem', 'F#4:4 A4:3 | B4:4 G#4:3 | G#4:4 E#4:3 | G#4:4 B4:3', 60, 0, 106); kabar(s, 64, nt('C#3'), 2, 108); karar(s, 64, 'F#m', 116)
    return s.cal('boss_dev', takim(tubk=dict(db=-23.5), konk=dict(db=-21), celk=dict(db=-20.5), trbk=dict(db=-23), kork=dict(db=-25), viyk=dict(db=-25), kemk=dict(db=-26), dav=dict(db=-17.5)), 2.1, -15.5, .42, bit=3.4)
def firtina():
    """Göğün Dişleri: la minör, 172. Durmadan dönen kemanlar üstünde yarım tempoda dev koro; frigyen gök gürültüsü"""
    s = Eser(172, 59); A = ['Am', 'Am', 'Bb', 'Bb', 'F', 'F', 'E', 'E']; B = ['Dm', 'Am', 'E', 'Am', 'Dm', 'F', 'Bb', 'E']
    mA = 'A4:3 C5:1 | E5:4 | F5:2 E5:1 D5:1 | D5:2 Bb4:2 | C5:3 A4:1 | F4:2 A4:2 | B4:3 C5:1 | B4:2 G#4:2'; mB = 'D5:2 F5:2 | E5:3 C5:1 | B4:2 E5:2 | C5:4 | D5:2 A5:2 | A5:2 G5:1 F5:1 | F5:2 D5:2 | E5:2 G#5:2'; kB = 'F4:4 | E4:4 | G#4:4 | E4:4 | A4:4 | C5:4 | Bb4:4 | B4:4'
    def don(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; s.ost('kemk', [3, 4, 5, 4, 3, 2, 1, 2] if i % 2 == 0 else [5, 4, 3, 2, 3, 4, 5, 6], c, b, 3, 68 + g * 8, .5, .85, 4); s.ost('viyk', [2, 1, 0, 1, 2, 3, 2, 1], c, b, 3, 62 + g * 8, .5, .85, 4); dip(s, c, b, 66 + g * 7)
            if g > 0: s.ost('celk', [0, 0, 2, 0, 0, 2, 0, 2], c, b, 2, 70 + g * 8, .5, .85, 3)
            davul(s, b, [['X...............', '........o.......'], ['X.......x.......', 'X.....x.x...x...'], ['X.....x.x.......', 'X...x...x.x.x.x.'], ['X..x..x.X.......', 'X..x..x.X.x.XxXX']][g][i % 2], .78 + g * .08)
            if g > 1: davul(s, b, '....o.o.....o.xo', .8, 9, 2, 'dav2'); i % 2 == 0 and s.nota('tim', nt('A2') if c in ('Am', 'F', 'Dm') else nt('E3') if c == 'E' else nt('Bb2'), s.t(b), 1.4, 98)
            if g > 2: [s.nota('trb', p, s.t(b), 3.7 * s.b, 88) for p in akor(c, 2 if kok(c, 2) > 44 else 3)]; s.nota('tub', alcak(c, 40), s.t(b), 3.6 * s.b, 90)
    don(0, ['Am', 'Am', 'Bb', 'E'], 0); kabar(s, 4, nt('A2')); vur(s, 4, 104, 33); don(4, A, 1); s.ezgi('kor', mA, 4, -1, 96); s.ezgi('cel', mA, 4, -1, 90); kabar(s, 12, nt('E3'), 2, 100)
    vur(s, 12, 112, 33); don(12, A, 2); s.ezgi('insan', mA, 12, 0, 98, 1, (-12,)); s.ezgi('kor', mA, 12, 0, 100); s.ezgi('viy', mA, 12, 0, 88); kabar(s, 20, nt('E3'), 2, 106)
    vur(s, 20, 118, 38); don(20, B, 3); s.ezgi('kem', mB, 20, 0, 106); s.ezgi('trp', mB, 20, 0, 98); s.ezgi('insan', mB, 20, 0, 98, 1, (-12,)); s.ezgi('kor', mB, 20, -1, 108); s.ezgi('viy', kB, 20, 0, 88)
    for i, c in enumerate(['F', 'F', 'Am', 'Am', 'Bb', 'Bb', 'E', 'E']): s.tut('kemt', c, 28 + i, 1, 4, 52 + i * 4); s.tut('viyt', c, 28 + i, 1, 3, 54 + i * 4); dip(s, c, 28 + i, 64 + i * 3); davul(s, 28 + i, 'X.......x...o...' if i < 6 else 'X...x...x.x.XxXX', .62 + i * .05)
    s.ezgi('cel', 'A3:3 C4:1 | F4:4 | E4:3 D4:1 | C4:4 | D4:3 F4:1 | Bb4:4 | B4:4 | G#4:4', 28, 0, 96); s.ezgi('insano', 'F4:4 | F4:4 | E4:4 | E4:4 | F4:4 | F4:4 | E4:4 | D4:4', 28, 0, 60); kabar(s, 36, nt('E3'), 3, 112)
    vur(s, 36, 120, 33); don(36, A, 3); s.ezgi('insan', mA, 36, 0, 104, 1, (-12,)); s.ezgi('trp', mA, 36, 0, 102); s.ezgi('kor', mA, 36, 0, 108); s.ezgi('kem', mA, 36, 1, 100); kabar(s, 44, nt('E3'), 2, 110)
    vur(s, 44, 122, 38); don(44, B, 3); s.ezgi('kem', mB, 44, 0, 110, 1, (12,)); s.ezgi('trp', mB, 44, 0, 106); s.ezgi('insan', mB, 44, 0, 104, 1, (-12,)); s.ezgi('kor', mB, 44, -1, 112, 1, (12,)); s.ezgi('viy', kB, 44, 0, 94)
    don(52, ['F', 'F', 'Bb', 'Bb', 'E', 'E'], 2); s.ezgi('kor trp', 'C5:3 A4:1 | F4:4 | D5:3 Bb4:1 | F4:4 | E4:2 G#4:2 | B4:2 E5:2', 52, 0, 104); kabar(s, 58, nt('E3'), 2, 112); karar(s, 58, 'Am', 120)
    return s.cal('boss_storm', takim(kemk=dict(db=-22), viyk=dict(db=-24), celk=dict(db=-22), insan=dict(db=-18.5), kor=dict(db=-19.5), dav=dict(db=-17)), 2.6, -15.5, .46, bit=3.6)
def ay():
    """Kara Vals: fa minör 3/4, 150. Gotik org, dönen yaylılar ve ayı çağıran koro"""
    s = Eser(150, 69, 3); A = ['Fm', 'Fm', 'Bbm', 'C', 'Db', 'Gb', 'C', 'C']; B = ['Bbm', 'Fm', 'C', 'Fm', 'Db', 'Ab', 'Gb', 'C']
    mA = 'C5:2 Db5:1 | C5:1 Ab4:2 | Bb4:2 Db5:1 | C5:1 G4:2 | F4:1 Ab4:1 Db5:1 | Bb4:1 Gb4:1 Db5:1 | C5:3 | E5:2 G5:1'; mB = 'F5:2 Db5:1 | C5:2 Ab4:1 | E5:1 F5:1 G5:1 | Ab5:3 | F5:2 Ab5:1 | Eb5:2 C5:1 | Db5:1 Bb4:1 Gb5:1 | E5:3'; kB = 'Db5:3 | Ab4:3 | G4:3 | C5:3 | Ab4:3 | C5:3 | Bb4:3 | G4:3'
    def vals(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 40); a = akor(c, 3); s.nota('konz' if g < 1 else 'konk', r, s.t(b), 1.1 * s.b, 92 + g * 5); s.nota('celz' if g < 1 else 'celk', r + 12, s.t(b), .9 * s.b, 86 + g * 5); s.nota('alt', r if r > 28 else r + 12, s.t(b), 1.7 * s.b, 78)
            for x in (1, 2): [s.nota('viyz' if g < 1 else 'viyk', p, s.t(b, x), .4, 72 + g * 8) for p in a]; g > 1 and [s.nota('kork', p, s.t(b, x), .3, 74 + g * 6) for p in a[1:]]
            if g > 0: s.ost('kemk', [3, 4, 5, 6, 5, 4] if i % 2 == 0 else [6, 5, 4, 3, 4, 5], c, b, 3, 64 + g * 8, .5, .85, 6)
            davul(s, b, ['X...........', 'X.......x...', 'X...x...x.x.', 'X.x.x.x.X.xx'][g] if i % 4 < 3 else ['X.......o...', 'X...x...x...', 'X.x.x.x.xxxx', 'X.xxX.xxXXXX'][g], .74 + g * .09)
            if g > 1: s.nota('tim', nt('F2') if c in ('Fm', 'Db', 'Bbm') else nt('C3'), s.t(b), 1, 90)
            if g > 2: s.nota('orgp', r if r > 35 else r + 12, s.t(b), 2.95 * s.b, 78); [s.nota('org', p, s.t(b), 2.95 * s.b, 66) for p in akor(c, 4)]
    for i, c in enumerate(['Fm', 'Db', 'Gb', 'C']): s.nota('orgp', alcak(c, 40) + 12, s.t(i), 3 * s.b, 78); [s.nota('org', p, s.t(i), 3 * s.b, 62) for p in akor(c, 4)]
    vals(4, A, 0); s.ezgi('solo', mA, 4, 0, 90); s.ezgi('fag', 'Ab3:3 | F3:3 | Bb3:3 | G3:3 | Ab3:3 | Bb3:3 | G3:3 | C4:3', 4, 0, 66); kabar(s, 12, nt('C3'), 2, 98)
    vur(s, 12, 106, 29); vals(12, A, 1); s.ezgi('insan', mA, 12, 0, 92); s.ezgi('cel', mA, 12, -1, 88); s.ezgi('kor', mA, 12, -1, 84); kabar(s, 20, nt('C3'), 2, 104)
    vur(s, 20, 114, 34); vals(20, B, 2); s.ezgi('kem', mB, 20, 0, 104); s.ezgi('kor', mB, 20, -1, 104); s.ezgi('trp', kB, 20, 0, 86); s.ezgi('insan', mB, 20, -1, 94); vals(28, A, 2); s.ezgi('trp', mA, 28, 0, 96); s.ezgi('kor', mA, 28, 0, 102); s.ezgi('viy', mA, 28, 0, 90)
    for i, c in enumerate(['Db', 'Ab', 'Bbm', 'Fm', 'Gb', 'Db', 'C', 'C']): yatak(s, c, 36 + i, 54 + i * 3); dip(s, c, 36 + i, 60 + i * 3); davul(s, 36 + i, 'X...........' if i < 6 else 'X.x.x.x.XxXX', .6 + i * .05)
    s.ezgi('insano', 'F4:2 Ab4:1 | C5:3 | Db5:2 Bb4:1 | Ab4:3 | Bb4:2 Db5:1 | F5:3 | E5:3 | G5:3', 36, 0, 74); s.ezgi('cel', 'Db3:3 | C3:3 | Bb2:3 | F3:3 | Gb3:3 | F3:3 | E3:3 | C3:3', 36, 0, 78); kabar(s, 44, nt('C3'), 3, 112)
    vur(s, 44, 122, 34); vals(44, B, 3); s.ezgi('insan', mB, 44, 0, 104, 1, (-12,)); s.ezgi('kem', mB, 44, 0, 108, 1, (12,)); s.ezgi('kor', mB, 44, -1, 112); s.ezgi('trp', mB, 44, 0, 102); vur(s, 52, 114, 34); vals(52, B, 3); s.ezgi('insan', kB, 52, 0, 102); s.ezgi('trp', mB, 52, 0, 106); s.ezgi('kor', mB, 52, -1, 112, 1, (12,)); s.ezgi('kem', mB, 52, 0, 108); s.ezgi('trb', kB, 52, -1, 98)
    vals(60, ['Db', 'Db', 'Gb', 'Gb', 'C', 'C', 'C', 'C'], 2); s.ezgi('kor viy', 'F4:2 Ab4:1 | Db5:3 | Bb4:2 Db5:1 | Gb5:3 | E5:2 C5:1 | G4:3 | Bb4:2 G4:1 | E4:3', 60, 0, 102); kabar(s, 68, nt('C3'), 3, 112); karar(s, 68, 'Fm', 120)
    return s.cal('boss_moon', takim(org=dict(db=-25.5, tiz=-3), orgp=dict(db=-23), insan=dict(db=-18.5), kemk=dict(db=-25), viyk=dict(db=-24), dav=dict(db=-17.5), konk=dict(db=-21), celk=dict(db=-22), solo=dict(db=-19)), 2.9, -15.5, .5, bit=3.6)
def kaiju():
    """Derin Çağrı: sol frigyen, 76. Yer sarsan adımlar, beşli bakır çağrıları, ağır ağır yükselen dağ"""
    s = Eser(76, 27); A = ['Gm', 'Ab', 'Gm', 'Fm', 'Eb', 'Ab', 'D', 'D']; B = ['Cm', 'Ab', 'Eb', 'Bb', 'Cm', 'Ab', 'Ebm', 'D']
    mA = 'G3:2 Ab3:1 G3:1 | C4:3 Ab3:1 | Bb3:1.5 Ab3:.5 G3:2 | F3:2 Ab3:2 | G3:2 Bb3:1 Eb4:1 | C4:2 Eb4:2 | D4:3 Eb4:1 | D4:2 F#4:2'; mB = 'Eb5:2 D5:1 C5:1 | C5:1.5 Eb5:.5 Ab5:2 | G5:2 F5:1 Eb5:1 | F5:4 | Eb5:2 G5:2 | Ab5:2 G5:1 F5:1 | Gb5:2 Eb5:2 | D5:2 F#5:2'; kB = 'G4:4 | Ab4:4 | Bb4:4 | D5:4 | G4:4 | C5:4 | Bb4:4 | A4:4'
    def ag(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 34); s.nota('drb', 36, s.t(b), 1, 80 + g * 6); s.davul(s.t(b), 1.02 + g * .03, -7, 4, 'dev'); s.davul(s.t(b, 2), .82 + g * .05, -6, 4, 'dev'); dip(s, c, b, 72 + g * 7)
            s.rit(['X...x...X...x.x.', 'X.x.x.x.X.x.x.xx', 'X.xxx.xxX.xxx.xx', 'XxxxXxxxXxxxXxxx'][g], b, lambda t, v: [s.nota(q, r + k, t, .2, (74 + g * 8) * v) for q, k in (('konk', 0 if r > 27 else 12), ('celk', 12), ('celk', 19))])
            if g > 0: davul(s, b, ['', '......x.....x.x.', '..x...x.x.x..xxx', '..x.x.xxx.x.xXXX'][g], .82, 4, 3, 'dav2')
            if g > 1: s.ost('viyk', [0, 1, 2, 3, 2, 1, 0, 1], c, b, 3, 74 + g * 6, .25, .9, 4); s.ost('kemk', [3, 2, 4, 3, 5, 4, 3, 2], c, b, 3, 70 + g * 6, .25, .9, 4)
            if g > 2: [s.nota('trb', p, s.t(b), 3.8 * s.b, 92) for p in akor(c, 2 if kok(c, 2) > 41 else 3)]
    def cagri(b, v): [s.ezgi(q, 'G2:3 -:1', b, o, v, 1, (7,)) for q, o in (('trb', 0), ('kor', 1))]; s.nota('tub', nt('G1'), s.t(b), 3 * s.b, v)
    cagri(0, 96); vur(s, 0, 108, 31); s.tut('celt', 'Gm', 0, 2, 2, 58); s.tut('kont', 'G5', 0, 2, 1, 62); cagri(1, 78); s.davul(s.t(1), .9, -7, 4, 'dev'); s.davul(s.t(1, 2), .9, -7, 4, 'dev'); kabar(s, 2, nt('D3'), 1, 96)
    vur(s, 2, 112, 31); ag(2, A, 1); s.ezgi('trb', mA, 2, 0, 106); s.ezgi('kor', mA, 2, 0, 104); s.ezgi('insan', mA, 2, 0, 78); kabar(s, 10, nt('D3'), 2, 108)
    vur(s, 10, 120, 36); ag(10, B, 2); s.ezgi('kem', mB, 10, 0, 106); s.ezgi('kor', mB, 10, -1, 110); s.ezgi('trp', mB, 10, -1, 98); s.ezgi('insan', kB, 10, 0, 98, 1, (-12,)); kabar(s, 18, nt('D3'), 1, 108)
    vur(s, 18, 122, 36); ag(18, B, 3); s.ezgi('kem', mB, 18, 0, 110, 1, (12,)); s.ezgi('kor', mB, 18, -1, 114, 1, (12,)); s.ezgi('trp', mB, 18, 0, 106); s.ezgi('insan', mB, 18, 0, 104, 1, (-12,)); s.ezgi('viy', kB, 18, 0, 96); kabar(s, 26, nt('D3'), 2, 114); karar(s, 26, 'Gm', 122)
    k = takim(trb=dict(db=-19.5), tub=dict(db=-22), konk=dict(db=-21), celk=dict(db=-20.5), viyk=dict(db=-25), kemk=dict(db=-26)); k['dev'] = dict(db=-16, sal=.45, hp=38); return s.cal('boss_kaiju', k, 3, -15.5, .5, bit=4)
def kral():
    """Ruhsuz Kral: do minör, 126. Erkek korosunun kesik ilahisi, org ve kılıç gibi vuran yaylılar"""
    s = Eser(126, 45); A = ['Cm', 'G', 'Ab', 'Ab', 'Fm', 'Fm', 'G', 'G']; B = ['Cm', 'Bb', 'Ab', 'G', 'Fm', 'Cm', 'Fm', 'G']
    mA = 'C5:.5 C5:.5 C5:1 Eb5:.5 D5:.5 C5:1 | C5:.5 C5:.5 D5:1 B4:1 G4:1 | Ab4:.5 Ab4:.5 Ab4:1 C5:.5 Bb4:.5 Ab4:1 | Ab4:1 C5:1 Eb5:2 | F5:.5 F5:.5 F5:1 Ab5:.5 G5:.5 F5:1 | F5:1 Eb5:1 D5:1 C5:1 | D5:1 G5:1 F5:.5 Eb5:.5 D5:1 | B4:4'
    mB = 'Eb5:3 D5:1 | D5:2 F5:2 | C5:2 Eb5:1 Ab5:1 | G5:4 | Ab5:2 G5:1 F5:1 | G5:2 Eb5:2 | F5:1 Eb5:1 D5:1 C5:1 | B4:2 D5:2'; kB = 'G4:4 | F4:4 | Eb4:4 | B4:4 | C5:4 | C5:4 | Ab4:4 | G4:4'
    def dua(o, tx, v, ok=-1): s.ezgi('insan', tx, o, ok, v, .72); s.ezgi('kork', tx, o, ok, v * .86, .6); s.ezgi('trbk', tx, o, ok, v * .84, .6)
    def kilic(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 38); a = akor(c, 3); dip(s, c, b, 64 + g * 8)
            s.rit(['X.......X.......', 'X.x.xxx.X.x.xxx.', 'X.xxX.xxX.xxX.xx', 'XxxxXxxxXxxxXxxx'][g], b, lambda t, v: [s.nota('konk', r if r > 27 else r + 12, t, .2, (78 + g * 8) * v), s.nota('celk', r + 12, t, .2, (76 + g * 8) * v), s.nota('viyk', a[2], t, .2, (70 + g * 8) * v)])
            if g > 1: s.ost('kemk', [3, 3, 5, 3, 4, 3, 5, 4, 3, 3, 5, 3, 6, 5, 4, 3], c, b, 3, 70 + g * 7, .25, .9, 4)
            davul(s, b, [['X...............'] * 2, ['X.......X.......', 'X.......X...x.x.'], ['X.....x.X...x...', 'X.....x.X.x.x.xx'], ['X..x..x.X..x..x.', 'X..x..x.X.xxXxXX']][g][i % 2], .78 + g * .08)
            if g > 1: davul(s, b, '....x.......x...' if i % 4 < 3 else '....x...x.x.XXXX', .92, 7, 3, 'dav2'); s.nota('tim', nt('C3') if c in ('Cm', 'Ab', 'Fm') else nt('G2'), s.t(b), 1, 96)
            if g > 2: s.nota('orgp', r if r > 35 else r + 12, s.t(b), 3.9 * s.b, 80); [s.nota('org', p, s.t(b), 3.9 * s.b, 66) for p in akor(c, 4)]; [s.nota('trb', p, s.t(b), 3.7 * s.b, 86) for p in akor(c, 2 if kok(c, 2) > 41 else 3)]
    s.nota('orgp', nt('C2'), 0, 7.8 * s.b, 82); [s.nota('org', nt(p), 0, 7.8 * s.b, 60) for p in ('C4', 'Eb4', 'G4')]; vur(s, 0, 104, 36); s.ezgi('cel', 'C3:1.5 D3:.5 Eb3:2 | D3:2 B2:2', 0, 0, 84); kabar(s, 2, nt('G2'), 1, 96)
    kilic(2, A, 1); dua(2, mA, 100); kabar(s, 10, nt('G2'), 1, 100); vur(s, 10, 112, 36); kilic(10, A, 2); dua(10, mA, 108); s.ezgi('kem', mA, 10, 0, 90, .9); s.ezgi('trpk', mA, 10, 0, 92); kabar(s, 18, nt('G2'), 2, 108)
    vur(s, 18, 118, 36); kilic(18, B, 3); s.ezgi('kem', mB, 18, 0, 106); s.ezgi('kor', mB, 18, -1, 110); s.ezgi('insan2', mB, 18, 0, 98); s.ezgi('viy', kB, 18, 0, 90)
    for i, c in enumerate(['Ab', 'Eb', 'Fm', 'Cm', 'Ab', 'Fm', 'G', 'G']): yatak(s, c, 26 + i, 52 + i * 4); dip(s, c, 26 + i, 60 + i * 3); davul(s, 26 + i, 'X...............' if i < 4 else 'X.......X.......' if i < 6 else 'X...X...X.X.XXXX', .66 + i * .05)
    s.ezgi('solo', 'C5:3 Eb5:1 | G5:2 Bb4:2 | Ab4:2 C5:1 F5:1 | Eb5:4 | C5:2 Ab5:2 | F5:2 C5:2 | D5:4 | G5:4', 26, 0, 92); s.ezgi('insano', 'Ab3:4 | G3:4 | Ab3:4 | G3:4 | Eb4:4 | F4:4 | D4:4 | B3:4', 26, 0, 70); kabar(s, 34, nt('G2'), 2, 112)
    vur(s, 34, 122, 36); kilic(34, B, 3); s.ezgi('kem', mB, 34, 0, 110, 1, (12,)); s.ezgi('trp', mB, 34, 0, 106); s.ezgi('kor', mB, 34, -1, 114, 1, (12,)); s.ezgi('insan2', mB, 34, 0, 106, 1, (-12,)); s.ezgi('viy', kB, 34, 0, 94)
    kilic(42, ['Ab', 'G'], 2); dua(42, 'Ab4:.5 Ab4:.5 Ab4:1 C5:.5 Bb4:.5 Ab4:1 | G4:1 B4:1 D5:1 G5:1', 110); kabar(s, 44, nt('G2'), 1, 112); karar(s, 44, 'Cm', 122)
    return s.cal('boss_kral', takim(insan=dict(db=-18), insan2=dict(db=-19.5), org=dict(db=-26, tiz=-3), orgp=dict(db=-23.5), konk=dict(db=-21), celk=dict(db=-21), viyk=dict(db=-24), kemk=dict(db=-25.5), kork=dict(db=-23.5), trbk=dict(db=-22.5), dav=dict(db=-17.5)), 3, -15.5, .5, bit=3.8)
def agac():
    """Kadim Kök: re dor 12/8. Tahta marimba, fagot ve alçak davullarla orman ayini; ağır korno ezgisi"""
    s = Eser(306, 35, 12); A = ['Dm', 'C', 'Dm', 'G', 'Bb', 'C', 'Am', 'Am']; B = ['F', 'C', 'Gm', 'Dm', 'Bb', 'F', 'Gm', 'A']
    mA = 'D4:6 F4:3 G4:3 | E4:6 C4:6 | D4:3 F4:3 A4:6 | B4:6 G4:6 | Bb4:6 A4:3 F4:3 | G4:6 E4:6 | A4:9 G4:3 | E4:12'; mB = 'C5:6 A4:3 F4:3 | G4:6 C5:6 | D5:6 Bb4:3 G4:3 | A4:12 | D5:6 F5:6 | C5:6 A4:6 | Bb4:6 D5:6 | C#5:6 E5:6'; kB = 'A4:12 | E4:12 | G4:12 | F4:12 | F4:12 | A4:12 | G4:12 | A4:12'
    def ayin(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 40); s.ost('mar', [0, 2, 3, 2, 4, 3, 0, 2, 3, 5, 4, 2], c, b, 3, 78 + g * 5, 1, 1.2, 3); s.ost('fagk', [0, None, 0, 2, None, 0, 0, None, 0, 1, None, 2], c, b, 2, 80 + g * 4, 1, .7, 3); dip(s, c, b, 64 + g * 8)
            davul(s, b, ['X.....x.....', 'X..x.xx.x.x.', 'X.xx.xX.xx.x', 'X.xxxxX.xXxX'][g], .76 + g * .08, -2, 4, 'dav', 1); davul(s, b, ['..o..o..o..o', '..xo.x..xo.x', 'o.xo.xo.xoxx', 'oxxoxxoxxXXX'][g], .74 + g * .06, 10, 2, 'dav2', 1)
            s.rit('x.oo.xx.oo.x', b, lambda t, v: s.per(76 if i % 2 else 77, t, 54 * v, 'per2'), 1)
            if g > 0: s.ost('celk', [0, 0, 1, 0, 0, 2, 0, 0, 1, 3, 2, 1], c, b, 2, 68 + g * 8, 1, .7, 3)
            if g > 1: s.ost('viyk', [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3], c, b, 3, 66 + g * 8, 1, .7, 3); s.nota('tim', nt('D3') if c in ('Dm', 'Bb', 'F', 'Gm') else nt('A2'), s.t(b), 1.4, 92)
            if g > 2: [s.nota('trb', p, s.t(b), 11.4 * s.b, 86) for p in akor(c, 2 if kok(c, 2) > 41 else 3)]
    ayin(0, ['Dm', 'Dm'], 0); s.ezgi('kav', 'A4:3 D5:6 C5:3 | A4:12', 0, 0, 80); ayin(2, A, 0); s.ezgi('fag', mA, 2, -1, 92); s.ezgi('cel', mA, 2, -1, 80); s.ezgi('insano', 'D4:12 | C4:12 | D4:12 | D4:12 | D4:12 | C4:12 | C4:12 | A3:12', 2, 0, 58); kabar(s, 10, nt('A2'), 1, 100)
    vur(s, 10, 110, 38); ayin(10, A, 2); s.ezgi('kor', mA, 10, 0, 106, 1, (-12,)); s.ezgi('insan', mA, 10, 0, 92); s.ezgi('viy', mA, 10, 0, 84); kabar(s, 18, nt('A2'), 1, 106)
    vur(s, 18, 116, 41); ayin(18, B, 3); s.ezgi('kem', mB, 18, 0, 106); s.ezgi('kor', mB, 18, 0, 110); s.ezgi('trp', kB, 18, 0, 84); s.ezgi('insan', mB, 18, 0, 98, 1, (-12,))
    for i, c in enumerate(['Bb', 'C', 'Am', 'A']): yatak(s, c, 26 + i, 56 + i * 6); dip(s, c, 26 + i, 62 + i * 5); davul(s, 26 + i, 'X.....x.....' if i < 3 else 'X.x.x.xxXXXX', .66 + i * .08, -2, 4, 'dav', 1)
    s.ezgi('kav', 'F5:6 D5:3 F5:3 | G5:6 E5:6 | C5:6 A4:3 C5:3 | C#5:12', 26, 0, 90); s.ezgi('kor', 'D4:12 | E4:12 | E4:12 | E4:6 G4:6', 26, 0, 78); kabar(s, 30, nt('A2'), 1, 112)
    vur(s, 30, 120, 41); ayin(30, B[:3] + ['A'], 3); s.ezgi('kem', 'C5:6 A4:3 F4:3 | G4:6 C5:6 | D5:6 Bb4:3 G4:3 | A4:6 C#5:6', 30, 0, 110, 1, (12,)); s.ezgi('kor trp', 'C5:6 A4:3 F4:3 | G4:6 C5:6 | D5:6 Bb4:3 G4:3 | A4:6 C#5:6', 30, 0, 110); s.ezgi('insan', 'C5:6 A4:3 F4:3 | G4:6 C5:6 | D5:6 Bb4:3 G4:3 | A4:6 C#5:6', 30, 0, 104, 1, (-12,)); kabar(s, 34, nt('A2'), 1, 112); karar(s, 34, 'Dm', 120)
    return s.cal('boss_agac', takim(mar=dict(db=-21.5), fagk=dict(db=-22, sal=.4, pan=.25), fag=dict(db=-20), dav=dict(db=-16.5), dav2=dict(db=-21), per2=dict(db=-31), celk=dict(db=-22.5), viyk=dict(db=-25), kav=dict(db=-20.5)), 2.8, -15.5, .5, bit=4)
def anka():
    """Küllerin Şarkısı: mi hicaz, 138. Düyek davulu, ateşli solo keman ve borazan; doruğu koroyla yükselir"""
    s = Eser(138, 49); A = ['E', 'F', 'E', 'F', 'Am', 'Dm', 'F', 'E']; B = ['Am', 'G', 'F', 'E', 'Am', 'Dm', 'F', 'E']
    mA = 'E5:1.5 F5:.5 G#5:1 F5:.5 E5:.5 | F5:2 A5:1 G#5:.5 F5:.5 | E5:1.5 F5:.5 E5:.5 D5:.5 C5:.5 B4:.5 | C5:2 A4:2 | A4:1 C5:1 E5:1.5 D5:.5 | F5:1 E5:.5 D5:.5 A5:2 | A5:1 G#5:.5 F5:.5 E5:.5 F5:.5 D5:1 | E5:4'
    mB = 'A5:3 E5:1 | G5:2 B5:1 A5:.5 G5:.5 | F5:1.5 G5:.5 A5:2 | G#5:4 | C6:2 B5:1 A5:1 | A5:1 F5:1 D5:2 | F5:1 E5:.5 F5:.5 A5:1 F5:1 | G#5:2 E5:2'; kB = 'C5:4 | B4:4 | A4:4 | B4:4 | E5:4 | D5:4 | C5:4 | B4:4'
    def duyek(o, ak, g):
        for i, c in enumerate(ak):
            b = o + i; r = alcak(c, 40); davul(s, b, 'X.......X.......' if i % 4 < 3 or g < 1 else 'X.......X.x.XxXX', .8 + g * .08, 0, 3); davul(s, b, ['..x...x.....x...', '..x...x.o...x.o.', '..x.o.x.o.o.x.oo', 'o.x.oox.o.xox.xx'][g], .82 + g * .06, 10, 2, 'dav2'); dip(s, c, b, 64 + g * 7)
            s.rit('o.X.o.X.o.o.X.oo', b, lambda t, v: s.per(64 if g < 2 else 63, t, 60 * v, 'per2')); s.ost('celk', [0, None, 0, 2, 0, None, 1, 2], c, b, 2, 78 + g * 7, .5, .8, 4); s.ost('konk', [0, None, None, 0, 0, None, None, None], c, b, 1 if kok(c, 1) > 27 else 2, 80 + g * 6, .5, .8, 4)
            if g > 0: s.ost('git', [0, 2, 3, 2, 4, 3, 2, 3] if i % 2 == 0 else [3, 4, 5, 4, 3, 2, 3, 2], c, b, 3, 80 + g * 4, .5, 1.1, 4)
            if g > 1: s.ost('viyk', [0, 1, 0, 2, 0, 1, 0, 3], c, b, 3, 70 + g * 7, .25, .9, 4); s.nota('tim', nt('E3') if c in ('E', 'Am') else nt('A2') if c in ('F', 'Dm') else nt('G2'), s.t(b), 1, 94)
            if g > 2: s.ost('kemk', [3, 4, 5, 4, 6, 5, 4, 3], c, b, 3, 88, .25, .9, 4); [s.nota('trb', p, s.t(b), 3.7 * s.b, 86) for p in akor(c, 2 if kok(c, 2) > 43 else 3)]
    duyek(0, ['E', 'F', 'E', 'E'], 0); s.ezgi('ney', 'B4:2 C5:1 D5:1 | C5:4 | G#4:2 A4:1 B4:1 | E4:4', 0, 0, 86); duyek(4, A, 1); s.ezgi('solo', mA, 4, 0, 96); s.ezgi('cel', mA, 4, -1, 74); kabar(s, 12, nt('E3'), 1, 100)
    vur(s, 12, 110, 40); duyek(12, A, 2); s.ezgi('trp', mA, 12, 0, 100); s.ezgi('kem', mA, 12, 0, 96); s.ezgi('kor', mA, 12, -1, 98); kabar(s, 20, nt('E3'), 2, 108)
    vur(s, 20, 118, 33); duyek(20, B, 3); s.ezgi('kem', mB, 20, 0, 108); s.ezgi('kor', mB, 20, -1, 110); s.ezgi('insan', mB, 20, -1, 100); s.ezgi('trp', kB, 20, 0, 92)
    for i, c in enumerate(['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E']): yatak(s, c, 28 + i, 52 + i * 4); dip(s, c, 28 + i, 60 + i * 3); davul(s, 28 + i, 'X.....o.........' if i < 4 else 'X.......X.......' if i < 6 else 'X...X...X.X.XXXX', .62 + i * .05); i < 6 and s.ost('git', [0, 2, 3, 4, 5, 4, 3, 2], c, 28 + i, 3, 78, .5, 2.2, 4)
    s.ezgi('ney', 'E5:3 D5:1 | C5:2 A4:2 | A4:2 C5:1 F5:1 | E5:4 | F5:3 E5:1 | D5:2 A5:2 | G#5:4 | B5:4', 28, 0, 92); s.ezgi('insano', 'E4:4 | E4:4 | F4:4 | C4:4 | D4:4 | F4:4 | E4:4 | G#4:4', 28, 0, 66); kabar(s, 36, nt('E3'), 2, 112)
    vur(s, 36, 122, 33); duyek(36, B, 3); s.ezgi('kem', mB, 36, 0, 112, 1, (-12,)); s.ezgi('trp', mB, 36, -1, 108); s.ezgi('kor', mB, 36, -1, 114); s.ezgi('insan', mB, 36, -1, 106, 1, (12,)); s.ezgi('solo2', kay(mB, 0), 36, 0, 96)
    vur(s, 44, 112, 41); duyek(44, ['F', 'E', 'F', 'E'], 3); s.ezgi('kem trp', 'F5:1.5 E5:.5 F5:1 A5:1 | G#5:4 | A5:1 G#5:.5 F5:.5 E5:.5 F5:.5 D5:1 | E5:4', 44, 0, 106); s.ezgi('kor', 'F4:1.5 E4:.5 F4:1 A4:1 | G#4:4 | A4:1 G#4:.5 F4:.5 E4:.5 F4:.5 D4:1 | E4:4', 44, 0, 108); kabar(s, 48, nt('E3'), 1, 112); karar(s, 48, 'Am', 120)
    return s.cal('boss_anka', takim(solo=dict(db=-18.5), git=dict(db=-23.5), per2=dict(db=-28), dav=dict(db=-17), dav2=dict(db=-20.5), celk=dict(db=-21.5), konk=dict(db=-21.5), viyk=dict(db=-26), kemk=dict(db=-26), ney=dict(db=-20)), 2.5, -15.5, .46, bit=3.6)
def afet():
    """Kara Huni: hortum ve büyük fırtınalar. Yarım seslerle tırmanan alçak yaylılar, nabız gibi atan davul, kopan bakırlar"""
    s = Eser(108, 33); A = ['Cm', 'Cm', 'Db', 'Db', 'Cm', 'Gb', 'Db', 'G']; g0 = 'C3:.5 C3:.5 Db3:.5 C3:.5 C3:.5 Eb3:.5 Db3:.5 C3:.5'
    def don(o, n, g, k=0):
        for i in range(n):
            b = o + i; c = A[i % 8]; s.ezgi('celk', kay(g0, k + (0 if i % 4 < 2 else 1)), b, 0, 74 + g * 9, .8); s.ezgi('viyk', kay('G3:.25 Ab3:.25 G3:.25 C4:.25 ' * 4, k + (0 if i % 4 < 2 else 1)), b, 0, 62 + g * 9, .9); g > 0 and s.ezgi('konk', kay(g0, k + (0 if i % 4 < 2 else 1)), b, -1, 74 + g * 8, .8)
            davul(s, b, ['X..x............', 'X..x....X..x....', 'X..x..x.X..x..x.', 'X..x..xxX..x.xXX'][g], .78 + g * .09, -3, 4); s.nota('alt', 36 + k + (0 if i % 4 < 2 else 1), s.t(b), 3.8 * s.b, 80)
            if g > 1: s.ost('kemk', [3, 4, 5, 6, 5, 4, 3, 2], c, b, 3, 70 + g * 7, .25, .9, 4); davul(s, b, '....o.xo....o.xx', .86, 8, 2, 'dav2')
            if g > 1 and i % 2 == 0: [s.nota(q, p, s.t(b), 7 * s.b, 82 + g * 7) for q, o2 in (('trb', 2), ('kor', 3)) for p in akor(c, o2)]
    def tirman(b, n, v):  # hortumun uğultusu gibi yükselen titrek yaylılar
        for i in range(n * 2): p = 55 + i; [s.nota(q, p + h, s.t(b, i * 2), 2.1 * s.b, v + i * 3) for q, h in (('viyt', 0), ('kemt', 12), ('viyt', 6))]
    s.tut('kont', 'C5', 0, 4, 1, 62); s.tut('celt', 'Cm', 0, 4, 2, 54); don(0, 4, 0); s.ezgi('insano', 'G4:4 | Ab4:4 | G4:4 | F#4:4', 0, 0, 60); don(4, 8, 1); s.ezgi('kor', 'C4:3 Db4:1 | C4:4 | Db4:3 Eb4:1 | Ab3:4 | C4:3 Eb4:1 | Gb4:4 | F4:2 Ab4:2 | G4:4', 4, 0, 96); s.ezgi('trb', 'C4:3 Db4:1 | C4:4 | Db4:3 Eb4:1 | Ab3:4 | C4:3 Eb4:1 | Gb4:4 | F4:2 Ab4:2 | G4:4', 4, -1, 92); tirman(8, 4, 52); kabar(s, 12, nt('G2'), 2, 108)
    m = 'Eb5:3 D5:1 | C5:2 G5:2 | F5:3 Eb5:1 | Db5:2 Ab5:2 | G5:3 Eb5:1 | Gb5:2 Bb5:2 | Ab5:2 F5:2 | G5:2 B5:2'; vur(s, 12, 118, 36); don(12, 8, 3); s.ezgi('kem', m, 12, 0, 106); s.ezgi('insan', m, 12, -1, 104, 1, (-12,)); s.ezgi('trp', m, 12, -1, 98)
    vur(s, 20, 104, 36); don(20, 4, 1); tirman(20, 4, 56); s.ezgi('insano', 'C5:4 | Db5:4 | D5:4 | Eb5:4', 20, 0, 80); kabar(s, 24, nt('G2'), 2, 112); vur(s, 24, 122, 36); don(24, 8, 3); s.ezgi('kem', m, 24, 0, 110, 1, (12,)); s.ezgi('kor', m, 24, -1, 112); s.ezgi('insan', m, 24, 0, 106, 1, (-12,)); s.ezgi('trp', m, 24, -1, 104); kabar(s, 32, nt('G2'), 2, 114); karar(s, 32, 'Cm', 122)
    return s.cal('afet', takim(celk=dict(db=-20), viyk=dict(db=-23), konk=dict(db=-21), viyt=dict(db=-25), kemt=dict(db=-26), dav=dict(db=-16.5), insan=dict(db=-18.5)), 2.8, -16, .5, bit=3.6)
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
    """Mağara: si frigyen; derin yaylar, damlayan marimba"""
    s = Eser(60, 22); g = s.rng.__class__(__import__('numpy').random.PCG64(5)); D = [59, 60, 62, 64, 66, 67, 69, 71, 72, 74]
    for i in range(22):
        c = ['Bm', 'Bm', 'C', 'Bm', 'G', 'F#m', 'C', 'Bm'][i % 8]; s.tut('celp', c, i, 1, 2, 50, 1, (0, 2)); s.tut('viyp', c, i, 1, 3, 44); s.nota('kon', nt('B1'), s.t(i), s.v * s.b, 58)
        for k in range(int(g.integers(2, 5))): s.nota('mar', D[int(g.integers(10))] + 12 * int(g.integers(0, 2)), s.t(i, float(g.choice([0, .5, 1, 1.5, 2, 2.75, 3.5]))), 1, 40 + int(g.integers(28)))
        if i % 2 and i > 5: s.nota('arp', akor(c, 4)[i % 3], s.t(i, 2), 3, 50); s.nota('arp', akor(c, 5)[(i + 1) % 3], s.t(i, 2.5), 3, 44)
        if i % 4 == 3: s.tut('insano', c, i, 1, 3, 46)
        if i % 8 == 5: s.davul(s.t(i), .45, -4)
    s.ezgi('solo', 'F#4:3 G4:1 | F#4:2 D4:2 | E4:4 | D4:2 B3:2', 12, 0, 58); s.ezgi('kla', 'B3:3 C4:1 | B3:4 | G3:2 A3:2 | B3:4', 4, 0, 56)
    return s.cal('cave', {'celp': dict(db=-25, sal=.7, pan=.2), 'viyp': dict(db=-29, sal=.7, pan=-.2), 'kon': dict(db=-25, sal=.5), 'mar': dict(db=-25, sal=.9, gen=1.3), 'arp': dict(db=-27, sal=.8, pan=-.3), 'insano': dict(db=-29, sal=.9), 'dav': dict(db=-25, sal=.8), 'solo': dict(db=-25, sal=.8, pan=-.1), 'kla': dict(db=-25, sal=.8, pan=.15)}, 4.2, -20, .7, '128k')
def win():
    """Zafer: kısa borazan"""
    s = Eser(112, 5); s.ezgi('trp', 'D4:.33 D4:.33 D4:.34 A4:1 G4:.5 A4:.5 | D5:4', 0, 0, 104, 1, (12,)); s.ezgi('kor', 'F#3:1 A3:1 B3:.5 C#4:.5 | F#4:4', 0, 0, 100) ; s.ezgi('trb', 'D3:1 D3:1 G3:1 | D3:4', 0, 0, 98, 1, (7,)); s.tut('kem', 'D', 1, 1, 5, 96); s.tut('insan', 'D', 1, 1, 4, 88)
    s.nota('tim', nt('D2'), 0, 1, 100); s.nota('tim', nt('A2'), s.t(0, 1), 1, 96); s.nota('tim', nt('D2'), s.t(1), 2, 112); s.davul(s.t(1), 1); s.per(49, s.t(1), 104, 'zil'); s.ost('arp', [0, 1, 2, 3, 4, 5, 6, 7], 'D', 1, 4, 74, .125, 6, son=1); s.nota('can', nt('D5'), s.t(1), 3, 84)
    return s.cal('win', kanal(), 2.4, -16, .5)
if __name__ == '__main__':
    a = sys.argv[1:] or ['menu', 'ocak', 'day', 'night', 'desert', 'cave', 'win', 'dev', 'firtina', 'ay', 'kaiju', 'kral', 'agac', 'anka', 'afet']
    with Pool(min(3, len(a))) as h: [print(r.get(), flush=True) for r in [h.apply_async(globals()[x]) for x in a]]
