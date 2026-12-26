// Ortak arabellekler: birbirine yakın parçaların örgüleri aynı arabelleğe yerleşir ve hepsi tek çağrıyla (çoklu çizim) çizilir.
// Kameraya sırtı dönük yüz yönleri ve görüş dışındaki parçalar listeye hiç girmez; ekrandaki görüntü değişmez, ekran kartının işi azalır.
import * as THREE from 'three';
/** 16 bitlik sıra numarasıyla erişilebilen en çok dörtgen */
export const KAP = 16383;
/** yüzler bu yön sırasıyla dizilir (-y +x +z -x -z +y): görünen yönler çoğunlukla bitişik kalır */
export const YON = [3, 0, 4, 1, 5, 2];
let IX: THREE.BufferAttribute | null = null;
const ix = () => { if (IX) return IX; const a = new Uint16Array(KAP * 6); for (let i = 0; i < KAP; i++) { const o = i * 6, v = i * 4; a[o] = v; a[o + 1] = v + 1; a[o + 2] = v + 2; a[o + 3] = v; a[o + 4] = v + 2; a[o + 5] = v + 3; } return IX = new THREE.BufferAttribute(a, 1); };
/** bir arabellekten bir malzemeyle çizilecek aralıklar */
export class Liste {
  m: any; s = new Int32Array(64); c = new Int32Array(64); n = 0; e = -1; q = 0;
  constructor(g: THREE.BufferGeometry, mat: THREE.Material, golge: boolean, ro: number) { const m: any = this.m = new THREE.Mesh(g, mat); m.isBatchedMesh = true; m._multiDrawInstances = null; m._matricesTexture = m._indirectTexture = m._colorsTexture = null; m._multiDrawStarts = this.s; m._multiDrawCounts = this.c; m._multiDrawCount = 0; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = m.frustumCulled = m.visible = false; m.renderOrder = ro; if (golge) { m.layers.set(1); m.layers.enable(2); } }
  bas() { this.n = this.q = 0; this.e = -1; }
  /** [a, b) dörtgenlerini ekle; öncekine bitişikse aralığı uzat */
  ekle(a: number, b: number) { if (b <= a) return; this.q += b - a; if (a === this.e) this.c[this.n - 1] += (b - a) * 6; else { if (this.n === this.s.length) { const s = new Int32Array(this.n * 2), c = new Int32Array(this.n * 2); s.set(this.s); c.set(this.c); this.m._multiDrawStarts = this.s = s; this.m._multiDrawCounts = this.c = c; } this.s[this.n] = a * 12; this.c[this.n++] = (b - a) * 6; } this.e = b; }
  bit() { this.m._multiDrawCount = this.n; this.m.visible = this.n > 0; }
}
export interface Yer { b: Banka; a: number; n: number }
export class Banka {
  bos: number[][] = [[0, KAP]]; dolu = 0; g = new THREE.BufferGeometry(); l: Record<string, Liste> = {}; bolge = ''; dz: { d: any; w: number }[] = []; yakin = 1e9;
  constructor(public h: Havuz) {
    this.g.setIndex(ix()); this.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); const V = KAP * 4;
    if (h.kare) { const a = new THREE.BufferAttribute(new Uint32Array(V * 3), 3); a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('aD', a); this.dz = [{ d: a, w: 12 }]; }
    else { const p = new THREE.BufferAttribute(new Float32Array(V * 3), 3), b = new THREE.InterleavedBuffer(new Uint8Array(V * 12), 12); p.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); const at = (n: string, k: number, o: number, nr: boolean) => this.g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, k, o, nr)); this.g.setAttribute('position', p); at('aC', 4, 0, true); at('aL', 4, 4, true); at('aT', 4, 8, true); at('aF', 1, 8, false); this.dz = [{ d: p, w: 12 }, { d: b, w: 48 }]; }
    for (const k in h.lis) { const [mat, golge, ro] = h.lis[k]; const L = this.l[k] = new Liste(this.g, mat, golge, ro); (golge ? h.kokG : h.kok).add(L.m); }
  }
  ayir(n: number) { for (let i = 0; i < this.bos.length; i++) { const o = this.bos[i]; if (o[1] - o[0] >= n) { const a = o[0]; o[0] += n; if (o[0] === o[1]) this.bos.splice(i, 1); this.dolu += n; return a; } } return -1; }
  birak(a: number, n: number) { this.dolu -= n; const L = this.bos; let i = 0; while (i < L.length && L[i][0] < a) i++; L.splice(i, 0, [a, a + n]); if (i + 1 < L.length && L[i][1] === L[i + 1][0]) { L[i][1] = L[i + 1][1]; L.splice(i + 1, 1); } if (i && L[i - 1][1] === L[i][0]) { L[i - 1][1] = L[i][1]; L.splice(i, 1); } if (!this.dolu) this.bolge = ''; }
  yaz(a: number, ...v: ArrayLike<number>[]) { this.dz.forEach((d, i) => { d.d.array.set(v[i], a * d.w); d.d.addUpdateRange(a * d.w, v[i].length); d.d.needsUpdate = true; }); }
  sil() { this.g.dispose(); for (const k in this.l) this.l[k].m.removeFromParent(); }
}
/** kare: arazi yüzleri (köşe başına 12 bayt); değilse çim, kart ve su (24 bayt) */
export class Havuz {
  bk: Banka[] = [];
  constructor(public kare: boolean, public lis: Record<string, [THREE.Material, boolean, number]>, public kok: THREE.Object3D, public kokG: THREE.Object3D) { }
  /** aynı 4×4 parçalık bölgenin örgüleri bir arada durur; yer yoksa boş ya da en az dolu arabellek */
  al(cx: number, cz: number, n: number): Yer | null {
    if (!n || n > KAP) return null; const r = (cx >> 2) + ',' + (cz >> 2); let bos: Banka | null = null; for (const b of this.bk) { if (b.bolge === r) { const a = b.ayir(n); if (a >= 0) return { b, a, n }; } else if (!b.bolge && !bos) bos = b; }
    if (!bos && this.bk.length > 40) for (const b of [...this.bk].sort((x, y) => x.dolu - y.dolu)) { const a = b.ayir(n); if (a >= 0) return { b, a, n }; }
    if (!bos) this.bk.push(bos = new Banka(this)); bos.bolge = r; return { b: bos, a: bos.ayir(n), n };
  }
  bas() { for (const b of this.bk) { b.yakin = 1e9; for (const k in b.l) b.l[k].bas(); } }
  bit() { for (const b of this.bk) for (const k in b.l) b.l[k].bit(); }
  sil() { for (const b of this.bk) b.sil(); this.bk = []; }
}
