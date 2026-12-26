// Tohumlu simplex gürültü + hash yardımcıları (ana iş parçacığı ve worker ortak kullanır)
export const hash2 = (x: number, z: number, s = 0) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const hash3 = (x: number, y: number, z: number, s = 0) => hash2(x + Math.imul(y, 7919), z - Math.imul(y, 104729), s + y);
export class RNG { s: number; constructor(seed: number) { this.s = seed >>> 0 || 1; }
  next() { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  int(a: number, b: number) { return a + Math.floor(this.next() * (b - a + 1)); } range(a: number, b: number) { return a + this.next() * (b - a); } pick<T>(a: T[]) { return a[Math.floor(this.next() * a.length)]; } }
const G = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]);
const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
export class Simplex {
  p = new Uint8Array(512); m = new Uint8Array(512);
  constructor(seed: number) { const r = new RNG(seed), a = new Uint8Array(256); for (let i = 0; i < 256; i++) a[i] = i; for (let i = 255; i > 0; i--) { const j = r.int(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } for (let i = 0; i < 512; i++) { this.p[i] = a[i & 255]; this.m[i] = (this.p[i] % 12) * 3; } }
  n2(x: number, y: number) {
    const { p, m } = this, s = (x + y) * F2, i = Math.floor(x + s), j = Math.floor(y + s), t = (i + j) * G2, x0 = x - i + t, y0 = y - j + t, i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1, x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2, ii = i & 255, jj = j & 255; let n = 0, q = .5 - x0 * x0 - y0 * y0, g;
    if (q > 0) { g = m[ii + p[jj]]; q *= q; n += q * q * (G[g] * x0 + G[g + 1] * y0); } q = .5 - x1 * x1 - y1 * y1; if (q > 0) { g = m[ii + i1 + p[jj + j1]]; q *= q; n += q * q * (G[g] * x1 + G[g + 1] * y1); } q = .5 - x2 * x2 - y2 * y2; if (q > 0) { g = m[ii + 1 + p[jj + 1]]; q *= q; n += q * q * (G[g] * x2 + G[g + 1] * y2); } return 70 * n;
  }
  n3(x: number, y: number, z: number) {
    const { p, m } = this, s = (x + y + z) / 3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) / 6, x0 = x - i + t, y0 = y - j + t, z0 = z - k + t; let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) { if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; } else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; } } else { if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; } else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; } else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } }
    const x1 = x0 - i1 + 1 / 6, y1 = y0 - j1 + 1 / 6, z1 = z0 - k1 + 1 / 6, x2 = x0 - i2 + 1 / 3, y2 = y0 - j2 + 1 / 3, z2 = z0 - k2 + 1 / 3, x3 = x0 - .5, y3 = y0 - .5, z3 = z0 - .5, ii = i & 255, jj = j & 255, kk = k & 255; let n = 0, g, q = .6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (q > 0) { g = m[ii + p[jj + p[kk]]]; q *= q; n += q * q * (G[g] * x0 + G[g + 1] * y0 + G[g + 2] * z0); } q = .6 - x1 * x1 - y1 * y1 - z1 * z1; if (q > 0) { g = m[ii + i1 + p[jj + j1 + p[kk + k1]]]; q *= q; n += q * q * (G[g] * x1 + G[g + 1] * y1 + G[g + 2] * z1); }
    q = .6 - x2 * x2 - y2 * y2 - z2 * z2; if (q > 0) { g = m[ii + i2 + p[jj + j2 + p[kk + k2]]]; q *= q; n += q * q * (G[g] * x2 + G[g + 1] * y2 + G[g + 2] * z2); } q = .6 - x3 * x3 - y3 * y3 - z3 * z3; if (q > 0) { g = m[ii + 1 + p[jj + 1 + p[kk + 1]]]; q *= q; n += q * q * (G[g] * x3 + G[g + 1] * y3 + G[g + 2] * z3); } return 32 * n;
  }
  fbm(x: number, y: number, o: number) { let r = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { r += a * this.n2(x, y); t += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return r / t; }
  ridge(x: number, y: number, o: number) { let r = 0, a = .5, t = 0, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(this.n2(x, y)); n *= n * w; w = Math.min(1, n * 1.6); r += a * n; t += a; a *= .5; x = x * 2.05 + 31.7; y = y * 2.05 + 11.3; } return r / t; }
}
export const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
