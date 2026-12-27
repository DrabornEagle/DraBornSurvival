// Büyük afetler: yeri yaran deprem ve göktaşı yağmuru. Yer, an ve biçim ortak saatten türetilir; çevrimiçi herkes aynı yarığı, aynı taşı görür
import * as THREE from 'three'; import { goktasiMat, kuyrukMat, izMat } from '../render/materials'; import type { Game } from './game'; import { V } from './mobs'; import { clamp, smooth, hash2, Simplex } from '../core/noise'; import { BLOCKS } from '../data/blocks';
const R = Math.random, { sin, cos, hypot, floor, max, min, ceil } = Math;
/** sarsıntı aralığı ve süresi, göktaşı aralığı ve düşüş süresi (sn) */
export const DP = 23, DS = 7, GP = 2.3, GD = 2.2;
/** yer izi: blokların üst yüzeyine tam oturan kareler; engebede asılı kalmaz, yere gömülmez */
class Iz {
  m: THREE.Mesh; t = 0; ot = 0; constructor(public g: Game, public tip: 'yarik' | 'krater') { this.m = new THREE.Mesh(new THREE.BufferGeometry(), izMat(tip)); this.m.frustumCulled = false; this.m.renderOrder = 12; this.m.visible = false; g.e.scene.add(this.m); }
  get u() { return (this.m.material as any).uniforms; }
  /** f: köşedeki desen koordinatı; h: hücre alınır mı */
  kur(x0: number, z0: number, x1: number, z1: number, h: (x: number, z: number) => boolean, f: (x: number, z: number) => [number, number]) {
    const P: number[] = [], Q: number[] = [], I: number[] = [], w = this.g.w, yk = 1.55; for (let x = floor(x0); x <= x1; x++) for (let z = floor(z0); z <= z1; z++) { if (!h(x + .5, z + .5) || this.g.safe(x, z)) continue; const y = w.topAt(x, z); if (y <= 48 || !BLOCKS[w.id(x, y, z)]?.solid) continue; const n = P.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { P.push(x + a, y + 1.025, z + b); Q.push(...f(x + a, z + b)); } I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
      // basamağın yan yüzü: yarık aşağıdaki bloğa kesilmeden iner
      for (const [dx, dz, ax, az, bx, bz] of [[1, 0, 1, 1, 1, 0], [-1, 0, 0, 0, 0, 1], [0, 1, 0, 1, 1, 1], [0, -1, 1, 0, 0, 0]]) { const k = y - w.topAt(x + dx, z + dz); if (k < 1 || k > 5) continue; const m = P.length / 3, ox = dx * .025, oz = dz * .025; for (const [a, b] of [[ax, az], [bx, bz]]) for (const j of [1, 1 - k]) { P.push(x + a + ox, y + j + .02, z + b + oz); const u = f(x + a, z + b); Q.push(u[0] * yk, u[1] * (this.tip === 'krater' ? yk : 1)); } I.push(m, m + 1, m + 2, m + 2, m + 1, m + 3); } }
    const G = this.m.geometry; G.dispose(); const N = this.m.geometry = new THREE.BufferGeometry(); N.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); N.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); N.setIndex(I); this.t = 0; this.m.visible = I.length > 0;
  }
  sil() { this.m.removeFromParent(); this.m.geometry.dispose(); (this.m.material as any).dispose(); }
}
let tasG: THREE.BufferGeometry | null = null; const serit = new THREE.PlaneGeometry(2, 1, 1, 18).translate(0, .5, 0);
/** yontulmuş kaya: gürültüyle kabartılmış, yüzleri düz */
const kaya = () => { if (tasG) return tasG; const g = new THREE.IcosahedronGeometry(1, 3), s = new Simplex(41), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .86 + .2 * s.n2(x * 1.7 + z, y * 1.7 - z) + .1 * s.n2(x * 4 + 9, y * 4 + z * 3); p.setXYZ(i, x * k, y * k * .92, z * k); } g.computeVertexNormals(); return tasG = g; };
interface Dus { t: number; x: number; z: number; y: number; r: number; d: THREE.Vector3; u: boolean; w: boolean; k: number }
class Tas {
  g = new THREE.Group(); tas: THREE.Mesh; alev: THREE.Mesh; duman: THREE.Mesh; d: Dus | null = null; son = 0;
  constructor(sc: THREE.Scene) { this.tas = new THREE.Mesh(kaya(), goktasiMat()); this.alev = new THREE.Mesh(serit, kuyrukMat(true)); this.duman = new THREE.Mesh(serit, kuyrukMat(false)); this.duman.renderOrder = 57; this.alev.renderOrder = 63; for (const m of [this.tas, this.alev, this.duman]) { m.frustumCulled = false; this.g.add(m); } this.g.visible = false; sc.add(this.g); }
  sil() { this.g.removeFromParent(); for (const m of [this.tas, this.alev, this.duman]) (m.material as any).dispose(); }
}
export class Afet {
  iz: Iz[] = []; kr: Iz[] = []; tas: Tas[] = []; bek: Dus[] = []; gn = -1; dn = -1; yol: { x: number; z: number; s: number }[][] = []; vur = new Set<number>(); /** 0..1: sarsıntının şu anki gücü */ sars = 0;
  constructor(public g: Game) { }
  // ── deprem ──
  private yarik(n: number, cx: number, cz: number) { let x = (cx + .2 + .6 * hash2(cx, cz + n, 21)) * 46, z = (cz + .2 + .6 * hash2(cx + n, cz, 22)) * 46, a = hash2(cx * 7 + n, cz * 13, 23) * 6.28, s = 0; const Y = [{ x, z, s }], N = 7 + floor(hash2(n, cx + cz, 24) * 5); for (let i = 0; i < N; i++) { a += (hash2(n * 3 + i, cx * 5 - cz, 25) - .5) * 1.25; const l = 4 + hash2(n + i * 7, cx + cz * 3, 26) * 3.5; x += cos(a) * l; z += sin(a) * l; s += l; Y.push({ x, z, s }); } return Y; }
  private uzak(Y: { x: number; z: number; s: number }[], x: number, z: number): [number, number] { let b = 1e9, sg = 1, S = 0; for (let i = 1; i < Y.length; i++) { const p = Y[i - 1], q = Y[i], dx = q.x - p.x, dz = q.z - p.z, L = dx * dx + dz * dz, t = clamp(((x - p.x) * dx + (z - p.z) * dz) / L), ex = x - p.x - dx * t, ez = z - p.z - dz * t, d = hypot(ex, ez); if (d < b) { b = d; sg = dx * ez - dz * ex < 0 ? -1 : 1; S = p.s + (q.s - p.s) * t; } } return [b * sg, S]; }
  deprem(sec: number, dt: number, k: number) {
    const g = this.g, me = g.me, e = g.eye, n = floor(sec / DP), t = sec - (n + .15) * DP, L = (Y: { s: number }[]) => Y[Y.length - 1].s;
    if (k > .4 && t > 0 && t < 2 && n !== this.dn) { this.dn = n; this.yol = []; this.vur.clear(); if (!g.w.under) { g.au.play('deprem', 1); const X = floor(e.x / 46), Z = floor(e.z / 46); let c = 0; for (let i = -1; i < 2 && c < 6; i++) for (let j = -1; j < 2 && c < 6; j++) { const Y = this.yarik(n, X + i, Z + j), o = Y[Y.length >> 1]; if (hypot(o.x - e.x, o.z - e.z) > 78) continue; let q = this.iz[c]; if (!q) this.iz.push(q = new Iz(g, 'yarik')); c++; const xs = Y.map(p => p.x), zs = Y.map(p => p.z); q.kur(min(...xs) - 4, min(...zs) - 4, max(...xs) + 4, max(...zs) + 4, (x, z) => Math.abs(this.uzak(Y, x, z)[0]) < 3.6, (x, z) => this.uzak(Y, x, z)); q.u.uL.value = L(Y); this.yol.push(Y); } } }
    const v = this.sars = n === this.dn && t < DS ? smooth(0, .7, t) * smooth(DS, 3, t) * clamp(k * 1.4) : 0;
    if (v > .02 && me && !g.w.under) {
      g.fx.shake = max(g.fx.shake, .34 * v); if (me.s.g && !me.dead && !g.safe(me.p.x, me.p.z)) { me.v.x += (R() - .5) * 46 * v * dt; me.v.z += (R() - .5) * 46 * v * dt; }
      // yerden sıçrayan toprak ve çakıl
      const m = 90 * g.e.q.parts * v * dt; for (let i = 0; i < m || R() < m - i; i++) { const a = R() * 6.28, r = 3 + R() * R() * 30, x = e.x + cos(a) * r, z = e.z + sin(a) * r, y = g.w.topAt(x, z), b = BLOCKS[g.w.id(floor(x), y, floor(z))], c = b && b.id ? b.col.map(q => q / 255) : [.5, .45, .4]; g.fx.p(x, y + 1.05, z, (R() - .5) * 1.6, 1.5 + R() * 4.5, (R() - .5) * 1.6, c, .06 + R() * .16, .9, 0, 13, 1); if (R() < .4) g.fx.p(x, y + 1.1, z, (R() - .5) * .8, .5 + R() * 1.2, (R() - .5) * .8, c, .05 + R() * .07, 1.8, 0, -.2); if (i > 12) break; }
    }
    this.yol.forEach((Y, i) => { const q = this.iz[i]; if (!q?.m.visible) return; const ac = clamp((t - 1) / 2.1), kap = smooth(DP - .8, DP - 5, t); q.u.uT.value = ac * 1.1; q.u.uA.value = kap; if (t > DP - .6 || t < 0) { q.m.visible = false; return; }
      // açılan uç: toprak fışkırır, kızıl ışık vurur, üstünde duranı havaya atar
      if (ac > 0 && ac < 1) { const S = ac * L(Y); let j = 1; while (j < Y.length - 1 && Y[j].s < S) j++; const p = Y[j - 1], o = Y[j], f = clamp((S - p.s) / (o.s - p.s)), x = p.x + (o.x - p.x) * f, z = p.z + (o.z - p.z) * f, y = g.w.topAt(x, z) + 1; if (hypot(x - e.x, z - e.z) < 80) { if (R() < dt * 34) g.fx.dig(floor(x), y - 1, floor(z), BLOCKS[g.w.id(floor(x), y - 1, floor(z))]?.col || [120, 100, 80], 9); if (R() < dt * 16) { g.fx.burst(x, y + .2, z, 5, '#ff8a34', { glow: 2, sp: 3, up: 6, s: .12, life: .8, r: 1 }); g.fx.light(x, y + 1, z, 9, '#ff6a1c', .35, 1); } if (R() < dt * 7) g.au.play('dig_stone', .6, .5, V(x, y, z), 60); } }
      if (me && !me.dead && !g.paused && me.s.g && ac > 0 && !this.vur.has(i) && t < 9 && !g.safe(me.p.x, me.p.z)) { const [d, s] = this.uzak(Y, me.p.x, me.p.z); if (Math.abs(d) < 1.3 && s < ac * L(Y) && s > 1.5 && s < L(Y) - 1.5) { this.vur.add(i); me.v.y = 11; me.hurt(me.d.hp * .14, { why: 'deprem' }); g.say('Yer yarıldı!', '#ffb06a'); } }
      for (const m of g.mobs.values()) { if (!m.own || m.boss || m.dead || ac <= 0 || t > 4 || !(R() < dt * 5)) continue; const [d, s] = this.uzak(Y, m.p.x, m.p.z); if (Math.abs(d) < 1.3 && s < ac * L(Y)) { m.v.y = 9; m.take(12 + m.lv * 4, { stun: 1 }); } }
      if (ac >= 1 && kap > .3 && R() < dt * 5) { const p = Y[1 + floor(R() * (Y.length - 2))], y = g.w.topAt(p.x, p.z) + 1; if (hypot(p.x - e.x, p.z - e.z) < 60) { g.fx.burst(p.x, y, p.z, 2, '#ff7a2a', { glow: 1.8, sp: .8, up: 2.2, s: .09, life: 1.4, r: .8, g: -.6 }); g.fx.light(p.x, y + .5, p.z, 7, '#ff5a14', .5, .6); } }
    });
  }
  // ── göktaşı yağmuru ──
  goktasi(sec: number, k: number) {
    const g = this.g, e = g.eye, n = floor(sec / GP); if (n === this.gn) return; const ilk = this.gn < 0 || n - this.gn > 1 || n < this.gn; this.gn = n; if (ilk) this.bek = this.bek.filter(b => b.t > sec); if (k < .2 || g.w.under) return; const X = floor(e.x / 96), Z = floor(e.z / 96);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const cx = X + i, cz = Z + j; if (hash2(cx * 31 + n, cz * 57 - n, 31) > .42 * k) continue; const x = (cx + hash2(cx, cz + n, 32)) * 96, z = (cz + hash2(cx + n, cz, 33)) * 96, a = 1 + (hash2(n, cx - cz, 34) - .5) * .7; if (g.safe(x, z)) continue; this.bek.push({ t: (n + 1.2 + .8 * hash2(cx, cz, n + 7)) * GP + .4, x, z, y: g.w.topAt(x, z) + 1, r: 1.1 + hash2(cx, n, cz) * 1.3, d: V(cos(a) * .62, 1, sin(a) * .62).normalize(), u: false, w: false, k: hash2(n, cx, cz + 3) }); }
  }
  dusen(sec: number, dt: number) {
    const g = this.g, e = g.eye, me = g.me; for (let i = this.bek.length - 1; i >= 0; i--) { const b = this.bek[i], s = b.t - sec, d = hypot(b.x - e.x, b.z - e.z);
      if (!b.u && s < GD) { b.u = true; let q = this.tas.find(q => !q.d && q.son <= 0) || (this.tas.length < 9 ? null : this.tas.find(q => !q.d)); if (!q && this.tas.length < 9) this.tas.push(q = new Tas(g.e.scene)); if (q) { q.d = b; q.son = 0; q.g.visible = true; } if (d < 75) g.fx.tele(b.x, b.y, b.z, b.r * 2.6 + 1, GD, '#ff5a1c'); if (d < 130) g.au.play('goktas_in', .8, 1.1 - b.r * .1, V(b.x, b.y + 12, b.z), 130); }
      if (s <= 0) { this.bek.splice(i, 1); if (s > -1.5) this.carp(b, d); } }
    for (const q of this.tas) { const b = q.d; if (!b && q.son <= 0) { q.g.visible = false; continue; } const u = q.tas.position, D = (q as any).D || ((q as any).D = V(0, 1, 0));
      if (b) { const s = max(0, b.t - sec), l = s * 74; D.copy(b.d); u.set(b.x + b.d.x * l, b.y + .3 + b.d.y * l, b.z + b.d.z * l); q.tas.scale.setScalar(b.r); q.tas.rotation.set(sec * 3.1, sec * 2.3 + b.k * 6, 0); q.tas.visible = q.alev.visible = true; if (s <= 0) { q.d = null; q.son = 3.4; q.tas.visible = q.alev.visible = false; } else if (R() < dt * 30) g.fx.p(u.x, u.y, u.z, (R() - .5) * 5, (R() - .5) * 5, (R() - .5) * 5, [1, .5, .12], .22, .7, 2, 3); } else q.son -= dt;
      const r = b ? b.r : (q as any).r || 1.4; if (b) (q as any).r = b.r; for (const [m, L, w, a] of [[q.alev, 15, 1.5, 1], [q.duman, 58, 1.35, b ? .8 : .8 * clamp(q.son / 3.4)]] as [THREE.Mesh, number, number, number][]) { const U = (m.material as any).uniforms; U.uP.value.copy(u); U.uD.value.copy(D); U.uL.value = L * r * .8; U.uR.value = w * r; U.uA.value = a; U.uF.value = b ? b.k * 9 : U.uF.value; } }
  }
  private carp(b: Dus, d: number) {
    const g = this.g, me = g.me, y = b.y = g.w.topAt(b.x, b.z) + 1, c = V(b.x, y, b.z), R0 = b.r * 2.6 + 1; g.shake(c, 1.1, 95); if (d < 260) g.au.play('goktas_vur', clamp(1.2 - d / 260), 1.15 - b.r * .12); if (d > 150) return;
    g.boom(c, R0, '#ff7a2a'); g.fx.light(b.x, y + 3, b.z, 40, '#ff8a3a', .5, 2.2); g.fx.burst(b.x, y + .5, b.z, 26, '#4a3f3a', { sp: 9, up: 10, s: .24, life: 1.6, g: 16, hit: 1 }); g.fx.burst(b.x, y + .5, b.z, 26, '#5a5250', { sp: 5, up: 7, s: .34, life: 2, g: -.4, r: 1.8 }); for (let i = 0; i < 5; i++) { const x = floor(b.x + (R() - .5) * 4), z = floor(b.z + (R() - .5) * 4), t = g.w.topAt(x, z); g.fx.dig(x, t, z, BLOCKS[g.w.id(x, t, z)]?.col || [110, 95, 80], 8); }
    let q = this.kr.find(q => !q.m.visible); if (!q) { if (this.kr.length > 4) q = this.kr.reduce((a, c) => c.t > a.t ? c : a); else this.kr.push(q = new Iz(g, 'krater')); } const W = R0 * 1.25; q.kur(b.x - W, b.z - W, b.x + W, b.z + W, (x, z) => hypot(x - b.x, z - b.z) < W, (x, z) => [(x - b.x) / W, (z - b.z) / W]);
    if (g.safe(b.x, b.z)) return; if (me) g.circle(c, R0, me.d.hp * .3, { why: 'göktaşı', kb: 13, up: 8, h: 5 }); for (const m of g.mobs.values()) if (m.own && !m.boss && !m.dead && hypot(m.p.x - b.x, m.p.z - b.z) < R0 && Math.abs(m.p.y - y) < 5) m.take(60 + m.lv * 10, { stun: 1.5 });
    // taşın içinden gökçelik çıkar
    if (d < 60 && b.k < .55) g.drop(b.k < .06 ? 'dragonshard' : 'rawsky', b.k < .25 ? 2 : 1, b.x, y + 1, b.z, V((R() - .5) * 5, 7, (R() - .5) * 5), 1.1);
  }
  update(sec: number, dt: number, o: string, k: number) {
    if (o === 'deprem' || this.sars > 0 || this.yol.length) { this.deprem(sec, dt, o === 'deprem' ? k : 0); if (o !== 'deprem' && !this.iz.some(q => q.m.visible)) { this.yol = []; this.sars = 0; } }
    if (o === 'goktasi') this.goktasi(sec, k); else this.gn = -1; if (this.bek.length || this.tas.length) this.dusen(sec, dt); for (const q of this.kr) if (q.m.visible) { q.t += dt; q.u.uT.value = clamp(q.t / 11); q.u.uA.value = smooth(26, 19, q.t); if (q.t > 26) q.m.visible = false; }
  }
  dispose() { for (const q of [...this.iz, ...this.kr]) q.sil(); for (const q of this.tas) q.sil(); this.iz = []; this.kr = []; this.tas = []; this.bek = []; }
}
