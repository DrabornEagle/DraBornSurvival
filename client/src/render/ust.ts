// Sahne üstü yazılar (adlar, can çubukları, hasar sayıları, yön işaretleri): ayrı bir tam ekran tuval yerine sahneyle aynı geçişte, tek çağrıyla çizilir.
// Her yazı bir kez küçük tuvale çizilip ortak dokuya konur; sonraki karelerde yalnızca dörtgeni yazılır.
import * as THREE from 'three';
const S = 1024, N = 420, BEYAZ = [2, 2];
export interface Parca { x: number; y: number; w: number; h: number }
export class Ust {
  tex = new THREE.Texture(); hazir: WebGLTexture | null = null; kay = new Map<string, Parca>(); raf = { x: 8, y: 0, h: 8 }; nesil = 0;
  P = new Float32Array(N * 8); T = new Float32Array(N * 8); C = new Uint8Array(N * 16); n = 0; g = new THREE.BufferGeometry(); m: THREE.Mesh; sc = new THREE.Scene(); cam = new THREE.Camera(); W = 1; H = 1;
  constructor(public r: THREE.WebGLRenderer) {
    const g = this.g, at = (n: string, a: any, k: number, nr = false) => { const b = new THREE.BufferAttribute(a, k, nr); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); }; at('p', this.P, 2); at('t', this.T, 2); at('c', this.C, 4, true); const ix = new Uint16Array(N * 6); for (let i = 0; i < N; i++) ix.set([0, 1, 2, 0, 2, 3].map(v => v + i * 4), i * 6); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
    this.m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { t0: { value: this.tex } }, vertexShader: 'precision highp float;in vec2 p,t;in vec4 c;out vec2 u;out mediump vec4 k;void main(){u=t;k=c;gl_Position=vec4(p,0.,1.);}', fragmentShader: 'precision mediump float;uniform sampler2D t0;in highp vec2 u;in vec4 k;out vec4 o;void main(){o=texture(t0,u)*k;}', transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.matrixAutoUpdate = false; this.sc.add(this.m);
  }
  private kur() { const gl = this.r.getContext() as WebGL2RenderingContext, t = this.hazir = gl.createTexture()!, st = this.r.state as any; st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, S, S); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const p: any = this.r.properties.get(this.tex); p.__webglTexture = t; p.__webglInit = true; p.__version = this.tex.version; this.beyaz(); }
  private yukle(x: number, y: number, k: HTMLCanvasElement) { const gl = this.r.getContext() as WebGL2RenderingContext, st = this.r.state as any; st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D, this.hazir); st.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); st.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); st.pixelStorei(gl.UNPACK_ALIGNMENT, 4); st.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, k); }
  private beyaz() { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); this.yukle(0, 0, c); }
  bosalt() { this.kay.clear(); this.raf = { x: 8, y: 0, h: 8 }; this.nesil++; }
  /** resmi ortak dokuya koyar; doku dolarsa baştan başlar (o karede çizilmiş yazılar bir kare eksik kalabilir) */
  koy(k: string, ciz: () => HTMLCanvasElement): Parca { let p = this.kay.get(k); if (p) return p; if (!this.hazir) this.kur(); const c = ciz(), w = Math.min(S, c.width), h = Math.min(S, c.height), R = this.raf; if (R.x + w + 2 > S) { R.y += R.h + 2; R.x = 0; R.h = 0; } if (R.y + h > S) { this.bosalt(); this.n = 0; R.x = 8; } const q = this.raf; p = { x: q.x, y: q.y, w, h }; q.x += w + 2; q.h = Math.max(q.h, h); this.yukle(p.x, p.y, c); this.kay.set(k, p); return p; }
  bas(W: number, H: number) { this.n = 0; this.W = W; this.H = H; }
  private yaz(x: number, y: number, w: number, h: number, a: number, u0: number, v0: number, u1: number, v1: number, r: number, g: number, b: number, s: number) {
    if (this.n >= N) return; const i = this.n++, P = this.P, T = this.T, C = this.C, o = i * 8, c = Math.cos(a), n = Math.sin(a), X = 2 / this.W, Y = -2 / this.H, hw = w / 2, hh = h / 2;
    for (let k = 0; k < 4; k++) { const dx = k === 1 || k === 2 ? hw : -hw, dy = k > 1 ? hh : -hh; P[o + k * 2] = (x + dx * c - dy * n) * X - 1; P[o + k * 2 + 1] = (y + dx * n + dy * c) * Y + 1; T[o + k * 2] = k === 1 || k === 2 ? u1 : u0; T[o + k * 2 + 1] = k > 1 ? v1 : v0; const q = i * 16 + k * 4; C[q] = r * s * 255; C[q + 1] = g * s * 255; C[q + 2] = b * s * 255; C[q + 3] = s * 255; }
  }
  /** düz renkli dörtgen; x, y orta nokta */
  kutu(x: number, y: number, w: number, h: number, c: number[], s = 1, a = 0) { if (w > 0) { if (!this.hazir) this.kur(); this.yaz(x, y, w, h, a, BEYAZ[0] / S, BEYAZ[1] / S, BEYAZ[0] / S, BEYAZ[1] / S, c[0], c[1], c[2], s); } }
  resim(p: Parca, x: number, y: number, w: number, h: number, s = 1, a = 0) { this.yaz(x, y, w, h, a, p.x / S, p.y / S, (p.x + p.w) / S, (p.y + p.h) / S, 1, 1, 1, s); }
  ciz() { if (!this.n) return; const g = this.g; g.setDrawRange(0, this.n * 6); for (const [k, w] of [['p', 8], ['t', 8], ['c', 16]] as [string, number][]) { const b = g.attributes[k] as THREE.BufferAttribute; b.clearUpdateRanges(); b.addUpdateRange(0, this.n * w); b.needsUpdate = true; } this.r.render(this.sc, this.cam); }
  sil() { this.g.dispose(); (this.m.material as THREE.Material).dispose(); if (this.hazir) (this.r.getContext() as WebGL2RenderingContext).deleteTexture(this.hazir); this.hazir = null; }
}
