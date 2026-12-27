// Son Yolcu: her gün öğle treninden Son Durak'ta inen biletsiz yolcu. Peronda yürür, fenerini kaldırır ve içinden Zeval doğar; tren yoluna devam eder.
import * as THREE from 'three'; import type { Game } from './game'; import { Rig } from '../voxel/sculpt'; import { creature } from '../voxel/paket'; import { V, biped, angD } from './mobs'; import { OGLE, Durak } from '../world/hat'; import { DAY } from './sky'; import { SEA } from '../data/blocks'; import { clamp, lerp, smooth } from '../core/noise';
const R = Math.random, { sin, cos, max, min, floor, hypot, atan2 } = Math, ALT = '#ffc04a', AK = '#ffe9b8';
/** varıştan sonraki anlar: iniş, peron sonu, merdiven başı, yükseliş, doğuş */ const IN = 2, YUR = 3.4, UC = 11.6, DUR = 13.6, YUK = 16.4, DOG = 20.6;
/** yol noktaları: [an, hat boyunca, hattan dışa] */ const YOL = [[IN, 5.9, 1.1], [YUR, 5.9, 4.1], [UC, 24.6, 4.1], [DUR, 25, 8.3]], DIS = 31;
export class Yolcu {
  d: Durak; rig: Rig | null = null; p = V(); yaw = 0; ph = 0; t = -1e9; once = 1e9; yk = 0; fT = 0; /** doğuş noktası */ dog = V();
  constructor(public g: Game) { const h = g.w.gen.hat; this.d = h.duraklar[h.duraklar.length - 1]; const q = this.yer(25, DIS); this.dog.set(q[0], max(SEA, g.w.gen.top(floor(q[0]), floor(q[1])) + 1), q[1]); }
  /** peron ekseninde konum: f hat boyunca, d hattan dışa */
  private yer(f: number, d: number): [number, number] { const D = this.d, s = sin(D.yaw), c = cos(D.yaw); return [D.x + s * f - c * d, D.z + c * f + s * d]; }
  /** gün içindeki an: varışta 0 */
  an() { const g = this.g, s = (((g.tren.saat() - OGLE) % DAY) + DAY) % DAY; return s > DAY / 2 ? s - DAY : s; }
  /** haritada görünsün mü */
  get yolda() { return this.t > -75 && this.t < DOG && !this.g.boss; }
  dispose() { this.rig?.dispose(); this.rig = null; }
  update(dt: number) {
    const g = this.g, me = g.me; if (g.info.id === 'menu' || !me || !g.ready) return; const o = this.once, t = this.t = this.an(); this.once = t; const gec = (a: number) => o < a && t >= a && t - o < 3, uz = hypot(me.p.x - this.d.px, me.p.z - this.d.pz), var_ = !!g.boss && !g.boss.dead;
    if (var_) { if (this.rig) this.rig.grp.visible = false; return; }
    if (gec(-60)) { g.ui.banner('Son Yolcu', `Öğle treninde biletsiz biri var · Son Durak ${Math.round(uz)} m`, ALT); g.ui.toast('Öğle treni Son Durak’a 60 saniye sonra varıyor', 'info'); g.au.play('quest', .6, .7); }
    if (gec(DOG)) this.dogus(); if (t < IN - .3 || t >= DOG || uz > 190) { if (this.rig) this.rig.grp.visible = false; return; }
    const r = this.rig || (this.rig = (() => { const q = new Rig(creature('yolcu')); g.e.scene.add(q.grp); return q; })()), D = this.d; let f = 25, d = 8.3, y = D.y + 2.03, hz = 0, yw = this.yaw;
    for (let i = 1; i < YOL.length; i++) if (t < YOL[i][0]) { const a = YOL[i - 1], b = YOL[i], k = clamp((t - a[0]) / (b[0] - a[0])); f = lerp(a[1], b[1], k); d = lerp(a[2], b[2], k); hz = hypot(b[1] - a[1], b[2] - a[2]) / (b[0] - a[0]); const p = this.yer(a[1], a[2]), q = this.yer(b[1], b[2]); yw = atan2(q[0] - p[0], q[1] - p[1]); break; }
    const yuk = smooth(YUK, DOG - .2, t); if (t >= DUR) { const p = this.yer(25, 0), q = this.yer(25, 9); yw = atan2(q[0] - p[0], q[1] - p[1]); d = lerp(8.3, DIS, yuk); y = lerp(y, this.dog.y + 1.2, yuk) + sin(yuk * Math.PI) * 5; }
    if (t < YUR) y -= smooth(YUR, IN, t) * .1; const [x, z] = this.yer(f, d); this.p.set(x, y, z); this.yaw += angD(yw, this.yaw) * min(1, dt * 7); this.ph += dt * hz * 2.5;
    r.x = x; r.y = y; r.z = z; r.yaw = this.yaw; r.scale = 1 + yuk * .35 + (yuk > .6 ? sin(t * 40) * .04 : 0); r.zero(); const yr = hz > 0 ? 1 : 0, fn = smooth(DUR + .4, DUR + 1.8, t), T = g.time; biped(r, this.ph, .34 * yr, .8);
    r.r('torso', .04 - yuk * .28 + sin(T * 1.6) * .015, sin(this.ph) * .05 * yr, 0); r.r('head', .16 * yr - fn * .12 + sin(T * .9) * .03 - yuk * .3, t > DUR ? sin(T * .7) * .12 : 0, 0); r.r('armR', -.55 - fn * 1.9, 0, -.16 - yuk * .3); r.r('foreR', -.5 + fn * .3, 0, 0); r.r('armL', sin(this.ph) * .14 * yr - yuk * .5, 0, .14 + yuk * .9); r.r('foreL', -.12, 0, 0); if (yuk > 0) { r.r('legR', .2 * yuk, 0, -.05); r.r('legL', .34 * yuk, 0, .05); }
    r.lod(uz > 40); const l = g.w.light(x, y + 1.5, z); r.light(l[0] * (1 - yuk * .5), max(l[1], .35 + fn * .3)); r.grp.visible = g.inView(this.p, 6, 4); r.update();
    if (t > DUR) g.sky.tut = max(g.sky.tut, min(.62, (t - DUR) * .1));
    // fener ışığı ve toplanan kıvılcımlar
    const e = r.bone('handR', V(), [0, -.35, 0]); if ((this.fT -= dt) < 0) { this.fT = .08; g.fx.light(e.x, e.y, e.z, 9 + yuk * 26, ALT, .16, .35 + fn * .5 + yuk); if (yuk > 0) for (let i = 0; i < 3 + yuk * 9; i++) { const a = R() * 6.28, q = 5 + R() * 9, X = x + cos(a) * q, Z = z + sin(a) * q, Y = y + R() * 7 - 2, L = .8; g.fx.p(X, Y, Z, (x - X) / L, (y + 1.6 - Y) / L, (z - Z) / L, R() < .5 ? [1, .72, .28] : [.12, .09, .1], .12 + R() * .2, L, 1.6, 0); } }
    if (uz < 90) { if (gec(IN + 1.6)) g.say('“Biletim yok. Zaten dönmeyeceğim.”', AK); if (gec(9)) g.say('“Son durak… Hepiniz için.”', AK); if (gec(DUR + .8)) g.say('“Güneş çok uzun süre parladı.”', AK); if (gec(YUK)) { g.say('“Artık benim.”', ALT); g.au.play('dev_dolum', .8, .8, this.p, 200); } }
    if (gec(YUK + 1.2)) g.shake(this.p, .35, 80);
  }
  /** ortak saat dolunca: önder oyuncu devi dünyaya getirir */
  private dogus() {
    const g = this.g, D = this.dog, me = g.me; if (this.rig) this.rig.grp.visible = false; const yakin = [me.p, ...[...g.others.values()].map(o => o.p)].filter(p => hypot(p.x - D.x, p.z - D.z) < 260), lv = max(me.c.lv, ...[...g.others.values()].map(o => (o as any).lv || 1));
    if (me.p.distanceTo(D) < 260) { g.e.fx.flash = .7; g.fx.ring(D.x, D.y + 1, D.z, 26, 1.2, ALT); g.fx.pillar(D.x, D.y, D.z, 2.4, 50, 1.6, ALT); g.au.play('goktas_vur', .8, .8, D, 300); g.shake(D, 1, 120); }
    if (yakin.length && g.leader()) g.summon('zeval', D.x, D.y, D.z, clamp(lv + 1, 5, 24));
  }
  isim(tx: (s: string, x: number, y: number, z: number, col: string) => void) { const g = this.g, t = this.t, F = g.fx, me = g.me; if (!this.yolda || !me) return; if (this.rig?.grp.visible && t > IN) { const q = F.proj2(this.p.x, this.p.y + 2.5, this.p.z); if (q) tx('Son Yolcu', q[0], q[1], 14, ALT); return; } const D = this.d; if (t < 0 && hypot(me.p.x - D.px, me.p.z - D.pz) < 130) { const q = F.proj2(D.px, D.y + 6.4, D.pz); if (q) tx(`Son Yolcu ${floor(-t / 60)}:${String(floor(-t % 60)).padStart(2, '0')}`, q[0], q[1], 14, ALT); } }
}
void THREE;
