// Şafak Roketi: günde bir kez, gün doğarken kalkar. Bütün evreler ortak saatten türetilir; herkes aynı kalkışı izler.
import * as THREE from 'three'; import type { Game } from './game'; import type { Player } from './player'; import type { Site } from '../world/gen'; import { Rig } from '../voxel/sculpt'; import { creature } from '../voxel/paket'; import { V } from './mobs'; import { DAY } from './sky'; import { clamp, smooth } from '../core/noise'; import { U } from '../render/uniforms';
const R = Math.random, { sin, cos, max, min, PI, hypot } = Math;
/** kalkış anı (günün saniyesi), yeni roketin silodan çıkışı */
export const KALKIS = DAY * .97, SILO = 330; const N = 44, IZ = 48;
export class Roket {
  s: Site; rig: Rig; alev: THREE.Mesh[] = []; iz: THREE.Mesh; izP: Float32Array; x: number; z: number; y0: number; u = 0; onu = 1e9; p = V(); vis = false; dt0 = 0; ates = 0; private nz: number[][];
  constructor(public g: Game) {
    this.s = g.w.gen.sites.find(s => s.type === 'rampa')!; this.x = this.s.x + .5; this.z = this.s.z + .5; this.y0 = this.s.y + 1; this.rig = new Rig(creature('roket')); this.rig.grp.visible = false; g.e.scene.add(this.rig.grp);
    this.nz = [[0, 0, 1.9, 30], ...[0, 1, 2, 3].map(i => [cos(i * PI / 2) * 5.1, sin(i * PI / 2) * 5.1, 1.15, 21])]; for (const _ of this.nz) { const m = g.fx.get('egzoz', g.fx.cyl); (m.material as any).uniforms.uC.value.set(1.5, .42, .08); m.visible = false; this.alev.push(m); }
    const G = new THREE.BufferGeometry(); this.izP = new Float32Array(N * 6); const uv = new Float32Array(N * 4), I: number[] = []; for (let i = 0; i < N; i++) { uv.set([0, i / (N - 1), 1, i / (N - 1)], i * 4); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } } G.setAttribute('position', new THREE.BufferAttribute(this.izP, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setIndex(I); this.iz = g.fx.get('iz', G, false); (this.iz.material as any).uniforms.uC.value.set(.95, .93, .9); this.iz.visible = false;
  }
  dispose() { this.rig.dispose(); for (const m of this.alev) m.removeFromParent(); this.iz.removeFromParent(); this.iz.geometry.dispose(); }
  /** kalkışa göre saniye: eksi değer geri sayım, artı değer uçuş; yeni güne taşar */
  an(sec: number) { const p = ((sec % DAY) + DAY) % DAY; return p >= DAY / 2 ? p - KALKIS : p + DAY - KALKIS; }
  yol(u: number, o = V()) { const t = max(0, u), k = max(0, t - 9); return o.set(this.x + k * k * .22, this.y0 + .5 * t * t + .018 * t * t * t, this.z + k * k * .1); }
  /** görüş sınırının ötesindeki nokta, aynı büyüklükte görünecek biçimde yakına çekilir */
  private yak(p: THREE.Vector3): number { const e = this.g.eye, d = p.distanceTo(e), L = 620; if (d <= L) return 1; p.sub(e).multiplyScalar(L / d).add(e); return L / d; }
  update(dt: number) {
    const g = this.g, menu = g.info.id === 'menu', u = this.u = this.an(menu ? 700 : g.sec), e = g.eye, r = this.rig, ds = hypot(e.x - this.x, e.z - this.z), silo = u - (DAY - KALKIS) - SILO, yok = u > IZ && silo < 0, yer = u < 0 || silo >= 0; this.dt0 = dt;
    // konum
    const p = this.yol(yer ? 0 : u, this.p); if (silo >= 0 && silo < 26) p.y -= (1 - smooth(0, 26, silo)) * 66; const ats = u > -4 && u < IZ ? smooth(-4, -.5, u) : 0; this.ates = ats; if (u > -3 && u < 3) { p.x += (R() - .5) * .07; p.z += (R() - .5) * .07; }
    const q = p.clone(), k = this.yak(q), gorun = !yok && (yer ? ds < 520 : true) && g.inView(V(q.x, q.y, q.z), 64 * k, 12); this.vis = gorun; r.grp.visible = gorun; const eg = u > 9 && !yer ? min(.62, (u - 9) * .024) : 0;
    if (gorun) { r.x = q.x; r.y = q.y; r.z = q.z; r.scale = k; r.pitch = 0; r.roll = -eg; r.yaw = 0; r.lod(ds > 90); const ay = max(0, u - 17); for (let i = 0; i < 4; i++) { const a = i * PI / 2, w = yer ? 0 : ay; r.o('r' + i, cos(a) * w * 2.2, -w * w * 2.4, sin(a) * w * 2.2); r.r('r' + i, sin(a) * w * .35, 0, -cos(a) * w * .35); r.s('r' + i, w > 9 ? .001 : 1); } const l = g.w.light(this.x, this.y0 + 20, this.z); r.light(max(.6, l[0]), max(l[1], .1 + g.sky.night * .22)); r.update(); }
    // alev
    for (let i = 0; i < this.alev.length; i++) { const m = this.alev[i], [x, z, w, b] = this.nz[i], on = ats > .02 && gorun && !(i && u > 17); m.visible = on; if (!on) continue; const ti = .88 + R() * .24, yn = u < 1 ? .5 + ats * .3 : 1, bx = x * cos(eg), by = -x * sin(eg) * -1; m.position.set(q.x + bx * k, q.y + (by + .3) * k, q.z + z * k); m.rotation.set(0, 0, -eg); m.scale.set(w * (1 + ats * .25) * k, -b * ats * ti * yn * k, w * (1 + ats * .25) * k); (m.material as any).uniforms.uA.value = ats * 1.1; }
    // iz bulutu: rampadan rokete uzanan, zamanla genişleyen duman yolu
    const iu = (this.iz.material as any).uniforms, izv = u > .6 && u < 100; this.iz.visible = izv; if (izv) { const T = V(), T2 = V(), D = V(), S = V(), son = min(u, IZ); iu.uA.value = .8 * (1 - smooth(45, 100, u)); iu.uP.value = u < IZ ? 1 : 0; for (let i = 0; i < N; i++) { const a = i / (N - 1), t = son * (1 - a), ya = u - t; this.yol(t, T); this.yol(t + .4, T2); D.copy(T2).sub(T).normalize(); T.x += ya * .5 + sin(t * 1.7) * min(6, ya * .22); T.z += ya * .3 + cos(t * 1.3) * min(6, ya * .22); const w = (2.2 + 5.2 * Math.sqrt(ya)) * (i ? 1 : .6), kk = this.yak(T); S.copy(T).sub(e).cross(D).normalize().multiplyScalar(w * kk); this.izP.set([T.x - S.x, T.y - S.y, T.z - S.z, T.x + S.x, T.y + S.y, T.z + S.z], i * 6); } this.iz.geometry.attributes.position.needsUpdate = true; }
    if (menu) return; const uzk = clamp(1.15 - ds / 420), F = g.fx;
    // yakındaki duman, ışık, sarsıntı
    if (ats > 0 && u < 16) { const gc = clamp(1 - max(0, u) / 16), py = max(this.y0, p.y - 4); F.light(this.x, min(p.y, this.y0 + 60) + 1, this.z, 70, '#ffb060', .12, 2.6 * ats * gc); if (ds < 330) for (let i = 0; i < Math.ceil(dt * 130 * ats * gc); i++) { const a = R() * 6.28, h = 7 + R() * 17, o = 5 + R() * 5, c = .74 + R() * .22, yk = R() < .4; F.p(this.x + cos(a) * o, this.y0 + .6 + R() * 2, this.z + sin(a) * o, cos(a) * h, 1.4 + R() * 3.4, sin(a) * h, yk ? [1, .62, .3] : [c, c * .97, c * .94], .9 + R() * 1.7, 2.6 + R() * 2.4, yk ? .7 : 0, -.5); } if (u > 1 && ds < 330) for (let i = 0; i < 2; i++) F.p(p.x + (R() - .5) * 5, py, p.z + (R() - .5) * 5, (R() - .5) * 6, -9 - R() * 8, (R() - .5) * 6, [.86, .84, .82], 1 + R(), 2.4 + R(), 0, 0); if (uzk > 0) F.shake = max(F.shake, (u < 3 ? .85 : .85 * gc) * uzk * ats); }
    else if (u < -.5 && ds < 170 && R() < dt * (u > -30 ? 16 : 3)) { const a = R() * 6.28, h = u > -30 ? 14 : 34 * R() + 8; F.p(this.x + cos(a) * 3.6, this.y0 + h, this.z + sin(a) * 3.6, cos(a) * 2, -1.4, sin(a) * 2, [.95, .97, 1], .3 + R() * .5, 1.6 + R(), 0, .2); }
    if (u > 16.6 && u < 17.4 && gorun) F.light(q.x, q.y, q.z, 60, '#ffd9a0', .2, 2); const d = p.distanceTo(e); g.au.dongu('roket', ats * clamp(1.3 - d / 900) * .95, 260 + 3800 * clamp(1 - d / 380));
    this.duyur(u, dt, ds);
    // alevin altında kalan yanar
    const me = g.me; if (me && !me.dead && ats > .5 && u < 5 && g.ready) { const md = hypot(me.p.x - this.x, me.p.z - this.z); if (md < 17 && me.p.y < this.y0 + 20) { me.v.x += (me.p.x - this.x) / (md || 1) * dt * 60; me.v.z += (me.p.z - this.z) / (md || 1) * dt * 60; if (!g.fun && R() < dt * 4) me.hurt(me.d.hp * .12, { why: 'roketin alevi' }); } }
  }
  private duyur(u: number, dt: number, ds: number) {
    const g = this.g, o = this.onu; this.onu = u; if (!g.me || !g.ready || o > 1e8 || u - o > 2 || u < o) return; const gec = (t: number) => o < t && u >= t, L = { x: this.x, y: this.y0 + 8, z: this.z }; void dt;
    if (gec(-45)) { g.ui.banner('Şafak Roketi', `Kalkışa 45 saniye · ${Math.round(ds)} m ötede`, '#ffb060'); g.au.play('quest', .6, .8); } if (gec(-10)) g.au.play('geri', .6, 1, L, 420); if (gec(-4)) { g.au.play('atesle', 1, 1, L, 700); g.ui.banner('Ateşleme!', 'Şafak Roketi havalanıyor', '#ffb060'); } if (gec(17)) g.au.play('patla' as any, .4, .7);
    if (gec(20) && ds < 420) { g.xp(ds < 160 ? 90 : 40); g.ui.toast(ds < 160 ? 'Şafak Roketi’ni yakından izledin' : 'Şafak Roketi gökyüzünü yardı', 'good'); }
  }
  /** gövdeye çarpma ve rampadaki ışık */
  carp(me: Player) { if (this.u > 0 && this.u < DAY - KALKIS + SILO) return; const dx = me.p.x - this.x, dz = me.p.z - this.z, d = hypot(dx, dz), w = me.p.y < this.y0 + 30 ? 6.9 : 3.8; if (me.p.y > this.y0 + 62 || me.p.y < this.y0 - 1 || d > w || d < .01) return; me.p.x = this.x + dx / d * w; me.p.z = this.z + dz / d * w; const v = (me.v.x * dx + me.v.z * dz) / d; if (v < 0) { me.v.x -= dx / d * v; me.v.z -= dz / d * v; } }
  /** şafak göğü: alev gökyüzünü kısa süre aydınlatır */
  gok() { if (this.ates < .05) return; const k = this.ates * clamp(1 - max(0, this.u) / 26) * clamp(1.2 - hypot(this.g.eye.x - this.x, this.g.eye.z - this.z) / 700) * (.85 + R() * .15); const a = U.uAmbS.value, h = U.uHor.value; a.x += .5 * k; a.y += .28 * k; a.z += .1 * k; h.x += .17 * k; h.y += .07 * k; h.z += .015 * k; }
  yazi(tx: (s: string, x: number, y: number, z: number, col: string) => void) { const g = this.g, u = this.u, f = g.fx, D = f.dpr, d = hypot(g.me.p.x - this.x, g.me.p.z - this.z); if (u > -10 && u < 0 && d < 330) tx(String(Math.ceil(-u)), f.ov.width / 2, f.ov.height * .3, 56 + (1 - ((-u) % 1)) * -10, u > -4 ? '#ff9a3c' : '#fff1d8'); if (d > 150 || u > 1 && u < DAY - KALKIS + SILO) return; const q = f.proj2(this.x, this.y0 + 12, this.z); if (!q) return; tx('Şafak Roketi', q[0], q[1], 15, '#ffcf9a'); const k = u > 0 ? DAY - u : -u; tx(`Kalkış ${Math.floor(k / 60)}:${String(Math.floor(k % 60)).padStart(2, '0')}`, q[0], q[1] + 17 * D, 13, '#e4eef0'); }
}
