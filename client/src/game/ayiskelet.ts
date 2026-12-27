// Kabuklu kafatası olmayan ayların iskelet hareketleri. Gökteki ay ile yere inen dev aynı işlevi kullanır: gökteyken `ac` gece ilerledikçe 0'dan 1'e çıkar (göz açılır, ejder yumurtasından doğrulur, çarklar hızlanır, çiçek açar).
import * as THREE from 'three'; import type { Rig } from '../voxel/sculpt'; import { clamp, lerp, smooth } from '../core/noise';
const { sin, cos, PI, max } = Math, Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E1 = new THREE.Euler(0, 0, 0, 'YXZ'), A1 = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
export interface AyPoz { /** süre */ T: number; dt: number; /** açıklık 0..1 */ ac: number; /** bakış: baş/göz dönüşü */ bx: number; by: number; /** canlılık */ hiz: number; /** kollar/kanatlar kalkık 0..1 */ kol: number; /** saldırı gerilmesi 0..1 */ sal: number; /** ileri uzanma (nefes, ısırma) 0..1 */ uz: number }
export const ISKELET = new Set(['goz', 'ejder', 'cark', 'gonca']);
const yaz = (r: Rig, n: string) => { E1.setFromQuaternion(Q1, 'YXZ'); r.r(n, E1.x, E1.y, E1.z); };
/** kemiği verilen eksen çevresinde döndürür */
const eksen = (r: Rig, n: string, x: number, y: number, z: number, t: number) => { Q1.setFromAxisAngle(A1.set(x, y, z), t); yaz(r, n); };
/** eğik çember kendi ekseninde döner */
const cember = (r: Rig, n: string, tx: number, tz: number, s: number) => { Q1.setFromAxisAngle(X, tx).multiply(Q2.setFromAxisAngle(Z, tz)).multiply(Q2.setFromAxisAngle(Y, s)); yaz(r, n); };
/** her örneğin biriken dönüşü */ const DON = new WeakMap<Rig, { d: number; c: number }>();
const KOL = [40, -40, 80, -80, 122, -122, 160, -160].map(a => a * PI / 180), SARM = [130, -130, 40, -40].map(a => a * PI / 180), RT = (en: number, by: number, l: number, s: number): [number, number, number] => { const c = cos(by), q = sin(by); void en; return [-l * c + s * q, 0, l * q + s * c]; };
export function iskelet(r: Rig, key: string, p: AyPoz) {
  const { T, ac, bx, by, hiz, kol, sal, uz } = p; let D = DON.get(r); if (!D) DON.set(r, D = { d: 0, c: 0 }); D.d += p.dt * hiz; D.c += p.dt * (.6 + hiz * 1.7); r.r('h0', .34, T * .22, .16);
  if (key === 'goz') {
    const f = (T * .19) % 1, kp = f < .034 ? sin(f / .034 * PI) : 0, a = ac * (1 - kp * .96), sk = Math.floor(T * 1.7), ox = (sin(sk * 12.9) * .5) * .09 * (1 - sal), oy = (sin(sk * 7.3) * .5) * .13 * (1 - sal); r.r('ust', -a * .98 - sal * .06); r.r('jaw', a * .84 + sal * .05); r.r('goz', clamp(bx + ox, -.42, .42), clamp(by + oy, -.5, .5), sal * sin(T * 31) * .02);
    for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) { const w = T * (1.15 + hiz * .35) + i * 1.7 - k * .95, l = lerp([.55, -.12, -.5][k], [1.75, .28, .3][k], kol) + sin(w) * (.13 + k * .07) * (1 + hiz * .3), s = cos(w * .83 + i) * (.09 + k * .08); r.r('k' + i + k, ...RT(0, KOL[i], l, s)); }
  } else if (key === 'ejder') {
    const cik = smooth(.12, .75, ac), w = D.c * 1.5, fl = sin(w), g = lerp(.24, 1, clamp(hiz * .5)) * cik * (1 + kol * .35), kp = 1 - cik, yk = kol * .75;
    for (const [n, s] of [['L', 1], ['R', -1]] as [string, number][]) { r.r('w0' + n, .1 * sin(w - .5) * g, s * (.12 + kp * 1.05 - .2 * g * cos(w)), s * (.22 + yk + .52 * g * fl - kp * .5)); r.r('w1' + n, 0, s * (kp * .55 + .16 * g * cos(w - .6)), s * (.06 + .4 * g * sin(w - .75) - kp * 1.25)); r.r('w2' + n, 0, s * (kp * .3 + .2 * g * cos(w - 1.1)), s * (.05 + .5 * g * sin(w - 1.45) - kp * 1.15)); }
    const sw = sin(T * .9) * .09, ge = sal * .5; r.r('n0', lerp(-.05, .75, uz) - ge * .8 + kp * .9 + sin(T * 1.1) * .04 + bx * .15, by * .25 + sw, 0); r.r('n1', lerp(.1, .22, uz) - ge * .5 + kp * .55 + sin(T * 1.1 - .7) * .05 + bx * .2, by * .3 + sw * 1.2 + kp * .5, 0); r.r('n2', lerp(.12, -.2, uz) + ge * .5 + kp * .5 + sin(T * 1.1 - 1.4) * .05 + bx * .25, by * .25 - sw * .6 + kp * .5, 0); r.r('head', lerp(.12, -.55, uz) + ge * .5 + bx * .4 + sin(T * 1.7) * .03, by * .2 - sw, sin(T * .7) * .07); r.r('jaw', .05 + ac * .3 * (1 - kp) + uz * .55 + sal * .12 + max(0, sin(T * 1.6)) * .06);
    for (let k = 0; k < 5; k++) r.r('t' + k, .05 + sin(T * 1.2 - k * .8) * .1 - (k > 2 ? .1 : 0), .12 + sin(T * .95 - k * .75) * (.16 + k * .03), 0);
  } else if (key === 'cark') {
    const d = D.d, e = clamp(ac * 1.1), v = sal; cember(r, 'c0', lerp(.16, 1.35, v) + sin(T * .37) * .06, lerp(.05, .5, v) + sin(T * .5) * .07, d * .62); cember(r, 'c1', lerp(-.3, -1.1, v) + sin(T * .29 + 1) * .08, lerp(.24, -.8, v), -d * .5); r.r('c2', d * 1.7); r.r('c3', -d * 1.7);
    r.r('goz', clamp(bx, -.4, .4), clamp(by, -.5, .5), D.c * .18 * (1 + v * 3)); r.r('jaw', .02 + e * .24 + max(0, sin(D.c * 2.3)) * .08 * e + uz * .5); for (let i = 0; i < 4; i++) r.o('p' + i, 0, (sin(D.c * 2.6 + i * 1.57) * .5 - .2) * .16 * (.3 + e * .7), 0);
    for (const [n, s] of [['L', 1], ['R', -1]] as [string, number][]) { const a = sin(T * .9 + s) * .12; r.r('a0' + n, lerp(.1, -1.25, kol) + a * .6, s * (.1 + kol * .3), s * (lerp(-.55, .18, e) + a * .5)); r.r('a1' + n, lerp(-.15, -.7, kol) + a, s * (.2 - kol * .7), 0); r.r('a2' + n, D.c * s * (3 + v * 5), 0, 0); }
  } else if (key === 'gonca') {
    const a = smooth(0, 1, ac); for (let i = 0; i < 7; i++) { const q = i / 7 * 2 * PI + PI / 2, t = a * 1.24 + sin(T * 1.25 + i * 2.1) * .055 * (.3 + a) + sal * .22 + uz * .12; eksen(r, 'y' + i, -sin(q), cos(q), 0, t); }
    for (let i = 0; i < 6; i++) { const q = (i + .5) / 6 * 2 * PI + PI / 2, t = smooth(.2, 1, ac) * .98 + sin(T * 1.6 + i * 1.7) * .07 * (.3 + a) + sal * .25; eksen(r, 'i' + i, -sin(q), cos(q), 0, t); }
    const c = lerp(.45, 1, a); for (let k = 0; k < 3; k++) { const w = T * 1.9 - k * .9; r.r('d' + k, sin(w) * .24 * c - uz * .1 + bx * .3, cos(w * .8) * .26 * c + by * .3, 0); } r.s('d0', lerp(.35, 1, a) * (1 + uz * .5));
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const w = T * (1 + hiz * .4) + i * 1.9 - k, l = lerp([.35, .1, -.35][k], [1.7, .35, .5][k], kol) + sin(w) * (.14 + k * .08), s = cos(w * .8 + i) * (.12 + k * .09); r.r('s' + i + k, ...RT(0, SARM[i], l, s)); }
  }
}
