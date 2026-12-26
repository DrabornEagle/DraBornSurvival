// Zaman, gökyüzü renkleri, hava olayları ve gece boyunca yaklaşan Dişli Ay
import * as THREE from 'three'; import { U } from '../render/uniforms'; import { wxMat } from '../render/materials'; import { Engine } from '../render/engine'; import { clamp, lerp, smooth, hash2 } from '../core/noise'; import { World } from '../world/world'; import { Rig } from '../voxel/sculpt'; import { creature } from '../voxel/paket'; import { SEA } from '../data/blocks';
export const DAY = 1200, DUSK = .6, NIGHT = .645, DAWN = .955; // saniye ve oranlar
const c3 = (r: number, g: number, b: number) => new THREE.Vector3(r, g, b);
interface Key { t: number; zen: THREE.Vector3; hor: THREE.Vector3; glow: THREE.Vector3; sun: THREE.Vector3; as: THREE.Vector3; ag: THREE.Vector3 }
const KEYS: Key[] = [
  { t: 0, zen: c3(.13, .22, .5), hor: c3(1.05, .56, .42), glow: c3(1.5, .62, .28), sun: c3(2.3, 1.15, .62), as: c3(.42, .42, .62), ag: c3(.26, .2, .2) },
  { t: .07, zen: c3(.1, .31, .76), hor: c3(.78, .78, .84), glow: c3(.9, .6, .34), sun: c3(2.6, 1.9, 1.22), as: c3(.44, .56, .8), ag: c3(.3, .27, .23) },
  { t: .2, zen: c3(.055, .26, .74), hor: c3(.5, .72, .95), glow: c3(.42, .36, .26), sun: c3(2.75, 2.38, 1.82), as: c3(.44, .59, .86), ag: c3(.26, .24, .21) },
  { t: .42, zen: c3(.06, .25, .7), hor: c3(.56, .72, .92), glow: c3(.55, .42, .26), sun: c3(2.75, 2.26, 1.6), as: c3(.44, .57, .82), ag: c3(.26, .23, .2) },
  { t: .54, zen: c3(.12, .17, .46), hor: c3(1.15, .56, .34), glow: c3(1.9, .7, .22), sun: c3(2.6, 1.2, .5), as: c3(.46, .42, .64), ag: c3(.28, .2, .2) },
  { t: .605, zen: c3(.07, .055, .2), hor: c3(.62, .2, .3), glow: c3(1.1, .24, .2), sun: c3(.5, .2, .15), as: c3(.22, .18, .36), ag: c3(.13, .09, .13) },
  { t: .66, zen: c3(.008, .012, .045), hor: c3(.055, .05, .13), glow: c3(.05, .05, .11), sun: c3(.2, .25, .46), as: c3(.085, .105, .24), ag: c3(.045, .045, .08) },
  { t: .85, zen: c3(.014, .006, .03), hor: c3(.12, .032, .07), glow: c3(.26, .05, .05), sun: c3(.34, .2, .28), as: c3(.1, .075, .17), ag: c3(.055, .036, .06) },
  { t: .945, zen: c3(.03, .008, .025), hor: c3(.24, .045, .05), glow: c3(.55, .07, .05), sun: c3(.52, .19, .2), as: c3(.13, .08, .14), ag: c3(.07, .036, .046) },
  { t: 1, zen: c3(.13, .22, .5), hor: c3(1.05, .56, .42), glow: c3(1.5, .62, .28), sun: c3(1.2, .6, .34), as: c3(.4, .4, .6), ag: c3(.25, .19, .2) },
];
const HAZE: Record<string, [number[], number]> = { sand: [[1.25, 1, .72], .5], dust: [[1.2, .92, .74], .4], snow: [[.95, 1.03, 1.14], .5], ash: [[1.1, .62, .52], .8], spore: [[1.02, .82, 1.25], .7], storm: [[.86, 1.04, .98], .5], clear: [[1, 1, 1], 0], rain: [[1, 1, 1], 0] };
export class Sky {
  t = .1; night = 0; moonK = 0; day = 1; wx = 0; wxKind = 'clear'; wind = .3; moon: Rig; fl: Record<string, THREE.Mesh> = {}; tint = c3(1, 1, 1); hz = 0; bossK = 0; bossCol = c3(.2, .05, .05); flash = 0; nextFlash = 9; gizli = false; yenik = -1; near = 0; onThunder?: () => void; wetK = 0; moonDir = c3(0, .4, 1); wake = 0; shake = 0;
  constructor(public e: Engine, public w: World) {
    this.moon = new Rig(creature('ay'), false); this.moon.u.uLit.value.set(.5, 0, 1.25, .9); this.moon.mesh.renderOrder = 45; e.scene.add(this.moon.grp);
    const n = Math.round(2600 * Math.min(1, e.q.parts)), q = new THREE.PlaneGeometry(2, 2), S = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) S[i] = Math.random();
    for (const k of ['rain', 'snow', 'sand', 'spore', 'ash']) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = k === 'spore' || k === 'ash' ? Math.round(n * .22) : k === 'snow' ? Math.round(n * .8) : n; const m = new THREE.Mesh(g, wxMat(k)); (m.material as any).uniforms.uTop.value = w.topTex; m.frustumCulled = false; m.renderOrder = 70; m.visible = false; this.fl[k] = m; e.scene.add(m); }
  }
  /** gün içi bölge havası: sunucu zamanından türetilir, herkeste aynıdır */
  weather(sec: number, kind: string, region: number) { const S = 210, s = Math.floor(sec / S), p = { rain: .42, snow: .62, sand: .4, dust: .4, storm: .62, spore: 1, ash: 1, clear: 0 }[kind] ?? 0, on = (i: number) => hash2(i, region, 91) < p ? .45 + .55 * hash2(i, region, 92) : 0; const f = (sec / S) % 1; return lerp(on(s - 1), on(s), smooth(0, .09, f)); }
  update(sec: number, dt: number, eye: THREE.Vector3, under: boolean, inWater: number, time: number) {
    const t = this.t = ((sec / DAY) % 1 + 1) % 1, day = this.day = Math.floor(sec / DAY) + 1; void day; U.uTime.value = time;
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++; const a = KEYS[i], b = KEYS[i + 1], k = smooth(a.t, b.t, t); const mix = (u: any, x: THREE.Vector3, y: THREE.Vector3) => u.value.copy(x).lerp(y, k); mix(U.uZen, a.zen, b.zen); mix(U.uHor, a.hor, b.hor); mix(U.uGlow, a.glow, b.glow); mix(U.uSunCol, a.sun, b.sun); mix(U.uAmbS, a.as, b.as); mix(U.uAmbG, a.ag, b.ag);
    this.night = smooth(DUSK - .02, NIGHT + .01, t) * smooth(1, DAWN + .01, t); this.moonK = clamp((t - DUSK) / (DAWN - DUSK)); U.uNight.value = this.night;
    // güneş / ay yönü
    const sd = U.uSunDir.value; const isN = t > .622 && t < .985; const el = isN ? 0 : t < .7 ? Math.sin(clamp(t / .62) * Math.PI) * 1.12 - .03 : -.02, az = .7 + (t < .7 ? t / .62 : 0) * 2.3; const mk = this.moonK, mel = lerp(.13, .6, Math.pow(mk, .8)) - (t > DAWN ? (t - DAWN) * 14 : 0), maz = lerp(4.1, 3.2, mk); this.moonDir.set(Math.cos(maz) * Math.cos(mel), Math.sin(mel), Math.sin(maz) * Math.cos(mel)).normalize(); if (isN) sd.copy(this.moonDir).setY(Math.max(.35, this.moonDir.y)).normalize(); else sd.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize(); const edge = Math.min(Math.abs(t - .622), Math.abs(t - .985)); U.uSunCol.value.multiplyScalar(smooth(0, .014, edge)); if (!isN) U.uSunCol.value.multiplyScalar(smooth(-.02, .1, sd.y));
    // bölge havası
    const bio = this.w.biome(eye.x, eye.z), kind = bio.weather, reg = Math.floor((eye.x + 1024) / 512) * 7 + Math.floor((eye.z + 1024) / 512); if (this.frame++ % 30 === 0) { this.kindT = kind; this.wantK = this.weather(sec, kind, reg); if (eye.y > SEA + 58 && kind !== 'ash') this.wantK *= kind === 'snow' ? 1 : 0; } if (this.kindT !== this.wxKind) { this.wx -= dt * .3; if (this.wx <= 0) { this.wx = 0; this.wxKind = this.kindT; } } else this.wx += clamp(this.wantK - this.wx, -dt * .12, dt * .12); const W = this.wx, wk = this.wxKind, wet = wk === 'rain' || wk === 'storm';
    const H = HAZE[kind] || HAZE.clear, r = clamp(dt * .5); this.tint.lerp(c3(H[0][0], H[0][1], H[0][2]), r); this.hz += (H[1] - this.hz) * r; U.uHor.value.multiply(this.tint); U.uZen.value.lerp(U.uHor.value, this.hz * .22); U.uAmbS.value.multiply(c3(1, 1, 1).lerp(this.tint, .5));
    const ov = wet ? W : wk === 'snow' ? W * .75 : wk === 'sand' ? W * .8 : 0; if (ov) { const g = U.uHor.value.clone().multiplyScalar(.5).add(U.uAmbS.value.clone().multiplyScalar(.22)); const gg = (g.x + g.y + g.z) / 3; const gr = wk === 'sand' ? c3(gg * 1.5, gg * 1.05, gg * .6) : c3(gg * .92, gg, gg * 1.12); U.uZen.value.lerp(gr.clone().multiplyScalar(.75), ov * .8); U.uHor.value.lerp(gr, ov * .75); U.uSunCol.value.multiplyScalar(1 - ov * .72); U.uGlow.value.multiplyScalar(1 - ov * .8); U.uAmbS.value.multiplyScalar(1 - ov * .16); }
    if (this.bossK > .01) { U.uZen.value.lerp(this.bossCol.clone().multiplyScalar(.35), this.bossK * .8); U.uHor.value.lerp(this.bossCol, this.bossK * .7); U.uSunCol.value.multiplyScalar(1 - this.bossK * .45); U.uAmbS.value.lerp(this.bossCol.clone().multiplyScalar(1.1).addScalar(.16), this.bossK * .4); }
    this.wetK += clamp((wet ? W : 0) - this.wetK, -dt * .04, dt * .1); U.uWet.value = this.wetK; U.uSnowA.value += clamp((wk === 'snow' ? W * .85 : 0) - U.uSnowA.value, -dt * .02, dt * .03); U.uCloud.value = clamp(.34 + .18 * Math.sin(sec * .004) + ov * .7 + this.bossK * .5); this.wind += ((.25 + W * (wk === 'sand' ? 1.7 : wk === 'storm' ? 1.4 : .7) + this.bossK * 1.2) - this.wind) * r; U.uWind.value = this.wind; U.uAurora.value = (kind === 'snow' ? 1 : .0) * (1 - ov);
    const fogBase = lerp(.00125, .0021, this.night); U.uFog.value += (fogBase * (1 + ov * 2.2 + (wk === 'sand' ? W * 6 : 0) + this.hz * .8 + this.bossK) - U.uFog.value) * r; const mor = smooth(.12, .02, t) + smooth(.97, 1, t); U.uFogH.value += (clamp(.05 + mor * .3 + ov * .2 + this.night * .12 + (kind === 'storm' ? .1 : 0)) - U.uFogH.value) * r; if (under) { U.uFogH.value = .02; }
    // şimşek
    U.uFlashSky.value *= Math.exp(-dt * 7); if ((wk === 'storm' || wk === 'rain') && W > .55 || this.bossK > .6) { this.nextFlash -= dt; if (this.nextFlash < 0) { this.nextFlash = 4 + Math.random() * 11; U.uFlashSky.value = .7 + Math.random() * .6; setTimeout(() => this.onThunder?.(), 500 + Math.random() * 1600); } }
    for (const n in this.fl) { const m = this.fl[n], on = !under && !inWater && W > .02 && (n === 'rain' ? wet : n === 'sand' ? wk === 'sand' || wk === 'dust' : n === wk); m.visible = on; if (on) { const u = (m.material as any).uniforms; u.uK.value = W; const w = this.wind; u.uVel.value.set(...(n === 'rain' ? [w * 3.4, -21, w * 1.6] : n === 'snow' ? [w * 1.5, -1.9, w * .8] : n === 'sand' ? [12 + w * 4, -.7, 5] : n === 'spore' ? [.3, .25, .2] : [.5, .8, .3]) as [number, number, number]); } }
    // Dişli Ay
    const M = this.moon, vis = this.night > .02 && !this.gizli && this.yenik !== day; M.grp.visible = vis; if (vis) { const near = this.near = Math.pow(mk, 1.25), ang = lerp(.07, .5, near) * (t > DAWN ? 1 - (t - DAWN) * 9 : 1), D = 1500, br = 1 + .012 * Math.sin(time * 1.7) * near; M.scale = Math.tan(Math.max(.01, ang)) * D * br; M.x = eye.x + this.moonDir.x * D; M.y = eye.y + this.moonDir.y * D; M.z = eye.z + this.moonDir.z * D; M.yaw = Math.atan2(-this.moonDir.x, -this.moonDir.z) + Math.sin(time * .16) * .1 * (1 - near); M.pitch = Math.asin(this.moonDir.y) * .8 + Math.sin(time * .21) * .03; M.roll = Math.sin(time * .13) * .07; const chew = near > .55 ? Math.max(0, Math.sin(time * 2.1)) * .16 * near : 0; M.r('jaw', .02 + near * .42 + chew + this.wake * .3); M.u.uLit.value.set(.25, 0, lerp(.75, 1.4, near), .97); M.u.uRim.value.set(.25 * near, .02, .03); M.update(); }
    this.wake *= Math.exp(-dt); 
  }
  frame = 0; wantK = 0; kindT = 'clear';
  /** ay yaklaştıkça yer çekimi hafifler */
  get grav() { return 1 - .42 * Math.pow(this.night > .5 ? this.moonK : 0, 2.2); }
  /** ayın yere uzaklığı (km): akşam 384, şafakta 9 */
  ayKm() { return Math.round(lerp(384, 9, Math.pow(this.moonK, .8))); }
  clock() { const h = ((this.t < .62 ? this.t / .62 * 14 + 6 : 20 + (this.t - .62) / .38 * 10) % 24), m = Math.floor((h % 1) * 60); return `${String(Math.floor(h)).padStart(2, '0')}:${String(m - m % 5).padStart(2, '0')}`; }
  dispose() { this.moon.dispose(); for (const m of Object.values(this.fl)) { m.removeFromParent(); (m.material as any).dispose(); } }
}
