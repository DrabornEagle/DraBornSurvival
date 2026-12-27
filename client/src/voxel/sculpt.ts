// Canlandırılabilir model örnekleri; örgüler tools/model altında yontulup pişirilir (bkz. paket.ts)
import * as THREE from 'three'; import { entMat, entDepth } from '../render/materials';
export interface Bone { n: string; p: number; o: number[] }
/** geo: tam (menü, portre, yakın bakış), or: orta (oyun kamerası; hatası ekranda bir noktadan küçük), lo: uzak ayrıntı düzeyi (aynı köşeleri paylaşır) */
export interface Model { geo: THREE.BufferGeometry; or: THREE.BufferGeometry; lo: THREE.BufferGeometry; bones: Bone[]; idx: Record<string, number>; h: number; r: number; /** bazalt pullu yüzeyi var mı */ pul?: boolean }
const I4 = new THREE.Matrix4(), QE = new THREE.Euler(0, 0, 0, 'YXZ'), QQ = new THREE.Quaternion(), QS = new THREE.Vector3(), QP = new THREE.Vector3();
/** canlandırılabilir örnek; tek çizim çağrısı */
export class Rig {
  mesh: THREE.Mesh; shadow: THREE.Mesh; mat: THREE.ShaderMaterial; m: THREE.Matrix4[]; rot: Float32Array; off: Float32Array; sc: Float32Array; root = new THREE.Matrix4(); u: any; x = 0; y = 0; z = 0; yaw = 0; pitch = 0; roll = 0; scale = 1; grp = new THREE.Group();
  constructor(public md: Model, shadows = true) { this.mat = entMat(md.pul); this.u = this.mat.uniforms; this.u.uYz.value = md.h > 3 ? Math.pow(3 / md.h, .8) : 1; this.m = this.u.uB.value; const n = md.bones.length; this.rot = new Float32Array(n * 3); this.off = new Float32Array(n * 3); this.sc = new Float32Array(n).fill(1); this.mesh = new THREE.Mesh(md.geo, this.mat); this.shadow = new THREE.Mesh(md.lo, entDepth(this.u.uB, this.u.uDis)); this.shadow.layers.set(1); this.shadow.visible = shadows; for (const o of [this.mesh, this.shadow]) { o.frustumCulled = false; o.matrixAutoUpdate = false; } this.grp.add(this.mesh, this.shadow); this.grp.matrixAutoUpdate = false; }
  /** uzaklığa göre ayrıntı düzeyi */
  lod(k: number) { const g = k > 1 ? this.md.lo : k ? this.md.or : this.md.geo; if (this.mesh.geometry !== g) this.mesh.geometry = g; }
  r(n: string, x: number, y = 0, z = 0) { const i = this.md.idx[n]; if (i === undefined) return; this.rot[i * 3] = x; this.rot[i * 3 + 1] = y; this.rot[i * 3 + 2] = z; }
  add(n: string, x: number, y = 0, z = 0) { const i = this.md.idx[n]; if (i === undefined) return; this.rot[i * 3] += x; this.rot[i * 3 + 1] += y; this.rot[i * 3 + 2] += z; }
  o(n: string, x: number, y = 0, z = 0) { const i = this.md.idx[n]; if (i === undefined) return; this.off[i * 3] = x; this.off[i * 3 + 1] = y; this.off[i * 3 + 2] = z; }
  s(n: string, v: number) { const i = this.md.idx[n]; if (i !== undefined) this.sc[i] = v; }
  zero() { this.rot.fill(0); this.off.fill(0); }
  /** çizilmeyen kemikler (birinci şahıs): konumları korunur, yüzeyleri noktaya iner */
  giz: number[] | null = null;
  update() { this.root.compose(QP.set(this.x, this.y, this.z), QQ.setFromEuler(QE.set(this.pitch, this.yaw, this.roll)), QS.set(this.scale, this.scale, this.scale)); const B = this.md.bones; for (let i = 0; i < B.length; i++) { const b = B[i], k = i * 3, s = this.sc[i]; const L = I4.compose(QP.set(b.o[0] + this.off[k], b.o[1] + this.off[k + 1], b.o[2] + this.off[k + 2]), QQ.setFromEuler(QE.set(this.rot[k], this.rot[k + 1], this.rot[k + 2])), QS.set(s, s, s)); this.m[i].multiplyMatrices(b.p < 0 ? this.root : this.m[b.p], L); } if (this.giz) for (const i of this.giz) { const e = this.m[i].elements; for (let j = 0; j < 11; j++) e[j] *= 1e-4; } this.mat.uniformsNeedUpdate = true; (this.shadow.material as any).uniformsNeedUpdate = true; }
  bone(n: string, out = new THREE.Vector3(), l: number[] = [0, 0, 0]) { return out.set(l[0], l[1], l[2]).applyMatrix4(this.m[this.md.idx[n] ?? 0]); }
  light(sky: number, blk: number) { const v = this.u.uLit.value; v.x += (sky - v.x) * .15; v.y += (blk - v.y) * .15; }
  dispose() { this.mat.dispose(); (this.shadow.material as any).dispose(); this.grp.removeFromParent(); }
}
