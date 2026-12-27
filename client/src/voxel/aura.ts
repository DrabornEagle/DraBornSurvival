// Öğe örtüsü: canavarın çevresinde akan alev dilleri, ayaz sisi, kum, duman, bulut, gaz. Her katman tek çizim çağrısıdır; şeritler köşe gölgelendiricisinde kıvrılır.
import * as THREE from 'three'; import type { Rig } from './sculpt'; import { seritMat } from '../render/materials';
const { sin, cos, PI, sqrt, max, min, abs } = Math;
let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
/** şerit: konum ve yön (model birimi, küre yarıçapı 1), boy, en, güç, dönüş çarpanı */
export interface Sr { p: number[]; d: number[]; l: number; w: number; a?: number; s?: number }
interface Kat { isik: boolean; L: () => Sr[]; ak: number[]; c: number[][]; pr: number[]; ek: number; a: number; hiz?: number; flas?: boolean; don?: number; cene?: boolean }
const V = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map(q => q / l); }, yon = (en: number, by: number) => { const a = en * PI / 180, b = by * PI / 180; return [sin(b) * cos(a), sin(a), cos(b) * cos(a)]; };
const ser = (n: number, f: (i: number, t: number) => Sr) => () => { sd = 7 + n * 31; return Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0)); }, m = (v: number[], k: number) => v.map(q => q * k);
const ATES = [[.5, .03, .0], [2.1, .4, .03], [3.8, 1.75, .36]];
/** öğe → katmanlar */
export const AURA: Record<string, Kat[]> = {
  ay_alev: [
    { isik: true, ak: [.34, 1, 0, .15], c: ATES, pr: [.8, 1.15, 1.6, .17], ek: .8, a: .95, L: ser(46, i => { const by = 40 + r() * 280, en = -8 + r() * 88, d = yon(en, by), k = max(0, d[1]); return { p: m(d, .88), d, l: .62 + r() * .5 + k * .85, w: .15 + r() * .12 + k * .06 }; }) },
    { isik: true, ak: [.1, 1, 0, .17], c: ATES, pr: [.75, 1.2, 1.5, .2], ek: .8, a: .9, L: ser(15, () => { const a = r() * 2 * PI, q = sqrt(r()) * .56; return { p: [cos(a) * q, .62, sin(a) * q - .12], d: [cos(a) * .5, 1, sin(a) * .5 - .2], l: 1.5 + r() * 1.1, w: .26 + r() * .14 }; }) },
    { isik: true, ak: [.6, .75, 0, .12], c: ATES, pr: [.7, 1.4, 1.4, .2], ek: .7, a: .9, L: ser(12, i => { const s = i & 1 ? 1 : -1; return i < 6 ? { p: [s * .32, .2, .9], d: [s * .75, .5, .1], l: .5 + r() * .3, w: .1 } : { p: [(r() - .5) * .5, -.36, .92], d: [(r() - .5) * .7, .1, 1], l: .5 + r() * .35, w: .13 }; }) },
    { isik: false, ak: [.12, 1, .3, .2], c: [[.012, .01, .01], [.12, .09, .08], [.7, 1.1, .1]], pr: [.9, .5, 1.3, .15], ek: 1, a: .55, L: ser(11, () => { const a = r() * 2 * PI, q = r() * .6; return { p: [cos(a) * q, 1.5, sin(a) * q - .2], d: [cos(a), .6, sin(a)], l: 2 + r() * 1, w: .42 + r() * .22, a: .5 + r() * .5 }; }) }],
  ay_lav: [
    { isik: false, ak: [.14, 1, .5, .16], c: [[.014, .011, .012], [.15, .12, .11], [.75, 2.4, .12]], pr: [1, .5, 1.4, .13], ek: 1, a: .8, L: ser(26, i => { const [d, h] = i < 12 ? [[0, 1, -.28], 1.42] : i < 17 ? [yon(40, 104), 1.4] : i < 22 ? [yon(40, -104), 1.4] : [yon(40, 180), 1.44], u = V(d as number[]); return { p: m(u, h as number).map(v => v + (r() - .5) * .22), d: u, l: 1.9 + r() * 1.3, w: .3 + r() * .2, a: .6 + r() * .4 }; }) },
    { isik: true, ak: [.2, 1, 0, .16], c: ATES, pr: [.7, 1.2, 1.5, .18], ek: .75, a: .95, L: ser(20, i => { const k = i % 4, u = V(k === 0 ? [0, 1, -.28] : k === 1 ? yon(40, 104) : k === 2 ? yon(40, -104) : yon(40, 180)); return { p: m(u, 1.36).map(v => v + (r() - .5) * .18), d: u, l: .42 + r() * .5, w: .12 + r() * .08 }; }) }],
  ay_buz: [
    { isik: false, ak: [.55, -.62, .35, .1], c: [[.34, .58, .86], [.95, 1.12, 1.25], [.55, 0, 0]], pr: [.8, .3, 1.3, .15], ek: .85, a: .46, L: ser(30, () => { const d = yon(-10 + r() * 80, r() * 360); return { p: m(d, 1.02), d, l: 1.1 + r() * .9, w: .32 + r() * .2, a: .5 + r() * .5 }; }) },
    { isik: true, ak: [1, -.35, .2, .08], c: [[.03, .16, .5], [.25, 1, 2], [1.6, 2.8, 3.2]], pr: [.8, .8, 1.4, .2], ek: .5, a: .5, L: ser(12, i => { const s = i & 1 ? 1 : -1; return i < 5 ? { p: [(r() - .5) * .6, -.36, .95], d: [(r() - .5) * .8, -.15, 1], l: .8 + r() * .5, w: .16 } : { p: [s * .32, .19, .92], d: [s * .7, .3, .3], l: .42 + r() * .25, w: .07 }; }) }],
  ay_kum: [
    { isik: false, ak: [.3, -1, .35, .05], c: [[.42, .25, .1], [1, .72, .36], [.8, 0, 0]], pr: [1.3, 1.1, 1.7, .55], ek: 1, a: .82, L: ser(34, () => { const d = yon(-40 + r() * 62, 60 + r() * 240); return { p: m(d, 1.02), d, l: 1 + r() * 1.2, w: .07 + r() * .08, a: .6 + r() * .4 }; }) },
    { isik: false, ak: [.12, .1, 2.2, .05], c: [[.4, .24, .1], [.98, .7, .36], [.8, 0, 0]], pr: [.9, .7, 1.6, .45], ek: .95, a: .5, don: .5, L: ser(20, () => { const by = r() * 360, d = yon(-14 + r() * 26, by); return { p: m(d, 1.22 + r() * .3), d, l: 1, w: .1 + r() * .12, a: .5 + r() * .5 }; }) }],
  ay_firtina: [
    { isik: false, ak: [.05, .06, 1.7, .04], c: [[.05, .065, .12], [.42, .5, .68], [.62, 0, 0]], pr: [1.1, .3, 1.4, .13], ek: 1, a: .85, don: .32, flas: true, L: ser(34, i => { const k = i % 3, by = i / 34 * 360 + r() * 14, d = yon(k === 0 ? 34 + r() * 14 : k === 1 ? 4 + r() * 12 : -30 + r() * 12, by); return { p: m(d, (k === 0 ? 1.14 : k === 1 ? 1.32 : 1.18) + r() * .1), d, l: 1, w: .24 + r() * .16, a: d[2] > .45 && abs(d[0]) < .75 ? .12 : .6 + r() * .4, s: 1 }; }) },
    { isik: true, ak: [.5, .7, 0, .1], c: [[.02, .1, .6], [.3, 1.1, 2.6], [2.2, 3, 3.6]], pr: [.7, 1.2, 1.4, .2], ek: .5, a: .7, L: ser(8, i => { const s = i & 1 ? 1 : -1; return { p: [s * .32, .2, .92], d: [s * .8, .45, .1], l: .45 + r() * .3, w: .08 }; }) }],
  ay_kuf: [
    { isik: false, ak: [.4, .3, .6, .22], c: [[.05, .1, .012], [.42, .72, .1], [.4, 0, 0]], pr: [.8, .24, 1.35, .15], ek: .9, a: .42, L: ser(26, () => { const d = yon(-50 + r() * 110, 30 + r() * 300); return { p: m(d, 1.02), d, l: 1 + r() * .9, w: .34 + r() * .2, a: .5 + r() * .5 }; }) },
    { isik: true, ak: [.55, .6, 0, .12], c: [[.05, .18, .0], [.5, 1.5, .1], [1.9, 2.8, .7]], pr: [.7, .9, 1.4, .2], ek: .55, a: .6, L: ser(10, i => { const s = i & 1 ? 1 : -1; return i < 5 ? { p: [(r() - .5) * .5, -.4, .9], d: [(r() - .5) * .8, .2, 1], l: .55 + r() * .3, w: .13 } : { p: [s * .32, .2, .92], d: [s * .8, .45, .1], l: .36 + r() * .25, w: .07 }; }) }],
  ay: [
    { isik: false, ak: [.45, .55, .5, .16], c: [[.03, .004, .008], [.3, .03, .05], [.2, .25, .02]], pr: [.8, .34, 1.4, .15], ek: 1, a: .55, L: ser(24, () => { const d = yon(-20 + r() * 90, 50 + r() * 260); return { p: m(d, .98), d, l: 1.1 + r() * .9, w: .3 + r() * .18, a: .5 + r() * .5 }; }) },
    { isik: true, ak: [.4, .8, 0, .14], c: [[.3, .0, .02], [1.5, .05, .1], [2.8, .55, .4]], pr: [.75, 1, 1.5, .18], ek: .7, a: .8, L: ser(22, i => { const s = i & 1 ? 1 : -1; if (i < 8) return { p: [s * .32, .2, .92], d: [s * .8, .5, .05], l: .5 + r() * .35, w: .09 }; const d = yon(-20 + r() * 95, 60 + r() * 240); return { p: m(d, .9), d, l: .7 + r() * .5, w: .13 + r() * .08 }; }) }],
};
const sg = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g; const N = 9, p: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) p.push(-1, i / N, 0, 1, i / N, 0); for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); return g; }; })();
export class Aura {
  grp = new THREE.Group(); L: { m: THREE.Mesh; u: any; k: Kat; g: THREE.InstancedBufferGeometry }[] = []; guc = 1; hiz = new THREE.Vector3(); private e = new THREE.Vector3(); private ilk = true; private fl = 0; private flT = 1; private tm = 0;
  constructor(public rig: Rig, key: string, sc: THREE.Object3D, pay = 1, sira = 58) {
    for (const k of AURA[key] || []) { const S = k.L(), n = Math.max(4, Math.round(S.length * min(1, pay))), P = new Float32Array(n * 4), N = new Float32Array(n * 4), Q = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const s = S[Math.floor(i * S.length / n)], d = V(s.d); P.set([...s.p, r()], i * 4); N.set([...d, r()], i * 4); Q.set([s.l, s.w * (pay < 1 ? 1 + (1 - pay) * .5 : 1), s.a ?? 1, s.s ?? .7 + r() * .6], i * 4); }
      const b = sg(), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', b.attributes.position); g.setIndex(b.index); g.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('aN', new THREE.InstancedBufferAttribute(N, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(Q, 4)); g.instanceCount = n; const mt: any = seritMat({}, k.isik), ms = new THREE.Mesh(g, mt); ms.frustumCulled = false; ms.matrixAutoUpdate = false; ms.renderOrder = sira + (k.isik ? 1 : 0); const u = mt.uniforms; u.uAk.value.fromArray(k.ak); u.uC0.value.fromArray(k.c[0]); u.uC1.value.fromArray(k.c[1]); u.uC2.value.fromArray(k.c[2]); u.uPr.value.fromArray(k.pr); u.uEk.value = k.ek; this.grp.add(ms); this.L.push({ m: ms, u, k, g }); }
    this.grp.matrixAutoUpdate = false; sc.add(this.grp);
  }
  update(dt: number) {
    const R = this.rig, M = R.m[0], s = R.scale; this.grp.visible = R.grp.visible && this.guc > .02; if (!this.grp.visible) { this.ilk = true; return; } this.tm += dt; const e = M.elements; if (this.ilk) { this.ilk = false; this.e.set(e[12], e[13], e[14]); this.hiz.set(0, 0, 0); } const q = 1 - Math.exp(-dt * 4), id = dt > 0 ? 1 / dt / s : 0; for (const [i, c] of (['x', 'y', 'z'] as const).entries()) { this.hiz[c] += (max(-5, min(5, (e[12 + i] - this.e[c]) * id)) - this.hiz[c]) * q; this.e[c] = e[12 + i]; }
    if ((this.flT -= dt) < 0) { this.flT = .25 + Math.random() * 1.6; this.fl = .5 + Math.random(); } this.fl *= Math.exp(-dt * 9);
    for (const { u, k } of this.L) { const v = u.uM.value as THREE.Matrix4; v.copy(M); if (k.don) { const a = this.tm * k.don; v.multiply(DN.makeRotationY(-a)); } u.uR.value = s; u.uTm.value = this.tm; u.uVel.value.copy(this.hiz); u.uA.value = k.a * this.guc; u.uFl.value = k.flas ? this.fl : 0; }
  }
  dispose() { this.grp.removeFromParent(); for (const q of this.L) { q.g.dispose(); (q.m.material as any).dispose(); } }
}
const DN = new THREE.Matrix4();
