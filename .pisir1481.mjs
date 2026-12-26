// tools/model/pisir.ts
import fs from "fs";
import v8 from "v8";

// tools/model/orgu.ts
import { MeshoptSimplifier as S } from "meshoptimizer/simplifier";
import { MeshoptEncoder as E } from "meshoptimizer/encoder";

// tools/model/vox.ts
var K = 3;
var Vox = class {
  /** x,z ortalanmış; y: y0..y0+h (birim ızgara; iç çözünürlük K katı) */
  constructor(w, h, l2, y0 = 0) {
    this.w = w;
    this.h = h;
    this.l = l2;
    this.y0 = y0;
    w = this.w = Math.ceil(w);
    h = this.h = Math.ceil(h);
    l2 = this.l = Math.ceil(l2);
    this.y0 = Math.floor(y0);
    this.W = w * K;
    this.H = h * K;
    this.L = l2 * K;
    this.d = new Uint8Array(this.W * this.H * this.L);
    this.hx = w / 2;
    this.hz = l2 / 2;
  }
  w;
  h;
  l;
  y0;
  d;
  hx;
  hz;
  W;
  H;
  L;
  mats = [null];
  ix = /* @__PURE__ */ new Map();
  m(hex, o = {}) {
    const k = hex + JSON.stringify(o);
    let i = this.ix.get(k);
    if (i) return i;
    const c = typeof hex === "string" ? [1, 3, 5].map((a) => parseInt(hex.slice(a, a + 2), 16)) : hex;
    i = this.mats.push({ c, e: o.e || 0, r: o.r ?? 0.8, m: o.m || 0, v: o.v ?? 0.1 }) - 1;
    this.ix.set(k, i);
    return i;
  }
  each(f, b) {
    const c = (v, m) => Math.max(0, Math.min(m, v)), F7 = (v) => Math.floor(v * K + 1e-6), C3 = (v) => Math.ceil(v * K - 1e-6), { W: W2, H, L } = this;
    const x0 = b ? c(F7(b[0] + this.hx), W2) : 0, x1 = b ? c(C3(b[1] + this.hx), W2) : W2, y0 = b ? c(F7(b[2] - this.y0), H) : 0, y1 = b ? c(C3(b[3] - this.y0), H) : H, z0 = b ? c(F7(b[4] + this.hz), L) : 0, z1 = b ? c(C3(b[5] + this.hz), L) : L;
    for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) f((x + 0.5) / K - this.hx, (y + 0.5) / K + this.y0, (z + 0.5) / K - this.hz, (y * L + z) * W2 + x);
    return this;
  }
  fill(p, m, b) {
    return this.each((x, y, z, i) => {
      if (p(x, y, z)) this.d[i] = m;
    }, b);
  }
  on(p, m, b) {
    return this.each((x, y, z, i) => {
      if (this.d[i] && p(x, y, z)) this.d[i] = m;
    }, b);
  }
  cut(p, b) {
    return this.each((x, y, z, i) => {
      if (this.d[i] && p(x, y, z)) this.d[i] = 0;
    }, b);
  }
  ell(cx, cy, cz, rx, ry, rz, m, p) {
    return this.fill((x, y, z) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1 && (!p || p(x, y, z)), m, [cx - rx, cx + rx, cy - ry, cy + ry, cz - rz, cz + rz]);
  }
  box(x0, x1, y0, y1, z0, z1, m, rd = 0) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2;
    return this.fill((x, y, z) => {
      const a = Math.max(Math.abs(x - cx) - hx + rd, 0), b = Math.max(Math.abs(y - cy) - hy + rd, 0), c = Math.max(Math.abs(z - cz) - hz + rd, 0);
      return Math.abs(x - cx) < hx && Math.abs(y - cy) < hy && Math.abs(z - cz) < hz && (!rd || a * a + b * b + c * c <= rd * rd);
    }, m, [x0, x1, y0, y1, z0, z1]);
  }
  cap(a, b, r0, r1, m) {
    r0 = Math.max(r0, 0.42);
    r1 = Math.max(r1, 0.42);
    const R2 = Math.max(r0, r1), ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
    return this.fill((x, y, z) => {
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2]) / L)), r = r0 + (r1 - r0) * t;
      return (x - a[0] - ab[0] * t) ** 2 + (y - a[1] - ab[1] * t) ** 2 + (z - a[2] - ab[2] * t) ** 2 <= r * r;
    }, m, [Math.min(a[0], b[0]) - R2, Math.max(a[0], b[0]) + R2, Math.min(a[1], b[1]) - R2, Math.max(a[1], b[1]) + R2, Math.min(a[2], b[2]) - R2, Math.max(a[2], b[2]) + R2]);
  }
  chain(pts, r0, r1, m) {
    const n = pts.length, q = [], S2 = n > 2 ? 5 : 1;
    for (let i = 0; i < n - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)];
      for (let j = 0; j < S2; j++) {
        const t = j / S2;
        q.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
      }
    }
    q.push(pts[n - 1]);
    for (let i = 0; i < q.length - 1; i++) {
      const a = i / (q.length - 1), b = (i + 1) / (q.length - 1);
      this.cap(q[i], q[i + 1], r0 + (r1 - r0) * a, r0 + (r1 - r0) * b, m);
    }
    return this;
  }
  /** tek birimlik nokta: küçük küre */
  px(x, y, z, m) {
    const X2 = Math.floor(x + this.hx) + 0.5 - this.hx, Y2 = Math.floor(y - this.y0) + 0.5 + this.y0, Z = Math.floor(z + this.hz) + 0.5 - this.hz;
    return this.ell(X2, Y2, Z, 0.66, 0.66, 0.66, m);
  }
  nok(x, y, z, m) {
    const a = Math.floor((x + this.hx) * K), b = Math.floor((y - this.y0) * K), c = Math.floor((z + this.hz) * K);
    if (a >= 0 && b >= 0 && c >= 0 && a < this.W && b < this.H && c < this.L) this.d[(b * this.L + c) * this.W + a] = m;
    return this;
  }
  sym() {
    const { W: W2, H, L } = this;
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W2 >> 1; x++) this.d[(y * L + z) * W2 + x] = this.d[(y * L + z) * W2 + W2 - 1 - x];
    return this;
  }
  /** yalnızca yüzeydeki (z+ yönünde ilk) hücreleri boya — yüz/kumaş deseni; boya yarım birim derine iner */
  front(p) {
    const { W: W2, H, L } = this;
    for (let y = 0; y < H; y++) for (let x = 0; x < W2; x++) {
      const m = p((x + 0.5) / K - this.hx, (y + 0.5) / K + this.y0);
      if (!m) continue;
      for (let z = L - 1; z >= 0; z--) {
        const i = (y * L + z) * W2 + x;
        if (this.d[i]) {
          for (let q = 0; q < K && this.d[i - q * W2]; q++) this.d[i - q * W2] = m;
          break;
        }
      }
    }
    return this;
  }
};
function model(bones, parts, scale) {
  const idx = {};
  const B2 = bones.map(([n, p, o], i) => {
    idx[n] = i;
    return { n, p: p === null ? -1 : idx[p], o: o.map((v) => v * scale) };
  });
  return { bones: B2, idx, parts: parts.map(([b, v, at = [0, 0, 0], s2 = 1, rot]) => ({ v, bone: idx[b], at, s: s2, rot })), scale };
}

// client/src/core/noise.ts
var hash2 = (x, z, s2 = 0) => {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s2, 1274126177);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  h = Math.imul(h ^ h >>> 15, 2246822519);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
var hash3 = (x, y, z, s2 = 0) => hash2(x + Math.imul(y, 7919), z - Math.imul(y, 104729), s2 + y);
var G = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]);
var F2 = 0.5 * (Math.sqrt(3) - 1);
var G2 = (3 - Math.sqrt(3)) / 6;

// tools/model/gurultu.ts
var s = (t) => t * t * (3 - 2 * t);
var l = (a, b, t) => a + (b - a) * t;
var vnoise3 = (x, y, z) => {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = s(x - a), v = s(y - b), w = s(z - c), h = (i, j, k) => hash3(a + i, b + j, c + k, 77);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
};
var zit = (v) => Math.max(0, Math.min(0.9999, (v - 0.5) * 1.75 + 0.5));
var vn3 = (x, y, z, s2 = 0) => zit(vnoise3(x * 0.42 + s2 * 7.3, y * 0.42 + s2 * 3.1, z * 0.42 - s2 * 5.7));
var vn2 = (x, z, s2 = 0) => zit(vnoise3(x * 0.55 + s2 * 7.3, s2 * 3.1 + 0.5, z * 0.55 - s2 * 5.7));

// tools/model/orgu.ts
var bos = () => ({ p: [], n: [], m: [], b: [], ao: [], sh: [], i: [] });
function voxOrgu(v, mo, serbest = 0.85) {
  const { W: W2, H, L, d } = v, X2 = W2 + 1, Z = L + 1, id = new Int32Array(X2 * Z * (H + 1)).fill(-1), P = [], Q = [], M = [];
  const vx = (x, y, z) => {
    const k = (y * Z + z) * X2 + x;
    let i = id[k];
    if (i < 0) {
      i = id[k] = P.length / 3;
      P.push(x, y, z);
    }
    return i;
  };
  const at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W2 || y >= H || z >= L ? 0 : d[(y * L + z) * W2 + x];
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
    const m = d[(y * L + z) * W2 + x];
    if (!m) continue;
    const f = (a, b, c, e) => {
      Q.push(vx(x + a[0], y + a[1], z + a[2]), vx(x + b[0], y + b[1], z + b[2]), vx(x + c[0], y + c[1], z + c[2]), vx(x + e[0], y + e[1], z + e[2]));
      M.push(m);
    };
    if (!at(x + 1, y, z)) f([1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]);
    if (!at(x - 1, y, z)) f([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]);
    if (!at(x, y + 1, z)) f([0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]);
    if (!at(x, y - 1, z)) f([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]);
    if (!at(x, y, z + 1)) f([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]);
    if (!at(x, y, z - 1)) f([0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]);
  }
  const n = P.length / 3, O2 = Float32Array.from(P), p = Float32Array.from(P), ne = M.length * 4, EA = new Uint32Array(ne), EB = new Uint32Array(ne), ek = new Uint8Array(n * 3), b0 = new Int32Array(n).fill(-1), b1 = new Int32Array(n).fill(-1), bc = new Uint8Array(n);
  for (let q = 0; q < M.length; q++) for (let k = 0; k < 4; k++) {
    const a = Q[q * 4 + k], b = Q[q * 4 + (k + 1) % 4], ax = P[a * 3] !== P[b * 3] ? 0 : P[a * 3 + 1] !== P[b * 3 + 1] ? 1 : 2, lo = P[a * 3 + ax] < P[b * 3 + ax] ? a : b, ky = lo * 3 + ax;
    EA[q * 4 + k] = a;
    EB[q * 4 + k] = b;
    if (!ek[ky]) ek[ky] = M[q];
    else if (ek[ky] !== M[q]) {
      ek[ky] = M[q];
      for (const [u, w] of [[a, b], [b, a]]) if (b0[u] !== w && b1[u] !== w) {
        if (!bc[u]) b0[u] = w;
        else if (bc[u] === 1) b1[u] = w;
        bc[u]++;
      }
    }
  }
  const sm = new Float32Array(n * 3), ct = new Float32Array(n), cek = (i, x, y, z, w, lim) => {
    for (let e = 0, g = x; e < 3; e++, g = e === 1 ? y : z) {
      const k = i * 3 + e, o2 = O2[k], q = p[k] + (g - p[k]) * w;
      p[k] = q < o2 - lim ? o2 - lim : q > o2 + lim ? o2 + lim : q;
    }
  };
  const pass = (w, lim) => {
    sm.fill(0);
    ct.fill(0);
    for (let e = 0; e < ne; e++) {
      const a = EA[e] * 3, b = EB[e] * 3;
      sm[a] += p[b];
      sm[a + 1] += p[b + 1];
      sm[a + 2] += p[b + 2];
      ct[EA[e]]++;
    }
    for (let i = 0; i < n; i++) if (ct[i]) cek(i, sm[i * 3] / ct[i], sm[i * 3 + 1] / ct[i], sm[i * 3 + 2] / ct[i], w, lim);
  };
  const sinir = (w, lim) => {
    const t = p.slice();
    for (let i = 0; i < n; i++) if (bc[i] === 2) {
      const a = b0[i] * 3, b = b1[i] * 3;
      cek(i, (t[a] + t[b]) / 2, (t[a + 1] + t[b + 1]) / 2, (t[a + 2] + t[b + 2]) / 2, w, lim);
    }
  };
  for (let i = 0; i < 14; i++) pass(0.6, serbest);
  for (let i = 0; i < 10; i++) {
    sinir(0.55, serbest * 1.5);
    if (i % 3 === 2) pass(0.25, serbest);
  }
  const N2 = new Float32Array(n * 3), nq = (q) => {
    const a = Q[q * 4] * 3, b = Q[q * 4 + 1] * 3, c = Q[q * 4 + 2] * 3, e = Q[q * 4 + 3] * 3;
    const u = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]], w = [p[e] - p[b], p[e + 1] - p[b + 1], p[e + 2] - p[b + 2]];
    return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  };
  for (let q = 0; q < M.length; q++) {
    const f = nq(q);
    for (let k = 0; k < 4; k++) for (let e = 0; e < 3; e++) N2[Q[q * 4 + k] * 3 + e] += f[e];
  }
  const SX = W2 + 1, SZ = L + 1, T2 = new Float32Array(SX * SZ * (H + 1));
  for (let y = 1; y <= H; y++) for (let z = 1; z <= L; z++) {
    let r = 0;
    for (let x = 1; x <= W2; x++) {
      r += d[((y - 1) * L + z - 1) * W2 + x - 1] ? 1 : 0;
      const k = (y * SZ + z) * SX + x;
      T2[k] = r + T2[k - SX] + T2[k - SX * SZ] - T2[k - SX * SZ - SX];
    }
  }
  const cl2 = (a, m) => Math.max(0, Math.min(m, a)), sum = (x, y, z, R2) => {
    const a = cl2(Math.round(x - R2), W2), b = cl2(Math.round(x + R2), W2), c = cl2(Math.round(y - R2), H), e = cl2(Math.round(y + R2), H), f = cl2(Math.round(z - R2), L), g = cl2(Math.round(z + R2), L), t = (q, w, r) => T2[(w * SZ + r) * SX + q];
    return (t(b, e, g) - t(a, e, g) - t(b, c, g) - t(b, e, f) + t(a, c, g) + t(a, e, f) + t(b, c, f) - t(a, c, f)) / (2 * R2) ** 3;
  };
  const o = bos(), key = /* @__PURE__ */ new Map(), out = (i, m) => {
    const k = i * 256 + m;
    let j = key.get(k);
    if (j === void 0) {
      j = o.m.length;
      key.set(k, j);
      const l2 = Math.hypot(N2[i * 3], N2[i * 3 + 1], N2[i * 3 + 2]) || 1, nx = N2[i * 3] / l2, ny = N2[i * 3 + 1] / l2, nz = N2[i * 3 + 2] / l2, x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      let oc = 0;
      for (const [R2, w] of [[2 * K / 2, 0.5], [2 * K, 0.5]]) oc += w * Math.max(0, sum(x + nx * R2, y + ny * R2, z + nz * R2, R2));
      const mt2 = v.mats[m], ux = x / K, uy = y / K, uz = z / K;
      o.p.push(ux - v.hx, uy + v.y0, uz - v.hz);
      o.n.push(nx, ny, nz);
      o.m.push(mo[m]);
      o.b.push(0);
      o.ao.push(Math.max(0.12, 1 - oc * 1.35));
      o.sh.push((1 + (vnoise3(ux * 0.42, uy * 0.42, uz * 0.42) - 0.5) * mt2.v * 2.2) * (0.94 + 0.1 * (y / H)));
    }
    return j;
  };
  for (let q = 0; q < M.length; q++) {
    const a = [0, 1, 2, 3].map((k) => out(Q[q * 4 + k], M[q])), g = (i, j) => {
      const u = Q[q * 4 + i] * 3, w = Q[q * 4 + j] * 3;
      return Math.hypot(p[u] - p[w], p[u + 1] - p[w + 1], p[u + 2] - p[w + 2]);
    };
    if (g(0, 2) <= g(1, 3)) o.i.push(a[0], a[1], a[2], a[0], a[2], a[3]);
    else o.i.push(a[1], a[2], a[3], a[1], a[3], a[0]);
  }
  return o;
}
function ekle(a, b, bone, at = [0, 0, 0], s2 = 1, rot) {
  const base = a.m.length;
  let R2 = null;
  if (rot) {
    const [x, y, z] = rot, c = Math.cos, q = Math.sin, a1 = c(x), b1 = q(x), c1 = c(y), d1 = q(y), e1 = c(z), f1 = q(z);
    R2 = [c1 * e1, -c1 * f1, d1, a1 * f1 + b1 * e1 * d1, a1 * e1 - b1 * f1 * d1, -b1 * c1, b1 * f1 - a1 * e1 * d1, b1 * e1 + a1 * f1 * d1, a1 * c1];
  }
  const T2 = (v, i) => {
    const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2];
    return R2 ? [R2[0] * x + R2[1] * y + R2[2] * z, R2[3] * x + R2[4] * y + R2[5] * z, R2[6] * x + R2[7] * y + R2[8] * z] : [x, y, z];
  };
  for (let i = 0; i < b.m.length; i++) {
    const p = T2(b.p, i), n = T2(b.n, i);
    a.p.push(p[0] * s2 + at[0], p[1] * s2 + at[1], p[2] * s2 + at[2]);
    a.n.push(...n);
    a.m.push(b.m[i]);
    a.b.push(bone);
    a.ao.push(b.ao[i]);
    a.sh.push(b.sh[i]);
  }
  for (const i of b.i) a.i.push(base + i);
}
function sade(o, err, hedef = 0, ind) {
  const n = o.m.length, bp = Float32Array.from(o.p);
  for (let i = 0; i < n; i++) bp[i * 3] += o.b[i] * 512;
  const A = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) {
    A[i * 5] = o.n[i * 3];
    A[i * 5 + 1] = o.n[i * 3 + 1];
    A[i * 5 + 2] = o.n[i * 3 + 2];
    A[i * 5 + 3] = o.ao[i];
    A[i * 5 + 4] = o.sh[i];
  }
  const w = err * 0.55;
  const [r] = S.simplifyWithAttributes(ind || Uint32Array.from(o.i), bp, 3, A, 5, [w, w, w, w * 0.8, w * 0.7], null, hedef * 3, err, ["ErrorAbsolute", "Prune"]);
  return r;
}
function parca(k, o, mats2, scale, e0, e1, ek = {}, b0 = 1e9, b1 = 1e9, hz) {
  const but = (e, n2) => {
    let r = sade(o, e, 0, a);
    for (let i = 0; i < 14 && r.length > n2 * 3; i++) r = sade(o, e *= 1.28, 0, r);
    return r;
  };
  let a;
  a = hz ? hz[0] : but(e0, b0);
  const b = hz ? hz[1] : but(e1, b1);
  const map = new Int32Array(o.m.length).fill(-1);
  let n = 0;
  const ord = [], s0 = opt(a), s1 = opt(b);
  for (const s2 of [s0, s1]) for (const i of s2) if (map[i] < 0) {
    map[i] = n++;
    ord.push(i);
  }
  const used = [...new Set(ord.map((i) => o.m[i]))], mm = new Map(used.map((m, i) => [m, i]));
  let q = 1e-6;
  for (const i of ord) for (let e = 0; e < 3; e++) q = Math.max(q, Math.abs(o.p[i * 3 + e]));
  const V = new Uint8Array(n * 16), D2 = new DataView(V.buffer), c8 = (x) => Math.max(0, Math.min(255, Math.round(x)));
  ord.forEach((i, j) => {
    const at = j * 16;
    for (let e = 0; e < 3; e++) D2.setInt16(at + e * 2, Math.round(o.p[i * 3 + e] / q * 32767), true);
    V[at + 6] = o.b[i];
    V[at + 7] = mm.get(o.m[i]);
    for (let e = 0; e < 3; e++) D2.setInt8(at + 8 + e, Math.round(Math.max(-1, Math.min(1, o.n[i * 3 + e])) * 127));
    V[at + 11] = c8(o.ao[i] * 255);
    V[at + 12] = c8(o.sh[i] * 128);
  });
  const I2 = (s2) => {
    if (!s2.length) return new Uint8Array(0);
    const r = new Uint32Array(s2.length);
    for (let i = 0; i < s2.length; i++) r[i] = map[s2[i]];
    return E.encodeIndexBuffer(new Uint8Array(r.buffer), r.length, 4);
  };
  const mk = (m) => JSON.stringify([m.s || m.c.map(Math.round), +m.e.toFixed(2), +m.r.toFixed(2), +m.m.toFixed(2), m.s ? m.c : 0]);
  return { k, n, i: s0.length, j: s1.length, q: q * scale, mats: used.map((m) => mk(mats2[m])), v: E.encodeVertexBuffer(V, n, 16), a: I2(s0), b: I2(s1), ek };
}
function paketle(L, ek = {}) {
  const mats2 = [], mx = /* @__PURE__ */ new Map(), data = [];
  let at = 0;
  const put = (b) => {
    const o = at;
    data.push(b);
    at += b.length;
    return [o, b.length];
  };
  const l2 = L.map((p) => ({ k: p.k, n: p.n, i: p.i, j: p.j, q: [+p.q.toPrecision(7)], mt: p.mats.map((m) => {
    let i = mx.get(m);
    if (i === void 0) {
      i = mats2.push(m) - 1;
      mx.set(m, i);
    }
    return i;
  }), o: [...put(p.v), ...put(p.a), ...put(p.b)], ...p.ek }));
  const j = Buffer.from(JSON.stringify({ m: mats2.map((x) => JSON.parse(x)), l: l2, ...ek })), h = Buffer.alloc(4);
  h.writeUInt32LE(j.length);
  return Buffer.concat([h, j, ...data]);
}
var opt = (i) => {
  if (!i.length) return i;
  const c = i.slice(), [rm] = E.reorderMesh(c, true, false), inv = new Uint32Array(rm.length);
  for (let v = 0; v < rm.length; v++) if (rm[v] !== 4294967295) inv[rm[v]] = v;
  return c.map((x) => inv[x]);
};
var hazir = () => Promise.all([S.ready, E.ready]);
function hamPaket(k, h, e0, e1, b0, b1) {
  const o = bos(), mats2 = [];
  const mx = /* @__PURE__ */ new Map(), seen = /* @__PURE__ */ new Map();
  for (const { v, bone, at, s: s2, rot } of h.parts) {
    let g = seen.get(v);
    if (!g) {
      const mo = v.mats.map((m) => {
        if (!m) return 0;
        const q = JSON.stringify(m);
        let i = mx.get(q);
        if (i === void 0) {
          i = mats2.push(m) - 1;
          mx.set(q, i);
        }
        return i;
      });
      g = voxOrgu(v, mo);
      seen.set(v, g);
    }
    ekle(o, g, bone, at, s2, rot);
  }
  const w = h.bones.map((b) => [...b.o]);
  h.bones.forEach((b, i) => {
    if (b.p >= 0) for (let e = 0; e < 3; e++) w[i][e] += w[b.p][e];
  });
  let mx1 = 0, r = 0;
  for (let i = 0; i < o.m.length; i++) {
    const c = w[o.b[i]];
    mx1 = Math.max(mx1, o.p[i * 3 + 1] * h.scale + c[1]);
    r = Math.max(r, Math.hypot(o.p[i * 3] * h.scale + c[0], o.p[i * 3 + 2] * h.scale + c[2]));
  }
  return parca(k, o, mats2, h.scale, e0, e1, { b: h.bones.map((b) => [b.n, b.p, ...b.o.map((x) => +x.toFixed(4))]), h: +mx1.toFixed(4), r: +r.toFixed(4) }, b0, b1);
}

// tools/model/yaratik.ts
var crack = (x, y, z, s2 = 1, w = 0.13) => Math.abs(Math.sin(x * 0.42 * s2 + Math.sin(z * 0.5 * s2) * 1.6 + y * 0.2 * s2) + Math.sin(y * 0.47 * s2 + Math.cos(x * 0.39 * s2 + z * 0.3 * s2) * 1.4)) < w;
var HB = (hp, sh, sw, ul, fl, tl, ll, hw) => [["hips", null, [0, hp, 0]], ["torso", "hips", [0, 0, 0]], ["head", "torso", [0, tl, 0]], ["armR", "torso", [-sw, sh, 0]], ["foreR", "armR", [0, -ul, 0]], ["handR", "foreR", [0, -fl, 0]], ["armL", "torso", [sw, sh, 0]], ["foreL", "armL", [0, -ul, 0]], ["handL", "foreL", [0, -fl, 0]], ["legR", "hips", [-hw, 0, 0]], ["shinR", "legR", [0, -ll, 0]], ["legL", "hips", [hw, 0, 0]], ["shinL", "legL", [0, -ll, 0]]];
function husk(k) {
  const P = { curuk: ["#7d8f6a", "#5c6b4e", "#4b3f52", "#ffb03a", "#8fb84a"], kum: ["#cdb185", "#a5875c", "#7a5a3c", "#45f0d0", "#e8d6a8"], ayaz: ["#9fc4d8", "#6f98b4", "#3f5778", "#8fe9ff", "#e4f6ff"] }[k];
  const t = new Vox(26, 22, 20, -4), s2 = t.m(P[0], { v: 0.16 }), d = t.m(P[1], { v: 0.18 }), c = t.m(P[2], { v: 0.16 }), x5 = t.m(P[4], { v: 0.25 }), bn = t.m("#e6dcc0"), dk = t.m("#1a1218");
  t.fill((x, y, z) => {
    const q = y / 13;
    return y >= 0 && y < 13 && Math.pow(Math.abs(x - Math.sin(y * 0.3) * 0.6) / (4 + 2.2 * q), 3) + Math.pow(Math.abs(z) / (2.7 + q * 0.9), 2.6) < 1;
  }, s2);
  t.on((x, y, z) => !(x > 0.4 && y < 8.4 && z > 0) && (y > 1.5 + 2.4 * vn2(x, z, 3) || y < 1), c);
  t.on((x, y, z) => x > 0.4 && x < 4.6 && y > 2 && y < 8.4 && z > 0, dk);
  t.on((x, y, z) => x > 0.4 && x < 4.6 && y > 2 && y < 8.4 && z > 0 && Math.floor(y) % 2 === 0, bn);
  if (k === "curuk") {
    t.ell(-4.6, 13, -1, 3.4, 2, 3, x5);
    for (const [a, b, h2, r] of [[-5, -1, 17, 2.2], [-3, -3, 15.4, 1.6], [-6.4, 1.4, 15, 1.3]]) {
      t.cap([a, 13, b], [a, h2, b], 0.7, 0.6, bn);
      t.ell(a, h2, b, r, r * 0.62, r, t.m("#d2543a", { v: 0.15 }), (x, y) => y > h2 - 0.6);
    }
  }
  if (k === "kum") t.on((x, y, z) => Math.floor(y + x * 0.35 + 40) % 3 === 0, x5);
  if (k === "ayaz") for (let i = 0; i < 7; i++) t.cap([i * 1.7 - 5, 12, -1 - i % 2], [i * 2.3 - 7, 15 + i * 37 % 4, -3], 1.1, 0.3, t.m("#bdf3ff", { e: 0.35, r: 0.15 }));
  const h = new Vox(22, 22, 22, -4), hs = h.m(P[0], { v: 0.14 }), hd = h.m(P[1], { v: 0.16 }), ey = h.m(P[3], { e: 1, v: 0 }), hb = h.m("#17101a"), te = h.m("#efe6c8"), hx = h.m(P[4], { v: 0.25 });
  h.fill((x, y, z) => y > 0 && y < 11 && Math.pow(Math.abs(x) / 5.3, 3) + Math.pow(Math.abs(z) / 5.2, 3) + Math.pow(Math.abs(y - 5.6) / 5.5, 4) < 1, hs);
  h.on((x, y, z) => vn3(x * 0.6, y * 0.6, z * 0.6, 5) > 0.66, hd);
  h.box(-3.8, 3.8, -2.6, 0, -1, 5, hd, 1);
  h.cut((x, y, z) => z > 1 && y > 0.1 && y < 2.4 && Math.abs(x) < 3.4);
  h.box(-3.4, 3.4, 0, 2.4, -1, 2, hb);
  for (const a of [-2.5, -0.5, 1.5]) {
    h.px(a, 2, 4.4, te);
    h.px(a + 1, 0.2, 4.4, te);
  }
  h.front((x, y) => Math.abs(Math.abs(x) - 2.6) < 1.6 && y > 4 && y < 7.4 ? Math.hypot(Math.abs(x) - 2.5, y - 5.5) < 1.1 ? ey : hb : 0);
  if (k === "curuk") {
    h.fill((x, y, z) => {
      const o = Math.pow(Math.abs(x) / 5.9, 3) + Math.pow(Math.abs(z) / 5.8, 3) + Math.pow(Math.abs(y - 5.6) / 6.2, 3);
      return o < 1 && y > 8.4 + 2 * vn2(x, z, 8) && x > -4;
    }, hx);
    h.ell(3.4, 11.4, -1, 2.4, 1.5, 2.4, h.m("#d2543a", { v: 0.15 }));
  }
  if (k === "kum") {
    h.on((x, y, z) => Math.floor(y - x * 0.3 + 40) % 3 === 0 && !(z > 3 && y < 7.4 && y > 4), hx);
    h.fill((x, y, z) => x > 4 && x < 8 && Math.abs(z) < 1 && y < 7 && y > 2 - x * 0.4, hx);
  }
  if (k === "ayaz") for (let i = 0; i < 9; i++) h.cap([Math.sin(i * 1.4) * 3.6, 10, Math.cos(i * 1.4) * 3.6], [Math.sin(i * 1.4) * 5.4, 13 + i % 3 * 1.6, Math.cos(i * 1.4) * 5.4], 1.1, 0.3, h.m("#bdf3ff", { e: 0.35, r: 0.15 }));
  const u = new Vox(10, 14, 10, -10), us = u.m(P[0], { v: 0.16 }), uc3 = u.m(P[2], { v: 0.16 });
  u.box(-2.1, 2.1, -8, 1.5, -2.1, 2.1, us, 1.3);
  u.on((x, y, z) => y > -3 - 3 * vn2(x, z), uc3);
  const f = new Vox(12, 18, 12, -15), fs2 = f.m(P[0], { v: 0.16 }), cl2 = f.m(k === "ayaz" ? "#bdf3ff" : "#3a2c2c", { e: k === "ayaz" ? 0.35 : 0 });
  f.box(-1.9, 1.9, -9, 0.8, -1.9, 1.9, fs2, 1);
  f.on((x, y, z) => vn3(x, y, z) > 0.8, f.m(P[1]));
  f.box(-2.3, 2.3, -11, -8, -2, 2.2, fs2, 1);
  for (const a of [-1.7, 0, 1.7]) f.cap([a, -11, 0.6], [a * 1.2, -13.6, 1.6], 0.7, 0.4, cl2);
  const l2 = new Vox(10, 14, 10, -10), lc = l2.m(P[2], { v: 0.18 });
  l2.box(-2.5, 2.5, -8, 1.4, -2.5, 2.5, lc, 1.2);
  const n = new Vox(12, 14, 16, -10);
  const nc = n.m(P[2], { v: 0.18 }), ns = n.m(P[0], { v: 0.15 });
  n.box(-2.2, 2.2, -8, 0.8, -2.2, 2.2, nc, 1);
  n.on((x, y, z) => y < -2.6 - 2.5 * vn2(x, z, 2), ns);
  n.box(-2.5, 2.5, -9, -6.6, -2.5, 4.6, ns, 1);
  return model(HB(17, 10.6, 7.6, 7.4, 9.5, 13, 8, 2.9), [["torso", t], ["head", h], ["armR", u], ["foreR", f], ["armL", u], ["foreL", f], ["legR", l2], ["shinR", n], ["legL", l2], ["shinL", n]], 0.045);
}
function boneArcher() {
  const b = "#e2d6b8", b2 = "#a89878", t = new Vox(24, 22, 16, -4), m = t.m(b, { v: 0.1 }), d = t.m(b2), cl2 = t.m("#6a2f4a", { v: 0.2 }), em = t.m("#b06bff", { e: 0.9 });
  t.cap([0, 0, 0], [0, 13, 0], 1, 1.1, d);
  for (let i = 0; i < 4; i++) t.fill((x, y, z) => {
    const q = Math.pow(Math.abs(x) / (4.7 + (i === 2 ? 0.6 : 0)), 2.5) + Math.pow(Math.abs(z) / 3.5, 2.5);
    return q < 1 && q > 0.52 && Math.abs(y - 4.4 - i * 2.4 + Math.abs(x) * 0.16) < 0.75 && !(z > 1 && Math.abs(x) < 0.7);
  }, m);
  t.box(-3.6, 3.6, -0.6, 2, -2.2, 2.2, m, 1.2);
  t.cap([-7, 12, 0], [7, 12, 0], 1.1, 1.1, m);
  t.fill((x, y, z) => {
    const o = Math.hypot(x / 7.6, z / 4.9);
    return o < 1 && o > 0.7 && y > 9.4 - 4 * vn2(x, z, 6) && y < 13.4 && z < 3;
  }, cl2);
  t.ell(0, 7, 0, 1.5, 1.7, 1.5, em);
  const h = new Vox(20, 20, 20, -4), hm = h.m(b, { v: 0.08 }), hk = h.m("#120c18"), e = h.m("#b06bff", { e: 1, v: 0 }), hc = h.m("#6a2f4a", { v: 0.2 });
  h.ell(0, 6, -0.4, 5, 5, 5.2, hm);
  h.box(-3, 3, -1.4, 3, 0, 4.6, hm, 1);
  h.front((x, y) => Math.hypot(Math.abs(x) - 2.2, (y - 5.4) * 0.9) < 1.55 ? Math.hypot(Math.abs(x) - 2.2, y - 5.4) < 0.8 ? e : hk : Math.abs(x) < 0.8 && y > 2.6 && y < 4 ? hk : y > -0.2 && y < 1.7 && Math.abs(x) < 3 && Math.floor(x + 10) % 2 === 0 ? hk : 0);
  h.fill((x, y, z) => {
    const o = Math.pow(Math.abs(x) / 6.2, 3) + Math.pow(Math.abs(z + 0.8) / 6.2, 3) + Math.pow(Math.abs(y - 6) / 6.2, 3);
    return o < 1 && (z < 0 || y > 9.6) && !(z > 2.4 && y < 9.6);
  }, hc);
  const u = new Vox(8, 14, 8, -10);
  u.cap([0, 1, 0], [0, -7, 0], 1.2, 1, u.m(b));
  u.ell(0, 0, 0, 1.8, 1.8, 1.8, u.m(b2));
  const f = new Vox(8, 16, 8, -13);
  f.cap([-0.8, 0, 0], [-0.5, -8, 0], 0.7, 0.7, f.m(b));
  f.cap([0.9, 0, 0], [0.6, -8, 0], 0.7, 0.7, f.m(b2));
  f.box(-1.6, 1.6, -11, -8, -1.4, 1.4, f.m(b), 0.6);
  const l2 = new Vox(8, 14, 8, -10);
  l2.cap([0, 0, 0], [0, -7.6, 0], 1.4, 1.1, l2.m(b));
  const n = new Vox(10, 14, 12, -10);
  n.cap([0, 0, 0], [0, -8, 0], 1.3, 0.9, n.m(b));
  n.box(-1.7, 1.7, -9, -7.4, -1.6, 4, n.m(b2), 0.8);
  return model(HB(17, 11.6, 6.8, 7.4, 9.5, 14, 8, 2.4), [["torso", t], ["head", h], ["armR", u], ["foreR", f], ["armL", u], ["foreL", f], ["legR", l2], ["shinR", n], ["legL", l2], ["shinL", n]], 0.045);
}
function spider(k = 0) {
  const C3 = [["#3b2a4a", "#5b3d6e", "#ff3b5c"], ["#c9a25e", "#8c6637", "#2fe8d4"], ["#cfe6f2", "#7fa9c8", "#59c8ff"]][k], b = new Vox(26, 20, 40, -8), a = b.m(C3[0], { v: 0.22 }), d = b.m(C3[1], { v: 0.2 }), e = b.m(C3[2], { e: 0.9, v: 0.05 });
  b.ell(0, 2, -10, 9, 8, 9.6, a);
  b.ell(0, 0, 3, 6, 4.6, 6, d);
  b.on((x, y, z) => z < -2 && y > 3 && (Math.abs(Math.abs(x) - (3 + 2.4 * Math.sin(z * 0.55))) < 0.9 || Math.hypot(x, z + 10) < 1.8), e);
  for (let i = 0; i < 26; i++) b.cap([Math.sin(i * 2.4) * 6, 5 + Math.cos(i) * 2, -10 + Math.cos(i * 2.4) * 6], [Math.sin(i * 2.4) * 9, 8 + Math.cos(i) * 2, -11 + Math.cos(i * 2.4) * 9], 0.6, 0.4, d);
  const h = new Vox(18, 14, 18, -7), hm = h.m(C3[0], { v: 0.2 }), ey = h.m(C3[2], { e: 1, v: 0 }), fg = h.m("#f3e8d0");
  h.ell(0, 0, 3, 5.2, 4.4, 5, hm);
  h.front((x, y) => [[1.2, 1.2, 1], [3, 1.9, 0.8], [1.4, 3, 0.6], [3.4, 0.1, 0.6]].some((q) => Math.hypot(Math.abs(x) - q[0], y - q[1]) < q[2]) ? ey : 0);
  for (const s2 of [-1, 1]) h.chain([[s2 * 2, -2.6, 6], [s2 * 2.6, -4.6, 7.4], [s2 * 1.4, -6.4, 7]], 1.2, 0.5, fg);
  const u = new Vox(20, 8, 8, -4), um = u.m(C3[0], { v: 0.2 });
  u.cap([0, 0, 0], [9, 0, 0], 1.5, 1.2, um);
  u.on((x) => x > 6.4 && x < 8, u.m(C3[2], { e: 0.5 }));
  const f = new Vox(40, 8, 8, -4), fm = f.m(C3[1], { v: 0.2 });
  f.cap([0, 0, 0], [17, 0, 0], 1.2, 0.4, fm);
  const B2 = [["hips", null, [0, 9, 0]], ["head", "hips", [0, 0, 7]]], P = [["hips", b], ["head", h]];
  for (let i = 0; i < 4; i++) for (const s2 of [-1, 1]) {
    const n = `l${i}${s2 > 0 ? "L" : "R"}`;
    B2.push([n, "hips", [s2 * 4.6, 0, 6 - i * 3]], [n + "2", n, [9, 0, 0]]);
    P.push([n, u], [n + "2", f]);
  }
  return model(B2, P, 0.05);
}
function fitil() {
  const b = new Vox(28, 30, 28, -4), a = b.m("#e8b75e", { v: 0.16 }), c = b.m("#c2703a", { v: 0.2 }), e = b.m("#ff7a1c", { e: 1 }), k = b.m("#2a1410");
  b.fill((x, y, z) => {
    const r = Math.pow(Math.hypot(x, z) / (9.4 + 0.5 * Math.cos(Math.atan2(z, x) * 7)), 2.2) + Math.pow(Math.abs(y - 7) / 8, 2.4);
    return r < 1;
  }, a);
  b.on((x, y, z) => Math.cos(Math.atan2(z, x) * 7) < -0.55, c);
  b.on((x, y, z) => crack(x, y, z, 1.2, 0.16) && y < 13, e);
  b.ell(0, 15, 0, 3.4, 2, 3.4, c);
  b.chain([[0, 15, 0], [1.4, 19, 0], [-0.6, 22, 0.8], [1, 25, 0]], 1.2, 0.8, k);
  b.ell(1, 25, 0, 1.7, 1.7, 1.7, e);
  b.front((x, y) => {
    const X2 = Math.abs(x);
    if (Math.abs(y - 9 - X2 * 0.32) < 1.1 && X2 > 1.6 && X2 < 5) return e;
    if (y > 3 && y < 6.4 && X2 < 5.4 && y < 6.2 - Math.abs((x + 20) % 2.4 - 1.2) * 1.4) return k;
    return 0;
  });
  const l2 = new Vox(10, 10, 12, -8);
  l2.cap([0, 0, 0], [0, -4, 0], 1.6, 1.4, l2.m("#8a4a2c"));
  l2.box(-2.2, 2.2, -6, -4, -2, 3.4, l2.m("#5a2f22"), 1);
  return model([["hips", null, [0, 6, 0]], ["legR", "hips", [-4, 0, 0]], ["legL", "hips", [4, 0, 0]]], [["hips", b], ["legR", l2], ["legL", l2]], 0.05);
}
function kandil() {
  const b = new Vox(26, 36, 24, -18), c = b.m("#2a2348", { v: 0.22 }), c2 = b.m("#4c3f86", { v: 0.18 }), e = b.m("#6affd8", { e: 1 }), g = b.m("#c99a4a", { m: 0.7, r: 0.3 }), k = b.m("#0c0918");
  b.fill((x, y, z) => {
    const q = (y + 18) / 28, w = 3 + 5 * Math.pow(1 - Math.abs(q - 0.62), 2.2) + (y < -4 ? Math.sin(Math.atan2(z, x) * 5 + y) * 0.9 : 0);
    return y < 10 && y > -17 + 5 * vn2(x * 0.7, z * 0.7) && Math.hypot(x, z * 1.1) < w * (y < -8 ? 0.55 + (y + 18) / 22 : 1);
  }, c);
  b.ell(0, 9, 0, 7, 7.4, 7, c);
  b.cut((x, y, z) => z > 1 && Math.hypot(x, (y - 8.4) * 0.9) < 4.6);
  b.fill((x, y, z) => z > -1 && z < 1.4 && Math.hypot(x, (y - 8.4) * 0.9) < 4.8, k);
  b.front((x, y) => Math.hypot(Math.abs(x) - 1.9, (y - 8.6 - Math.abs(x) * 0.2) * 1.5) < 1.2 ? e : 0);
  b.on((x, y, z) => Math.floor(y - Math.abs(x) * 0.5 + 60) % 7 === 0, c2);
  b.cap([0, 15, -1], [0, 17, -5], 2.4, 0.8, c);
  const a = new Vox(12, 20, 12, -16);
  a.cap([0, 0, 0], [0, -11, 1], 2.4, 1.3, a.m("#2a2348", { v: 0.2 }));
  a.cap([0, -11, 1], [0, -14, 2], 1, 0.5, a.m("#9fe9d8", { e: 0.3 }));
  const la = new Vox(14, 18, 14, -16), lg = la.m("#c99a4a", { m: 0.7, r: 0.3 }), le = la.m("#6affd8", { e: 1 });
  la.cap([0, 0, 0], [0, -3, 0], 0.6, 0.6, lg);
  la.box(-3, 3, -5, -3.4, -3, 3, lg, 0.5);
  la.box(-2.2, 2.2, -10, -5, -2.2, 2.2, le);
  for (const x of [-2.6, 2.6]) for (const z of [-2.6, 2.6]) la.cap([x, -5, z], [x, -10, z], 0.6, 0.6, lg);
  la.box(-3, 3, -11.6, -10, -3, 3, lg, 0.5);
  void g;
  return model([["hips", null, [0, 24, 0]], ["armR", "hips", [-7, 3, 1]], ["armL", "hips", [7, 3, 1]], ["lamp", "armR", [0, -14, 2]]], [["hips", b], ["armR", a], ["armL", a], ["lamp", la]], 0.05);
}
function ifrit() {
  const t = new Vox(24, 18, 18, -3), a = t.m("#7a2230", { v: 0.2 }), e = t.m("#ff8a2a", { e: 0.95 }), k = t.m("#2d1420", { v: 0.2 });
  t.fill((x, y, z) => {
    const q = y / 10;
    return y > 0 && y < 10 && Math.pow(Math.abs(x) / (3.2 + 2.4 * q), 2.6) + Math.pow(Math.abs(z) / (2.6 + q), 2.6) < 1;
  }, a);
  t.on((x, y, z) => crack(x, y, z, 1.4, 0.2), e);
  t.on((x, y, z) => z < -1, k);
  const h = new Vox(28, 24, 22, -3), ha = h.m("#8c2a34", { v: 0.16 }), he = h.m("#ffd24a", { e: 1 }), hk = h.m("#241019"), hn = h.m("#3a2230"), hf = h.m("#ff7a1c", { e: 1, v: 0.3 });
  h.ell(0, 4.6, 0, 5.6, 5, 5, ha);
  for (const s2 of [-1, 1]) {
    h.chain([[s2 * 4, 7, 0], [s2 * 7.6, 10, 1], [s2 * 7.4, 14.6, 3]], 1.7, 0.4, hn);
    h.cap([s2 * 5, 4, -0.6], [s2 * 10.6, 6.4, -2], 1.4, 0.4, ha);
  }
  h.front((x, y) => {
    const X2 = Math.abs(x);
    if (Math.abs(y - 5 - X2 * 0.4) < 1 && X2 > 1 && X2 < 4) return he;
    if (y > 1.2 && y < 3 && X2 < 3.8) return Math.floor(x + 20) % 2 ? he : hk;
    return 0;
  });
  for (let i = 0; i < 7; i++) h.cap([Math.sin(i * 2) * 2, 9, -1 + Math.cos(i * 2) * 2], [Math.sin(i * 2) * 2.6, 12 + i % 3 * 2.4, -2.4 + Math.cos(i * 2) * 2], 1.4, 0.4, hf);
  const u = new Vox(8, 12, 8, -8);
  u.cap([0, 0, 0], [0, -5, 0], 1.6, 1.3, u.m("#7a2230", { v: 0.2 }));
  const f = new Vox(10, 14, 10, -11);
  f.cap([0, 0, 0], [0, -5.6, 0], 1.3, 2, f.m("#5a1a28", { v: 0.2 }));
  for (const x of [-1.4, 0, 1.4]) f.cap([x, -7, 0.5], [x * 1.3, -9.4, 1.4], 0.6, 0.4, f.m("#ffb35a", { e: 0.7 }));
  const l2 = new Vox(8, 10, 8, -7);
  l2.cap([0, 0, 0], [0, -4.6, 1], 1.8, 1.3, l2.m("#7a2230", { v: 0.2 }));
  const n = new Vox(10, 10, 12, -7);
  n.cap([0, 0, 0], [0, -4.4, -1.4], 1.3, 1, n.m("#2d1420"));
  n.box(-1.7, 1.7, -6, -4.4, -2, 2.6, n.m("#1a0c14"), 0.8);
  return model(HB(10, 8.4, 6.4, 5, 6.5, 10, 4.6, 2.4), [["torso", t], ["head", h], ["armR", u], ["foreR", f], ["armL", u], ["foreL", f], ["legR", l2], ["shinR", n], ["legL", l2], ["shinL", n]], 0.05);
}
function golem() {
  const pl = (v, e = 0.06) => {
    const a = v.m("#7c8494", { v: 0.14 }), m = v.m("#7fa84a", { v: 0.3 }), g = v.m("#ffb347", { e: 1 });
    return { a, m, g, fin: () => {
      v.on((x, y, z) => vn3(x * 0.35, y * 0.35, z * 0.35, 9) > 0.72, v.m("#5f6778", { v: 0.14 }));
      v.on((x, y, z) => crack(x, y, z, 0.8, e), g);
    } };
  };
  const t = new Vox(46, 34, 30, -4), p = pl(t, 0.1);
  t.box(-10, 10, 0, 9, -7, 7, p.a, 3);
  t.box(-17, 17, 8, 25, -10, 10, p.a, 5);
  p.fin();
  t.ell(-9, 25, -2, 8, 2.4, 8, p.m);
  t.ell(9, 25, 1, 7, 2, 7, p.m);
  t.ell(0, 16, 10, 4, 4, 2, p.g);
  const h = new Vox(20, 18, 20, -2), q = pl(h);
  h.box(-6, 6, 0, 11, -5, 7, q.a, 2.4);
  q.fin();
  h.front((x, y) => y > 5 && y < 7.6 && Math.abs(x) < 5 ? Math.abs(Math.abs(x) - 2.8) < 1.2 ? q.g : h.m("#1c1a26") : 0);
  h.ell(0, 11, 0, 6, 1.6, 5.6, q.m);
  const u = new Vox(20, 26, 20, -18), r = pl(u);
  u.box(-6, 6, -9, 6, -6, 6, r.a, 3);
  u.box(-4, 4, -16, -8, -4, 4, r.a, 1.6);
  r.fin();
  const f = new Vox(24, 30, 24, -24), w = pl(f);
  f.box(-5, 5, -10, 1, -5, 5, w.a, 1.8);
  f.box(-8, 8, -22, -9, -7, 7, w.a, 3);
  w.fin();
  const l2 = new Vox(18, 14, 18, -11), y1 = pl(l2);
  l2.box(-5, 5, -10, 2, -5, 5, y1.a, 2);
  y1.fin();
  const n = new Vox(18, 14, 20, -11), o = pl(n);
  n.box(-6.4, 6.4, -10, 0, -6, 7.4, o.a, 2.2);
  o.fin();
  return model(HB(20, 20, 20, 15, 18, 25, 10, 7), [["torso", t], ["head", h], ["armR", u], ["foreR", f], ["armL", u], ["foreL", f], ["legR", l2], ["shinR", n], ["legL", l2], ["shinL", n]], 0.06);
}
function quad(o) {
  const b = new Vox(o.w * 2 + 14, o.h * 2 + 14, o.l * 2 + 12, -o.h - 5), a = b.m(o.col, { v: 0.16 });
  b.fill((x, y2, z) => Math.pow(Math.abs(x) / o.w, 2.8) + Math.pow(Math.abs(y2) / o.h, 2.8) + Math.pow(Math.abs(z) / o.l, 3.2) < 1, a);
  b.on((x, y2) => y2 < -o.h * 0.45, b.m(o.c2, { v: 0.1 }));
  o.body?.(b);
  const h = new Vox(34, 34, 30, -10);
  o.head(h);
  const l2 = new Vox(o.lt * 2 + 6, o.leg + 6, o.lt * 2 + 6, -o.leg - 1);
  l2.box(-o.lt, o.lt, -o.leg, 2, -o.lt, o.lt, l2.m(o.col, { v: 0.15 }), 0.8);
  l2.on((x, y2) => y2 < -o.leg + 2.4, l2.m("#33262a"));
  const t = new Vox(10, 14, 12, -10);
  t.cap([0, 0, 0], [0, -5, -2], 1.6, 1, t.m(o.tail || o.col, { v: 0.2 }));
  const y = o.leg + o.h * 0.7;
  return model([["hips", null, [0, y, 0]], ["head", "hips", [0, o.hy ?? o.h * 0.6, o.hz ?? o.l]], ["legFR", "hips", [-o.w * 0.6, -o.h * 0.7, o.l * 0.62]], ["legFL", "hips", [o.w * 0.6, -o.h * 0.7, o.l * 0.62]], ["legBR", "hips", [-o.w * 0.6, -o.h * 0.7, -o.l * 0.62]], ["legBL", "hips", [o.w * 0.6, -o.h * 0.7, -o.l * 0.62]], ["tail", "hips", [0, o.h * 0.4, -o.l]]], [["hips", b], ["head", h], ["legFR", l2], ["legFL", l2], ["legBR", l2], ["legBL", l2], ["tail", t]], o.s || 0.048);
}
var eyes = (h, x0, y0, z0, c = "#241822") => {
  const e = h.m(c, { r: 0.1, v: 0 }), w = h.m("#ffffff", { e: 0.2, v: 0 });
  for (const s2 of [-1, 1]) {
    h.box(s2 * x0 - 0.9, s2 * x0 + 0.9, y0, y0 + 2, z0, z0 + 1.6, e);
    h.px(s2 * x0, y0 + 1.5, z0 + 1.2, w);
  }
};
function drake(c1 = "#ff6a3c", c2 = "#ffd089", c3 = "#8a2247", stone = false) {
  const O2 = stone ? { r: 0.85, v: 0.12 } : { v: 0.14, r: 0.5 }, b = new Vox(20, 20, 26, -8), a = b.m(c1, O2), y = b.m(c2, O2), d = b.m(c3, O2);
  b.ell(0, 0, 0, 5.4, 5.4, 8, a);
  b.on((x, yy, z) => yy < -1.6 && Math.abs(x) < 3.6, y);
  for (let i = -2; i <= 2; i++) b.fill((x, yy, z) => Math.abs(x) < 0.8 && Math.abs(z - i * 3) < 1.8 && yy > 3 && yy < 7.6 - Math.abs(z - i * 3) * 1.4, d);
  const n = new Vox(12, 14, 14, -4);
  n.cap([0, 0, 0], [0, 5.6, 3], 3, 2.6, n.m(c1, O2));
  n.on((x, yy, z) => z > yy * 0.55 + 1.2, n.m(c2, O2));
  const h = new Vox(26, 26, 26, -6), ha = h.m(c1, O2), hy = h.m(c2, O2), hd = h.m(c3, O2), ey = stone ? hd : h.m("#fff3b0", { e: 0.5, v: 0 }), pu = h.m("#1a0f1e", { v: 0 });
  h.ell(0, 3, 1, 5.8, 5.2, 5.6, ha);
  h.box(-3.4, 3.4, -0.2, 3.8, 4, 10.4, ha, 1.6);
  h.box(-3, 3, -0.6, 0.6, 4, 9.8, hy, 1);
  for (const s2 of [-1, 1]) {
    h.chain([[s2 * 3, 6.4, -1], [s2 * 5, 9.6, -4], [s2 * 4.6, 12, -7.6]], 1.4, 0.5, hy);
    h.fill((x, yy, z) => x * s2 > 5 && x * s2 < 9.6 && Math.abs(yy - 3 - x * s2 * 0.2) < 2.4 - (x * s2 - 5) * 0.4 && Math.abs(z + 0.6) < 0.8, hd);
    h.box(s2 * 5 - 1, s2 * 5 + 1, 3, 6.4, 2, 5.2, ey, 0.6);
    h.box(s2 * 5.5 - 0.8, s2 * 5.5 + 0.8, 3, 6.4, 3.2, 4.4, pu);
    h.px(s2 * 1.6, 3.6, 10, pu);
  }
  for (let i = 0; i < 3; i++) h.fill((x, yy, z) => Math.abs(x) < 0.8 && Math.abs(z + i * 2.4 - 1) < 1.3 && yy > 7 && yy < 10.4 - i * 0.8, hd);
  const j = new Vox(14, 8, 16, -5);
  j.box(-2.8, 2.8, -2, 0, -1, 7.6, j.m(c2, O2), 1);
  const wd = (s2, k) => {
    const v = new Vox(34, 26, 8, -20), A = v.m(c1, O2), M = v.m(c3, { ...O2, e: stone ? 0 : 0.12, v: 0.2 });
    if (!k) {
      v.cap([0, 0, 0], [s2 * 9, 5, 0], 1.5, 1.1, A);
      v.fill((x, yy, z) => x * s2 > 0 && x * s2 < 9.6 && yy < x * s2 * 0.55 && yy > -6 - Math.sin(x * s2 * 0.7) * 1.4 && Math.abs(z) < 0.6, M);
    } else {
      v.cap([0, 0, 0], [s2 * 14, -3, 0], 1.1, 0.5, A);
      v.cap([0, 0, 0], [s2 * 8, -11, 0], 0.7, 0.4, A);
      v.cap([0, 0, 0], [s2 * 0.5, -11, 0], 0.7, 0.4, A);
      v.fill((x, yy, z) => {
        const X2 = x * s2;
        return X2 > -0.5 && X2 < 14 && yy < -X2 * 0.2 && yy > -11.5 + X2 * 0.55 + 1.8 * Math.abs(Math.sin(X2 * 0.5)) && Math.abs(z) < 0.6;
      }, M);
      v.ell(0, 1.2, 0, 0.9, 1.4, 0.9, v.m(c2, O2));
    }
    return v;
  };
  const tl = (r, r2, tip = false) => {
    const v = new Vox(14, 12, 16, -6);
    v.cap([0, 0, 0], [0, 0, -6], r, r2, v.m(c1, O2));
    v.on((x, yy) => yy < -r * 0.35, v.m(c2, O2));
    v.fill((x, yy, z) => Math.abs(x) < 0.7 && yy > 0 && yy < r + 1.6 - Math.abs(z + 3) && z < 0, v.m(c3, O2));
    if (tip) v.fill((x, yy, z) => Math.abs(yy) < 0.8 && z < -4 && Math.abs(x) + Math.abs(z + 6) * 0.8 < 3.6, v.m(c3, { ...O2, e: stone ? 0 : 0.35 }));
    return v;
  };
  const lg = new Vox(10, 12, 12, -8);
  lg.cap([0, 1, 0], [0, -4, 0.4], 2.2, 1.5, lg.m(c1, O2));
  lg.box(-1.9, 1.9, -6.4, -4, -1.6, 3, lg.m(c1, O2), 0.9);
  for (const x of [-1.2, 0, 1.2]) lg.px(x, -6, 3, lg.m("#fff3d8"));
  return model(
    [["hips", null, [0, 11, 0]], ["neck", "hips", [0, 2.6, 6]], ["head", "neck", [0, 6, 3.4]], ["jaw", "head", [0, -0.4, 2]], ["t0", "hips", [0, 0, -7]], ["t1", "t0", [0, 0, -6]], ["t2", "t1", [0, 0, -6]], ["wR0", "hips", [-4, 4, 2]], ["wR1", "wR0", [-9, 5, 0]], ["wL0", "hips", [4, 4, 2]], ["wL1", "wL0", [9, 5, 0]], ["legFR", "hips", [-3.8, -3.6, 4]], ["legFL", "hips", [3.8, -3.6, 4]], ["legBR", "hips", [-3.8, -3.6, -4.4]], ["legBL", "hips", [3.8, -3.6, -4.4]]],
    [["hips", b], ["neck", n], ["head", h], ["jaw", j], ["t0", tl(3.6, 2.7)], ["t1", tl(2.6, 1.8)], ["t2", tl(1.8, 0.9, true)], ["wR0", wd(-1, 0)], ["wR1", wd(-1, 1)], ["wL0", wd(1, 0)], ["wL1", wd(1, 1)], ["legFR", lg], ["legFL", lg], ["legBR", lg], ["legBL", lg]],
    0.042
  );
}
function vorlun() {
  const P = "#a7a0ba", D2 = "#3b3452", R2 = "#ff1f2e";
  const sk2 = (v, w = 0.12) => {
    v.on((x, y, z) => vn3(x * 0.3, y * 0.3, z * 0.3, 4) > 0.7, v.m("#8a83a4", { v: 0.12 }));
    v.on((x, y, z) => crack(x, y, z, 0.75, w), v.m(R2, { e: 1 }));
  };
  const pm = (v) => v.m(P, { v: 0.1, r: 0.6 }), dm = (v) => v.m(D2, { v: 0.2 });
  const t = new Vox(44, 40, 36, -4);
  t.fill((x, y, z) => {
    const q = y / 27;
    return y > 0 && y < 27 && Math.pow(Math.abs(x) / (6 + 9 * Math.pow(q, 1.2)), 2.5) + Math.pow(Math.abs(z) / (5 + 5 * q), 2.5) < 1;
  }, dm(t));
  t.fill((x, y, z) => {
    const q = y / 27, o = Math.pow(Math.abs(x) / (6.8 + 9.4 * Math.pow(q, 1.2)), 2.5) + Math.pow(Math.abs(z) / (5.8 + 5.4 * q), 2.5);
    return y > 0 && y < 27 && o < 1 && o > 0.72 && Math.floor((y + Math.abs(x) * 0.5) / 5) % 2 === 0 && !(z > 3 && Math.hypot(x, y - 17) < 6.4);
  }, pm(t));
  sk2(t, 0.08);
  t.cut((x, y, z) => z > 4 && Math.hypot(x, y - 17) < 5.2);
  t.ell(0, 17, 5.4, 4, 4, 4, t.m("#ff5a4a", { e: 1, v: 0.3 }));
  for (let i = 0; i < 6; i++) t.cap([0, 6 + i * 4, -7 - i * 0.4], [0, 10 + i * 4, -13 - i % 2 * 2], 2, 0.4, pm(t));
  for (const s2 of [-1, 1]) for (let i = 0; i < 3; i++) t.cap([s2 * (13 + i), 24 - i * 3, 0], [s2 * (18 + i), 31 - i * 4, -4], 2.6, 0.4, pm(t));
  const h = new Vox(60, 52, 44, -8), hp = pm(h), hd = dm(h), ey = h.m(R2, { e: 1, v: 0 }), te = h.m("#fff4e0", { r: 0.3 }), hk = h.m("#170a14");
  h.ell(0, 6, 0, 8, 8, 8, hd);
  h.box(-5.4, 5.4, 1, 8, 4, 19, hd, 2.6);
  h.fill((x, y, z) => {
    const o = (x / 8.8) ** 2 + ((y - 6.6) / 8.6) ** 2 + ((z + 0.6) / 8.8) ** 2;
    return o < 1 && y > 7;
  }, hp);
  h.box(-4.4, 4.4, 6.6, 9.4, 5, 18.4, hp, 1.4);
  for (const s2 of [-1, 1]) {
    h.ell(s2 * 4.6, 8, 7.4, 2.4, 2, 2, hk);
    h.ell(s2 * 4.6, 8, 8.4, 1.6, 1.2, 1.6, ey);
    h.ell(s2 * 7.2, 10.6, 3.6, 1.2, 1, 1.4, ey);
    h.cap([s2 * 3.4, 10, 8.4], [s2 * 8.6, 13, 4], 1.4, 0.8, hp);
    for (let i = 0; i < 6; i++) h.cap([s2 * (4.6 - i * 0.22), 1.4, 7 + i * 2.2], [s2 * (4.8 - i * 0.22), -2 - i % 2 * 2.2, 7.4 + i * 2.2], 0.95, 0.3, te);
    h.cap([s2 * 6, 8, -3], [s2 * 13, 13, -8], 3, 0.5, hd);
    let pp = [s2 * 5, 12, -3];
    for (let a = 0; a < 13; a++) {
      const g = -0.35 + a * 0.2, R22 = 15, q = [s2 * (Math.cos(g) * R22 * 0.92), 21 + Math.sin(g) * R22, -5 - a * 0.1];
      if (a > 0) h.cap(pp, q, 2.7 - a * 0.16, 2.6 - a * 0.16, a > 9 ? h.m("#ff8a7a", { e: 0.6 }) : hp);
      pp = q;
      if (a === 0) h.cap([s2 * 5, 11, -3], q, 2.6, 2.7, hp);
    }
  }
  h.px(-1.4, 7.4, 19, hk).px(1.4, 7.4, 19, hk);
  const j = new Vox(16, 14, 24, -7), jt = j.m("#fff4e0", { r: 0.3 });
  j.box(-4.6, 4.6, -3.6, 0, -2, 14, dm(j), 1.8);
  j.box(-3, 3, -0.8, 0.4, 0, 12, j.m("#7a1424"));
  for (const s2 of [-1, 1]) for (let i = 0; i < 5; i++) j.cap([s2 * 4, -0.6, 3 + i * 2.4], [s2 * 4.1, 2.4 + i % 2 * 1.8, 3 + i * 2.4], 0.9, 0.3, jt);
  const u = new Vox(18, 30, 18, -24);
  u.cap([0, 1, 0], [0, -19, 0], 4.2, 2.8, dm(u));
  u.fill((x, y, z) => y > -10 && y < 5 && Math.hypot(x, z) < 5.8 - Math.abs(y + 2) * 0.22 && Math.hypot(x, z) > 3.6, pm(u));
  sk2(u, 0.1);
  const f = new Vox(26, 40, 26, -34);
  f.cap([0, 0, 0], [0, -20, 0], 2.8, 3.6, dm(f));
  f.fill((x, y, z) => y < -4 && y > -19 && z < 1 && Math.hypot(x, z) < 5 && Math.hypot(x, z) > 3, pm(f));
  f.cap([0, -4, -4], [0, 2, -9], 1.8, 0.3, pm(f));
  f.box(-4.4, 4.4, -24, -18, -3, 3.4, dm(f), 1.6);
  sk2(f, 0.1);
  for (let i = 0; i < 4; i++) f.chain([[-4.5 + i * 3, -23, 1], [-5.4 + i * 3.6, -28, 4], [-5.4 + i * 3.6, -32, 3]], 1.3, 0.35, f.m("#fff0ee", { e: 0.15 }));
  const l2 = new Vox(18, 24, 20, -19);
  l2.cap([0, 2, 0], [0, -14, 3], 5, 3.2, dm(l2));
  l2.fill((x, y, z) => y > -11 && y < 3 && Math.hypot(x, z) > 4 && Math.hypot(x, z) < 6, pm(l2));
  sk2(l2, 0.1);
  const n = new Vox(18, 24, 26, -18);
  n.cap([0, 0, 0], [0, -10, -5], 3, 2.2, dm(n));
  n.cap([0, -10, -5], [0, -14, 0], 2.4, 2.2, dm(n));
  n.box(-3.6, 3.6, -16, -12.6, -3, 6, dm(n), 1.4);
  for (const x of [-2.4, 0, 2.4]) n.cap([x, -14.4, 5], [x * 1.2, -15.6, 9.6], 1.1, 0.3, n.m("#fff0ee"));
  return model([["hips", null, [0, 30, 0]], ["torso", "hips", [0, 0, 0]], ["head", "torso", [0, 26, 4]], ["jaw", "head", [0, 0.4, 4]], ["armR", "torso", [-16, 23, 0]], ["foreR", "armR", [0, -19, 0]], ["handR", "foreR", [0, -24, 0]], ["armL", "torso", [16, 23, 0]], ["foreL", "armL", [0, -19, 0]], ["handL", "foreL", [0, -24, 0]], ["legR", "hips", [-7, 0, 0]], ["shinR", "legR", [0, -14, 3]], ["legL", "hips", [7, 0, 0]], ["shinL", "legL", [0, -14, 3]]], [["torso", t], ["head", h], ["jaw", j], ["armR", u], ["foreR", f], ["armL", u], ["foreL", f], ["legR", l2], ["shinR", n], ["legL", l2], ["shinL", n]], 0.075);
}
function akrepsah() {
  const G4 = "#d9a441", K2 = "#2b2233", T2 = "#2ff0d8";
  const a = (v) => v.m(G4, { v: 0.14, r: 0.35, m: 0.5 }), k = (v) => v.m(K2, { v: 0.2, r: 0.3 }), e = (v) => v.m(T2, { e: 1 });
  const b = new Vox(44, 30, 64, -12);
  for (let i = 0; i < 5; i++) {
    const z = 20 - i * 10, w = 15 - Math.abs(i - 1.4) * 1.9;
    b.ell(0, 0, z, w, 8.6, 7.4, k(b));
    b.fill((x, y, zz) => (x / (w + 1.4)) ** 2 + (y / 10) ** 2 + ((zz - z) / 7.4) ** 2 < 1 && y > 2.4 && Math.abs(zz - z) < 4.4, a(b));
  }
  b.on((x, y, z) => y > 3 && (Math.abs(Math.abs(x) - 4 - Math.sin(z * 0.4) * 1.6) < 0.7 || Math.hypot(x, (z + 60) % 10 - 5) < 1.4), e(b));
  const h = new Vox(44, 36, 26, -8);
  h.ell(0, 1, 2, 11, 7, 8, k(h));
  h.fill((x, y, z) => (x / 12) ** 2 + ((y - 1) / 8.4) ** 2 + ((z - 1) / 8.6) ** 2 < 1 && y > 3, a(h));
  for (const s2 of [-1, 1]) {
    for (const [x, y, r] of [[3, 3, 1.8], [6.4, 4.4, 1.3], [8.4, 2, 1]]) h.ell(s2 * x, y, 8.4 - x * 0.22, r, r, 1.6, e(h));
    h.fill((x, y, z) => {
      const X2 = x * s2;
      return X2 > 6 && X2 < 17 && y > 0 && y < 24 - (X2 - 6) * 1.3 && Math.abs(z + 2 + X2 * 0.1) < 1.3;
    }, h.m("#3b67c9", { v: 0.1 }));
    h.on((x, y, z) => {
      const X2 = x * s2;
      return X2 > 6 && z < 0 && Math.floor((y + X2) / 3) % 2 === 0;
    }, a(h));
    h.chain([[s2 * 3, -4, 8], [s2 * 4, -6, 11], [s2 * 1.6, -7, 12]], 1.8, 0.6, a(h));
  }
  h.fill((x, y, z) => Math.abs(x) < 6 - (y - 6) * 0.1 && y > 6 && y < 24 - Math.abs(x) * 0.8 && Math.abs(z + 2) < 1.8, a(h));
  h.fill((x, y, z) => Math.hypot(x, y - 17) < 3.4 && z > -1 && z < 1, e(h));
  const l1 = new Vox(40, 10, 10, -5);
  l1.cap([0, 0, 0], [16, 0, 0], 2.7, 2.1, k(l1));
  l1.fill((x, y, z) => x > 3 && x < 14 && y > 0.6 && Math.hypot(y, z) < 3.4, a(l1));
  const l2 = new Vox(52, 10, 10, -5);
  l2.cap([0, 0, 0], [22, 0, 0], 2.2, 0.5, a(l2));
  l2.on((x) => Math.floor(x / 4) % 2 === 1, k(l2));
  const c1 = new Vox(12, 14, 40, -7);
  c1.cap([0, 0, 0], [0, 0, 16], 3, 3.6, k(c1));
  c1.fill((x, y, z) => z > 2 && z < 14 && Math.hypot(x, y) < 4.6 && y > 0.8, a(c1));
  const c2 = new Vox(26, 22, 60, -11);
  c2.ell(0, 0, 10, 9, 7.6, 12, a(c2));
  c2.fill((x, y, z) => {
    return z > 16 && z < 30 && Math.abs(y) < 3.4 && x > 1 && x < 8.6 - (z - 16) * 0.42 + Math.sin(z * 0.6) * 0.5;
  }, a(c2));
  c2.on((x, y, z) => crack(x, y, z, 0.6, 0.08), e(c2));
  const c3 = new Vox(20, 10, 44, -5);
  c3.fill((x, y, z) => z > -2 && z < 16 && Math.abs(y) < 2.8 && x < 1 && x > -6 + Math.max(0, z) * 0.3, k(c3));
  const tl = new Vox(16, 24, 16, -4);
  tl.ell(0, 7, 0, 5, 8.4, 5, k(tl));
  tl.fill((x, y, z) => (x / 6) ** 2 + ((y - 7) / 8.4) ** 2 + (z / 6) ** 2 < 1 && z < -1, a(tl));
  tl.on((x, y) => Math.abs(y - 7) < 0.7, e(tl));
  const st = new Vox(20, 34, 24, -4);
  st.ell(0, 6, 0, 6.6, 7.4, 6.6, a(st));
  st.chain([[0, 11, 1], [0, 17, 4], [0, 20, 9], [0, 19, 11]], 2.8, 0.4, e(st));
  const B2 = [["hips", null, [0, 20, 0]], ["head", "hips", [0, 2, 25]]], P = [["hips", b], ["head", h]];
  for (let i = 0; i < 3; i++) for (const s2 of [-1, 1]) {
    const n = `l${i}${s2 > 0 ? "L" : "R"}`;
    B2.push([n, "hips", [s2 * 11, -2, 13 - i * 12]], [n + "2", n, [16, 0, 0]]);
    P.push([n, l1], [n + "2", l2]);
  }
  for (const s2 of ["R", "L"]) {
    B2.push(["c1" + s2, "hips", [s2 === "L" ? 11 : -11, 0, 24]], ["c2" + s2, "c1" + s2, [0, 0, 16]], ["c3" + s2, "c2" + s2, [-3, 0, 17]]);
    P.push(["c1" + s2, c1], ["c2" + s2, c2], ["c3" + s2, c3]);
  }
  let p = "hips";
  for (let i = 0; i < 5; i++) {
    B2.push(["t" + i, p, i ? [0, 14, 0] : [0, 3, -26]]);
    P.push(["t" + i, i === 4 ? st : tl, void 0, 1 - i * 0.04]);
    p = "t" + i;
  }
  return model(B2, P, 0.085);
}
function buzboynuz() {
  const W2 = "#c3d6ea", D2 = "#5d7ea6", I2 = "#7fe3ff";
  const f = (v) => v.m(W2, { v: 0.12 }), d = (v) => v.m(D2, { v: 0.18 }), e = (v) => v.m(I2, { e: 0.75, r: 0.12, v: 0.2 });
  const b = new Vox(44, 52, 66, -20);
  b.fill((x, y, z) => Math.pow(Math.abs(x) / (13 + (z > 6 ? 3 : 0)), 2.6) + Math.pow(Math.abs(y - (z > 6 ? 3 : 0)) / (13 + (z > 6 ? 3 : 0)), 2.6) + Math.pow(Math.abs(z) / 27, 3.2) < 1, f(b));
  b.on((x, y, z) => y < -5 - 3 * vn2(x, z), d(b));
  b.on((x, y, z) => vn3(x * 0.5, y * 0.25, z * 0.5) > 0.74, b.m("#c4dbee", { v: 0.1 }));
  for (let i = 0; i < 40; i++) {
    const a = hash2(i, 1) * 6.28, z = -20 + hash2(i, 2) * 40, r = 13;
    if (Math.sin(a) < 0.15) continue;
    b.cap([Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(a) * (r + 4 + hash2(i, 3) * 6), Math.sin(a) * (r + 5 + hash2(i, 3) * 8), z - 4], 2, 0.3, e(b));
  }
  for (let i = 0; i < 26; i++) {
    const x = -12 + i % 13 * 2, z = 16 + (i / 13 | 0) * 6;
    b.cap([x, -8, z], [x, -17 - hash2(i, 5) * 5, z + 1], 1.3, 0.3, i % 3 ? f(b) : e(b));
  }
  const h = new Vox(110, 78, 50, -14), hf = f(h), he = e(h);
  h.ell(0, 4, 2, 9.4, 9.6, 11, hf);
  h.box(-6, 6, -4, 7, 8, 24, hf, 3);
  h.box(-5, 5, 5, 8.6, 6, 22, d(h), 1.5);
  h.ell(0, 3, 23.6, 4, 3, 2, h.m("#26364f"));
  for (const s2 of [-1, 1]) {
    h.ell(s2 * 7.4, 6.4, 9, 2.4, 1.8, 2.6, h.m("#132033"));
    h.ell(s2 * 8.2, 6.4, 9.6, 1.6, 1.2, 1.8, h.m("#59d8ff", { e: 1 }));
    h.cap([s2 * 8, 9, -2], [s2 * 17, 11, -5], 3, 0.8, hf);
    h.chain([[s2 * 5, 12, 0], [s2 * 14, 22, -4], [s2 * 28, 30, -6], [s2 * 38, 44, -2], [s2 * 40, 58, 4]], 3.6, 1, he);
    for (const [t, x, y, z] of [[0, 14, 22, -4], [1, 28, 30, -6], [2, 38, 44, -2]]) {
      h.chain([[s2 * x, y, z], [s2 * (x + 3 - t * 5), y + 13, z + 6], [s2 * (x + 4 - t * 6), y + 23, z + 10]], 2.4, 0.5, he);
      h.cap([s2 * x, y, z], [s2 * (x + 9), y - 2 + t * 6, z + 10], 2, 0.4, he);
    }
  }
  for (let i = 0; i < 9; i++) h.cap([(i - 4) * 1.5, -3, 14 + i % 3 * 3], [(i - 4) * 1.7, -11 - i * 7 % 4, 13 + i % 3 * 3], 1.2, 0.3, i % 2 ? hf : he);
  const j = new Vox(16, 10, 24, -6);
  j.box(-4.6, 4.6, -3.4, 0, 0, 14, d(j), 1.6);
  const n = new Vox(30, 34, 34, -8);
  n.cap([0, 0, 0], [0, 14, 10], 10.6, 8.6, f(n));
  n.on((x, y, z) => vn3(x * 0.5, y * 0.3, z * 0.5) > 0.7, n.m("#c4dbee"));
  const l2 = new Vox(20, 26, 22, -20);
  l2.cap([0, 2, 0], [0, -15, 0], 7, 4.6, f(l2));
  const l22 = new Vox(20, 26, 24, -20);
  l22.cap([0, 0, 0], [0, -12, 0], 4.4, 3.8, d(l22));
  l22.box(-6, 6, -17, -10, -6, 7, l22.m("#33496b", { v: 0.1 }), 2);
  for (let i = 0; i < 8; i++) l22.cap([Math.cos(i * 0.8) * 5, -9, Math.sin(i * 0.8) * 5], [Math.cos(i * 0.8) * 7.4, -14, Math.sin(i * 0.8) * 7.4], 1.6, 0.4, f(l22));
  return model([["hips", null, [0, 40, 0]], ["neck", "hips", [0, 6, 22]], ["head", "neck", [0, 16, 12]], ["jaw", "head", [0, -3, 8]], ["legFR", "hips", [-10, -7, 17]], ["shinFR", "legFR", [0, -15, 0]], ["legFL", "hips", [10, -7, 17]], ["shinFL", "legFL", [0, -15, 0]], ["legBR", "hips", [-9, -7, -18]], ["shinBR", "legBR", [0, -15, 0]], ["legBL", "hips", [9, -7, -18]], ["shinBL", "legBL", [0, -15, 0]]], [["hips", b], ["neck", n], ["head", h], ["jaw", j], ["legFR", l2], ["shinFR", l22], ["legFL", l2], ["shinFL", l22], ["legBR", l2], ["shinBR", l22], ["legBL", l2], ["shinBL", l22]], 0.085);
}
function kozkabuk() {
  const S2 = "#3b3440", R2 = "#5c4a50", E3 = "#ff7a1a";
  const s2 = (v) => v.m(S2, { v: 0.2 }), r = (v) => v.m(R2, { v: 0.2 }), e = (v) => v.m(E3, { e: 1, v: 0.25 });
  const b = new Vox(76, 56, 84, -14);
  b.fill((x, y, z) => (x / 30) ** 2 + (z / 35) ** 2 < 1 && Math.abs(y + 6) < 6, r(b));
  b.fill((x, y, z) => {
    const q = Math.sqrt((x / 33) ** 2 + (z / 38) ** 2), hh = 26 * Math.pow(Math.max(0, 1 - q), 0.55) + 10 * Math.exp(-((x / 11) ** 2 + (z / 11) ** 2));
    return q < 1 && y > -2 && y < hh;
  }, s2(b));
  b.on((x, y, z) => y > -1 && (() => {
    const a = Math.round(x / 11), c = Math.round((z + (a & 1) * 6) / 12), dx = x - a * 11, dz3 = z + (a & 1) * 6 - c * 12;
    return Math.max(Math.abs(dx) / 5.5, Math.abs(dz3) / 6) > 0.84;
  })(), e(b));
  b.cut((x, y, z) => Math.hypot(x, z) < 8 && y > 26);
  b.on((x, y, z) => Math.hypot(x, z) < 8.6 && y > 23, e(b));
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.28, rr = 27, hh = 8 + hash2(i, 9) * 9;
    b.cap([Math.cos(a) * rr, 2, Math.sin(a) * rr * 1.12], [Math.cos(a) * (rr + 6), 4 + hh, Math.sin(a) * (rr + 6) * 1.12], 3.4, 1, i % 3 ? s2(b) : r(b));
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 2;
    b.cap([Math.cos(a) * 13, 20, Math.sin(a) * 15], [Math.cos(a) * 17, 30 + i % 3 * 5, Math.sin(a) * 19], 2.6, 0.6, b.m("#ff3d5e", { e: 0.6, r: 0.1 }));
  }
  const n = new Vox(26, 24, 34, -10);
  n.cap([0, 0, 0], [0, 4, 15], 9, 8, r(n));
  n.on((x, y, z) => crack(x, y, z, 0.7, 0.12), e(n));
  const h = new Vox(40, 34, 44, -8);
  h.ell(0, 5, 5, 11.4, 10, 13, r(h));
  h.box(-8, 8, -1, 9, 8, 24, r(h), 3.4);
  h.on((x, y, z) => vn3(x * 0.3, y * 0.3, z * 0.3) > 0.64, s2(h));
  h.fill((x, y, z) => y > 9 && y < 16 - Math.abs(x) * 0.3 - (z - 5) * 0.1 && Math.abs(x) < 8 && z > -4 && z < 12, s2(h));
  for (const q of [-1, 1]) {
    h.ell(q * 9.4, 7, 13, 2.2, 2, 2.6, h.m("#ffd84a", { e: 1 }));
    h.chain([[q * 7, 12, 2], [q * 13, 18, -4], [q * 12, 24, -10]], 3, 0.6, s2(h));
    for (let i = 0; i < 4; i++) h.cap([q * 6, -0.5, 12 + i * 3.4], [q * 6.2, -5, 12.6 + i * 3.4], 1.4, 0.4, h.m("#ffe3b8"));
  }
  h.box(-6, 6, -1, 1, 10, 22, e(h));
  const j = new Vox(24, 14, 34, -8);
  j.box(-7.4, 7.4, -5, 0, -2, 19, r(j), 2.4);
  j.box(-5, 5, -1, 0.6, 2, 16, e(j));
  const l2 = new Vox(28, 30, 28, -24);
  l2.cap([0, 0, 0], [0, -14, 0], 9, 8, r(l2));
  l2.box(-9.6, 9.6, -22, -13, -9, 10, s2(l2), 3);
  l2.on((x, y, z) => crack(x, y, z, 0.6, 0.1), e(l2));
  for (const x of [-6, 0, 6]) l2.cap([x, -20, 9], [x, -21, 13], 2, 0.7, l2.m("#ffe3b8"));
  const t = new Vox(20, 18, 34, -9);
  t.cap([0, 0, 0], [0, -2, -14], 7, 2, r(t));
  t.on((x, y, z) => crack(x, y, z, 0.7, 0.12), e(t));
  return model([["hips", null, [0, 30, 0]], ["neck", "hips", [0, -3, 32]], ["head", "neck", [0, 4, 14]], ["jaw", "head", [0, -1, 6]], ["legFR", "hips", [-26, -8, 20]], ["legFL", "hips", [26, -8, 20]], ["legBR", "hips", [-26, -8, -22]], ["legBL", "hips", [26, -8, -22]], ["tail", "hips", [0, -5, -34]]], [["hips", b], ["neck", n], ["head", h], ["jaw", j], ["legFR", l2], ["legFL", l2], ["legBR", l2], ["legBL", l2], ["tail", t]], 0.1);
}
function oburgok() {
  const S2 = "#24404f", D2 = "#122430", A = "#ffa63d", T2 = "#3dffe0";
  const s2 = (v) => v.m(S2, { v: 0.2, r: 0.55 }), d = (v) => v.m(D2, { v: 0.22, r: 0.5 }), a = (v) => v.m(A, { e: 1, v: 0.15 }), e = (v) => v.m(T2, { e: 1, v: 0.1 }), fin = (v, w = 0.1) => {
    v.on((x, y, z) => vn3(x * 0.28, y * 0.28, z * 0.28, 2) > 0.66, d(v));
    v.on((x, y, z) => crack(x, y, z, 0.55, w), a(v));
  };
  const c = new Vox(64, 64, 52, -32);
  c.fill((x, y, z) => {
    const q2 = Math.hypot(x, y), rr = 21 + 1.6 * Math.sin(Math.atan2(y, x) * 8);
    return ((q2 - rr) / 8) ** 2 + ((z - 8) / 10) ** 2 < 1;
  }, s2(c));
  c.fill((x, y, z) => z < 6 && z > -24 && Math.hypot(x, y) < 24 - Math.pow((6 - z) / 30, 1.6) * 17, s2(c));
  c.cut((x, y, z) => z > -8 && Math.hypot(x, y) < 13.6 - Math.max(0, -z) * 0.7);
  fin(c);
  c.on((x, y, z) => Math.hypot(x, y) < 15 && z > -9 && Math.hypot(x, y) > 0 && z < 14 && vn3(x, y, z) > 0.4, a(c));
  for (let i = 0; i < 12; i++) {
    const g2 = i / 12 * 6.28 + 0.13;
    c.cap([Math.cos(g2) * 25, Math.sin(g2) * 25, 2], [Math.cos(g2) * 31, Math.sin(g2) * 31, -10], 3.2, 0.6, d(c));
  }
  const p = new Vox(40, 44, 20, -4);
  p.fill((x, y, z) => {
    const q2 = y / 36, w = 13 * Math.sin(Math.min(1, q2 * 1.25 + 0.28) * Math.PI * 0.62 + 0.25) * (q2 > 0.7 ? 1 - (q2 - 0.7) * 2.6 : 1), cz = 5.4 * Math.sin(q2 * 2.6);
    return y > 0 && y < 36 && Math.abs(x) < w && Math.abs(z - cz + x * x * 0.02) < 2.4;
  }, s2(p));
  fin(p, 0.1);
  for (const x of [-1, 1]) for (let i = 0; i < 7; i++) {
    const y = 5 + i * 4.2, w = 11 - Math.max(0, i - 3) * 2;
    p.cap([x * w, y, 3], [x * (w - 3), y + 1, -6 - i % 2 * 3], 1.5, 0.3, p.m("#ffe2ae", { e: 0.35 }));
  }
  for (const [x, y, r] of [[0, 15, 3.6], [-6, 23, 2], [6, 22, 2.2], [1, 28, 1.6]]) {
    p.ell(x, y, 8, r + 1.2, r + 1.2, 2.4, d(p));
    p.ell(x, y, 9, r, r * 0.8, 2.4, e(p));
    p.ell(x, y, 10.6, r * 0.35, r * 0.7, 1.6, p.m("#04161a"));
  }
  const g = (r) => {
    const v = new Vox(44, 44, 22, -22);
    v.fill((x, y, z) => {
      const q2 = Math.hypot(x, y);
      return q2 < r * (1 - Math.abs(z + 5) * 0.035) && z < 1 && z > -11;
    }, s2(v));
    fin(v, 0.12);
    for (let i = 0; i < 5; i++) {
      const k = i / 5 * 6.28 + 1.57;
      v.cap([Math.cos(k) * r * 0.9, Math.sin(k) * r * 0.9, -5], [Math.cos(k) * (r + 5), Math.sin(k) * (r + 5), -9], 2.4, 0.5, i ? d(v) : e(v));
    }
    return v;
  };
  const g1 = g(16), a1 = new Vox(16, 34, 16, -30);
  a1.cap([0, 0, 0], [0, -26, 0], 4.4, 3, s2(a1));
  for (let i = 0; i < 4; i++) a1.fill((x, y, z) => Math.abs(y + 4 + i * 6) < 1.6 && Math.hypot(x, z) < 5.6, d(a1));
  a1.on((x, y, z) => crack(x, y, z, 0.8, 0.14), a(a1));
  const a2 = new Vox(26, 44, 26, -40);
  a2.cap([0, 0, 0], [0, -22, 0], 3, 2.2, s2(a2));
  a2.on((x, y, z) => crack(x, y, z, 0.8, 0.14), a(a2));
  a2.ell(0, -25, 0, 5.4, 5.4, 5.4, d(a2));
  a2.ell(0, -25, 0, 5.7, 3, 5.7, e(a2));
  for (let i = 0; i < 4; i++) {
    const k = i * 1.57;
    a2.chain([[Math.cos(k) * 4, -28, Math.sin(k) * 4], [Math.cos(k) * 9, -33, Math.sin(k) * 9], [Math.cos(k) * 5, -39, Math.sin(k) * 5]], 2, 0.4, a(a2));
  }
  const ring = (R2, n, sd) => {
    const v = new Vox(104, 22, 104, -11), G4 = v.m("#7ec850", { v: 0.2 }), dr = v.m("#8a5a3d", { v: 0.2 }), st = v.m("#7d8494", { v: 0.2 }), sn = v.m("#f0c878", { v: 0.15 });
    for (let i = 0; i < n; i++) {
      const k = (i + hash2(i, sd) * 0.7) / n * 6.28, r = R2 + (hash2(i, sd + 1) - 0.5) * 9, cx = Math.cos(k) * r, cz = Math.sin(k) * r, cy = (hash2(i, sd + 2) - 0.5) * 9, q2 = 1.6 + hash2(i, sd + 3) * 3.6;
      v.fill((x, y, z) => Math.abs(x - cx) < q2 && Math.abs(z - cz) < q2 && y < cy + q2 * 0.6 && y > cy - q2 * (1 - Math.hypot(x - cx, z - cz) / q2 * 0.7) - 1, i % 4 === 3 ? sn : i % 3 ? st : dr, [cx - q2, cx + q2, cy - q2 * 2 - 1, cy + q2, cz - q2, cz + q2]);
      if (i % 3 === 0) v.on((x, y, z) => Math.abs(x - cx) < q2 && Math.abs(z - cz) < q2 && y > cy + q2 * 0.6 - 1.1, G4, [cx - q2, cx + q2, cy - q2, cy + q2, cz - q2, cz + q2]);
    }
    return v;
  };
  const B2 = [["core", null, [0, 0, 0]]], P = [["core", c]];
  for (let i = 0; i < 4; i++) {
    const k = i * Math.PI / 2 + Math.PI / 4;
    B2.push(["p" + i, "core", [Math.cos(k) * 20, Math.sin(k) * 20, 15]]);
    P.push(["p" + i, p, void 0, 1, [0, 0, k - Math.PI / 2]]);
  }
  let q = "core";
  for (let i = 0; i < 7; i++) {
    B2.push(["s" + i, q, [0, 0, i ? -10 * (1 - i * 0.08) : -22]]);
    P.push(["s" + i, g1, void 0, 1 - i * 0.115]);
    q = "s" + i;
  }
  for (let i = 0; i < 6; i++) {
    const k = -Math.PI / 2 + (i - 2.5) * 0.55;
    B2.push(["a" + i, "core", [Math.cos(k) * 25, Math.sin(k) * 23, i % 2 ? 4 : -6]], ["b" + i, "a" + i, [0, -26, 0]]);
    P.push(["a" + i, a1], ["b" + i, a2]);
  }
  B2.push(["r0", "core", [0, 0, 0]], ["r1", "core", [0, 0, -14]]);
  P.push(["r0", ring(40, 17, 3), void 0, 1.05], ["r1", ring(34, 13, 9), void 0, 1.5]);
  return model(B2, P, 0.3);
}
function moon() {
  const R2 = 25, nz = (x, y, z) => vn3(x * 0.22, y * 0.22, z * 0.22, 6);
  const base = (v) => {
    const a = v.m("#a89f98", { v: 0.12, e: 0.3, r: 1 }), b = v.m("#7c7280", { v: 0.16, e: 0.26, r: 1 }), c = v.m("#4d4458", { v: 0.16, e: 0.2, r: 1 });
    return { a, b, c };
  };
  const cr = [];
  for (let i = 0; i < 26; i++) {
    const u = hash2(i, 1) * 2 - 1, f = hash2(i, 2) * 6.28, q = Math.sqrt(1 - u * u);
    cr.push([Math.cos(f) * q * R2, u * R2, Math.sin(f) * q * R2, 2.4 + hash2(i, 3) * 5]);
  }
  const paint = (v, m2) => {
    v.on((x, y, z) => nz(x, y, z) > 0.62, m2.b);
    for (const [x0, y0, z0, r] of cr) {
      v.cut((x, y, z) => Math.hypot(x - x0, y - y0, z - z0) < r * 0.7, [x0 - r, x0 + r, y0 - r, y0 + r, z0 - r, z0 + r]);
      v.on((x, y, z) => {
        const d = Math.hypot(x - x0, y - y0, z - z0);
        return d < r * 0.98;
      }, m2.c, [x0 - r, x0 + r, y0 - r, y0 + r, z0 - r, z0 + r]);
    }
  };
  const h = new Vox(54, 54, 54, -27), m = base(h);
  const mouth = (x) => -4.5 + x * x * 0.012;
  h.fill((x, y, z) => x * x + y * y + z * z < R2 * R2 && (z < 0 ? y > -9 : y > mouth(x)), m.a);
  paint(h, m);
  h.cut((x, y, z) => z > 3 && y < mouth(x) + 1.5 && Math.hypot(x, y, z) < R2 - 5 && y > -12);
  const dk = h.m("#2a0810", { e: 0.1 }), rd = h.m("#ff2418", { e: 1, v: 0.2 }), th = h.m("#fff0c8", { e: 0.5, r: 0.4, v: 0.05 });
  h.on((x, y, z) => y < mouth(x) + 3 && z > -2 && Math.hypot(x, y, z) < R2 - 3.4, dk);
  for (const s2 of [-1, 1]) {
    h.cut((x, y, z) => {
      const X2 = x * s2 - 10, Y2 = y - 7.5 - X2 * 0.42;
      return z > 0 && (X2 / 6.6) ** 2 + (Y2 / 4.4) ** 2 < 1 && Math.hypot(x, y, z) > R2 - 6;
    });
    h.on((x, y, z) => {
      const X2 = x * s2 - 10, Y2 = y - 7.5 - X2 * 0.42;
      return z > 0 && (X2 / 7.6) ** 2 + (Y2 / 5.4) ** 2 < 1;
    }, dk);
    h.on((x, y, z) => {
      const X2 = x * s2 - 9.4, Y2 = y - 6.6 - X2 * 0.4;
      return z > 0 && (X2 / 3.6) ** 2 + (Y2 / 2.6) ** 2 < 1;
    }, rd);
    h.cap([s2 * 4, 9, 23], [s2 * 17, 17.6, 14], 2.2, 1.6, m.b);
  }
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 3.1, z = Math.sqrt(Math.max(0, (R2 - 1.8) ** 2 - x * x - 20));
    h.cap([x, mouth(x) + 1.6, z], [x * 0.98, mouth(x) - (i % 2 ? 9.4 : 6), z + 0.6], 2, 0.3, th);
  }
  const j = new Vox(54, 40, 54, -27), jm = base(j);
  j.fill((x, y, z) => x * x + y * y + z * z < (R2 - 0.3) ** 2 && y < -8 && y < (z < 0 ? -9 : -6), jm.a);
  paint(j, jm);
  j.on((x, y, z) => y > -10 && Math.hypot(x, y, z) < R2 - 3.4, j.m("#4a0c14", { e: 0.25 }));
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 3.1, z = Math.sqrt(Math.max(0, (R2 - 2.4) ** 2 - x * x - 64));
    j.cap([x, -9, z], [x * 0.98, -9 + (i % 2 ? 8.4 : 5.4), z + 0.4], 1.9, 0.3, j.m("#fff0c8", { e: 0.5, v: 0.05 }));
  }
  return model([["hips", null, [0, 0, 0]], ["jaw", "hips", [0, 0, 0]]], [["hips", h], ["jaw", j]], 1 / 25);
}
var wool = (b) => {
  b.fill((x, y, z) => {
    const q = Math.pow(Math.abs(x) / 9, 2.4) + Math.pow(Math.abs(y - 1) / 8.4, 2.4) + Math.pow(Math.abs(z) / 11.4, 2.6);
    return q < 1 - 0.22 * vn3(x * 0.45, y * 0.45, z * 0.45);
  }, b.m("#f6ead8", { v: 0.1 }));
};
var MK = {
  curuk: () => husk("curuk"),
  kumsarik: () => husk("kum"),
  ayazcuruk: () => husk("ayaz"),
  kemikokcu: boneArcher,
  agci: () => spider(0),
  kumagci: () => spider(1),
  buzagci: () => spider(2),
  fitil,
  kandil,
  ifrit,
  bekci: golem,
  vorlun,
  akrepsah,
  buzboynuz,
  kozkabuk,
  oburgok,
  ay: moon,
  yunak: () => quad({ w: 7, h: 6.4, l: 10, leg: 9, lt: 1.7, col: "#e9d9c4", c2: "#d8c4ac", body: wool, hy: 5, s: 0.046, head: (h) => {
    h.ell(0, 1, 3, 4, 4, 5, h.m("#6b4a4a", { v: 0.1 }));
    h.ell(0, 4.4, 0, 5, 3.6, 4.4, h.m("#f6ead8", { v: 0.1 }));
    eyes(h, 3.2, 1, 4.6);
    for (const s2 of [-1, 1]) h.chain([[s2 * 4, 4, 0], [s2 * 8, 4, -2], [s2 * 9, 0, 0], [s2 * 6.6, -2, 3]], 1.8, 0.8, h.m("#c9a56a", { v: 0.2 }));
  } }),
  geyik: () => quad({ w: 5, h: 5.4, l: 10.5, leg: 14, lt: 1.4, col: "#c07a48", c2: "#f0d9b4", hy: 7, hz: 9, s: 0.05, tail: "#fff3dc", body: (b) => b.on((x, y, z) => y > 0 && vn3(x * 0.5, y * 0.5, z * 0.5) > 0.86, b.m("#ffe9c4")), head: (h) => {
    h.cap([0, -5, -1], [0, 5, 2], 3, 2.4, h.m("#c07a48", { v: 0.14 }));
    h.ell(0, 7, 3, 3.4, 3.4, 4, h.m("#c07a48", { v: 0.14 }));
    h.box(-1.8, 1.8, 4.6, 7.4, 5, 10, h.m("#f0d9b4"), 0.8);
    h.box(-1, 1, 6, 7.4, 9.4, 10.6, h.m("#2a1c20"));
    eyes(h, 2.9, 7, 4);
    for (const s2 of [-1, 1]) {
      h.cap([s2 * 3, 9, 1], [s2 * 6.4, 10.4, 0], 1.3, 0.5, h.m("#c07a48"));
      h.chain([[s2 * 1.6, 10, 1], [s2 * 4, 15, -1], [s2 * 8, 18, 0], [s2 * 8.4, 22, 2]], 1, 0.4, h.m("#e8d2a4"));
      h.cap([s2 * 4, 15, -1], [s2 * 3.4, 20, 2], 0.8, 0.4, h.m("#e8d2a4"));
      h.cap([s2 * 8, 18, 0], [s2 * 12, 20, 1], 0.8, 0.4, h.m("#e8d2a4"));
    }
  } }),
  domuz: () => quad({ w: 7, h: 6.4, l: 10.5, leg: 6, lt: 2, col: "#7a4f42", c2: "#a87860", hy: 0, s: 0.05, body: (b) => {
    for (let i = -4; i <= 4; i++) b.cap([0, 5.4, i * 2.2], [0, 9.4 - Math.abs(i) * 0.4, i * 2.2 - 1.4], 1.2, 0.5, b.m("#3a2430"));
  }, head: (h) => {
    h.ell(0, 1, 2, 5.6, 5.4, 6, h.m("#7a4f42", { v: 0.15 }));
    h.box(-2.6, 2.6, -2.4, 2, 6, 11, h.m("#c08a78"), 1);
    h.px(-1.4, 0, 10.6, h.m("#2a1418")).px(1.4, 0, 10.6, h.m("#2a1418"));
    eyes(h, 3.6, 2.4, 5.6);
    for (const s2 of [-1, 1]) {
      h.chain([[s2 * 3, -1.6, 8], [s2 * 5, 0, 9.6], [s2 * 5, 3.6, 9.6]], 1, 0.4, h.m("#fff0d0"));
      h.cap([s2 * 4, 5, 0], [s2 * 6.4, 9, -1], 1.6, 0.5, h.m("#5a3430"));
    }
  } }),
  tombul: () => quad({ w: 6, h: 6.4, l: 6.4, leg: 5, lt: 0.9, col: "#ffcf5a", c2: "#fff0c0", hy: 5, hz: 2, s: 0.045, tail: "#ff8a4a", body: (b) => {
    for (const s2 of [-1, 1]) b.ell(s2 * 6, 0, -1, 1.7, 4, 4.6, b.m("#ff9d3c", { v: 0.16 }));
  }, head: (h) => {
    h.ell(0, 2, 0, 4, 4, 4, h.m("#ffcf5a", { v: 0.1 }));
    h.fill((x, y, z) => Math.abs(x) < 1.6 && Math.abs(y - 1.4) < 1.2 && z > 3 && z < 7 - Math.abs(x), h.m("#ff7a3c"));
    eyes(h, 2.5, 2.2, 2.6);
    for (let i = 0; i < 3; i++) h.cap([0, 5, 1 - i * 1.4], [0, 9 - i, 0 - i * 2.4], 1, 0.4, h.m("#ff4f6a"));
  } }),
  drake: () => drake(),
  drake1: () => drake("#38c8c0", "#e6fff0", "#2456a8"),
  drake2: () => drake("#9a5cff", "#ffd6f4", "#4a1f8a"),
  drake3: () => drake("#5dbb4a", "#fff2a8", "#2a6a4a"),
  drake4: () => drake("#f2f0ff", "#ffd98a", "#7a86c8"),
  drake5: () => drake("#3a3448", "#ff7a4a", "#c22a3a"),
  heykel: () => drake("#8f97a8", "#b9bfc9", "#6b7286", true)
};

// tools/model/form.ts
var { max, min, abs, hypot, pow } = Math;
var cl = (v) => max(0, min(1, v));
var lr = (a, b, t) => a + (b - a) * t;
var smin = (a, b, k) => {
  if (k <= 0) return min(a, b);
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
var smax = (a, b, k) => -smin(-a, -b, k);
var ub = (L) => L.reduce((o, q) => o.map((v, i) => i & 1 ? max(v, q.b[i]) : min(v, q.b[i])), [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]);
var E2 = (c, r) => {
  const R2 = typeof r === "number" ? [r, r, r] : r;
  return { f: (x, y, z) => {
    const a = (x - c[0]) / R2[0], b = (y - c[1]) / R2[1], d = (z - c[2]) / R2[2], k = hypot(a, b, d), q = hypot(a / R2[0], b / R2[1], d / R2[2]);
    return q < 1e-6 ? -min(...R2) : k * (k - 1) / q;
  }, b: [c[0] - R2[0], c[0] + R2[0], c[1] - R2[1], c[1] + R2[1], c[2] - R2[2], c[2] + R2[2]] };
};
var C = (a, b, r0, r1 = r0) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, R2 = max(r0, r1);
  return { f: (x, y, z) => {
    const t = cl(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L);
    return hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - lr(r0, r1, t);
  }, b: [0, 1, 2].flatMap((i) => [min(a[i], b[i]) - R2, max(a[i], b[i]) + R2]) };
};
var egri = (p, S2) => {
  const n = p.length, q = [];
  for (let i = 0; i < n - 1; i++) {
    const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(n - 1, i + 2)];
    for (let j = 0; j < S2; j++) {
      const t = j / S2;
      q.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
  }
  q.push(p[n - 1]);
  return q;
};
var T = (p, r0, r1, yari = () => 1, S2 = 5) => {
  const q = p.length > 2 ? egri(p, S2) : p, n = q.length - 1, L = [];
  const r = (t) => max(0.05, lr(r0, r1, t) * yari(t));
  for (let i = 0; i < n; i++) L.push(C(q[i], q[i + 1], r(i / n), r((i + 1) / n)));
  return U(...L);
};
var B = (c, h, rd = 0.3, rot) => {
  const m = rot ? donus(rot) : null, R2 = hypot(...h);
  return { f: (x, y, z) => {
    x -= c[0];
    y -= c[1];
    z -= c[2];
    if (m) [x, y, z] = [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
    const a = abs(x) - h[0] + rd, b = abs(y) - h[1] + rd, d = abs(z) - h[2] + rd;
    return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - rd;
  }, b: m ? [c[0] - R2, c[0] + R2, c[1] - R2, c[1] + R2, c[2] - R2, c[2] + R2] : [c[0] - h[0], c[0] + h[0], c[1] - h[1], c[1] + h[1], c[2] - h[2], c[2] + h[2]] };
};
var donus = (r) => {
  const [a, b] = [Math.cos(r[0]), Math.sin(r[0])], [c, d] = [Math.cos(r[1]), Math.sin(r[1])], [e, f] = [Math.cos(r[2]), Math.sin(r[2])];
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
};
var G3 = (s2, p = 2.4, k = 0.8) => {
  s2 = [...s2].sort((a, b) => a[0] - b[0]);
  const n = s2.length, y0 = s2[0][0], y1 = s2[n - 1][0], R2 = max(...s2.map((q) => max(q[1] + abs(q[3] || 0), q[2] + abs(q[4] || 0))));
  return { f: (x, y, z) => {
    const Y2 = max(y0, min(y1, y));
    let i = 0;
    while (i < n - 2 && Y2 > s2[i + 1][0]) i++;
    const a = s2[i], b = s2[i + 1], u = (Y2 - a[0]) / (b[0] - a[0]), P = s2[max(0, i - 1)], N2 = s2[min(n - 1, i + 2)], w = (j) => {
      const v0 = P[j] || 0, v1 = a[j] || 0, v2 = b[j] || 0, v3 = N2[j] || 0, H = b[0] - a[0], m1 = i ? (v2 - v0) / (b[0] - P[0]) * H : v2 - v1, m2 = i < n - 2 ? (v3 - v1) / (N2[0] - a[0]) * H : v2 - v1, t2 = u * u, t3 = t2 * u;
      return (2 * t3 - 3 * t2 + 1) * v1 + (t3 - 2 * t2 + u) * m1 + (3 * t2 - 2 * t3) * v2 + (t3 - t2) * m2;
    };
    const rx = max(0.1, w(1)), rz = max(0.1, w(2)), q = pow(pow(abs(x - w(3)) / rx, p) + pow(abs(z - w(4)) / rz, p), 1 / p);
    return smax((q - 1) * min(rx, rz), max(y0 - y, y - y1), k);
  }, b: [-R2, R2, y0, y1, -R2, R2] };
};
var D = (c, r, h, rd = 0.2, e = 2) => {
  const a = [0, 1, 2].filter((i) => i !== e);
  return { f: (x, y, z) => {
    const p = [x - c[0], y - c[1], z - c[2]], u = hypot(p[a[0]], p[a[1]]) - r + rd, v = abs(p[e]) - h + rd;
    return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - rd;
  }, b: [0, 1, 2].flatMap((i) => {
    const q = i === e ? h : r;
    return [c[i] - q, c[i] + q];
  }) };
};
var Hk = (c, R2, r, e = 1, sx = 1, sz = 1) => {
  const a = [0, 1, 2].filter((i) => i !== e), M = R2 * max(sx, sz, 1) + r;
  return { f: (x, y, z) => {
    const p = [x - c[0], y - c[1], z - c[2]];
    return hypot(hypot(p[a[0]] / sx, p[a[1]] / sz) - R2, p[e]) - r;
  }, b: [0, 1, 2].flatMap((i) => {
    const q = i === e ? r : M;
    return [c[i] - q, c[i] + q];
  }) };
};
var kut = (b, x, y, z) => {
  const X2 = x < b[0] ? b[0] - x : x > b[1] ? x - b[1] : 0, Y2 = y < b[2] ? b[2] - y : y > b[3] ? y - b[3] : 0, Z = z < b[4] ? b[4] - z : z > b[5] ? z - b[5] : 0;
  return X2 * X2 + Y2 * Y2 + Z * Z;
};
var U = (...L) => {
  const n = L.length;
  return { f: (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < n; i++) {
      const g = L[i], q = kut(g.b, x, y, z);
      if (q > 0 && (d < 0 || q > d * d)) continue;
      const v = g.f(x, y, z);
      if (v < d) d = v;
    }
    return d;
  }, b: ub(L) };
};
var SU = (k, ...L) => {
  const n = L.length;
  return { f: (x, y, z) => {
    let d = L[0].f(x, y, z);
    for (let i = 1; i < n; i++) {
      const g = L[i], q = kut(g.b, x, y, z);
      if (q > 0) {
        const e = d + k;
        if (e < 0 || q > e * e) continue;
      }
      d = smin(d, g.f(x, y, z), k);
    }
    return d;
  }, b: ub(L).map((v, i) => v + (i & 1 ? k * 0.2 : -k * 0.2)) };
};
var O = (a, d) => ({ f: (x, y, z) => a.f(x, y, z) - d, b: a.b.map((v, i) => v + (i & 1 ? d : -d)) });
var I = (a, r, k = 0.25) => {
  const g = typeof r === "function" ? r : r.f;
  return { f: (x, y, z) => smax(a.f(x, y, z), g(x, y, z), k), b: typeof r === "function" ? a.b : a.b.map((v, i) => i & 1 ? min(v, r.b[i]) : max(v, r.b[i])) };
};
var X = (a, r, k = 0.25) => {
  const g = typeof r === "function" ? r : r.f;
  return { f: (x, y, z) => smax(a.f(x, y, z), -g(x, y, z), k), b: a.b };
};
var A2 = (a) => ({ f: (x, y, z) => a.f(abs(x), y, z), b: [-a.b[1], a.b[1], ...a.b.slice(2)] });
var Mv = (a, t, r, s2 = 1) => {
  const m = donus(r || [0, 0, 0]), c = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const p = [a.b[i & 1 ? 1 : 0], a.b[i & 2 ? 3 : 2], a.b[i & 4 ? 5 : 4]];
    return [0, 1, 2].map((k) => (m[k * 3] * p[0] + m[k * 3 + 1] * p[1] + m[k * 3 + 2] * p[2]) * s2 + t[k]);
  });
  return { f: (x, y, z) => {
    x = (x - t[0]) / s2;
    y = (y - t[1]) / s2;
    z = (z - t[2]) / s2;
    return a.f(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z) * s2;
  }, b: [0, 1, 2].flatMap((k) => [min(...c.map((q) => q[k])), max(...c.map((q) => q[k]))]) };
};
var cap = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var bir = (a) => {
  const l2 = hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l2, a[1] / l2, a[2] / l2];
};
var bicak = (p, W2, th, n, pr = (t) => pow(1 - t, 0.6) * (0.55 + 0.9 * t), S2 = 5) => {
  const q = p.length > 2 ? egri(p, S2) : [0, 0.25, 0.5, 0.75, 1].map((t) => p[0].map((v, i) => lr(v, p[1][i], t))), N2 = q.length - 1, Q = q.slice(0, N2).map((a, i) => {
    const d = q[i + 1].map((v, j) => v - a[j]), L = hypot(d[0], d[1], d[2]) || 1e-6, u = d.map((v) => v / L), s2 = bir(cap(n, u)), m = cap(u, s2);
    return [...a, ...u, ...s2, ...m, L];
  }), M = max(W2 * 1.3, th);
  return { f: (x, y, z) => {
    let o = 1e9;
    for (let i = 0; i < N2; i++) {
      const a = Q[i], X2 = x - a[0], Y2 = y - a[1], Z = z - a[2], h = X2 * a[3] + Y2 * a[4] + Z * a[5], t = max(0, min(a[12], h)), k = max(0.04, pr((i + t / a[12]) / N2)), w = W2 * k, e = th * (0.35 + 0.65 * min(1, k)), d = (abs(X2 * a[6] + Y2 * a[7] + Z * a[8]) / w + abs(X2 * a[9] + Y2 * a[10] + Z * a[11]) / e - 1) * w * e / hypot(w, e), v = h - t, D2 = v ? hypot(max(d, 0), v) + min(d, 0) * 0 : d;
      if (D2 < o) o = D2;
    }
    return o;
  }, b: [0, 1, 2].flatMap((i) => [min(...q.map((v) => v[i])) - M, max(...q.map((v) => v[i])) + M]) };
};
var kristal = (a, b, r, k = 6, uc3 = 0.42) => {
  const d = b.map((v, i) => v - a[i]), L = hypot(d[0], d[1], d[2]), u = d.map((v) => v / L), s2 = bir(cap(abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u)), m = cap(u, s2), K2 = Array.from({ length: k }, (_, i) => {
    const q = i / k * 2 * Math.PI + a[0] * 3.1 + b[1];
    return [Math.cos(q), Math.sin(q), 0.88 + 0.24 * abs(Math.sin(i * 4.7 + a[2] * 5 + b[0] * 3))];
  });
  return { f: (x, y, z) => {
    const X2 = x - a[0], Y2 = y - a[1], Z = z - a[2], h = X2 * u[0] + Y2 * u[1] + Z * u[2], p = X2 * s2[0] + Y2 * s2[1] + Z * s2[2], q = X2 * m[0] + Y2 * m[1] + Z * m[2], R2 = r * min(1, (L - h) / (L * uc3), 0.72 + h / L * 0.7);
    let o = -1e9;
    for (const e of K2) o = max(o, p * e[0] + q * e[1] - R2 * e[2]);
    return max(o * 0.8, -h);
  }, b: [0, 1, 2].flatMap((i) => [min(a[i], b[i]) - r * 1.1, max(a[i], b[i]) + r * 1.1]) };
};
var plak = (g, d, r, uc3 = 0.3, k = 0.12) => ({ f: (x, y, z) => {
  const q = r(x, y, z);
  return smax(g.f(x, y, z) - d - uc3 * Math.exp(min(0, q) * 1.7), q, k);
}, b: g.b.map((v, i) => v + (i & 1 ? d + uc3 : -d - uc3)) });
var lamel = (g, y0, y1, d, eg = 0.4, kav = 0.05) => ({ f: (x, y, z) => {
  const Y2 = y + kav * x * x * (z > 0 ? -1 : -0.4);
  return smax(g.f(x, y, z) - d - eg * max(0, min(1.2, (y1 - Y2) / (y1 - y0))), max(y0 - Y2, Y2 - y1), 0.12);
}, b: [g.b[0] - d - eg, g.b[1] + d + eg, max(g.b[2] - 1, y0 - 0.5), min(g.b[3] + 1, y1 + abs(kav) * 40 + 0.5), g.b[4] - d - eg, g.b[5] + d + eg] });
var pullu = (g, h, w, am, R0 = 0, siv = 0.7) => ({ f: (x, y, z) => {
  const d = g.f(x, y, z);
  if (d > am * 2.5 || d < -am) return d - (d > 0 ? am * 0.5 : 0);
  const u = R0 ? Math.atan2(x, z) * R0 : x;
  let t = 0;
  for (let j = Math.floor(y / h) + 1, n = 0; n < 3; n++, j--) {
    const o = j & 1 ? 0.5 : 0, c = (Math.round(u / w - o) + o) * w, q = abs(u - c) / (w * 0.5), a = j * h - h * siv * (1 - q * q * 0.5 - q * 0.5);
    if (y >= a) {
      t = max(0.12, 1 - (y - a) / (h * (1 + siv))) * (1 - 0.35 * q * q);
      break;
    }
  }
  return d - am * t;
}, b: g.b.map((v, i) => v + (i & 1 ? am : -am)) });
var kat = (g, u, am) => ({ f: (x, y, z) => {
  const d = g.f(x, y, z);
  if (d > 1.5 || d < -1) return d;
  const q = u(x, y, z), t = q - Math.floor(q);
  return d - am * t * t;
}, b: g.b.map((v, i) => v + (i & 1 ? am : -am)) });
var kirp = (g, y0, y1) => ({ f: g.f, b: [g.b[0], g.b[1], max(g.b[2], y0), min(g.b[3], y1), g.b[4], g.b[5]] });
var levha = (g, d, r, k = 0.3) => I(O(g, d), r, k);
var serit = (g, d, r, w, k = 0.2) => I(O(g, d), (x, y, z) => abs(r(x, y, z)) - w, k);
var mt = (c, o = {}) => ({ c: typeof c === "string" ? [1, 3, 5].map((a) => parseInt(c.slice(a, a + 2), 16)) : c, e: o.e || 0, r: o.r ?? 0.75, m: o.m || 0, v: 0, s: o.s });
function ag({ g, c }) {
  const b = g.b, dim = max(b[1] - b[0], b[3] - b[2], b[5] - b[4]), h = c || max(0.13, min(0.42, dim / 40)), o = [b[0] - h * 1.5, b[2] - h * 1.5, b[4] - h * 1.5], n = [0, 1, 2].map((i) => Math.ceil((b[i * 2 + 1] - b[i * 2] + h * 3) / h) + 1), [X2, Y2, Z] = n, V = new Float32Array(X2 * Y2 * Z);
  const S4 = 4;
  for (let by = 0; by < Y2; by += S4) for (let bz = 0; bz < Z; bz += S4) for (let bx = 0; bx < X2; bx += S4) {
    const d0 = g.f(o[0] + (bx + 1.5) * h, o[1] + (by + 1.5) * h, o[2] + (bz + 1.5) * h), uz = abs(d0) > h * 6.2;
    for (let y = by; y < min(Y2, by + S4); y++) for (let z = bz; z < min(Z, bz + S4); z++) for (let x = bx; x < min(X2, bx + S4); x++) V[y * X2 * Z + z * X2 + x] = uz ? d0 : g.f(o[0] + x * h, o[1] + y * h, o[2] + z * h);
  }
  const id = new Int32Array(X2 * Y2 * Z).fill(-1), p = [], N2 = [], ind = [], sx = 1, sz = X2, sy = X2 * Z, cs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, i >> 1 & 1, i >> 2]), eg = [];
  for (let i = 0; i < 8; i++) for (const d of [1, 2, 4]) if (!(i & d)) eg.push([i, i | d]);
  const gr = (x, y, z) => {
    const e = h * 0.12;
    return [g.f(x + e, y, z) - g.f(x - e, y, z), g.f(x, y + e, z) - g.f(x, y - e, z), g.f(x, y, z + e) - g.f(x, y, z - e)].map((v) => v / (2 * e));
  };
  for (let y = 0; y < Y2 - 1; y++) for (let z = 0; z < Z - 1; z++) for (let x = 0; x < X2 - 1; x++) {
    const k = y * sy + z * sz + x;
    let m = 0;
    const v = cs.map(([a, b2, c2], i) => {
      const w = V[k + a * sx + b2 * sy + c2 * sz];
      if (w < 0) m |= 1 << i;
      return w;
    });
    if (!m || m === 255) continue;
    let ax = 0, ay3 = 0, az = 0, t = 0;
    for (const [i, j] of eg) if (v[i] < 0 !== v[j] < 0) {
      const u = v[i] / (v[i] - v[j]);
      ax += lr(cs[i][0], cs[j][0], u);
      ay3 += lr(cs[i][1], cs[j][1], u);
      az += lr(cs[i][2], cs[j][2], u);
      t++;
    }
    let P = [o[0] + (x + ax / t) * h, o[1] + (y + ay3 / t) * h, o[2] + (z + az / t) * h];
    const P0 = [...P];
    for (let s2 = 0; s2 < 3; s2++) {
      const G22 = gr(P[0], P[1], P[2]), l3 = G22[0] ** 2 + G22[1] ** 2 + G22[2] ** 2, d = g.f(P[0], P[1], P[2]);
      if (l3 < 1e-6) break;
      const w = d / l3 * 0.9;
      P = P.map((v2, i) => max(P0[i] - h * 0.75, min(P0[i] + h * 0.75, v2 - G22[i] * w)));
    }
    const nn = gr(P[0], P[1], P[2]), l2 = hypot(...nn) || 1;
    id[k] = p.length / 3;
    p.push(...P);
    N2.push(nn[0] / l2, nn[1] / l2, nn[2] / l2);
  }
  const qd = (a, b2, c2, d, f) => {
    if (a < 0 || b2 < 0 || c2 < 0 || d < 0) return;
    if (f) [b2, d] = [d, b2];
    const L = (i, j) => hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]);
    if (L(a, c2) < L(b2, d)) ind.push(a, b2, c2, a, c2, d);
    else ind.push(b2, c2, d, b2, d, a);
  };
  for (let y = 1; y < Y2 - 1; y++) for (let z = 1; z < Z - 1; z++) for (let x = 1; x < X2 - 1; x++) {
    const k = y * sy + z * sz + x, s2 = V[k] < 0;
    if (s2 !== V[k + sx] < 0) qd(id[k], id[k - sz], id[k - sz - sy], id[k - sy], s2);
    if (s2 !== V[k + sy] < 0) qd(id[k], id[k - sx], id[k - sx - sz], id[k - sz], s2);
    if (s2 !== V[k + sz] < 0) qd(id[k], id[k - sy], id[k - sy - sx], id[k - sx], s2);
  }
  let vol = 0;
  for (let i = 0; i < ind.length; i += 3) {
    const [a, b2, c2] = [ind[i] * 3, ind[i + 1] * 3, ind[i + 2] * 3];
    vol += p[a] * (p[b2 + 1] * p[c2 + 2] - p[b2 + 2] * p[c2 + 1]) - p[a + 1] * (p[b2] * p[c2 + 2] - p[b2 + 2] * p[c2]) + p[a + 2] * (p[b2] * p[c2 + 1] - p[b2 + 1] * p[c2]);
  }
  if (vol < 0) for (let i = 0; i < ind.length; i += 3) [ind[i + 1], ind[i + 2]] = [ind[i + 2], ind[i + 1]];
  return { p, n: N2, i: ind };
}
function form(L, golge = []) {
  const pk = [];
  const o = bos(), mats2 = [], a = [], b = [], all = [...L.map((q) => q.g), ...golge], hepsi = (x, y, z) => {
    let d = 1e9;
    for (const g of all) {
      const B2 = g.b;
      if (x < B2[0] - 3 || x > B2[1] + 3 || y < B2[2] - 3 || y > B2[3] + 3 || z < B2[4] - 3 || z > B2[5] + 3) continue;
      d = min(d, g.f(x, y, z));
    }
    return d;
  };
  L.forEach((P, k) => {
    const T0 = Date.now(), m = ag(P), h = bos(), n = m.p.length / 3;
    h.p = m.p;
    h.n = m.n;
    let mi = mats2.indexOf(P.m);
    if (mi < 0) mi = mats2.push(P.m) - 1;
    const ic = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]], [nx, ny, nz] = [m.n[i * 3], m.n[i * 3 + 1], m.n[i * 3 + 2]];
      let oc = 0;
      for (const [t, w] of [[0.7, 0.32], [1.6, 0.36], [3, 0.32]]) oc += w * cl((t - hepsi(x + nx * t, y + ny * t, z + nz * t)) / t);
      h.ao.push(max(0.18, 1 - oc * 0.95));
      h.m.push(mi);
      h.b.push(0);
      {
        const kn = P.kn ?? (P.m.e > 0.25 ? 0 : P.m.m > 0.3 ? 0.75 : 0.34);
        let k2 = 0;
        if (kn) {
          const t1 = bir(cap(abs(ny) > 0.9 ? [1, 0, 0] : [0, 1, 0], [nx, ny, nz])), t2 = cap([nx, ny, nz], t1), H = 0.3;
          for (const t of [t1, t2]) for (const s2 of [H, -H]) k2 += P.g.f(x + t[0] * s2, y + t[1] * s2, z + t[2] * s2);
          k2 /= 4 * H;
          k2 = kn * (cl((k2 - 0.1) / 0.3) - 0.75 * cl((-k2 - 0.07) / 0.3));
        }
        h.sh.push((P.to ? P.to(x, y, z) : 1) * (1 + k2));
      }
      if (!P.ic) {
        for (let j = 0; j < L.length; j++) if (j !== k && !kut(L[j].g.b, x, y, z) && L[j].g.f(x, y, z) < -0.1) {
          ic[i] = 1;
          break;
        }
      }
    }
    h.i = m.i.filter((_, t) => {
      const q = t - t % 3;
      return !(ic[m.i[q]] && ic[m.i[q + 1]] && ic[m.i[q + 2]]);
    });
    if (!h.i.length) return;
    if (process.env.PARCA) console.log("  par\xE7a", k, L.length, m.p.length / 3, Date.now() - T0, "ms");
    const e = P.e ?? 0.07, s0 = sade(h, e), s1 = P.uz === 0 ? new Uint32Array(0) : sade(h, P.e1 ?? max(0.38, e * 5), 0, s0), at = o.m.length;
    for (let i = 0; i < n; i++) pk.push(k);
    for (const q of ["p", "n", "m", "b", "ao", "sh"]) for (const v of h[q]) o[q].push(v);
    for (const i of s0) a.push(at + i);
    for (const i of s1) b.push(at + i);
  });
  return { o, mats: mats2, a: Uint32Array.from(a), b: Uint32Array.from(b), pk };
}

// tools/model/kahraman.ts
var { abs: abs2, hypot: hypot2, max: max2, min: min2, sin, cos, PI, exp, floor, atan2, pow: pow2 } = Math;
var memo = /* @__PURE__ */ new Map();
var R = (c, o = {}) => {
  const k = c + JSON.stringify(o);
  let m = memo.get(k);
  if (!m) memo.set(k, m = mt(c, o));
  return m;
};
var Y = (s2, a = 1, o = {}, t = [a, a, a]) => {
  const k = s2 + t + JSON.stringify(o);
  let m = memo.get(k);
  if (!m) memo.set(k, m = mt(t, { ...o, s: s2 }));
  return m;
};
var el = (x, y, cx, cy, rx, ry) => (hypot2((x - cx) / rx, (y - cy) / ry) - 1) * min2(rx, ry);
var sg = (x, y, a, b, r0, r1 = r0) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = max2(0, min2(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return hypot2(x - a[0] - dx * t, y - a[1] - dy * t) - r0 - (r1 - r0) * t;
};
var rnd = (i) => {
  const v = sin(i * 127.1 + 11.7) * 43758.5453;
  return v - floor(v);
};
var des = (g, d, b, r) => ({ f: I(O(g, d), (x, y, z) => max2(r(x, y), 0.3 - z), 0.04).f, b: [b[0], b[1], b[2], b[3], 0.2, 8] });
var des2 = (g, d, b, r) => {
  const q = des(g, d, b, (x, y) => r(abs2(x), y));
  return { f: q.f, b: [-b[1], b[1], b[2], b[3], 0.2, 8] };
};
var yol = (p, w0, w1 = w0) => (x, y) => {
  let d = 1e9;
  const n = p.length - 1;
  for (let i = 0; i < n; i++) d = min2(d, sg(x, y, p[i], p[i + 1], w0 + (w1 - w0) * i / n, w0 + (w1 - w0) * (i + 1) / n));
  return d;
};
var enaz = (...f) => (x, y) => min2(...f.map((q) => q(x, y)));
var cev = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI, i));
var dizi = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));
var uc = (v, p) => abs2((v % p + p) % p - p / 2);
var leke = (s2, a, b, sd = 5) => (x, y, z) => a + (b - a) * vn3(x * s2, y * s2, z * s2, sd);
var dus = (y0, y1, a, b) => (_x, y) => a + (b - a) * max2(0, min2(1, (y - y0) / (y1 - y0)));
var sk = Y("sk", 0.94, { r: 0.55, m: 0.04 });
var skK = Y("sk", 1, { r: 0.6, m: 0.04 }, [0.74, 0.55, 0.52]);
var hr = Y("hr", 0.9, { r: 0.5, m: 0.07 });
var hrK = Y("hr", 0.55, { r: 0.6 });
var ac = Y("ac", 0.5, { r: 0.85 });
var acK = Y("ac", 0.3, { r: 0.9 });
var acM = Y("ac", 0.62, { r: 0.32, m: 0.7 });
var acE = Y("ac", 1.05, { e: 1.1, r: 0.25 });
var acS = Y("ac", 0.8, { e: 0.4, r: 0.3 });
var altin = R("#c4923c", { r: 0.3, m: 0.9 });
var altinK = R("#8a6128", { r: 0.42, m: 0.85 });
var gumus = R("#a9b2c2", { r: 0.3, m: 0.85 });
var celik = R("#7b8598", { r: 0.36, m: 0.82 });
var celikK = R("#454d5e", { r: 0.44, m: 0.78 });
var kara = R("#262a35", { r: 0.46, m: 0.7 });
var deri = R("#5e3d28", { r: 0.68 });
var deriK = R("#35231a", { r: 0.74 });
var deriA = R("#80573a", { r: 0.66 });
var siyah = R("#120e16", { r: 0.5 });
var kemik = R("#d8c8a4", { r: 0.5 });
var kemikK = R("#9a8460", { r: 0.6 });
var bez = R("#cdbd9c", { r: 0.92 });
var ip = R("#6e5538", { r: 0.9 });
var PAL = {
  sovalye: { a: gumus, b: celikK, t: altin, i: acE, u: R("#232a3f", { r: 0.85 }), d: deriK },
  z2: { a: celik, b: kara, t: R("#6f5a48", { r: 0.5, m: 0.7 }), i: R("#ffb35a", { e: 0.9 }), u: R("#22252e", { r: 0.85 }), d: deriK },
  z3: { a: R("#3a7f9c", { r: 0.22, m: 0.8 }), b: R("#173a52", { r: 0.32, m: 0.75 }), t: R("#bfe9f2", { r: 0.18, m: 0.7 }), i: R("#66f0ff", { e: 1.2, r: 0.1 }), u: R("#0f2536", { r: 0.8 }), d: R("#14283a", { r: 0.7 }) },
  z4: { a: R("#5e1a26", { r: 0.3, m: 0.72 }), b: R("#241019", { r: 0.4, m: 0.7 }), t: R("#d09a3e", { r: 0.26, m: 0.92 }), i: R("#ff7a1e", { e: 1.4, r: 0.3 }), u: R("#1a0c12", { r: 0.85 }), d: R("#231016", { r: 0.7 }) }
};
var kaf = SU(1.1, E2([0, 4.55, -0.45], [2.42, 2.72, 2.85]), E2([0, 2.25, 0.55], [1.78, 1.85, 2.05]), E2([0, 0.95, 1.75], [0.78, 0.62, 0.72]));
var goz = E2([0.98, 3.38, 2.72], [0.64, 0.29, 0.62]);
var yuz = SU(0.32, X(SU(0.5, kaf, A2(E2([1.42, 2.95, 1.32], [0.72, 0.52, 0.85])), A2(C([0.35, 3.92, 2.44], [1.75, 4.02, 1.7], 0.36, 0.28))), A2(goz), 0.34), T([[0, 4, 2.28], [0, 3.1, 2.72], [0, 2.52, 3.1]], 0.2, 0.34), A2(E2([0.32, 2.42, 2.68], [0.24, 0.2, 0.32])));
var yuz2 = SU(0.22, X(yuz, (x, y, z) => max2(abs2(y - 1.62 - x * x * 0.05) - 0.055 + x * x * 0.06, abs2(x) - 0.9, 1.6 - z), 0.06), E2([0, 1.76, 2.36], [0.6, 0.14, 0.32]), E2([0, 1.42, 2.32], [0.48, 0.18, 0.36]));
var kul = A2(X(E2([2.4, 3.3, -0.35], [0.34, 0.85, 0.6]), E2([2.72, 3.35, -0.15], [0.22, 0.5, 0.32]), 0.1));
var bas = () => [{ m: sk, g: SU(0.15, yuz2, kul), c: 0.125, e: 0.018, e1: 0.16, to: (x, y, z) => 0.82 + 0.22 * max2(0, min2(1, (y - 0.5) / 3)) - (z > 1 ? 0.16 * exp(-(((abs2(x) - 0.98) / 0.85) ** 2) - ((y - 3.42) / 0.5) ** 2) : 0) }, { m: R("#d9d4cc", { r: 0.2 }), g: A2(E2([0.96, 3.4, 1.98], [0.56, 0.4, 0.6])), c: 0.08, e: 0.015, e1: 0.1 }, { m: Y("ac", 0.95, { e: 0.55, r: 0.15 }), g: A2(E2([0.93, 3.4, 2.44], [0.24, 0.26, 0.16])), c: 0.05, e: 0.01, e1: 0.08 }, { m: siyah, g: A2(U(E2([0.93, 3.4, 2.56], [0.1, 0.14, 0.08]), T([[0.42, 3.34, 2.42], [0.95, 3.68, 2.62], [1.52, 3.44, 2.2]], 0.07, 0.06))), c: 0.05, e: 0.012, uz: 0 }, { m: hrK, g: A2(T([[0.36, 4, 2.62], [1.05, 4.26, 2.5], [1.86, 4.02, 1.72]], 0.15, 0.07, (t) => 0.8 + 0.5 * sin(t * PI))), c: 0.07, e: 0.015, e1: 0.1 }, { m: skK, g: U(E2([0, 1.76, 2.43], [0.6, 0.13, 0.3]), E2([0, 1.42, 2.4], [0.48, 0.17, 0.33])), c: 0.06, e: 0.012, uz: 0, to: () => 0.62 }];
var tut = (p, r, u = 0.12, f = (t) => 0.8 + 0.45 * sin(t * PI)) => T(p, r, u, f, 4);
var dolgu = (k, L) => SU(k, ...L);
var sacT = (y0, y1) => (x, y, z) => (0.62 + 0.5 * max2(0, min2(1, (y - y0) / (y1 - y0)))) * (0.86 + 0.28 * vn3(x * 2.4, y * 0.5, z * 2.4, 3));
var hP = (g, y0 = -1) => ({ m: hr, g, c: 0.16, e: 0.035, e1: 0.22, kn: 0.7, to: sacT(y0, 7) });
var baslik = (d, alt, on = 0) => I(O(kaf, d), (x, y, z) => smax(alt(x, z) - y, z > 0.4 ? 5.35 + on - 0.16 * x * x - y - (z < 1.4 ? (1.4 - z) * 3 : 0) : -9, 0.3), 0.3);
var akan = (a, L, r = 0.55, ac2 = 0.5, i = 0) => {
  const s2 = sin(a), c = cos(a), q = 0.85 + rnd(i) * 0.3;
  return tut([[s2 * 1.1, 7, c * 1.2 - 0.6], [s2 * 2.4, 5.9, c * 2.7 - 0.5], [s2 * (2.75 + ac2 * 0.3), 3.6, c * (2.95 + ac2 * 0.3) - 0.55], ...L > 4 ? [[s2 * (2.7 + ac2) + rnd(i + 3) * 0.3, 6 - L * 0.75 * q, c * (2.8 + ac2) - 0.7]] : [], [s2 * (2.5 + ac2 * 1.2) + rnd(i + 5) * 0.5, 6 - L * q, c * (2.6 + ac2 * 1.2) - 0.8]], r);
};
var sac = [
  // 0 geriye taranmış, omuza inen savaşçı saçı
  () => [hP(dolgu(0.16, [baslik(0.2, (_x, z) => 3.4 + z * 0.5), ...dizi(9, (i, t) => {
    const x = (t - 0.5) * 4.2;
    return tut([[x * 0.8, 5.7 - x * x * 0.12, 2.35 - x * x * 0.1], [x * 0.95, 7.4 - x * x * 0.13, 1.4], [x * 1.05, 7.5 - x * x * 0.16, -1.2], [x * 1.15, 5.6 - x * x * 0.05, -3.4], [x * 1.1 + rnd(i) - 0.5, 2.4 - rnd(i + 3), -3.5]], 0.5);
  }), ...dizi(9, (i, t) => akan(PI * (0.52 + 0.96 * t), 6.6 + rnd(i) * 1.2, 0.52, 0.5, i))]), 0)],
  // 1 yandan örgülü, uzun at kuyruğu
  () => [hP(dolgu(0.14, [baslik(0.2, (_x, z) => 3.2 + z * 0.5), ...dizi(8, (i, t) => {
    const x = (t - 0.5) * 4.4;
    return tut([[x * 0.85, 5.6 - x * x * 0.12, 2.3 - x * x * 0.1], [x, 7.35 - x * x * 0.13, 1], [x * 0.8, 7.3 - x * x * 0.1, -1.6], [x * 0.3, 6.5, -3.5]], 0.48);
  }), ...dizi(7, (i, t) => tut([[(t - 0.5) * 0.7, 6.5, -3.6], [(t - 0.5) * 2.2, 6.2, -5.1], [(t - 0.5) * 2.4, 2.6, -5.6], [(t - 0.5) * 1.8 + 0.3, -1.8 - rnd(i) * 1.6, -4.9], [(t - 0.5) * 0.8, -4.6 - rnd(i + 4), -4.4]], 0.55)), ...[-1, 1].map((s2) => tut([[s2 * 1.9, 5.7, 1.9], [s2 * 2.55, 4.4, 1.7], [s2 * 2.5, 2.2, 1.5], [s2 * 2.2, -0.2, 1.7]], 0.3))]), -3), { m: altin, g: U(Hk([0, 6.45, -3.8], 0.8, 0.26, 2), Hk([0, 6.42, -4.2], 0.72, 0.16, 2)), c: 0.1, e: 0.03 }],
  // 2 uzun, dümdüz inen saç
  () => [hP(dolgu(0.14, [baslik(0.2, (_x, z) => 2.4 + z * 0.5), ...dizi(6, (i, t) => {
    const x = (t - 0.5) * 3.6;
    return tut([[x * 0.2 + 0.1, 7.2, 0.9], [x * 0.8, 6.6, 2.2], [x * 1.35, 4.9 - abs2(x) * 0.2, 2.35 - abs2(x) * 0.4]], 0.42);
  }), ...[-1, 1].flatMap((s2) => dizi(3, (i, t) => tut([[s2 * (0.4 + t * 0.4), 7.1, 0.8 - t], [s2 * 2.35, 5.4, 1.7 - t * 1.4], [s2 * 2.75, 2, 1.9 - t * 1.5], [s2 * 2.6, -2.4, 2.3 - t * 1.6], [s2 * (2.3 - t * 0.3), -5.4 - rnd(i) * 1.5, 2.6 - t * 1.8]], 0.46))), ...dizi(9, (i, t) => akan(PI * (0.62 + 0.76 * t), 13 + rnd(i) * 1.6, 0.6, 0.35, i))]), -5)],
  // 3 kukuleta altından taşan perçem
  () => [hP(dolgu(0.14, [baslik(0.12, () => 5.2), ...dizi(6, (i, t) => {
    const x = (t - 0.4) * 3.4;
    return tut([[x * 0.3, 7, 1.2], [x * 0.8, 6.4, 2.5], [x * 1.15 + 0.3, 4.9 - rnd(i) * 0.8, 2.95 - abs2(x) * 0.3]], 0.36);
  })]), 3)],
  // 4 yabani yele
  () => [hP(dolgu(0.16, [baslik(0.25, (_x, z) => 2.8 + z * 0.4), ...dizi(9, (i, t) => {
    const x = (t - 0.5) * 4.4;
    return tut([[x * 0.8, 5.7 - x * x * 0.12, 2.3 - x * x * 0.1], [x * 1.05, 7.9 - x * x * 0.14 + rnd(i) * 0.5, 1.4], [x * 1.25, 8.1 - x * x * 0.17 + rnd(i + 2) * 0.6, -1.4], [x * 1.5, 6.6 - x * x * 0.04, -4.2 - rnd(i) * 0.8]], 0.55);
  }), ...dizi(17, (i, t) => {
    const a = PI * (0.4 + 1.2 * t);
    return tut([[sin(a) * 2, 6.2, cos(a) * 2.2 - 0.6], [sin(a) * 3.1, 5 + rnd(i) * 1, cos(a) * 3.3 - 0.8], [sin(a) * 3.7, 2.2, cos(a) * 3.8 - 1], [sin(a) * (3.4 + rnd(i + 8) * 1.2), -1.4 - rnd(i + 1) * 2.4, cos(a) * 3.6 - 1.4]], 0.58);
  })]), -2), { m: kemik, g: U(...[-1, 1].flatMap((s2) => [E2([s2 * 3.5, 0.4, 1], [0.3, 0.42, 0.3]), E2([s2 * 3.35, -0.6, 0.9], [0.26, 0.34, 0.26])])), c: 0.1, e: 0.03, uz: 0 }],
  // 5 kısa, arkaya yatık (usta)
  () => [hP(dolgu(0.14, [baslik(0.16, (_x, z) => 3.4 + z * 0.5), ...dizi(9, (i, t) => {
    const x = (t - 0.5) * 4.2;
    return tut([[x * 0.8, 5.75 - x * x * 0.12, 2.3 - x * x * 0.1], [x * 0.98, 7.3 - x * x * 0.13, 1], [x * 1.05, 7.1 - x * x * 0.15, -1.6], [x * 1.05, 5, -3.2]], 0.46);
  })]), 2)],
  // 6 tepe topuzu, bağlı savaşçı
  () => [hP(dolgu(0.14, [baslik(0.18, (_x, z) => 3.8 + z * 0.5), ...cev(13, (a, i) => tut([[sin(a) * 2.2, 5.6 - max2(0, cos(a)) * 0.1, cos(a) * 2.5 - 0.3], [sin(a) * 1.5, 7.1, cos(a) * 1.6 - 0.8], [sin(a) * 0.35, 7.7, cos(a) * 0.3 - 1.4]], 0.42, 0.3, () => 1)), E2([0, 8.35, -1.6], [0.95, 0.85, 0.95]), ...cev(5, (a, i) => tut([[sin(a) * 0.5, 8.7, cos(a) * 0.5 - 1.6], [sin(a) * 1.1, 9.1, cos(a) * 1.1 - 1.8], [sin(a) * 1.5, 8.2, cos(a) * 1.4 - 2.2 - rnd(i)]], 0.3))]), 3), { m: altin, g: U(Hk([0, 7.72, -1.45], 0.72, 0.2), bicak([[-2.3, 8.9, -1.2], [0, 8.3, -1.6], [2.3, 7.8, -2]], 0.16, 0.12, [0, 0, 1], () => 1)), c: 0.09, e: 0.025 }],
  // 7 geniş kenarlı gezgin şapkası
  () => {
    const s2 = { f: (x, y, z) => smax(abs2(y - 6.1 + x * x * 0.035 - z * z * 0.012 + 0.12 * sin(x * 1.4 + z)) * 0.85 - 0.16, hypot2(x * 0.95, z + 0.2) - 5.3 + 0.25 * sin(atan2(x, z) * 5), 0.15), b: [-5.8, 5.8, 4.4, 7.2, -5.9, 5.6] }, k = SU(0.5, G3([[5.6, 2.75, 3.1, 0, -0.4], [7.4, 2.45, 2.75, 0, -0.5], [9.4, 1.3, 1.5, 0.3, -1.1], [10.8, 0.4, 0.5, 1, -2.1]], 2.1, 0.4));
    return [hP(dolgu(0.14, [baslik(0.16, (_x, z) => 3 + z * 0.5), ...dizi(9, (i, t) => akan(PI * (0.45 + 1.1 * t), 7 + rnd(i) * 1.5, 0.5, 0.4, i))]), 0), { m: deriA, g: SU(0.4, s2, k), c: 0.2, e: 0.045, to: leke(0.7, 0.75, 1.1) }, { m: ac, g: levha(k, 0.16, (_x, y) => abs2(y - 6.75) - 0.42), c: 0.14, e: 0.04 }, { m: altin, g: D([0, 6.75, 2.75], 0.5, 0.2), c: 0.08, e: 0.025 }, { m: kemik, g: U(bicak([[2.6, 6.6, 1], [4, 8.8, -0.4], [4.4, 11.2, -2.6]], 0.62, 0.1, [1, 0, 0.4]), bicak([[2.7, 6.5, 0.4], [4.6, 7.8, -1.4], [5.6, 9.6, -3.4]], 0.52, 0.1, [1, 0, 0.4])), c: 0.11, e: 0.035 }];
  }
];
var sakal = () => [hP(dolgu(0.15, [I(O(kaf, 0.2), (x, y, z) => max2(smax(y - 1.35 - abs2(x) * 0.75, 0.95 - hypot2(x, (y - 1.6) * 1.7), 0.15), -0.2 - z), 0.2), ...dizi(9, (i, t) => {
  const x = (t - 0.5) * 3.4;
  return tut([[x, 1.1 + abs2(x) * 0.4, 2.3 - x * x * 0.28], [x * 1.05, -0.9, 3 - x * x * 0.2], [x * 0.8, -3 - rnd(i) * 0.5, 3.2 - x * x * 0.15], [x * 0.5, -5.4 + abs2(x) * 1.1, 2.8]], 0.5);
}), ...[-1, 1].flatMap((s2) => [tut([[s2 * 0.15, 2.05, 2.85], [s2 * 0.9, 1.75, 2.75], [s2 * 1.7, 0.4, 2.5], [s2 * 2, -1.6, 2.7]], 0.3), tut([[s2 * 1.4, 0.6, 2.2], [s2 * 1.7, -2, 2.9], [s2 * 1.55, -4.6, 3.1]], 0.42, 0.3)])]), -5), { m: altin, g: U(Hk([0, -3.6, 3], 0.78, 0.24), ...[-1, 1].flatMap((s2) => [Hk([s2 * 1.62, -3, 3], 0.5, 0.18), Hk([s2 * 1.56, -4.3, 3.1], 0.42, 0.15)])), c: 0.1, e: 0.025 }];
var gv = G3([[-1.9, 3.95, 2.85], [1.3, 3.65, 2.5], [4.6, 3.6, 2.45, 0, 0.05], [8.2, 4.95, 3.05, 0, 0.2], [10.9, 5.6, 3.2, 0, 0.05], [12.9, 4.7, 2.55, 0, -0.1], [14.3, 2.5, 2, 0, -0.2]], 2.35, 0.8);
var kasli = SU(0.7, gv, A2(E2([2.15, 10, 2.2], [2.35, 1.75, 1.35])), A2(E2([4.6, 9.2, -0.6], [1.4, 3, 2])));
var kas2 = { f: (x, y, z) => {
  let d = kasli.f(x, y, z);
  if (z > 0.5) {
    d += 0.16 * exp(-((x / 0.16) ** 2)) * (y > 1 && y < 12 ? 1 : 0);
    if (y < 7.8 && y > 1.2) d += 0.15 * exp(-((uc(y - 1.1, 2.1) / 0.2) ** 2)) * exp(-((x / 2.2) ** 4)) + 0.14 * exp(-(((abs2(x) - 2.3) / 0.28) ** 2));
  } else d += 0.2 * exp(-((x / 0.25) ** 2)) * (y > 2 ? 1 : 0);
  return d;
}, b: kasli.b };
var kiv = (g, am = 0.2, s2 = 1) => ({ f: (x, y, z) => {
  const d = g.f(x, y, z);
  if (d > 1.2 || d < -1) return d;
  const a = atan2(x, z), n = vn3(x * 0.7 * s2, y * 0.35 * s2, z * 0.7 * s2, 9), k = 1 - abs2(sin(y * 1.15 * s2 + sin(a * 2 + n * 4) * 1.1 + n * 5));
  return d - am * (k * k - 0.3) * (0.4 + n);
}, b: g.b.map((v, i) => v + (i & 1 ? am : -am)) });
var boyun = { m: sk, g: SU(0.5, C([0, 13.2, -0.4], [0, 17, 0.1], 1.5, 1.4), A2(C([0.5, 13.8, 1.5], [1.35, 16.4, -0.6], 0.42, 0.36))), c: 0.2, e: 0.035, to: () => 0.82 };
var gogus = (k = 0.55, q = 1) => {
  const g = SU(0.9, O(gv, 0.42), A2(E2([2.25 * q, 9.7, 1.9], [2.55, 2.15, 1.85])));
  return { f: (x, y, z) => g.f(x, y, z) - (z > 0 ? k * exp(-((x / 0.75) ** 2)) * max2(0, min2(1, (y - 4) / 3)) * max2(0, min2(1, (13 - y) / 2)) : 0.3 * exp(-((x / 0.5) ** 2))), b: g.b.map((v, i) => v + (i & 1 ? 0.7 : -0.7)) };
};
var gz = gogus();
var zr = (alt, v = 0.55, boy = 3) => (x, y, z) => smax(smax(alt - (z > 0 ? max2(0, 2.6 - abs2(x)) * v : 0) - y, boy - hypot2(x, (y - 14.4) * 0.95, z * 0.6), 0.25), -max2(2.75 - hypot2(y - 11.5, z), 4.5 - abs2(x)), 0.2);
var kumas = (x0, x1, y0, y1, zf, r = null, th = 0.13) => ({ f: (x, y, z) => {
  const t = (y1 - y) / (y1 - y0), w = x0 + (x1 - x0) * t;
  let q = max2(abs2(x) - w, y - y1, y0 - y);
  if (r) q = max2(q, r(x, y));
  return smax(abs2(z - zf(x, y)) * 0.85 - th, q, 0.08);
}, b: [-max2(x0, x1) - 0.2, max2(x0, x1) + 0.2, y0 - 0.3, y1 + 0.3, -7, 7] });
var kb = (g, z0, z1) => ({ f: g.f, b: [g.b[0], g.b[1], g.b[2], g.b[3], z0, z1] });
var sark = (m, t, L, w0, w1, on, desen, yirt = 0) => {
  const zf = (x, y) => on * (3.15 + max2(0, 0.8 - y) * 0.075 - x * x * 0.035) + 0.16 * sin(x * 2.2 + y * 0.25) * min2(1, max2(0, -y) * 0.2), alt = (x, y) => -L + abs2(x) * (yirt ? 0 : -0.55) + (yirt ? yirt * uc(x * 1.3 + 0.4, 1.1) * 1.6 : 0) - y + (yirt ? 0 : 0.9), g = kumas(w0, w1, -L - 1, 1, zf, alt), o = on > 0 ? [2, 5.6] : [-5.6, -2], th = O(g, 0.07);
  return [{ m, g: kb(g, o[0], o[1]), c: 0.17, e: 0.04, to: (x, y) => (0.75 + 0.35 * max2(0, 1 + y / L)) * (0.94 + 0.12 * sin(x * 2.2 + y * 0.25)) }, { m: t, g: kb({ f: (x, y, z) => {
    const q = (1 - y) / (L + 2), w = w0 + (w1 - w0) * q;
    return smax(th.f(x, y, z), 0.32 - min2(0.45, max2(0, 1)) + max2(min2(w - abs2(x), -alt(x, y)) - 0.3, -9), 0.05);
  }, b: th.b }, o[0], o[1]), c: 0.12, e: 0.04 }, ...desen ? [{ m: t, g: kb({ f: (x, y, z) => smax(th.f(x, y, z), desen(abs2(x), y), 0.04), b: th.b }, o[0], o[1]), c: 0.1, e: 0.03, uz: 0 }] : []];
};
var kemer = (m, t, i, g = gv) => [{ m, g: levha(g, 0.55, (_x, y, z) => abs2(y - 0.9 + (z > 0 ? 0.15 : 0)) - 0.62), c: 0.18, e: 0.04 }, { m: t, g: U(levha(g, 0.66, (_x, y, z) => min2(abs2(y - 1.42 + (z > 0 ? 0.15 : 0)), abs2(y - 0.2 + (z > 0 ? 0.15 : 0))) - 0.09), X(SU(0.2, D([0, 0.75, 3.3], 1.15, 0.4, 0.15), A2(bicak([[0.9, 0.75, 3.35], [2, 1.05, 3.1], [2.9, 0.8, 2.7]], 0.42, 0.22, [0, 0, 1]))), D([0, 0.75, 3.7], 0.72, 0.35, 0.1), 0.06)), c: 0.1, e: 0.025 }, ...i ? [{ m: i, g: E2([0, 0.75, 3.42], [0.66, 0.66, 0.42]), c: 0.09, e: 0.02 }] : []];
var yaka = (a, t, h = 16.4, r = 3) => {
  const g = G3([[12.4, r + 1.1, r + 0.5, 0, -0.1], [14, r, r - 0.35, 0, -0.2], [h, r + 0.25, r + 0.15, 0, -0.25]], 2.2, 0.15), ic = O(g, -0.3), k = (x, y, z) => y - h + (z > 0 ? z * 0.5 : 0) + 0.15;
  return [{ m: a, g: X(I(g, k, 0.1), ic, 0.05), c: 0.15, e: 0.035, ic: true }, { m: t, g: X(I(O(g, 0.12), (x, y, z) => abs2(k(x, y, z) + 0.16) - 0.17, 0.08), O(ic, -0.1), 0.05), c: 0.1, e: 0.03 }];
};
var percin = (L, r = 0.2) => U(...L.map((p) => E2(p, r)));
var armaGunes = enaz((x, y) => abs2(hypot2(x, y - 9.7) - 0.98) - 0.13, (x, y) => {
  const a = atan2(x, y - 9.7), r = hypot2(x, y - 9.7);
  return max2(abs2(uc(a + PI / 8, PI / 4) - PI / 8) * r - 0.26 * max2(0, (2.5 - r) / 1.2), 1.05 - r, r - 2.5);
});
var armaKale = enaz(yol([[0, 11.4], [1.5, 10.6], [1.35, 8.6], [0, 7.4]], 0.12), yol([[0, 10.4], [0.7, 9.6], [0, 8.6]], 0.1));
var armaBuz = enaz(yol([[0, 12], [0, 7]], 0.1), yol([[0, 9.4], [1.8, 10.9]], 0.1, 0.05), yol([[0, 8.4], [2.2, 9.2]], 0.1, 0.05), yol([[0, 10.6], [1.2, 11.8]], 0.09, 0.05));
var armaEjder = enaz(yol([[0.3, 6.4], [1, 7.6], [2.4, 8.4], [3.8, 10.4], [4.2, 11.8]], 0.2, 0.06), yol([[1.4, 7.9], [1.7, 9.4], [2.9, 11.4]], 0.16, 0.05), yol([[0.5, 7.1], [0.6, 9], [1.5, 11.6]], 0.15, 0.05), yol([[2.6, 8.7], [3.9, 9]], 0.13, 0.04));
var plakaG = (p, s2) => {
  const r = zr(6.1), G1 = s2 === "kale" ? gogus(0.25, 1.05) : s2 === "ejder" ? gogus(0.8) : gz, arma = { gunes: armaGunes, kale: armaKale, buz: armaBuz, ejder: armaEjder }[s2];
  return [
    boyun,
    { m: p.u, g: gv, c: 0.26, e: 0.05 },
    { m: p.a, g: plak(G1, 0.1, r, 0.16), c: 0.19, e: 0.035, to: dus(5, 13, 0.8, 1.06) },
    { m: p.t, g: serit(G1, 0.32, r, 0.16, 0.08), c: 0.13, e: 0.03 },
    { m: s2 === "buz" ? p.t : p.t, g: { f: levha(G1, 0.2, (x, y, z) => max2(arma(abs2(x), y), 0.5 - z), 0.05).f, b: [-4.6, 4.6, 5.8, 12.6, 2, 5.6] }, c: 0.1, e: 0.025 },
    ...[3.1, 1.75, 0.45].map((y, i) => ({ m: i % 2 ? p.b : p.a, g: lamel(gv, y, y + 1.75, 0.34, 0.38, 0.06), c: 0.18, e: 0.035, to: () => 0.92 })),
    ...[3.1, 1.75].map((y) => ({ m: p.t, g: lamel(gv, y, y + 0.22, 0.62, 0.1, 0.06), c: 0.12, e: 0.03, uz: 0 })),
    { m: p.b, g: { f: levha(gz, 0.34, (x, y, z) => max2(abs2(x) - 0.42 - max2(0, y - 9) * 0.1, z + 0.3, 3 - y, y - 13.2), 0.06).f, b: [-1.2, 1.2, 2.6, 13.4, -5, -1] }, c: 0.14, e: 0.035 },
    ...yaka(p.a, p.t),
    ...kemer(p.d, p.t, s2 === "gunes" ? p.i : null),
    ...s2 === "gunes" ? [{ m: p.i, g: E2([0, 9.7, 4.55], [0.86, 0.86, 0.46]), c: 0.1, e: 0.02 }, { m: p.t, g: A2(U(bicak([[2.9, 11.9, 2.9], [4.3, 12.7, 1.9], [5.2, 13.6, 0.4]], 0.55, 0.2, [0.3, 0.5, 1]), E2([2.7, 11.8, 3], [0.46, 0.46, 0.3]))), c: 0.11, e: 0.03 }] : s2 === "kale" ? [{ m: p.t, g: percin([-1, 1].flatMap((q) => [[q * 4.1, 10.4, 2.75], [q * 4.35, 8.8, 2.4], [q * 3.7, 7.1, 2.7], [q * 1.2, 6.2, 3.65]]), 0.24), c: 0.09, e: 0.03, uz: 0 }, { m: deri, g: { f: levha(gz, 0.34, (x, y, z) => max2(abs2(x * 0.82 - (y - 8.5) * 0.57) - 0.45, 0.4 - z, y - 13), 0.05).f, b: [-5, 5, 3, 13.4, 1, 5.6] }, c: 0.14, e: 0.035 }] : s2 === "buz" ? [{ m: p.i, g: U(kristal([0, 7.6, 3.5], [0, 11.2, 4.9], 0.72), A2(U(kristal([0.8, 8.4, 3.6], [2.3, 11.2, 4.4], 0.42), kristal([0.7, 7.8, 3.6], [2, 9, 4.4], 0.36)))), c: 0.11, e: 0.025 }] : [{ m: p.i, g: U(kb(levha(G1, 0.05, (x, y, z) => max2(abs2(vn3(x * 0.55, y * 0.55, z * 0.55, 4) - 0.5) * 2.2 - 0.09, 0.4 - z, y - 8.4, 6.2 - y), 0.05), 1.5, 5.6), E2([0, 10.6, 4.4], [0.62, 1.05, 0.5])), c: 0.11, e: 0.03 }, { m: p.t, g: X(bicak([[0, 12.6, 3.4], [0, 10.6, 4.85], [0, 8.2, 4.6]], 1.05, 0.4, [0, 0, 1], (t) => sin(0.25 + t * 2.9)), E2([0, 10.6, 5], [0.66, 1.1, 0.8]), 0.06), c: 0.1, e: 0.025 }, { m: p.b, g: U(...dizi(6, (i) => bicak([[0, 3 + i * 1.8, -3.1], [0, 3.6 + i * 1.8, -4.6 - i * 0.12], [0, 4.9 + i * 1.8, -5.3 - i * 0.12]], 0.8, 0.2, [1, 0, 0]))), c: 0.14, e: 0.04 }]
  ];
};
var kubbe = (s2 = 1) => kat(SU(0.5, E2([0.7, 0.15, 0], [3 * s2, 2.65 * s2, 2.95 * s2]), E2([1.9, 0.5, 0], [2.3 * s2, 1.75 * s2, 2.35 * s2]), bicak([[-1.2, 2.3 * s2, 0], [1.6, 2.9 * s2, 0], [3.7 * s2, 1.5 * s2, 0], [4.5 * s2, -0.6, 0]], 0.55, 1.1, [0, 0, 1], () => 1)), (x, y) => atan2(x + 0.9, y + 1.6) * 2.35 + 0.1, 0.34 * s2);
var uk = G3([[-8, 1.38, 1.46], [-6.2, 1.62, 1.75, 0, 0.08], [-3.9, 1.98, 2.15, 0.05, 0.16], [-1, 2.12, 2.28], [0.9, 1.5, 1.75, -0.15]], 2.1, 0.95);
var ukM = SU(0.6, uk, E2([0.55, -0.7, 0], [2.05, 2.5, 2.35]), E2([-0.1, -4.2, 0.85], [1.5, 1.9, 1.35]), E2([0.1, -4, -0.8], [1.4, 2.1, 1.3]));
var kolluk = (m, g = uk) => ({ m, g: kiv(g), c: 0.2, e: 0.04, kn: 0.6 });
var omuz = (a, b, t, s2 = 1, n = 2) => {
  const r = (x, y, z = 0) => -0.35 - x * 0.3 + z * z * 0.05 - y, K2 = kubbe(s2), P = [{ m: a, g: plak(K2, 0.12, r, 0.28), c: 0.2, e: 0.038, to: dus(-2, 3.5, 0.78, 1.08) }, { m: t, g: serit(K2, 0.5, r, 0.17, 0.08), c: 0.13, e: 0.03 }];
  for (let i = 0; i < n; i++) {
    const g = E2([0.62 - i * 0.12, -1.25 - i * 1.25, 0], [2.95 * s2 - i * 0.22, 2.3, 3 * s2 - i * 0.2]), q = (x, y) => max2(-2.5 - i * 1.3 - x * 0.24 - y, y + 0.6 + i * 1.2 + x * 0.2);
    P.push({ m: i % 2 ? a : b, g: plak(g, 0, q, 0.26), c: 0.19, e: 0.038 }, { m: t, g: serit(g, 0.3, (x, y) => -2.5 - i * 1.3 - x * 0.24 - y, 0.1, 0.06), c: 0.12, e: 0.03, uz: 0 });
  }
  return P;
};
var plakaUK = (p, s2) => [kolluk(p.u), ...s2 === "gunes" ? [...omuz(p.a, p.b, p.t, 1.08), { m: p.a, g: U(bicak([[1.2, 2.6, -1.6], [2.4, 5, -1.4], [2.1, 7.6, -2.4]], 1.15, 0.3, [1, 0.2, 0]), bicak([[2.4, 2, -1.8], [4, 4, -1.8], [4.4, 6.4, -3]], 0.98, 0.26, [1, 0.4, 0]), bicak([[3.2, 1.2, -1.8], [5, 2.6, -2], [6, 4.6, -3.4]], 0.82, 0.22, [0.8, 1, 0])), c: 0.14, e: 0.035 }, { m: p.t, g: U(X(D([3.3, 1.7, 0.6], 0.95, 0.4, 0.15, 0), D([3.7, 1.7, 0.6], 0.6, 0.3, 0.1, 0), 0.05), bicak([[0.4, 3.5, 2.2], [1, 3.75, 0], [0.6, 3.3, -2.4]], 0.3, 0.3, [0, 1, 0], () => 1)), c: 0.1, e: 0.025 }, { m: p.i, g: E2([3.45, 1.7, 0.6], [0.35, 0.6, 0.6]), c: 0.09, e: 0.02 }] : s2 === "kale" ? [...omuz(p.a, p.b, p.t, 1.1, 3), { m: p.b, g: U(...[-1.7, 0, 1.7].map((z) => bicak([[1.4, 2.9, z], [3.2, 3.7, z], [4.7 - abs2(z) * 0.25, 5.6 - abs2(z) * 0.4, z * 1.2]], 0.5, 0.5, [0, 0, 1]))), c: 0.13, e: 0.035 }, { m: p.t, g: percin([[3.3, 0.6, 1.5], [3.5, 0.6, 0], [3.3, 0.6, -1.5]], 0.24), c: 0.09, e: 0.03, uz: 0 }] : s2 === "buz" ? [...omuz(p.a, p.b, p.t, 1.05), { m: p.i, g: U(kristal([1.4, 2.2, 0], [3.1, 7.8, -0.4], 0.85), kristal([2.2, 1.6, 1.3], [5, 5.6, 1.9], 0.62), kristal([2.2, 1.7, -1.4], [4.9, 5.9, -2.6], 0.66), kristal([0.8, 2.6, -1.4], [1.2, 6, -2.8], 0.5), kristal([2.8, 0.8, 0.2], [5.9, 3.4, 0.1], 0.48)), c: 0.13, e: 0.03 }] : [...omuz(p.a, p.b, p.t, 1.12), { m: p.b, g: U(T([[1.2, 2.2, -0.3], [2.8, 4.8, -0.6], [5, 6.4, -0.4], [6.6, 8.8, 1]], 1, 0.1), T([[2.4, 1.6, 1.4], [4.4, 3, 2], [6, 4.4, 2.6], [6.6, 6.2, 3.8]], 0.7, 0.08), T([[2.4, 1.6, -1.6], [4.4, 3, -2.4], [6, 4.6, -2.8], [6.8, 6.6, -2.4]], 0.7, 0.08)), c: 0.15, e: 0.04 }, { m: p.t, g: U(Hk([1.9, 3.2, -0.4], 1, 0.22, 1), Mv(X(SU(0.2, E2([0, 0, 0], [0.9, 1.3, 0.7]), A2(bicak([[0.4, 0.6, 0], [1.4, 1.6, -0.2], [1.6, 2.8, -0.6]], 0.4, 0.25, [0, 0, 1]))), A2(E2([0.4, 0.1, 0.6], [0.24, 0.18, 0.4])), 0.05), [2.6, 0.6, 2.6], [0, 0.7, 0])), c: 0.1, e: 0.025 }, { m: p.i, g: kirp(levha(kubbe(1.12), 0.16, (x, y, z) => max2(abs2(vn3(x * 0.5, y * 0.5, z * 0.5, 6) - 0.5) * 2.2 - 0.09, 1 - x, y - 2.4, 0.1 - y), 0.05), -1, 3), c: 0.13, e: 0.035 }]];
var ok = G3([[-7.7, 1.12, 1.28], [-5, 1.38, 1.55, 0, 0.05], [-2, 1.86, 1.95, 0, 0.1], [0, 1.66, 1.75], [1, 1.3, 1.4]], 2.15, 0.8);
var el2 = (m, zirh = null) => {
  const pm = dizi(4, (i) => {
    const z = -1.02 + i * 0.68;
    return T([[0.62, -8.5, z], [1.12, -9.45, z], [0.5, -10.25, z], [-0.4, -9.85, z]], 0.4, 0.33, () => 1, 3);
  });
  return [{ m, g: SU(0.18, B([0.08, -8.35, 0], [0.82, 1.05, 1.32], 0.55), ...pm, T([[-0.4, -7.9, 1.1], [-0.75, -8.9, 1.7], [0, -9.6, 1.6]], 0.42, 0.34, () => 1, 3)), c: 0.13, e: 0.03, e1: 0.2 }, ...zirh ? [{ m: zirh, g: U(plak(B([0.3, -8.3, 0], [0.85, 0.95, 1.4], 0.4), 0.1, (x, y) => max2(0.55 - x, y + 7.5), 0.08), ...dizi(4, (i) => {
    const z = -1.02 + i * 0.68;
    return U(E2([1.1, -9.35, z], [0.38, 0.42, 0.36]), E2([0.72, -10.1, z], [0.36, 0.34, 0.34]));
  })), c: 0.1, e: 0.025 }] : []];
};
var boru = G3([[-7.9, 1.85, 2], [-5.4, 1.75, 1.95, 0, 0.05], [-2.6, 2.3, 2.45, 0, 0.1], [-1.2, 2.75, 2.9, 0.1, 0]], 2.15, 0.15);
var plakaOK = (p, s2) => {
  const r = (x, y) => max2(-7.7 - y, y + 1.7 - x * 0.35);
  return [kolluk(p.u, ok), { m: p.a, g: plak(boru, 0, r, 0.14), c: 0.17, e: 0.035 }, { m: p.t, g: U(serit(boru, 0.2, r, 0.13, 0.06), kb(levha(boru, 0.16, (x, y) => max2(abs2(uc(y + 4.7 + abs2(0), 2.2)) - 0.09, -6.6 - y, y + 3.2, 0.6 - x), 0.05), -4, 4)), c: 0.12, e: 0.03 }, { m: p.b, g: SU(0.3, E2([0.5, 0.2, -0.9], [1.9, 1.5, 1.75]), bicak([[1.2, 0.4, -1.6], [2.4, 1, -2.6], [2.8, 2.4, -3.6]], 0.75, 0.35, [0, 1, 0.5])), c: 0.16, e: 0.035 }, ...s2 === "buz" ? [{ m: p.i, g: U(kristal([1.9, -3, 0], [3.9, -0.2, -0.6], 0.5), kristal([1.8, -4.6, 0.7], [3.4, -2.6, 0.9], 0.36), kristal([1.8, -5.6, -0.6], [3, -4, -1.2], 0.32)), c: 0.11, e: 0.03 }] : s2 === "ejder" ? [{ m: p.t, g: U(...dizi(3, (i) => bicak([[1.7, -6 + i * 1.7, -0.3], [3, -5 + i * 1.7, -1], [3.5, -3.4 + i * 1.7, -1.9]], 0.5, 0.22, [0, 0.4, 1]))), c: 0.11, e: 0.03 }] : s2 === "gunes" ? [{ m: p.i, g: bicak([[2.35, -2.6, 0], [2.05, -4.4, 0], [1.95, -6.2, 0]], 0.3, 0.26, [1, 0, 0], (t) => sin(0.2 + t * 2.8)), c: 0.09, e: 0.02 }] : [{ m: p.t, g: percin([[2.3, -3, 1], [2.3, -3, -1], [1.95, -6.6, 0.9], [1.95, -6.6, -0.9]], 0.2), c: 0.08, e: 0.03, uz: 0 }], ...el2(p.d, p.b)];
};
var ub2 = G3([[-10.8, 1.9, 2.05, 0, 0.1], [-6.5, 2.3, 2.5, 0.05, 0.15], [-2, 2.8, 2.95, 0.1, 0.1], [1.5, 2.3, 2.6]], 2.2, 1);
var bal = G3([[-9.9, 1.25, 1.4, 0, -0.05], [-6.8, 1.6, 1.85, 0, -0.3], [-3.4, 2.05, 2.4, 0, -0.5], [-0.4, 1.9, 2.15], [1.2, 1.6, 1.9]], 2.2, 0.9);
var bck = (m, g = ub2) => ({ m, g: kiv(g, 0.24, 0.85), c: 0.22, e: 0.045, kn: 0.6 });
var tas = G3([[-7.6, 3.5, 3.75, 0.55, 0.1], [-3, 3.15, 3.35, 0.35, 0.1], [1.4, 2.6, 2.9, 0.1, 0]], 2.2, 0.15);
var plakaUB = (p, s2) => [bck(p.u), ...[0, 1, 2].flatMap((i) => {
  const y0 = -2.1 - i * 1.75, r = (x, y, z) => smax(max2(y0 - 0.35 * max2(0, x) - y, y - y0 - 2.2), 0.5 - x * 0.8 - abs2(z) * (z > 0 ? 0.55 : 0.3), 0.15);
  return [{ m: i % 2 ? p.b : p.a, g: plak(tas, -0.25 + i * 0.12, r, 0.22), c: 0.18, e: 0.038 }, { m: p.t, g: serit(tas, 0.02 + i * 0.12, (x, y) => y0 - 0.35 * max2(0, x) - y, 0.11, 0.06), c: 0.12, e: 0.03, uz: 0 }].map((q, j) => j ? { ...q, g: I(q.g, (x, y, z) => 0.5 - x * 0.8 - abs2(z) * (z > 0 ? 0.55 : 0.3), 0.05) } : q);
}), { m: p.b, g: plak(ub2, 0.22, (x, y, z) => smax(max2(-9.4 - y, y + 5.2), -0.2 - z, 0.2), 0.14), c: 0.18, e: 0.04 }, ...s2 === "ejder" || s2 === "buz" ? [{ m: s2 === "buz" ? p.i : p.t, g: s2 === "buz" ? U(kristal([3, -3, 0.4], [4.7, -0.6, 0.5], 0.42), kristal([3.1, -4.6, -0.4], [4.6, -2.8, -1], 0.34)) : bicak([[3, -5, 0.3], [4.2, -3.6, 0], [4.8, -1.4, -0.6]], 0.7, 0.25, [0, 0, 1]), c: 0.11, e: 0.03 }] : []];
var ayak = SU(0.8, E2([0, -9.95, 1.7], [1.62, 1.15, 3.05]), C([0, -8.4, -0.1], [0, -9.5, -0.4], 1.6, 1.55), E2([0, -10.1, -1.05], [1.42, 1.05, 1.3]), C([0, -8.9, 1], [0, -9.8, 3], 0.9, 0.8));
var ayakK = X(ayak, (_x, y) => y + 10.72, 0.1);
var taban = (m) => ({ m, g: I(O(ayak, 0.16), (_x, y) => max2(-10.95 - y, y + 10.45), 0.1), c: 0.17, e: 0.04 });
var kaval = G3([[-9.6, 1.6, 1.8, 0, 0.02], [-6.4, 1.9, 2.15, 0, -0.2], [-2.6, 2.4, 2.75, 0, -0.35], [-0.9, 2.35, 2.75, 0, -0.2]], 2.15, 0.15);
var dizlik = SU(0.25, E2([0, 0.1, 1.35], [1.75, 1.7, 1.45]), bicak([[0, -1.6, 2], [0, 0.4, 2.95], [0, 2.2, 2.2]], 0.9, 0.5, [0, 0, 1], (t) => sin(0.35 + t * 2.4)));
var plakaAB = (p, s2) => {
  const r = (x, y, z) => max2(-9.3 - y, y + 1.3 - (z > 0 ? 1.1 - abs2(x) * 0.4 : 0));
  return [bck(p.u, O(bal, -0.42)), { m: p.a, g: plak({ f: (x, y, z) => kaval.f(x, y, z) - (z > 0 ? 0.3 * exp(-((x / 0.45) ** 2)) : 0), b: kaval.b.map((v, i) => v + (i & 1 ? 0.3 : -0.3)) }, 0, r, 0.12), c: 0.17, e: 0.035, to: dus(-10, -1, 0.8, 1.05) }, { m: p.t, g: serit(kaval, 0.24, r, 0.13, 0.06), c: 0.12, e: 0.03 }, { m: p.t, g: SU(0.2, dizlik, bicak([[1.2, 0.3, 1], [2.6, 0.8, 0.2], [3.2, 1.8, -0.9]], 0.75, 0.22, [0.6, 0, 1])), c: 0.14, e: 0.03 }, ...s2 === "gunes" ? [{ m: p.i, g: E2([0, 0.45, 2.85], [0.36, 0.55, 0.26]), c: 0.08, e: 0.02, uz: 0 }] : s2 === "buz" ? [{ m: p.i, g: U(kristal([0, 0.2, 2.4], [0, 3.2, 3.9], 0.5), kristal([1.7, -2.4, 0.6], [3.2, 0.2, 0.6], 0.38)), c: 0.11, e: 0.03 }] : s2 === "ejder" ? [{ m: p.b, g: T([[0, 0.4, 2.4], [0, 1.2, 3.8], [0, 2.8, 4.4]], 0.55, 0.06), c: 0.11, e: 0.03 }] : [], taban(siyah), { m: p.b, g: ayakK, c: 0.19, e: 0.04 }, ...dizi(3, (i) => ({ m: i % 2 ? p.b : p.a, g: plak(ayakK, 0.06, (_x, y, z) => max2(abs2(z - 0.8 - i * 1.2) - 0.82, y > -9.2 ? 0.4 - z : -9), 0.12), c: 0.15, e: 0.035 })), { m: p.t, g: bicak([[0, -9.6, 3.2], [0, -9.9, 4.8], [0, -10.1, 6]], 1, 0.6, [0, 1, 0]), c: 0.12, e: 0.03 }];
};
var kurkY = (n, f, r = 0.75) => SU(0.3, ...dizi(n, (i, t) => T(f(i, t), r, 0.1, (q) => 0.85 + 0.5 * sin(q * PI), 3)));
var kay = (m, k, c, w, d = 0.5, g = gv, on = 0) => ({ m, g: levha(g, d, (x, y, z) => max2(abs2(x * cos(k) + (y - c) * sin(k)) - w, on ? on > 0 ? 0.3 - z : z + 0.3 : -9, y - 13.4, 0.5 - y), 0.08), c: 0.16, e: 0.04 });
var tokaR = (m, x, y, z, a, s2 = 1) => ({ m, g: Mv(X(B([0, 0, 0], [0.62 * s2, 0.5 * s2, 0.22], 0.16), B([0, 0, 0.2], [0.34 * s2, 0.24 * s2, 0.4], 0.08), 0.05), [x, y, z], [0, 0, a]), c: 0.09, e: 0.025, uz: 0 });
var kD = R("#2c4332", { r: 0.8 });
var kD2 = R("#3f5c3c", { r: 0.78 });
var bronz = R("#a8763c", { r: 0.36, m: 0.82 });
var gece = R("#211f2c", { r: 0.62 });
var gece2 = R("#393449", { r: 0.66 });
var geceK = R("#15131d", { r: 0.8 });
var mor = R("#2b2352", { r: 0.8 });
var morA = R("#463a80", { r: 0.78 });
var morK = R("#17122e", { r: 0.85 });
var kurk = R("#6b5a48", { r: 0.95 });
var kurkA = R("#a8967a", { r: 0.95 });
var post = R("#4a3324", { r: 0.85 });
var kor = R("#ff8a2a", { e: 1.3, r: 0.4 });
var demirK = R("#3a3c44", { r: 0.5, m: 0.72 });
var deriG = (a, b, t, alt = 5.6) => {
  const r = zr(alt, 0.4, 2.8), g = gogus(0.22, 0.98);
  return [{ m: a, g: plak(g, -0.18, r, 0.1), c: 0.18, e: 0.036, to: leke(0.6, 0.82, 1.12) }, { m: t, g: serit(g, -0.04, r, 0.12, 0.06), c: 0.12, e: 0.03 }, ...[3.6, 2.2, 0.7].map((y, i) => ({ m: i % 2 ? a : b, g: lamel(gv, y, y + 1.75, 0.26, 0.3, 0.05), c: 0.17, e: 0.036 }))];
};
var govde = {
  sovalye: () => [...plakaG(PAL.sovalye, "gunes"), ...sark(ac, altin, 8.6, 1.7, 2.05, 1, enaz((x, y) => abs2(hypot2(x, y + 3.4) - 0.75) - 0.1, yol([[0, -1], [0, -5.4]], 0.09), yol([[0, -5], [0.8, -5.9], [0, -6.9]], 0.09), yol([[0.7, -2.1], [0, -1.5]], 0.08))), ...sark(ac, altin, 9.6, 2.5, 3, -1)],
  golge: () => {
    const yel = (s2) => {
      const zf = (x, y) => 2.9 + max2(0, 0.6 - y) * 0.1 - (abs2(x) - 2) * 0.5, g = kumas(1.5, 1.9, -11, 1, zf, (_x, y) => -10 + uc(_x * 1.2, 1.3) * 2.2 - y);
      return { m: gece2, g: Mv({ f: g.f, b: [-2.2, 2.2, -11.3, 1.3, 1.6, 5.6] }, [s2 * 2.7, 0, -0.9], [0, s2 * 0.75, s2 * 0.06]), c: 0.18, e: 0.045, to: dus(-10, 0, 0.6, 1) };
    };
    return [boyun, { m: geceK, g: gv, c: 0.26, e: 0.05 }, ...deriG(gece, gece2, acM, 5.4), kay(deri, 0.72, 8.4, 0.5, 0.72), kay(deri, -0.72, 8.4, 0.5, 0.66), { m: gumus, g: U(...[0, 1, 2].map((i) => bicak([[2.5 - i * 0.95, 9.95 - i * 0.95 + 0.5, 4.05], [2 - i * 0.95, 9 - i * 0.95 - 0.5, 4.5], [1.7 - i * 0.95, 8.2 - i * 0.95 - 0.7, 4.4]], 0.3, 0.14, [0, 0, 1], (t) => 1 - t * 0.8))), c: 0.09, e: 0.025, uz: 0 }, tokaR(acM, 0, 8.4, 4.35, 0.6, 1.25), { m: acE, g: E2([0, 8.4, 4.4], [0.32, 0.32, 0.3]), c: 0.07, e: 0.02 }, ...kemer(deriK, acM, acE), { m: deri, g: U(B([3.6, 0.1, 1.9], [0.85, 1.05, 0.75], 0.3), B([-3.5, 0.1, 2], [0.8, 0.95, 0.75], 0.3)), c: 0.15, e: 0.04 }, yel(1), yel(-1), ...sark(gece, acK, 13, 2.8, 3.9, -1, void 0, 1.4).slice(0, 1)];
  },
  okcu: () => {
    const g2 = pullu(O(gv, 0.3), 1.35, 1.5, 0.34, 4.2), r = zr(1.2, 0, 2.9);
    return [boyun, { m: R("#54442f", { r: 0.9 }), g: gv, c: 0.26, e: 0.05 }, { m: kD, g: I(g2, r, 0.1), c: 0.15, e: 0.034, to: leke(0.5, 0.72, 1.22) }, { m: bronz, g: serit(O(gv, 0.3), 0.34, r, 0.15, 0.06), c: 0.13, e: 0.03 }, { m: bronz, g: A2(U(bicak([[0.1, 6.6, 4], [1.5, 8.6, 4.4], [3.9, 10.9, 3.2]], 0.42, 0.18, [0, 0.2, 1], (t) => 0.5 + 0.8 * sin(t * 3)), bicak([[0.1, 6.6, 4], [1.3, 7.4, 4.3], [3.1, 8.2, 3.6]], 0.3, 0.16, [0, 0.2, 1]))), c: 0.1, e: 0.025 }, { m: acE, g: kristal([0, 6.2, 4.1], [0, 7.8, 4.5], 0.4), c: 0.08, e: 0.02 }, kay(deriA, -0.7, 8, 0.42, 0.74), ...kemer(deri, bronz, null), { m: deri, g: U(B([-3.6, 0, 2], [0.85, 1.05, 0.8], 0.3), B([3.7, 0.2, 1.2], [0.7, 0.85, 0.7], 0.3)), c: 0.15, e: 0.04 }, ...[-1, 1].map((s2) => ({ m: kD2, g: U(...[0, 1, 2].map((i) => bicak([[s2 * (1.2 + i * 1.1), 1, 3.4 - i * 0.8], [s2 * (1.6 + i * 1.35), -2.6, 4 - i * 1], [s2 * (1.7 + i * 1.5), -6 + i * 0.6, 3.9 - i * 1.1]], 1.15, 0.16, [s2 * i * 0.45, 0, 1], (t) => sin(0.5 + t * 2.5)))), c: 0.15, e: 0.04, to: dus(-6, 1, 0.7, 1.1) })), ...sark(kD, bronz, 9, 2.3, 3, -1)];
  },
  bilge: () => {
    const g = G3([[-1.9, 4.6, 3.5], [1.3, 3.85, 2.7], [4.6, 3.75, 2.55, 0, 0.05], [8.2, 5.05, 3.2, 0, 0.2], [10.9, 5.65, 3.3], [12.9, 4.6, 2.6, 0, -0.1], [14.2, 2.5, 2, 0, -0.2]], 2.25, 0.5), on = (x, y, z) => max2(1.05 + max2(0, y - 4) * 0.16 - abs2(x), -9) * (z > 0 ? 1 : 0) - (z > 0 ? 0 : 9), omg = G3([[7.6, 6.7, 4.4, 0, 0.1], [10.6, 6.2, 3.9], [12.9, 4.6, 2.9, 0, -0.1], [14.2, 3, 2.3, 0, -0.2]], 2.1, 0.2), dl = (x, z) => 8.1 + 1.5 * uc(atan2(x, z) * 3.2, 2.1), yz = enaz((x, y) => abs2(hypot2(x, y + 3.6) - 1) - 0.09, (x, y) => abs2(hypot2(x, y + 3.6) - 0.5) - 0.07, yol([[0, -0.6], [0, -2.2]], 0.08), yol([[0, -5], [0, -8.6]], 0.08), yol([[0.7, -6], [0, -6.8], [0.7, -7.6]], 0.07));
    return [boyun, { m: morK, g, c: 0.26, e: 0.05 }, { m: mor, g: levha(g, 0.32, (x, y, z) => max2(on(x, y, z), 2.9 - hypot2(x, y - 14.4, z * 0.6)), 0.1), c: 0.19, e: 0.04, to: leke(0.35, 0.82, 1.15) }, { m: altin, g: levha(g, 0.44, (x, y, z) => max2(abs2(on(x, y, z) + 0.16) - 0.16, 0.2 - z), 0.06), c: 0.13, e: 0.03 }, { m: morA, g: I(X(O(omg, 0.15), O(omg, -0.35), 0.05), (x, y, z) => smax(dl(x, z) - y, 2.8 - hypot2(x, y - 14.4, z * 0.6), 0.1), 0.08), c: 0.18, e: 0.04, ic: true }, { m: altin, g: I(O(omg, 0.28), (x, y, z) => max2(abs2(dl(x, z) + 0.22 - y) - 0.17, 0), 0.06), c: 0.13, e: 0.03 }, ...yaka(mor, altin, 18.6, 3.15).map((q) => ({ ...q, g: X(q.g, (x, y, z) => max2(2.2 - z - (y - 14) * 0.1, abs2(x) - 1.6 - (y - 14) * 0.55), 0.1) })), ...kemer(acK, altin, acE, g), { m: altin, g: A2(U(...[0, 1].map((i) => T([[1.2, 10.6 - i, 4.1 - i * 0.1], [0 + 2.5, 8.6 - i * 1.6, 4.25], [3.6, 10.2 - i * 0.4, 3.5]], 0.1, 0.1, () => 1)))), c: 0.08, e: 0.025, uz: 0 }, { m: acE, g: kristal([0, 10.2, 3.9], [0, 12.6, 4], 0.62), c: 0.1, e: 0.02 }, { m: altin, g: X(D([0, 11.2, 3.6], 1.1, 0.35, 0.12), D([0, 11.2, 4], 0.72, 0.5, 0.1), 0.05), c: 0.1, e: 0.025 }, ...sark(morK, altin, 13.5, 1.6, 2.4, 1, yz), ...sark(mor, altin, 14, 3, 4.6, -1)];
  },
  yaban: () => {
    const kl = pullu(gv, 1.1, 1.2, 0.3, 4);
    return [{ ...boyun, g: SU(0.6, boyun.g, A2(C([1.2, 15.2, -0.8], [3.6, 13.2, -0.6], 0.9, 1.1))) }, { m: sk, g: kas2, c: 0.19, e: 0.035, to: (x, y, z) => 0.84 + 0.16 * max2(0, min2(1, y / 12)) - (z > 0 ? 0.1 * exp(-((x / 0.3) ** 2)) : 0) }, { m: acE, g: { f: levha(kas2, 0.035, (x, y, z) => max2(enaz(yol([[1.1, 11.2], [2.6, 11.6], [4, 10.4]], 0.13, 0.06), yol([[1.2, 10.3], [2.4, 10.4], [3.6, 9.2]], 0.12, 0.05), yol([[0.7, 6.8], [1.6, 7.6], [3, 7.4]], 0.11, 0.05), yol([[0.6, 5], [1.5, 5.6], [2.7, 5.2]], 0.1, 0.05))(abs2(x), y), 0.5 - z), 0.03).f, b: [-4.6, 4.6, 4, 12.4, 1.5, 5] }, c: 0.1, e: 0.025 }, kay(deriK, 0.8, 8.2, 0.5, 0.32), kay(deriK, -0.8, 8.2, 0.5, 0.28), { m: kemik, g: SU(0.25, X(SU(0.3, E2([0, 8.5, 4.4], [0.95, 0.95, 0.7]), E2([0, 7.6, 4.6], [0.55, 0.65, 0.5])), A2(E2([0.38, 8.5, 4.95], [0.26, 0.3, 0.3])), 0.05), A2(T([[0.7, 9, 4.3], [1.7, 9.6, 4.4], [2.1, 10.7, 4.2]], 0.3, 0.06))), c: 0.09, e: 0.025 }, { m: post, g: I(kl, (_x, y) => max2(y - 2.2, -1.6 - y), 0.1), c: 0.15, e: 0.04 }, { m: deriK, g: levha(gv, 0.7, (_x, y) => abs2(y - 1) - 0.55), c: 0.16, e: 0.04 }, { m: kemik, g: U(X(SU(0.4, E2([0, 0.8, 3.5], [1.35, 1.2, 0.8]), E2([0, -0.6, 4], [0.75, 1, 0.7])), A2(E2([0.55, 0.9, 4.15], [0.36, 0.32, 0.4])), 0.05), ...[-1, 1].flatMap((s2) => [T([[s2 * 1, 1.4, 3.4], [s2 * 2.6, 2, 3.5], [s2 * 3.4, 3.2, 3.1]], 0.4, 0.06), bicak([[s2 * 0.4, -1.2, 4.3], [s2 * 0.45, -2, 4.4], [s2 * 0.3, -2.6, 4.3]], 0.17, 0.14, [0, 0, 1])])), c: 0.1, e: 0.028 }, ...[1, -1].map((o) => ({ m: kurk, g: SU(0.25, ...dizi(8, (i, t) => {
      const x = (t - 0.5) * 6.6;
      return T([[x * 0.8, 0.4, o * (3.3 - x * x * 0.06)], [x * 0.95, -2.4, o * (3.9 - x * x * 0.07)], [x * 1.02, -5.4 - rnd(i + (o > 0 ? 0 : 9)) * 2, o * (4.1 - x * x * 0.08)]], 0.72, 0.12, () => 1, 3);
    })), c: 0.2, e: 0.05, to: (x, y) => (0.72 + 0.4 * max2(0, min2(1, (y + 6) / 6))) * (0.85 + 0.3 * vn3(x * 2.4, y * 0.4, 0, 4)) }))];
  },
  demirci: () => {
    const r = zr(4.6, 0.3, 3), gk = gogus(0.1, 1.02), iz = (x, y) => max2(hypot2(x, y - 9) - 1.5, abs2(uc(x + 0.325, 0.65)) - 0.17);
    return [{ ...boyun, g: C([0, 13.2, -0.4], [0, 17, 0.1], 1.8, 1.7) }, { m: R("#3a2c26", { r: 0.9 }), g: gv, c: 0.26, e: 0.05 }, { m: demirK, g: X(plak(gk, 0.22, r, 0.2), (x, y, z) => max2(hypot2(x, y - 9) - 1.55, 1 - z), 0.08), c: 0.18, e: 0.036, to: leke(0.5, 0.78, 1.14) }, { m: kor, g: kb(levha(gk, -0.15, (x, y, z) => max2(hypot2(x, y - 9) - 1.7, 1 - z), 0.1), 1, 6), c: 0.15, e: 0.03 }, { m: bronz, g: U(X(kb(levha(gk, 0.62, (x, y, z) => max2(hypot2(x, y - 9) - 2.15, 1 - z), 0.06), 1, 6), (x, y) => hypot2(x, y - 9) - 1.5, 0.05), kb(levha(gk, 0.42, (x, y, z) => max2(iz(x, y), 1 - z), 0.04), 1, 6), percin(cev(8, (a) => [sin(a) * 1.83, 9 + cos(a) * 1.83, 4.55 - 0.3 * abs2(sin(a))]), 0.16)), c: 0.1, e: 0.028 }, { m: bronz, g: serit(gk, 0.44, r, 0.17, 0.07), c: 0.13, e: 0.03 }, { m: deri, g: lamel(gv, 2.4, 4.9, 0.5, 0.3, 0.04), c: 0.18, e: 0.04, to: leke(0.7, 0.75, 1.1) }, ...yaka(demirK, bronz, 15.6, 3.2), ...kemer(deriK, bronz, kor), ...sark(deri, bronz, 8.2, 3, 3.3, 1, enaz(yol([[0, -1.4], [0, -4.6]], 0.3), yol([[-1.1, -4.4], [1.1, -4.4]], 0.5), yol([[0, -6], [1.6, -6.6]], 0.12))), ...sark(deriK, bronz, 8, 3, 3.6, -1), { m: gumus, g: U(C([-3.9, 1.2, 1.9], [-4.4, -2.6, 2.1], 0.2), B([-3.85, 1.4, 1.9], [0.9, 0.42, 0.4], 0.1), C([4, 0.8, 1.7], [4.3, -2.2, 1.9], 0.22)), c: 0.11, e: 0.03, uz: 0 }];
  },
  koylu: () => {
    const g2 = G3([[-1.9, 4.7, 3.6], [1.3, 3.85, 2.75], [4.6, 3.8, 2.6, 0, 0.05], [8.2, 5.05, 3.25, 0, 0.2], [10.9, 5.7, 3.3], [12.9, 4.6, 2.6, 0, -0.1], [14.2, 2.5, 2, 0, -0.2]], 2.35, 0.5), r = (x, y, z) => smax(zr(0.4, 0, 2.7)(x, y, z), z > 0 ? 1 + max2(0, y - 5) * 0.2 - abs2(x) : -9, 0.15);
    return [boyun, { m: bez, g: g2, c: 0.26, e: 0.05, to: leke(0.5, 0.8, 1.1) }, { m: ac, g: levha(g2, 0.32, r), c: 0.2, e: 0.045, to: leke(0.5, 0.82, 1.12) }, { m: bronz, g: serit(g2, 0.42, r, 0.13, 0.06), c: 0.13, e: 0.035 }, ...kemer(deriK, bronz, null), { m: ip, g: U(...dizi(4, (i) => C([-1.1, 6 + i * 1.3, 4], [1.1, 6.7 + i * 1.3, 4.1], 0.1)), ...dizi(4, (i) => C([1.1, 6 + i * 1.3, 4], [-1.1, 6.7 + i * 1.3, 4.1], 0.1))), c: 0.08, e: 0.03, uz: 0 }, { m: deri, g: B([3.6, 0, 1.8], [0.85, 1.05, 0.8], 0.3), c: 0.15, e: 0.04 }, ...sark(bez, ip, 6.4, 3.4, 4, -1), ...sark(bez, ip, 6, 3.2, 3.7, 1)];
  }
};
var govdeZ = [
  () => [boyun, { m: R("#2c2220", { r: 0.85 }), g: gv, c: 0.26, e: 0.05 }, ...deriG(deri, deriK, bronz, 5.6), { m: bronz, g: percin(dizi(5, (i) => [1, -1].map((s2) => [s2 * (3.9 - i * 0.32), 11.2 - i * 1.15, 3.2 + i * 0.16])).flat(), 0.2), c: 0.08, e: 0.03, uz: 0 }, kay(deriA, 0.78, 8.4, 0.42, 0.66), kay(deriA, -0.78, 8.4, 0.42, 0.6), tokaR(bronz, 0, 8.4, 4.2, 0.4, 1.3), { m: kurkA, g: kurkY(18, (i, t) => {
    const a = t * 2 * PI;
    return [[sin(a) * 2.7, 14.2, cos(a) * 2.2 - 0.2], [sin(a) * 4.4, 13.5, cos(a) * 3.1 - 0.1], [sin(a) * 5.3, 11.9 - rnd(i), cos(a) * 3.9]];
  }), c: 0.2, e: 0.05, to: leke(1.6, 0.65, 1.2) }, ...kemer(deriK, bronz, null), ...sark(deriK, bronz, 7, 1.6, 1.9, 1), ...sark(deriK, bronz, 7.6, 2.6, 3.1, -1)],
  () => [...plakaG(PAL.z2, "kale"), ...sark(R("#3a2622", { r: 0.85 }), PAL.z2.t, 8, 1.7, 2, 1), ...sark(R("#3a2622", { r: 0.85 }), PAL.z2.t, 8.6, 2.5, 3, -1)],
  () => [...plakaG(PAL.z3, "buz"), ...sark(R("#123048", { r: 0.8 }), PAL.z3.t, 9, 1.6, 1.9, 1, enaz(yol([[0, -1], [0, -7]], 0.09), yol([[0, -3.4], [1, -2.4]], 0.08), yol([[0, -5], [1, -4]], 0.08))), ...sark(R("#123048", { r: 0.8 }), PAL.z3.t, 10, 2.5, 3, -1)],
  () => [...plakaG(PAL.z4, "ejder"), ...sark(R("#4a0f1a", { r: 0.8 }), PAL.z4.t, 9.6, 1.7, 2.2, 1, void 0, 1.1), ...sark(R("#4a0f1a", { r: 0.8 }), PAL.z4.t, 11, 2.6, 3.4, -1, void 0, 1.2)]
];
var govdeEk = {
  golge: () => [{ m: ac, g: SU(0.35, Hk([0, 13.9, -0.1], 2.55, 0.85, 1, 1.06, 0.95), Mv(Hk([0, 0, 0], 3, 0.72, 1, 1.12, 1), [0, 12.9, 0.2], [0.14, 0, 0.1])), c: 0.2, e: 0.045, to: (x, y, z) => 0.72 + 0.4 * (0.5 + 0.5 * sin(atan2(x, z) * 7 + y * 3)) }, { m: acK, g: U(bicak([[1.6, 13.4, -2.2], [3, 10.4, -4.4], [3.6, 5.6, -4.9], [3, 0, -5.8], [3.6, -4.6, -6.2]], 1.1, 0.2, [0.2, 0, 1], (t) => t > 0.92 ? 0.5 : 0.8 + 0.4 * t), bicak([[0.4, 13.4, -2.4], [0.6, 9.8, -4.6], [1.2, 5, -5], [0.4, 0.6, -6]], 0.95, 0.2, [-0.2, 0, 1], (t) => t > 0.92 ? 0.5 : 0.8 + 0.4 * t)), c: 0.17, e: 0.045 }, { m: geceK, g: U(...dizi(9, (i) => {
    const a = -0.9 + i * 0.23;
    return bicak([[3.2 + cos(a) * 0.6, 13.2 - i % 2 * 0.3, sin(a) * 2.6], [5.8 + cos(a) * 1.4, 13 - i % 3 * 0.4, sin(a) * 3.6], [7.6 + cos(a) * 2.2, 10.4 - rnd(i) * 1.6, sin(a) * 4.6]], 0.85, 0.13, [0.2, 1, 0], (t) => sin(0.55 + t * 2.4));
  })), c: 0.15, e: 0.04, to: (x) => 0.8 + 0.1 * x * 0.5 }, { m: acM, g: SU(0.2, D([3.3, 13, 1.5], 0.62, 0.3, 0.1, 2)), c: 0.09, e: 0.025 }],
  okcu: () => {
    const pl = { f: (x, y, z) => {
      const t = max2(0, min2(1, (13.6 - y) / 13)), rx = 4.6 + t * 2.2, a = atan2(z + 0.6, x - 0.4), q = hypot2((x - 0.4) / rx, (z + 0.6) / (3.1 + t * 2));
      return smax(abs2(q - 1) * 3 - 0.14 + 0.16 * sin(a * 9 + y * 0.2) * t, smax(y - 13.3 + max2(0, abs2(z) - 1) * 0.3, 0.2 + 3.5 * uc(a * 2.4, 1.5) * 0.5 - 1.6 + (1 - y), 0.2), 0.1);
    }, b: [0.2, 8.2, -2, 13.6, -6.6, 5.6] };
    return [{ m: kD, g: I(pl, (x, y, z) => max2(0.4 - x, z - 2.6 - (13 - y) * 0.02, -x * 1.2 + (13 - y) * 0.28 + 0.4), 0.12), c: 0.19, e: 0.045, ic: true, to: (x, y, z) => 0.8 + 0.25 * sin(atan2(z, x) * 9 + y * 0.2) }, { m: bronz, g: SU(0.2, D([2.9, 12.6, 2.6], 0.72, 0.26, 0.1), bicak([[2.9, 12.6, 2.7], [4.1, 13.6, 2.2], [5.4, 13.8, 0.8]], 0.36, 0.16, [0, 1, 0.6]), bicak([[2.9, 12.6, 2.7], [4, 12.4, 2.5], [5.2, 12.2, 1.6]], 0.3, 0.16, [0, 1, 0.6])), c: 0.09, e: 0.025 }, { m: deri, g: SU(0.15, G3([[-5.4, 1.15, 0.95], [0, 1.4, 1.15], [5.4, 1.65, 1.35]], 2.4, 0.3)) && Mv(G3([[-5.6, 1.1, 0.9], [0, 1.35, 1.1], [5, 1.6, 1.3]], 2.4, 0.3), [-0.4, 7.8, -4.7], [0, 0, 0.42]), c: 0.19, e: 0.045 }, { m: bronz, g: U(...[-4.8, -0.6, 4.4].map((h) => Mv(G3([[h - 0.3, 1.45 + h * 0.05, 1.2 + h * 0.04], [h + 0.3, 1.45 + h * 0.05, 1.2 + h * 0.04]], 2.4, 0.1), [-0.4, 7.8, -4.7], [0, 0, 0.42]))), c: 0.12, e: 0.03 }, { m: ip, g: U(...dizi(5, (i) => C([-2.4 - i % 3 * 0.5, 12.2, -5.2 + i % 2 * 0.8], [-4 - i % 3 * 0.55, 15.8 + rnd(i), -5.2 + i % 2 * 0.8], 0.12))), c: 0.09, e: 0.035, uz: 0 }, { m: acS, g: U(...dizi(5, (i) => {
      const x = -4 - i % 3 * 0.55, y = 15.8 + rnd(i), z = -5.2 + i % 2 * 0.8;
      return U(bicak([[x + 0.3, y - 1, z], [x - 0.1, y, z], [x - 0.4, y + 0.7, z]], 0.42, 0.08, [0, 0, 1], (t) => sin(0.4 + t * 2.6)), bicak([[x + 0.3, y - 1, z], [x - 0.1, y, z], [x - 0.4, y + 0.7, z]], 0.42, 0.08, [1, 0.4, 0], (t) => sin(0.4 + t * 2.6)));
    })), c: 0.09, e: 0.03 }];
  },
  bilge: () => [{ m: altin, g: U(Hk([0, 20.4, -4.3], 6.1, 0.17, 2), Hk([0, 20.4, -4.3], 5.2, 0.1, 2), ...cev(8, (a, i) => i % 2 ? C([sin(a) * 5.2, 20.4 + cos(a) * 5.2, -4.3], [sin(a) * 6.1, 20.4 + cos(a) * 6.1, -4.3], 0.12) : bicak([[sin(a) * 5.7, 20.4 + cos(a) * 5.7, -4.3], [sin(a) * 6.9, 20.4 + cos(a) * 6.9, -4.3], [sin(a) * 8.1, 20.4 + cos(a) * 8.1, -4.3]], 0.5, 0.2, [0, 0, 1])), ...[-1, 1].map((s2) => T([[s2 * 1.4, 13.2, -2.4], [s2 * 2.6, 14.4, -4], [s2 * 3.4, 15.9, -4.3]], 0.22, 0.16))), c: 0.13, e: 0.03 }, { m: acE, g: U(...cev(8, (a, i) => i % 2 ? kristal([sin(a) * 5.2, 20.4 + cos(a) * 5.2, -4.3], [sin(a) * 7, 20.4 + cos(a) * 7, -4.3], 0.4) : D([sin(a) * 5.65, 20.4 + cos(a) * 5.65, -4.2], 0.36, 0.2, 0.1)), Hk([0, 20.4, -4.3], 5.65, 0.07, 2)), c: 0.1, e: 0.025 }],
  yaban: () => [{ m: kurk, g: kurkY(24, (i, t) => {
    const a = t * 2 * PI;
    return [[sin(a) * 2.8, 14.4, cos(a) * 2.1 - 0.4], [sin(a) * 5.4, 13.9 - i % 2 * 0.3, cos(a) * 3.6 - 0.4], [sin(a) * 7.7, 11 - rnd(i) * 1.8, cos(a) * 4.7 - 0.4]];
  }, 0.95), c: 0.23, e: 0.055, to: (x, y, z) => (0.6 + 0.5 * max2(0, min2(1, (y - 9) / 5))) * (0.8 + 0.4 * vn3(x * 1.8, y * 0.7, z * 1.8, 8)) }, { m: kurkA, g: kurkY(17, (i, t) => {
    const a = t * 2 * PI + 0.2;
    return [[sin(a) * 2.5, 15, cos(a) * 1.9 - 0.4], [sin(a) * 4, 14.8, cos(a) * 2.8 - 0.4], [sin(a) * 5.4, 13 - rnd(i + 5), cos(a) * 3.6 - 0.4]];
  }, 0.62), c: 0.2, e: 0.055, to: leke(1.8, 0.6, 1.15), uz: 0 }, { m: kemik, g: Mv(SU(0.35, X(SU(0.7, E2([0, 0, 0], [1.7, 1.45, 1.9]), E2([0, -0.5, 2.2], [1.05, 0.85, 1.5])), U(A2(E2([0.85, 0.1, 1.35], [0.52, 0.42, 0.6])), A2(E2([0.32, -0.1, 3.6], [0.2, 0.24, 0.5]))), 0.08), A2(C([0.6, 0.95, 1.4], [1.5, 0.8, 0.4], 0.3, 0.2)), A2(bicak([[0.62, -0.9, 3], [0.72, -1.9, 3.4], [0.5, -2.7, 3.2]], 0.26, 0.2, [1, 0, 0]))), [6.2, 14.2, 0.6], [0.35, 0.55, -0.35]), c: 0.13, e: 0.033, to: leke(0.9, 0.75, 1.1) }, { m: kemikK, g: Mv(A2(T([[1.2, 0.8, -0.4], [2.8, 2.2, -0.8], [3.6, 4.2, 0], [3, 6, 1.6]], 0.55, 0.08)), [6.2, 14.2, 0.6], [0.35, 0.55, -0.35]), c: 0.14, e: 0.035, to: (x, y) => 0.75 + 0.1 * sin(y * 5) + 0.02 * y }]
};
var kumasOmz = (m, t, s2 = 1) => {
  const g = G3([[-3.4, 3.1 * s2, 3.2 * s2, 0.35], [-0.4, 2.9 * s2, 3.05 * s2, 0.4], [2.2, 2.2 * s2, 2.5 * s2, 0.2], [3.1, 1.2, 1.4]], 2.1, 0.5), r = (x, y) => -2.2 - x * 0.3 - y;
  return [{ m, g: plak(g, 0, r, 0.16), c: 0.19, e: 0.04 }, { m: t, g: serit(g, 0.16, r, 0.15, 0.07), c: 0.13, e: 0.03 }];
};
var ustKol = {
  sovalye: () => plakaUK(PAL.sovalye, "gunes"),
  golge: () => [kolluk(gece2), { m: gece, g: U(...[0, 1, 2].map((i) => plak(E2([0.55 - i * 0.1, 0.5 - i * 1.25, 0], [2.75 - i * 0.15, 2.3, 2.85 - i * 0.12]), 0, (x, y) => smax(-0.5 - i * 1.25 - x * 0.35 - y, y - 2.9 + i * 1.1, 0.2), 0.2))), c: 0.17, e: 0.038 }, { m: acM, g: U(bicak([[1.6, 1.8, 0.2], [3.2, 3, 0.2], [4.4, 5, -0.4]], 0.55, 0.2, [0, 0, 1]), ...[0, 1, 2].map((i) => serit(E2([0.55 - i * 0.1, 0.5 - i * 1.25, 0], [2.75 - i * 0.15, 2.3, 2.85 - i * 0.12]), 0.16, (x, y) => -0.5 - i * 1.25 - x * 0.35 - y, 0.08, 0.05))), c: 0.12, e: 0.03 }, { m: deri, g: levha(uk, 0.22, (_x, y) => min2(abs2(y + 5) - 0.24, abs2(y + 6) - 0.24)), c: 0.13, e: 0.035, uz: 0 }],
  okcu: () => [kolluk(R("#54442f", { r: 0.9 })), { m: kD2, g: U(...[0, 1, 2, 3].map((i) => {
    const a = -0.75 + i * 0.5;
    return bicak([[0.9, 2.9, a * 1], [2.8, 2.4 - abs2(a) * 0.3, a * 2.2], [3.2, -0.6, a * 2.8], [2.5, -3.4 + abs2(a) * 0.8, a * 2.5]], 1.15, 0.16, [1, 0.4, a * 0.5], (t) => sin(0.35 + t * 2.7));
  }), plak(E2([0.5, 0.6, 0], [2.6, 2.4, 2.75]), 0, (x, y) => -0.2 - x * 0.3 - y, 0.12)), c: 0.16, e: 0.038, to: dus(-3, 3, 0.75, 1.15) }, { m: bronz, g: U(...[-0.75, -0.25, 0.25, 0.75].map((a) => T([[1.2, 2.95, a * 1], [2.95, 2.5 - abs2(a) * 0.3, a * 2.2], [3.38, -0.6, a * 2.8], [2.7, -3 + abs2(a) * 0.8, a * 2.5]], 0.1, 0.06, () => 1)), levha(uk, 0.2, (_x, y) => abs2(y + 5.6) - 0.3)), c: 0.09, e: 0.03, uz: 0 }],
  bilge: () => [kolluk(morK, SU(0.5, uk, E2([0.1, -6.4, 0], [2.3, 2.4, 2.4]))), ...kumasOmz(mor, altin, 1.12), ...kumasOmz(morA, altin, 0.92).map((q) => ({ ...q, g: Mv(q.g, [0.2, 1, 0]) })), { m: acE, g: U(kristal([1.9, 3.4, 0], [3.2, 6.6, 0], 0.5), kristal([2.4, 2.8, 1.2], [4, 4.9, 1.7], 0.34), kristal([2.4, 2.8, -1.2], [4, 4.9, -1.7], 0.34)), c: 0.11, e: 0.025 }, { m: altin, g: SU(0.2, D([1.9, 3.2, 0], 0.85, 0.3, 0.1, 1), Mv(Hk([0, 0, 0], 0.8, 0.16, 1), [2.1, 3.7, 0], [0, 0, -0.35])), c: 0.1, e: 0.025 }],
  yaban: () => [{ m: sk, g: ukM, c: 0.19, e: 0.035, to: dus(-7, 2, 0.82, 1) }, { m: acE, g: levha(ukM, 0.035, (x, y, z) => max2(min2(abs2(y + 3.4 + abs2(z) * 0.5) - 0.14, abs2(y + 4.4 + abs2(z) * 0.5) - 0.1, abs2(y + 0.4 - abs2(z) * 0.6) - 0.13), 0.2 - x), 0.03), c: 0.11, e: 0.03 }, { m: deriK, g: levha(ukM, 0.2, (_x, y) => abs2(y + 5.9) - 0.35), c: 0.14, e: 0.035 }, { m: kemik, g: bicak([[1.6, -5.6, 0.2], [2.6, -5.2, 0.2], [3, -4, 0.2]], 0.32, 0.2, [0, 0, 1]), c: 0.1, e: 0.03, uz: 0 }],
  demirci: () => [kolluk(R("#3a2c26", { r: 0.9 }), ukM), ...omuz(demirK, deriK, bronz, 1.16, 1), { m: bronz, g: percin([[3.5, 0.2, 1.6], [3.8, 0.2, 0], [3.5, 0.2, -1.6], [2.8, 2.4, 1.2], [2.8, 2.4, -1.2]], 0.24), c: 0.09, e: 0.03, uz: 0 }, { m: kor, g: { f: levha(kubbe(1.16), 0.2, (x, y, z) => max2(abs2(uc(z + 0.45, 0.9)) - 0.16, abs2(y - 1.5) - 0.75, 1.6 - x, abs2(z) - 1.3), 0.05).f, b: [1.4, 4.6, 0.5, 2.6, -1.6, 1.6] }, c: 0.1, e: 0.03 }, { m: demirK, g: U(...[-0.75, 0.75].map((z) => SU(0.1, C([0.4, 2.6, z * 1.5 - 0.3], [0.7, 5.4, z * 1.9 - 0.8], 0.48), Hk([0.7, 5.4, z * 1.9 - 0.8], 0.42, 0.16)))), c: 0.11, e: 0.03 }],
  koylu: () => [kolluk(bez, SU(0.5, uk, E2([0.1, -6, 0], [2.1, 1.9, 2.15]))), ...kumasOmz(ac, bronz, 0.96)]
};
var ustKolZ = [
  () => [kolluk(R("#2c2220", { r: 0.85 })), ...omuz(deri, deriK, bronz, 0.98, 1), { m: kurkA, g: kurkY(11, (i, t) => {
    const a = t * 2 * PI;
    return [[1 + sin(a) * 1.2, 2.9, cos(a) * 1.5], [1.4 + sin(a) * 2.2, 2.6, cos(a) * 2.5], [1.5 + sin(a) * 3, 0.8 - rnd(i) * 0.8, cos(a) * 3.2]];
  }, 0.6), c: 0.2, e: 0.05, to: leke(1.6, 0.65, 1.2) }, { m: bronz, g: percin([-1, 0, 1].map((z) => [3.4 - abs2(z) * 0.3, -0.1, z * 1.5]), 0.22), c: 0.09, e: 0.03, uz: 0 }],
  () => plakaUK(PAL.z2, "kale"),
  () => plakaUK(PAL.z3, "buz"),
  () => plakaUK(PAL.z4, "ejder")
];
var bil = (m, t, k) => {
  const r = (_x, y) => max2(-7.6 - y, y + 2.4);
  return [{ m, g: plak(boru, -0.2, r, 0.08), c: 0.17, e: 0.036, to: leke(0.8, 0.8, 1.12) }, { m: t, g: U(serit(boru, -0.02, r, 0.13, 0.06)), c: 0.12, e: 0.03 }, { m: k, g: levha(boru, 0.02, (_x, y) => uc(y + 0.3, 1.5) - 0.16 + (y > -2.8 || y < -7.2 ? 1 : 0)), c: 0.12, e: 0.035, uz: 0 }];
};
var onKol = {
  sovalye: () => plakaOK(PAL.sovalye, "gunes"),
  golge: () => [kolluk(gece2, ok), ...bil(gece, acM, deri), { m: gumus, g: bicak([[1.7, -2.6, 0], [2.7, -5.2, 0], [2.6, -8.4, 0], [2.2, -10.6, 0]], 0.5, 0.16, [0, 0, 1], (t) => 1.05 - t), c: 0.1, e: 0.028 }, ...el2(geceK, gece2)],
  okcu: () => [kolluk(R("#54442f", { r: 0.9 }), ok), ...bil(deri, bronz, deriK), { m: bronz, g: bicak([[2.1, -2, 0], [2.3, -4.4, 0], [1.9, -7, 0]], 0.5, 0.2, [1, 0, 0], (t) => sin(0.3 + t * 2.6)), c: 0.1, e: 0.028 }, ...el2(sk, deri)],
  bilge: () => {
    const g = G3([[-9.4, 3.7, 4.6, 0.2, -0.9], [-6.4, 2.9, 3.4, 0.1, -0.4], [-2.6, 2.15, 2.3], [0.9, 1.75, 1.85]], 2.1, 0.15), ic = O(g, -0.32), kes = (x, y, z) => -8.4 - z * 0.55 - y;
    return [{ m: mor, g: X(I(g, kes, 0.1), (x, y, z) => max2(ic.f(x, y, z), y + 5), 0.06), c: 0.2, e: 0.042, ic: true, to: (x, y, z) => 0.8 + 0.22 * sin(atan2(x, z) * 6 + y * 0.3) }, { m: altin, g: X(I(O(g, 0.12), (x, y, z) => abs2(kes(x, y, z) + 0.3) - 0.24, 0.06), (x, y, z) => ic.f(x, y, z), 0.05), c: 0.14, e: 0.035 }, { m: morK, g: O(ok, 0.1), c: 0.22, e: 0.05 }, { m: altin, g: levha(ok, 0.32, (_x, y) => min2(abs2(y + 7) - 0.24, abs2(y + 5.8) - 0.12)), c: 0.11, e: 0.03 }, { m: acE, g: E2([1.35, -6.9, 0], [0.3, 0.4, 0.4]), c: 0.08, e: 0.02, uz: 0 }, ...el2(sk)];
  },
  yaban: () => [{ m: sk, g: SU(0.5, ok, E2([0.4, -2, 0.1], [1.75, 1.9, 1.85])), c: 0.2, e: 0.04 }, ...bil(post, kemikK, deriK), { m: kurkA, g: SU(0.2, ...cev(10, (a, i) => T([[sin(a) * 1.9, -2.6, cos(a) * 2], [sin(a) * 2.6, -2, cos(a) * 2.7], [sin(a) * 3, -3.2 - rnd(i) * 0.6, cos(a) * 3.1]], 0.5, 0.1, () => 1, 3))), c: 0.18, e: 0.05, to: leke(1.6, 0.65, 1.2) }, { m: kemik, g: U(...dizi(3, (i) => bicak([[1.8, -6.6 + i * 1.3, 0.2], [3, -6 + i * 1.3, 0.1], [3.5, -4.8 + i * 1.3, -0.2]], 0.36, 0.22, [0, 0, 1]))), c: 0.1, e: 0.03 }, ...el2(sk, deriK)],
  demirci: () => {
    const g = G3([[-7.9, 2.35, 2.5], [-5, 2.6, 2.75], [-2.2, 2.75, 2.95], [-1, 2.5, 2.7]], 2.6, 0.2), r = (_x, y) => max2(-7.8 - y, y + 1.3);
    return [kolluk(R("#3a2c26", { r: 0.9 }), ok), { m: demirK, g: plak(g, 0, r, 0.16), c: 0.18, e: 0.038, to: leke(0.6, 0.78, 1.12) }, { m: bronz, g: U(serit(g, 0.22, r, 0.2, 0.07), levha(g, 0.2, (_x, y) => abs2(y + 4.6) - 0.2), percin(cev(8, (a) => [sin(a) * 2.75, -2.6, cos(a) * 2.9]), 0.18)), c: 0.12, e: 0.03 }, { m: kor, g: { f: levha(g, 0.06, (x, y, z) => max2(abs2(uc(z + 0.5, 1)) - 0.18, abs2(y + 6) - 0.7, 0.8 - x, abs2(z) - 1.5), 0.05).f, b: [0.6, 3.2, -7, -5, -1.8, 1.8] }, c: 0.1, e: 0.03 }, ...el2(deriK, demirK).map((q) => ({ ...q, g: Mv(q.g, [0, 1.6, 0], void 0, 1.2) }))];
  },
  koylu: () => [kolluk(bez, O(ok, 0.25)), { m: deri, g: levha(ok, 0.45, (_x, y) => max2(-7.4 - y, y + 4.4)), c: 0.17, e: 0.04 }, { m: bronz, g: levha(ok, 0.56, (_x, y) => min2(abs2(y + 7.1) - 0.14, abs2(y + 4.7) - 0.14)), c: 0.11, e: 0.03 }, ...el2(sk)]
};
var onKolZ = [() => [kolluk(R("#2c2220", { r: 0.85 }), ok), ...bil(deri, bronz, deriK), { m: bronz, g: percin(dizi(3, (i) => [2.1 - i * 0.08, -3.4 - i * 1.5, 0]), 0.22), c: 0.09, e: 0.03, uz: 0 }, ...el2(deriK, deri)], () => plakaOK(PAL.z2, "kale"), () => plakaOK(PAL.z3, "buz"), () => plakaOK(PAL.z4, "ejder")];
var yanDeri = (a, t) => [0, 1].flatMap((i) => {
  const y0 = -3.2 - i * 2.4, r = (x, y, z) => smax(max2(y0 - 0.5 * max2(0, x) - y, y - y0 - 2.9), 0.8 - x - abs2(z) * 0.25, 0.15);
  return [{ m: a, g: plak(tas, -0.4 + i * 0.1, r, 0.16), c: 0.18, e: 0.04, to: leke(0.7, 0.8, 1.12) }, { m: t, g: I(serit(tas, -0.18 + i * 0.1, (x, y) => y0 - 0.5 * max2(0, x) - y, 0.1, 0.06), (x, _y, z) => 0.8 - x - abs2(z) * 0.25, 0.05), c: 0.12, e: 0.035, uz: 0 }];
});
var kilif = (m, t) => [{ m, g: levha(ub2, 0.22, (_x, y) => min2(abs2(y + 5) - 0.3, abs2(y + 7) - 0.3)), c: 0.15, e: 0.04, uz: 0 }, { m: t, g: U(bicak([[2.9, -2.8, 0.4], [3.1, -5, 0.4], [2.9, -7.6, 0.4]], 0.5, 0.22, [1, 0, 0], (q) => 1.1 - q), B([2.95, -2.3, 0.4], [0.2, 0.2, 0.8], 0.08), C([2.95, -2.2, 0.4], [2.95, -0.9, 0.4], 0.24)), c: 0.1, e: 0.03, uz: 0 }];
var cizme = (m, t, m2, ust = -1.6) => {
  const sf = G3([[-9.6, 1.55, 1.8, 0, 0.02], [-6.4, 1.85, 2.1, 0, -0.2], [-2.6, 2.3, 2.65, 0, -0.35], [-0.6, 2.5, 2.9, 0, -0.2]], 2.15, 0.15), r = (x, y, z) => max2(-10 - y, y - ust - (z > 0 ? 0.9 - abs2(x) * 0.3 : 0));
  return [taban(siyah), { m, g: SU(0.35, I(sf, r, 0.1), ayakK), c: 0.19, e: 0.04, to: leke(0.7, 0.75, 1.12) }, { m: t, g: serit(sf, 0.14, (x, y, z) => y - ust - (z > 0 ? 0.9 - abs2(x) * 0.3 : 0), 0.17, 0.07), c: 0.13, e: 0.035 }, { m: m2, g: U(levha(sf, 0.14, (_x, y) => uc(y + 0.5, 1.7) - 0.2 + (y > ust - 1 || y < -9 ? 1 : 0)), levha(ayakK, 0.1, (_x, _y, z) => max2(0.4 - z, z - 1.1))), c: 0.13, e: 0.035, uz: 0 }];
};
var ustBac = { sovalye: () => plakaUB(PAL.sovalye, "gunes"), golge: () => [bck(geceK), ...yanDeri(gece, acM), ...kilif(deri, gumus)], okcu: () => [bck(R("#3d3222", { r: 0.88 })), ...yanDeri(deri, bronz)], bilge: () => {
  const g = G3([[-10.8, 3.5, 4.3, 0.7, 0.1], [-5, 3.1, 3.7, 0.4, 0.1], [1.2, 2.6, 3, 0.1]], 2.1, 0.15);
  return [bck(morK), { m: mor, g: X(g, O(g, -0.34), 0.05), c: 0.22, e: 0.05, ic: true, to: (x, y, z) => 0.78 + 0.24 * sin(atan2(x, z) * 6 + y * 0.15) }];
}, yaban: () => [{ m: sk, g: SU(0.5, ub2, E2([0.5, -3.6, 0.9], [2.1, 3.4, 1.8]), E2([-0.4, -7.6, 1.1], [1.2, 1.9, 1.2])), c: 0.2, e: 0.04 }, { m: acE, g: levha(SU(0.5, ub2, E2([0.5, -3.6, 0.9], [2.1, 3.4, 1.8])), 0.06, (x, y, z) => max2(min2(abs2(y + 7.2 - abs2(z) * 0.35) - 0.13, abs2(y + 8.1 - abs2(z) * 0.35) - 0.1), 0.3 - x), 0.03), c: 0.11, e: 0.03 }, { m: deriK, g: levha(ub2, 0.2, (_x, y) => abs2(y + 9.6) - 0.4), c: 0.15, e: 0.04 }, { m: kurk, g: SU(0.25, ...dizi(5, (i, t) => {
  const a = -0.2 + t * 3.5;
  return T([[sin(a) * 2.4 + 0.1, 0.6, cos(a) * 2.6], [sin(a) * 3.3 + 0.1, -2.4, cos(a) * 3.4], [sin(a) * 3.5 + 0.1, -5.4 - rnd(i) * 1.4, cos(a) * 3.6]], 0.85, 0.12, () => 1, 3);
})), c: 0.21, e: 0.05, to: (x, y, z) => (0.7 + 0.4 * max2(0, min2(1, (y + 6) / 6))) * (0.85 + 0.3 * vn3(x * 2, y * 0.5, z * 2, 4)) }], demirci: () => [bck(R("#3a2c26", { r: 0.9 })), ...yanDeri(demirK, bronz)], koylu: () => [bck(R("#4b3a2a", { r: 0.9 }))] };
var ustBacZ = [() => [bck(R("#2c2220", { r: 0.85 })), ...yanDeri(deri, bronz)], () => plakaUB(PAL.z2, "kale"), () => plakaUB(PAL.z3, "buz"), () => plakaUB(PAL.z4, "ejder")];
var altBac = { sovalye: () => plakaAB(PAL.sovalye, "gunes"), golge: () => [bck(geceK, O(bal, -0.42)), ...cizme(gece, acM, deri), { m: gece2, g: dizlik, c: 0.16, e: 0.035 }], okcu: () => [bck(R("#3d3222", { r: 0.88 }), O(bal, -0.42)), ...cizme(deri, bronz, deriK, -0.4)], bilge: () => {
  const g = G3([[-9, 4.1, 5.1, 0.8, 0.1], [-4, 3.8, 4.7, 0.7, 0.1], [0.9, 3.45, 4.25, 0.7, 0.1]], 2.1, 0.15), k = (x, z) => -8.6 + 0.2 * sin(atan2(x, z) * 6);
  return [bck(morK, O(bal, -0.42)), ...cizme(morA, altin, morK, -4), { m: mor, g: X(I(g, (x, y, z) => k(x, z) - y, 0.05), O(g, -0.34), 0.05), c: 0.22, e: 0.05, ic: true, to: (x, y, z) => (0.78 + 0.24 * sin(atan2(x, z) * 6 + y * 0.15)) * (0.75 + 0.03 * (y + 9)) }, { m: altin, g: X(I(O(g, 0.12), (x, y, z) => abs2(y - k(x, z) - 0.4) - 0.26, 0.06), O(g, -0.2), 0.05), c: 0.15, e: 0.04 }];
}, yaban: () => [{ m: sk, g: bal, c: 0.22, e: 0.045 }, ...cizme(post, kemikK, deriK, -3), { m: kurk, g: SU(0.2, ...cev(12, (a, i) => T([[sin(a) * 2.1, -2.6, cos(a) * 2.4 - 0.3], [sin(a) * 2.9, -2.2, cos(a) * 3.2 - 0.3], [sin(a) * 3.2, -4.4 - rnd(i) * 1, cos(a) * 3.5 - 0.3]], 0.6, 0.1, () => 1, 3))), c: 0.2, e: 0.05, to: leke(1.6, 0.6, 1.15) }], demirci: () => [bck(R("#3a2c26", { r: 0.9 }), O(bal, -0.42)), ...cizme(deri, bronz, demirK, -1.6), { m: demirK, g: dizlik, c: 0.16, e: 0.035 }, { m: demirK, g: levha(ayakK, 0.12, (_x, _y, z) => 1.9 - z), c: 0.15, e: 0.035 }], koylu: () => [bck(R("#4b3a2a", { r: 0.9 }), O(bal, -0.42)), ...cizme(deri, bronz, deriK, -2.6)] };
var altBacZ = [() => [bck(R("#2c2220", { r: 0.85 }), O(bal, -0.42)), ...cizme(deri, bronz, deriK, -1), { m: deriK, g: dizlik, c: 0.16, e: 0.035 }], () => plakaAB(PAL.z2, "kale"), () => plakaAB(PAL.z3, "buz"), () => plakaAB(PAL.z4, "ejder")];
var alin = (y, w, d, eg = 0) => levha(kaf, d, (x, Y2, z) => abs2(Y2 - y - max2(0, z) * eg) - w, 0.06);
var basEk = {
  sovalye: () => [{ m: gumus, g: SU(0.1, alin(5.25, 0.42, 0.5, 0.04), bicak([[0, 4.6, 2.9], [0, 5.9, 2.9], [0, 7.6, 2.1]], 0.8, 0.28, [0, 0, 1], (t) => sin(0.4 + t * 2.5)), A2(plak(kaf, 0.32, (x, y, z) => smax(max2(y - 5.2, 1.6 - y - max2(0, z) * 0.2), max2(1.75 - x + max2(0, 2.6 - y) * 0.1, abs2(z - 0.9) - 0.85 + max2(0, y - 3.5) * 0.1), 0.1), 0.1))), c: 0.12, e: 0.028 }, { m: altin, g: U(alin(5.68, 0.1, 0.6, 0.04), alin(4.82, 0.1, 0.6, 0.04), A2(U(...[0, 1, 2, 3].map((i) => bicak([[2.5, 4.4 + i * 0.4, 0.3 - i * 0.2], [3.6 + i * 0.15, 6 + i * 0.7, -1.2 - i * 0.3], [3.5 + i * 0.3, 8.4 + i * 0.75 - (i === 3 ? 1.6 : 0), -3.4 - i * 0.4]], 0.62 - i * 0.05, 0.16, [1, 0.15, 0.3], (t) => sin(0.35 + t * 2.7)))), D([2.75, 4.75, 0.5], 0.62, 0.22, 0.08, 0))), c: 0.1, e: 0.026 }, { m: acE, g: U(kristal([0, 4.9, 3], [0, 6.5, 2.95], 0.34), A2(E2([2.95, 4.75, 0.5], [0.18, 0.34, 0.34]))), c: 0.08, e: 0.02 }],
  golge: () => {
    const kk = SU(0.8, E2([0, 4.3, -0.7], [3.35, 3.65, 3.45]), T([[0, 7.2, 0.6], [0, 7.5, 2], [0, 6.9, 3.3]], 1.2, 0.3), T([[0, 7, -2.4], [0, 6.8, -4.2], [0, 5.4, -5.4]], 1.6, 0.4), E2([0, 1, -1], [3.2, 2.4, 3])), ag2 = SU(0.6, E2([0, 3.6, 3.2], [1.95, 2.9, 3.4]), O(kaf, 0.16));
    return [{ m: gece, g: I(X(kk, ag2, 0.15), (_x, y, z) => -0.9 - y - max2(0, z) * 0.2, 0.3), c: 0.19, e: 0.04, to: (x, y, z) => (0.72 + 0.3 * max2(0, min2(1, y / 7))) * (0.88 + 0.16 * sin(atan2(x, z) * 5 + y)) }, { m: acK, g: I(I(O(kk, 0.1), (x, y, z) => abs2(E2([0, 3.6, 3.2], [1.95, 2.9, 3.4]).f(x, y, z) - 0.12) - 0.16, 0.06), (_x, y, z) => max2(-0.8 - y, 0.3 - z), 0.1), c: 0.12, e: 0.032 }, { m: geceK, g: I(O(yuz, 0.2), (x, y, z) => max2(y - 2.85 + abs2(x) * 0.14, -1.2 - z, 0.2 - y), 0.1), c: 0.13, e: 0.03 }, { m: acM, g: I(O(yuz, 0.27), (x, y, z) => max2(abs2(y - 2.65 + abs2(x) * 0.14) - 0.09, -0.4 - z), 0.05), c: 0.08, e: 0.025, uz: 0 }, { m: acE, g: A2(E2([0.94, 3.4, 2.62], [0.42, 0.13, 0.14])), c: 0.06, e: 0.015 }];
  },
  okcu: () => [{ m: bronz, g: SU(0.08, alin(5.15, 0.2, 0.34, 0.06), A2(bicak([[0.1, 5.1, 2.9], [1.5, 5.9, 2.5], [2.6, 6.3, 0.9], [2.9, 7, -1.6]], 0.5, 0.16, [0.6, -0.2, 1], (t) => 0.5 + 0.9 * sin(t * 3.1))), bicak([[0, 4.7, 3], [0, 5.5, 3], [0, 6.6, 2.5]], 0.4, 0.2, [0, 0, 1], (t) => sin(0.3 + t * 2.7))), c: 0.1, e: 0.025 }, { m: kemik, g: U(bicak([[2.7, 5, -0.2], [4, 7.4, -1.6], [4.1, 10.4, -3.8]], 0.62, 0.1, [1, 0, 0.4], (t) => sin(0.3 + t * 2.8)), bicak([[2.7, 4.8, -0.6], [4.5, 6.4, -2.4], [5.3, 8.6, -4.8]], 0.56, 0.1, [1, 0, 0.4], (t) => sin(0.3 + t * 2.8))), c: 0.11, e: 0.03 }, { m: acS, g: bicak([[2.7, 4.7, -0.9], [4.2, 5.2, -3], [5.2, 6.4, -5.2]], 0.5, 0.1, [1, 0, 0.4], (t) => sin(0.3 + t * 2.8)), c: 0.11, e: 0.03 }, { m: acE, g: kristal([0, 5, 3.05], [0, 6, 2.95], 0.22), c: 0.07, e: 0.02, uz: 0 }],
  bilge: () => [{ m: altin, g: SU(0.06, alin(5.2, 0.22, 0.32, 0.06), A2(U(bicak([[0.1, 5, 2.9], [1.3, 5.7, 2.6], [2.5, 6.8, 1.2]], 0.3, 0.14, [0.4, 0, 1]), bicak([[2.4, 5.2, 0.9], [3, 6.8, 0.2], [2.8, 8.6, -0.8]], 0.34, 0.16, [1, 0, 0.3]), bicak([[1.3, 5.4, 2.2], [1.7, 7, 1.9], [1.5, 8.4, 1.3]], 0.28, 0.14, [0.4, 0, 1]))), bicak([[0, 4.5, 2.95], [0, 6.4, 2.8], [0, 9.4, 1.8]], 0.46, 0.2, [0, 0, 1], (t) => sin(0.35 + t * 2.7))), c: 0.1, e: 0.025 }, { m: acE, g: U(kristal([0, 4.9, 3], [0, 6.3, 2.95], 0.28), A2(E2([2.55, 5.25, 0.6], [0.16, 0.22, 0.22]))), c: 0.07, e: 0.02 }],
  yaban: () => [{ m: deriK, g: alin(5.3, 0.32, 0.3, 0.02), c: 0.13, e: 0.035 }, { m: kemik, g: SU(0.15, X(SU(0.4, E2([0, 6.4, 2], [1.55, 1.25, 1.35]), E2([0, 5.6, 3], [0.85, 0.7, 1])), U(A2(E2([0.75, 6.3, 3.1], [0.4, 0.34, 0.5])), A2(E2([0.25, 5.75, 3.9], [0.14, 0.18, 0.3]))), 0.06), A2(bicak([[0.5, 5.2, 3.6], [0.6, 4.5, 3.75], [0.5, 3.9, 3.6]], 0.2, 0.16, [1, 0, 0]))), c: 0.1, e: 0.028, to: leke(1, 0.78, 1.08) }, { m: kemikK, g: A2(SU(0.15, T([[1.3, 6.7, 1.2], [3.6, 7.6, 0.4], [5.4, 9.8, 0], [5.6, 12.8, 1.2]], 0.72, 0.08), T([[3.8, 7.8, 0.3], [5.6, 8, 1], [6.8, 9.4, 2]], 0.42, 0.06), T([[5.2, 9.6, 0], [6.8, 10.4, -1], [7.4, 12.2, -1.4]], 0.36, 0.06))), c: 0.13, e: 0.035, to: (x, y) => 0.72 + 0.1 * sin(y * 4 + x * 2) + 0.02 * y }, { m: kurk, g: kurkY(12, (i, t) => {
    const a = PI * (0.28 + 1.44 * t);
    return [[sin(a) * 2, 6.6, cos(a) * 2.2 - 0.4], [sin(a) * 3.2, 6.2, cos(a) * 3.2 - 0.5], [sin(a) * 3.8, 4 - rnd(i) * 1.2, cos(a) * 3.8 - 0.7]];
  }, 0.55), c: 0.18, e: 0.05, to: leke(1.6, 0.6, 1.15) }, { m: acE, g: A2(E2([0.75, 6.3, 2.75], [0.24, 0.2, 0.24])), c: 0.07, e: 0.02 }],
  demirci: () => [{ m: demirK, g: SU(0.08, alin(5.35, 0.5, 0.4, 0.02), ...[-2, -1, 0, 1, 2].map((i) => bicak([[sin(i * 0.5) * 2.8, 5.4, cos(i * 0.5) * 3 - 0.3], [sin(i * 0.5) * 3, 6.6, cos(i * 0.5) * 3.1 - 0.4], [sin(i * 0.5) * 3.1, 8 - abs2(i) * 0.5, cos(i * 0.5) * 3 - 0.5]], 0.6, 0.3, [sin(i * 0.5), 0, cos(i * 0.5)], (t) => 1.05 - t * 0.9))), c: 0.11, e: 0.03 }, { m: bronz, g: U(alin(5.75, 0.1, 0.5, 0.02), alin(4.95, 0.1, 0.5, 0.02), percin([-2, -1, 1, 2].map((i) => [sin(i * 0.42) * 2.95, 5.35, cos(i * 0.42) * 3.3 - 0.3]), 0.17)), c: 0.09, e: 0.026 }, { m: kor, g: kristal([0, 4.95, 3.2], [0, 6.2, 3.2], 0.34), c: 0.08, e: 0.02 }]
};
var mg = (d) => I(SU(0.6, O(kaf, d), E2([0, 1.4, -0.8], [2.6 + d * 0.6, 2, 2.6 + d * 0.6])), (_x, y, z) => 0.1 - y - max2(0, z) * 0.1, 0.15);
var yT = (w, g = 1) => (x, y, z) => max2(min2(max2(abs2(y - 3.4 - abs2(x) * 0.12) - 0.42 * g, abs2(x) - 1.9), max2(abs2(x) - w - max2(0, 1.6 - y) * 0.2, y - 3.6)), 1 - z);
var gozI = (m) => ({ m, g: A2(E2([0.95, 3.42, 2.6], [0.5, 0.14, 0.2])), c: 0.06, e: 0.015 });
var karan = { m: R("#07060a", { r: 0.9 }), g: O(yuz, 0.12), c: 0.2, e: 0.04 };
var migfer = [
  () => {
    const g = mg(0.42), a = (x, y, z) => max2(hypot2(x * 0.95, (y - 2.6) * 0.72) - 1.95, 0.6 - z);
    return [{ m: deri, g: X(g, a, 0.1), c: 0.17, e: 0.036, to: leke(0.8, 0.8, 1.12) }, { m: deriK, g: U(levha(g, 0.16, (x, y, z) => max2(abs2(x) - 0.4, 4.9 - y - (z < 0 ? 9 : 0))), levha(g, 0.14, (x, y, z) => max2(abs2(a(x, y, z) - 0.25) - 0.22, 0.4 - z))), c: 0.13, e: 0.034 }, { m: bronz, g: U(A2(percin([[2.35, 5, 1.8], [2.85, 4.2, 0.6], [2.85, 4, -1]], 0.22)), bicak([[0, 4.9, 3.1], [0, 6.2, 3], [0, 8, 1.7]], 0.42, 0.22, [0, 0, 1], (t) => sin(0.4 + t * 2.5))), c: 0.09, e: 0.028 }, { m: kurkA, g: kurkY(13, (i, t) => {
      const q = PI * (0.3 + 1.4 * t);
      return [[sin(q) * 2.4, 5.2, cos(q) * 2.6 - 0.5], [sin(q) * 3.5, 4.8, cos(q) * 3.6 - 0.6], [sin(q) * 3.9, 2.8 - rnd(i), cos(q) * 4 - 0.7]];
    }, 0.6), c: 0.18, e: 0.05, to: leke(1.6, 0.62, 1.18) }];
  },
  () => {
    const g = mg(0.5), T1 = yT(0.34);
    return [karan, { m: celik, g: X({ f: (x, y, z) => g.f(x, y, z) - (z > 0 ? 0.4 * exp(-((x / 0.5) ** 2)) : 0), b: [g.b[0], g.b[1], g.b[2], g.b[3], g.b[4], g.b[5] + 0.5] }, T1, 0.06), c: 0.14, e: 0.03, to: leke(0.7, 0.82, 1.1) }, { m: PAL.z2.t, g: U(levha(g, 0.14, (x, y, z) => max2(abs2(T1(x, y, z) - 0.18) - 0.13, 0.6 - z), 0.05), levha(g, 0.2, (x, y) => max2(abs2(x) - 0.3, 5 - y), 0.06), levha(g, 0.14, (_x, y, z) => abs2(y - 0.5 + max2(0, z) * 0.1) - 0.16)), c: 0.1, e: 0.028 }, { m: acK, g: U(...dizi(7, (i) => bicak([[0, 7.3 - max2(0, i - 3) * 0.55, 2 - i * 0.95], [0, 9.6 - max2(0, i - 3) * 0.7 - (i ? 0 : 0.6), 1 - i * 1.15], [0, 9.8 - i * 0.55, -0.8 - i * 1.25]], 0.75, 0.3, [1, 0, 0], (t) => sin(0.6 + t * 2.4)))), c: 0.13, e: 0.035 }, gozI(PAL.z2.i)];
  },
  () => {
    const g = mg(0.45), a = (x, y, z) => max2(hypot2(x * 1.05, (y - 2.3) * 0.7) - 1.95 - max2(0, 1.4 - y) * 0.1, 0.8 - z);
    return [{ m: PAL.z3.a, g: X(g, a, 0.06), c: 0.15, e: 0.032 }, { m: PAL.z3.t, g: U(levha(g, 0.14, (x, y, z) => max2(abs2(a(x, y, z) - 0.16) - 0.13, 0.6 - z), 0.05), bicak([[0, 4.2, 3.1], [0, 5.6, 3.15], [0, 7.2, 2.2]], 0.5, 0.24, [0, 0, 1], (t) => sin(0.35 + t * 2.6))), c: 0.1, e: 0.026 }, { m: PAL.z3.i, g: U(kristal([0, 6.6, 1.4], [0, 11.6, -0.2], 0.62), A2(U(kristal([0.9, 6.6, 1.2], [1.8, 10.6, -0.2], 0.5), kristal([1.8, 6, 0.8], [3.6, 9.2, -0.4], 0.44), kristal([2.5, 4.8, 0.2], [4.6, 7, -0.9], 0.36), kristal([2.6, 3.4, -0.2], [4.2, 4, -1.6], 0.28))), kristal([0, 4.7, 3.1], [0, 6, 3.2], 0.3)), c: 0.1, e: 0.024 }];
  },
  () => {
    const g = mg(0.52), yr = (x, y, z) => max2(abs2(y - 3.45 - abs2(x) * 0.3) - 0.26, abs2(x) - 1.95, 0.22 - abs2(x), 1 - z), ag2 = (x, y, z) => max2(abs2(y - 1.5 - abs2(x) * 0.18) - 0.3 + 0.22 * uc(x + 0.22, 0.44) * 2, abs2(x) - 1.5, 1 - z);
    return [karan, { m: PAL.z4.a, g: X(X({ f: (x, y, z) => g.f(x, y, z) - (z > 0 ? 0.6 * exp(-((x / 0.55) ** 2) - ((y - 2.6) / 1.6) ** 2) : 0), b: [g.b[0], g.b[1], g.b[2], g.b[3], g.b[4], g.b[5] + 0.7] }, yr, 0.05), ag2, 0.05), c: 0.13, e: 0.03 }, { m: PAL.z4.t, g: U(A2(bicak([[0.25, 3.7, 3.3], [1.4, 4.5, 2.9], [2.6, 5.6, 1.2], [3.1, 7.2, -0.8]], 0.42, 0.2, [0.4, -0.2, 1], (t) => sin(0.35 + t * 2.7))), bicak([[0, 4, 3.6], [0, 6, 3.2], [0, 8, 1.6], [0, 8.6, -0.8]], 0.4, 0.3, [0, 0, 1], () => 0.8), levha(g, 0.16, (_x, y, z) => abs2(y - 0.5 + max2(0, z) * 0.1) - 0.16)), c: 0.1, e: 0.026 }, { m: PAL.z4.b, g: A2(U(T([[2, 5.8, 0.4], [4, 7.6, -0.4], [4.9, 10.4, -0.2], [4.2, 13.4, 1.6]], 0.95, 0.08), T([[2.6, 4.2, -0.4], [4.4, 4.6, -1.6], [5.6, 6, -2.8]], 0.55, 0.06), T([[1.6, 1.4, 1.8], [2.7, 0.8, 2.4], [3.3, 1, 3.6]], 0.42, 0.05))), c: 0.14, e: 0.035, to: (x, y) => 0.85 + 0.12 * sin(y * 4.5) }, { m: PAL.z4.i, g: U(A2(E2([0.98, 3.62, 2.6], [0.72, 0.22, 0.3])), O(I(E2([0, 1.5, 2.1], [1.4, 0.6, 0.7]), () => -9, 0), 0)), c: 0.07, e: 0.018 }];
  }
];
var pel = (L, w0, w1, yr = 0) => {
  const s2 = (x, y) => {
    const e = max2(0, min2(1, -y / L));
    return smax(abs2(x) - w0 - (w1 - w0) * pow2(e, 0.7), smax(y - 0.2, -y - L + 0.5 * sin(x * 1.1) + yr * uc(x * 0.9 + 0.3, 1.5) * 2 + yr * 0.8 * vn3(x * 1.4, 0, 1, 3), 0.3), 0.25);
  }, z = (x, y) => {
    const e = max2(0, min2(1, -y / L)), q = min2(1, e * 2.4), o = min2(1, e * 7);
    return -0.35 - o * (1.5 - x * x * 0.03) - e * 1.3 + (cos(x * 1.5) * 0.62 + sin(x * 2.7 + 1) * 0.24) * q + e * e * 1.5 - x * x * 0.035 * (1 - e);
  };
  return { s: s2, f: (d, r) => ({ f: (x, y, q) => smax(abs2(q - z(x, y)) * 0.8 - 0.27 - d, r ? max2(s2(x, y), r(x, y)) : s2(x, y), 0.1), b: [-w1 - 0.5, w1 + 0.5, -L - 1, 0.6, -6.4, 1.6] }) };
};
var pelerin = Object.fromEntries([["sovalye", 25, 7.4, ac, altin, 0], ["golge", 25.5, 7, gece, acK, 1.2], ["yaban", 17, 6.4, post, kemikK, 1], ["demirci", 17, 6.6, deriK, bronz, 0.3]].map(([k, L, w, m, t, yr]) => [k, () => {
  const p = pel(L, 4.7, w, yr), D2 = (a, b) => (x, y) => {
    const q = -p.s(x, y);
    return max2(a - q, q - b);
  };
  return [{ m, g: p.f(0), c: 0.24, e: 0.055, to: (x, y) => (1.08 - 0.5 * max2(0, -y / L)) * (0.86 + 0.24 * (0.5 + 0.5 * cos(x * 1.5))) }, { m: t, g: p.f(0.13, D2(0.32, yr ? 0.5 : 0.78)), c: 0.19, e: 0.05 }, ...k === "sovalye" ? [{ m: t, g: p.f(0.13, (x, y) => min2(abs2(hypot2(x, y + 11) - 2.3) - 0.16, (() => {
    const a = atan2(x, y + 11), r = hypot2(x, y + 11);
    return max2(uc(a, PI / 4) * r - 0.34 * max2(0, (4.8 - r) / 2.4), 2.4 - r, r - 4.8);
  })())), c: 0.16, e: 0.045, uz: 0 }] : []];
}]));
var tuy = (a, b, c, r) => bicak([a, b, c], r * 0.72, 0.16, [0, 0, 1], (t) => 0.35 + 0.95 * sin(pow2(t, 0.75) * 3));
var kanat = [() => [{ m: altin, g: SU(0.2, T([[0, 0, 0], [6, 2.6, 0.2], [13.4, 3, 0]], 0.8, 0.5), bicak([[12.6, 3, 0], [14.4, 4.6, 0], [15.4, 7, -0.4]], 0.7, 0.3, [0, 0, 1])), c: 0.17, e: 0.04 }, { m: ac, g: U(...dizi(8, (i) => tuy([0.8 + i * 1.75, 0.8 + i * 0.3, 0], [0.4 + i * 1.85, -5.4, 0], [-1 + i * 1.95, -10.4 - i * 0.3, 0], 1.6))), c: 0.17, e: 0.045 }, { m: acS, g: U(...dizi(8, (i) => tuy([0.9 + i * 1.75, 1.2 + i * 0.3, 0.16], [0.6 + i * 1.85, -1.8, 0.2], [0 + i * 1.9, -5 - i * 0.2, 0.16], 1.3))), c: 0.15, e: 0.045 }], () => [{ m: altin, g: T([[0, 0, 0], [6, -0.8, 0], [12.6, -4.6, 0]], 0.6, 0.15), c: 0.15, e: 0.04 }, { m: ac, g: U(...dizi(8, (i) => tuy([0.6 + i * 1.65, -0.1 - i * 0.4, 0], [1.6 + i * 1.95, -6 - i * 0.1, 0], [2.2 + i * 2.3, -12.6 + i * 0.7, 0], 1.6))), c: 0.17, e: 0.045 }, { m: acS, g: U(...dizi(8, (i) => tuy([0.6 + i * 1.65, 0.1 - i * 0.4, 0.16], [1.2 + i * 1.85, -3 - i * 0.2, 0.2], [1.6 + i * 2, -6.4 + i * 0.3, 0.16], 1.3))), c: 0.15, e: 0.045 }]];
var KAHRAMAN = [["h_bas", bas], ["h_sakal", sakal], ...sac.map((f, i) => ["h_sac" + i, f]), ...Object.entries(basEk).map(([k, f]) => ["h_be_" + k, f]), ...migfer.map((f, i) => ["h_mg" + (i + 1), f]), ...[["g", govde], ["uk", ustKol], ["ok", onKol], ["ub", ustBac], ["ab", altBac]].flatMap(([n, o]) => Object.entries(o).map(([k, f]) => [`h_${n}_${k}`, f])), ...[["g", govdeZ], ["uk", ustKolZ], ["ok", onKolZ], ["ub", ustBacZ], ["ab", altBacZ]].flatMap(([n, o]) => o.map((f, i) => [`h_${n}_z${i + 1}`, f])), ...Object.entries(govdeEk).map(([k, f]) => ["h_ge_" + k, f]), ...Object.entries(pelerin).map(([k, f]) => ["h_pe_" + k, f]), ...kanat.map((f, i) => ["h_kn" + i, f])];

// tools/model/ortak.ts
var { abs: abs3, hypot: hypot3, max: max3, min: min3, sin: sin2, cos: cos2, PI: PI2, floor: floor2, atan2: atan22 } = Math;
function canavarPaket(k, m, n0 = 5200, n1 = 1100) {
  const o = bos(), pc = [], mats2 = [], A = [], Z = [], ix = {}, kes = /* @__PURE__ */ new Map();
  const bn = m.b.map(([n, p, q], i) => {
    ix[n] = i;
    return { n, p: p === null ? -1 : ix[p], o: q.map((v) => v * m.s) };
  });
  for (const [b, L, at, s2, rot] of m.p) {
    let q = kes.get(L);
    if (!q) {
      q = form(L);
      q.mm = q.mats.map((x) => {
        const j = JSON.stringify(x);
        let i = mats2.findIndex((y) => JSON.stringify(y) === j);
        if (i < 0) i = mats2.push(x) - 1;
        return i;
      });
      q.o.m = q.o.m.map((i) => q.mm[i]);
      kes.set(L, q);
    }
    const b0 = o.m.length;
    ekle(o, q.o, ix[b], at, s2, rot);
    {
      const ko = pc.length ? pc[pc.length - 1] + 100 : 0;
      for (let i = 0; i < q.o.m.length; i++) pc.push(ko + q.pk[i]);
    }
    for (const i of q.a) A.push(b0 + i);
    for (const i of q.b) Z.push(b0 + i);
  }
  const w = bn.map((b) => [...b.o]);
  bn.forEach((b, i) => {
    if (b.p >= 0) for (let e = 0; e < 3; e++) w[i][e] += w[b.p][e];
  });
  let h = 0, r = 0;
  for (let i = 0; i < o.m.length; i++) {
    const c = w[o.b[i]];
    h = max3(h, o.p[i * 3 + 1] * m.s + c[1]);
    r = max3(r, hypot3(o.p[i * 3] * m.s + c[0], o.p[i * 3 + 2] * m.s + c[2]));
  }
  return parca(k, o, mats2, m.s, 0, 0, { b: bn.map((b) => [b.n, b.p, ...b.o.map((x) => +x.toFixed(4))]), h: +h.toFixed(4), r: +r.toFixed(4) }, 0, 0, [az(A, n0), az(Z, n1)]);
  function az(L, n) {
    const K2 = /* @__PURE__ */ new Map();
    for (let i = 0; i < L.length; i += 3) {
      const k2 = pc[L[i]];
      let q = K2.get(k2);
      if (!q) K2.set(k2, q = []);
      q.push(L[i], L[i + 1], L[i + 2]);
    }
    const G4 = [...K2.values()];
    let lo = 0, hi = 400;
    const pay = (t, l2) => Math.min(t, l2 * Math.pow(t, 0.62));
    for (let i = 0; i < 30; i++) {
      const m2 = (lo + hi) / 2;
      if (G4.reduce((x, q) => x + pay(q.length / 3, m2), 0) > n) hi = m2;
      else lo = m2;
    }
    const out = [];
    for (const q of G4) {
      const h2 = Math.max(4, pay(q.length / 3, lo));
      let r2 = Uint32Array.from(q), e = 0.03;
      for (let i = 0; i < 24 && r2.length > h2 * 3 * 1.04; i++) r2 = sade(o, e *= 1.24, 0, r2);
      for (const v of r2) out.push(v);
    }
    return Uint32Array.from(out);
  }
}
var uc2 = (v, p) => abs3((v % p + p) % p - p / 2);
var damar = (s2, w, sd) => (x, y, z) => (abs3(vn3(x * s2, y * s2, z * s2, sd) - 0.5) - w) / s2 * 0.55;
var ki = (a, b, r, m = 1) => T([a, a.map((v, i) => (v + b[i]) / 2 + (i === 1 ? m : 0)), b], r, r * 0.12, () => 1, 3);
var kes9 = (g, y) => X(g, (x, Y2) => Y2 - y, 0.2);
var HB2 = (hip, ay3, ax, fy, hy, hd, sh, lx, hz = 0) => [["hips", null, [0, hip, 0]], ["torso", "hips", [0, 0, 0]], ["head", "torso", [0, hd, hz]], ["armR", "torso", [-ax, ay3, 0]], ["foreR", "armR", [0, -fy, 0]], ["handR", "foreR", [0, -hy, 0]], ["armL", "torso", [ax, ay3, 0]], ["foreL", "armL", [0, -fy, 0]], ["handL", "foreL", [0, -hy, 0]], ["legR", "hips", [-lx, 0, 0]], ["shinR", "legR", [0, -sh, 0]], ["legL", "hips", [lx, 0, 0]], ["shinL", "legL", [0, -sh, 0]]];
var iki = (t, h, u, f, l2, n) => [["torso", t], ["head", h], ["armR", u], ["foreR", f], ["armL", u], ["foreL", f], ["legR", l2], ["shinR", n], ["legL", l2], ["shinL", n]];
var kaya = (c, h, sd, k = 1.1, n = 15) => {
  const N2 = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + sd * 1.7, q = Math.sqrt(1 - y * y), v = [q * cos2(a) + (rnd(i + sd) - 0.5) * 0.4, y + (rnd(i + sd + 31) - 0.5) * 0.4, q * sin2(a) + (rnd(i + sd + 57) - 0.5) * 0.4], l2 = hypot3(...v);
    N2.push([v[0] / l2, v[1] / l2, v[2] / l2, 0.8 + rnd(i * 3 + sd) * 0.17]);
  }
  const mn = min3(...h);
  return { f: (x, y, z) => {
    const a = (x - c[0]) / h[0], b = (y - c[1]) / h[1], e = (z - c[2]) / h[2];
    let d = hypot3(a, b, e) - 1;
    for (const p of N2) d = smax(d, p[0] * a + p[1] * b + p[2] * e - p[3], k / mn);
    return d * mn;
  }, b: [0, 1, 2].flatMap((i) => [c[i] - h[i], c[i] + h[i]]) };
};
var ton = (s2, a = 0.8, b = 1.14, sd = 5) => (x, y, z) => a + (b - a) * vn3(x * s2, y * s2, z * s2, sd);
var post2 = (g, n, L, r, o = {}) => {
  const b = g.b, P = [], T1 = [], ak2 = o.ak || [0, -1, -0.35], hz = (b[1] - b[0]) * (b[3] - b[2]) + (b[5] - b[4]) * (b[3] - b[2]), ar = Math.sqrt(hz / n) * 0.62;
  let s2 = (o.sd || 1) * 7919 + 13;
  const R1 = () => {
    s2 = s2 * 16807 % 2147483647;
    return s2 / 2147483647;
  }, N2 = (p) => {
    const e = 0.08, v = [0, 1, 2].map((i) => {
      const a = [...p], c = [...p];
      a[i] += e;
      c[i] -= e;
      return g.f(a[0], a[1], a[2]) - g.f(c[0], c[1], c[2]);
    }), l2 = hypot3(v[0], v[1], v[2]) || 1;
    return v.map((x) => x / l2);
  };
  for (let i = 0; i < n * 14 && P.length < n; i++) {
    const p = [0, 1, 2].map((k) => b[k * 2] + R1() * (b[k * 2 + 1] - b[k * 2]));
    let m = N2(p);
    for (let j = 0; j < 5; j++) {
      const d = g.f(p[0], p[1], p[2]);
      if (abs3(d) < 0.03) break;
      m = N2(p);
      for (let k = 0; k < 3; k++) p[k] -= m[k] * d;
    }
    if (abs3(g.f(p[0], p[1], p[2])) > 0.2 || o.kos && !o.kos(p[0], p[1], p[2]) || P.some((q2) => hypot3(q2[0] - p[0], q2[1] - p[1], q2[2] - p[2]) < ar)) continue;
    P.push(p);
    const dn = ak2[0] * m[0] + ak2[1] * m[1] + ak2[2] * m[2], f = ak2.map((v, k) => v - m[k] * dn), l2 = hypot3(f[0], f[1], f[2]);
    if (l2 < 0.15) continue;
    const u = f.map((v) => v / l2), q = 0.75 + R1() * 0.6, L1 = L * q, sw = (R1() - 0.5) * 0.35;
    T1.push(T([p.map((v, k) => v - m[k] * r * 0.55), p.map((v, k) => v + u[k] * L1 * 0.5 + m[k] * r * (0.5 + (o.kal || 0)) + (k ? 0 : sw * L1 * 0.4)), p.map((v, k) => v + u[k] * L1 + m[k] * r * (0.15 + (o.kal || 0)) + (k ? 0 : sw * L1))], r * q, r * 0.08, () => 1, 2));
  }
  return SU(o.k ?? r * 0.55, g, ...T1);
};
var catlak = (g, d, s2, w, sd, r = () => -9) => ({ f: (x, y, z) => {
  const a = g.f(x, y, z) - d;
  if (a > 1.2) return a;
  return smax(a, max3(damar(s2, w, sd)(x, y, z), r(x, y, z)), 0.1);
}, b: g.b.map((v, i) => v + (i & 1 ? d : -d)) });

// tools/model/canavar.ts
var { abs: abs4, hypot: hypot4, max: max4, min: min4, sin: sin3, cos: cos3, PI: PI3, floor: floor3, atan2: atan23 } = Math;
function husk2(k) {
  const P = { curuk: ["#8fae62", "#63803f", "#6b4a7e", "#ffc23a", "#4c3560"], kum: ["#d9b277", "#a87c45", "#f0dfb8", "#3dffe0", "#c9a866"], ayaz: ["#a9d8f2", "#6ea6cf", "#3c5f9c", "#9ff2ff", "#2a4576"] }[k];
  const s2 = R(P[0], { r: 0.7 }), d = R(P[1], { r: 0.75 }), kum = k === "kum", c = R(P[2], { r: 0.9 }), c2 = R(P[4], { r: 0.9 }), gz2 = R(P[3], { e: 1, r: 0.2 }), kem = R("#f2e8cd", { r: 0.5 }), kar = R("#1d1220", { r: 0.7 }), buz = R("#c9f6ff", { r: 0.12, e: 0.25 });
  const kf = SU(1.6, E2([0, 6.5, -0.3], [4.9, 4.9, 4.9]), E2([0, 2.9, 0.9], [3.9, 3, 3.7]), A2(E2([2.5, 4, 3], [1.7, 1.3, 1.7]))), soket = U(E2([-2.15, 6, 4.9], [1.65, 1.55, 2.4]), E2([2.2, 5.7, 4.8], [1.3, 1.25, 2.4]), E2([0, 4, 5.4], [0.5, 0.7, 1])), agiz = E2([0.2, 1.75, 4.6], [2.7, 1.15, 2.6]), bant = (x, y, z) => 0.82 - uc2(y + x * 0.32 + z * 0.2, 2.3);
  const h = [{ m: s2, g: X(X(SU(0.4, kf, A2(E2([4.9, 5, -0.4], [0.8, 1.6, 1.1]))), soket, 0.4), agiz, 0.3), c: 0.27, e: 0.045, to: ton(0.35) }, { m: kar, g: O(kf, -0.8), c: 0.32, e: 0.06 }, { m: gz2, g: U(E2([-2.15, 5.95, 3.9], 0.95), E2([2.2, 5.65, 3.9], 0.7)), c: 0.16, e: 0.04 }, { m: kem, g: U(...[-2, -1.2, -0.4, 0.5, 1.3, 2.1].flatMap((x, i) => [C([x, 2.9, 4.3 - abs4(x) * 0.22], [x, 1.9 - i % 2 * 0.3, 4.5 - abs4(x) * 0.22], 0.4, 0.16), ...i % 2 ? [C([x + 0.2, 0.7, 3.9 - abs4(x) * 0.2], [x + 0.2, 1.6, 4.2 - abs4(x) * 0.2], 0.38, 0.14)] : []])), c: 0.14, e: 0.04, uz: 0 }, { m: d, g: U(SU(0.3, C([-0.8, 7.3, 5], [-3.9, 8.1, 3.9], 0.62, 0.4)), C([0.8, 7.1, 5], [3.8, 7.2, 3.9], 0.6, 0.4)), c: 0.18, e: 0.05 }];
  if (k === "curuk") h.push({ m: R("#3d2b4a", { r: 0.85 }), g: SU(0.4, ...[0, 1, 2, 3, 4, 5].map((i) => T([[sin3(i * 1.3) * 2.6, 10.4, 1.5 - i * 0.9], [sin3(i * 1.3) * 3.6, 12 - i * 0.2, -0.4 - i], [sin3(i * 1.3) * 4.4, 10.4 - i * 0.5, -2.4 - i * 0.8]], 0.95, 0.15))), c: 0.24, e: 0.07 }, { m: R("#ff6a3d", { r: 0.5 }), g: U(kes9(E2([3.4, 11.2, 0.4], [1.9, 1.5, 1.9]), 11), kes9(E2([4.9, 9.7, -1.6], [1.3, 1, 1.3]), 9.5)), c: 0.17, e: 0.05 }, { m: kem, g: U(C([3.2, 9.4, 0.2], [3.4, 11.2, 0.4], 0.55), C([4.4, 8.4, -1.4], [4.9, 9.7, -1.6], 0.4)), c: 0.16, e: 0.05 });
  if (kum) h.push({ m: c, g: levha(kf, 0.34, (x, y, z) => smax(-bant(x, y, z), min4(6.9 - y, y - 3, 1.7 - x), 0.2)), c: 0.24, e: 0.05, to: ton(0.5, 0.86, 1.08) }, { m: c, g: T([[3.6, 7.6, -3], [5.4, 4, -4.4], [5.6, -1, -4], [5, -4, -4.8]], 0.75, 0.3), c: 0.2, e: 0.06 });
  if (k === "ayaz") h.push({ m: buz, g: U(...[-2, -1, 0, 1, 2].map((i) => Mv(E2([0, 0, 0], [0.85, 3.2 - abs4(i) * 0.5, 0.85]), [i * 1.7, 11.6 - abs4(i) * 0.7, -0.4], [-0.15, 0, -i * 0.3]))), c: 0.18, e: 0.06 }, { m: R("#f2fbff", { r: 0.8 }), g: SU(0.4, ...[-2, -1, 0, 1, 2].map((i) => ki([i * 1.1, 0.8, 3.6 - abs4(i) * 0.3], [i * 0.9, -3.2 + abs4(i) * 0.9, 3.4], 0.95))), c: 0.22, e: 0.06 });
  const gv2 = G3([[-1.6, 4.3, 3.1], [2, 4.2, 2.9], [6, 5, 3.2], [10, 6, 3.6], [12.2, 5, 3.1], [13.6, 2.6, 2.3]], 2.4, 1), oy = E2([3.1, 5.4, 3.4], [2.5, 3.1, 2.4]), yirt = (x, z) => 0.6 + 1.5 * uc2(x * 1.1 + z * 0.7, 2.6) / 1.3;
  const t = [{ m: s2, g: X(gv2, oy, 0.5), c: 0.32, e: 0.055, to: ton(0.35) }, { m: kar, g: O(gv2, -0.9), c: 0.4, e: 0.08 }, { m: gz2, g: E2([2.5, 5.5, 1.3], [1.3, 1.7, 1.2]), c: 0.2, e: 0.05 }, { m: kem, g: U(...[3.5, 5.3, 7.1].map((y) => T([[5.6, y + 0.3, 0.9], [4.5, y, 2.8], [2.6, y - 0.5, 3.5], [1, y - 0.7, 3.2]], 0.45, 0.36))), c: 0.17, e: 0.05 }, { m: d, g: C([0, 12.4, -0.2], [0, 15.4, 0.2], 1.9, 1.7), c: 0.3, e: 0.06 }];
  if (kum) t.push({ m: c, g: levha(gv2, 0.36, (x, y, z) => smax(-0.95 + uc2(y + x * 0.42 * (z > 0 ? 1 : -1), 2.7), -O(oy, 0.4).f(x, y, z), 0.2)), c: 0.28, e: 0.055, to: ton(0.5, 0.86, 1.08) }, { m: R("#f2bd52", { r: 0.28, m: 0.85 }), g: levha(gv2, 0.7, (x, y, z) => max4(10 - y + abs4(x) * 0.28 * (z > 0 ? -1 : 1), y - 12.4)), c: 0.28, e: 0.05 }, { m: gz2, g: E2([0, 9.6, 4.2], [0.9, 0.9, 0.6]), c: 0.14, e: 0.04 });
  else t.push({ m: c, g: levha(gv2, 0.5, (x, y, z) => smax(smax(yirt(x, z) - y, y - 11.4 + abs4(x) * 0.1, 0.3), -O(oy, 0.5).f(x, y, z), 0.3)), c: 0.28, e: 0.055, to: ton(0.4, 0.84, 1.1) }, { m: c2, g: SU(0.3, levha(gv2, 0.8, (x, y) => abs4(y - 0.4) - 0.7), C([-1.6, 0.2, 3.8], [-2.2, -3, 4.2], 0.55, 0.3)), c: 0.25, e: 0.06 });
  if (k === "curuk") t.push({ m: R("#8bd24a", { r: 0.85 }), g: U(...[0, 1, 2, 3].map((i) => E2([-5 + i * 0.9, 11.9 - i % 2 * 0.5, -1 + i * 0.6], [1.2, 0.7, 1.2]))), c: 0.22, e: 0.07 });
  if (k === "ayaz") t.push({ m: buz, g: U(...[[-5.6, 12, 0.4, 0.5, 2.4], [-4.2, 12.8, -1.2, 0.2, 2], [5.4, 12.2, 0, -0.5, 2.6], [4.2, 12.8, -1.6, -0.2, 1.8], [-6.2, 11, -1.8, 0.8, 1.8]].map(([x, y, z, a, l3]) => Mv(E2([0, 0, 0], [0.8, l3, 0.8]), [x, y, z], [0, 0, a]))), c: 0.18, e: 0.06 });
  const u = [{ m: s2, g: C([0, 0.4, 0], [0, -7.4, 0], 1.95, 1.45), c: 0.3, e: 0.06 }, { m: c, g: I(C([0, 0.9, 0], [0, -5, 0], 2.6, 2.3), (x, y, z) => (kum ? -1 : -4.4) + uc2(atan23(x, z) * 2.4, 1.6) * 1.2 - y, 0.2), c: 0.28, e: 0.06, to: ton(0.5, 0.84, 1.1) }];
  if (kum) u.push({ m: c, g: levha(C([0, 0.4, 0], [0, -7.4, 0], 1.95, 1.45), 0.3, (x, y) => uc2(y + x * 0.3, 2.2) - 0.72), c: 0.22, e: 0.06 });
  const f = [{ m: s2, g: SU(0.8, C([0, 0.2, 0], [0, -6.8, 0], 1.55, 1.15), E2([0, -8.7, 0.2], [1.25, 1.7, 1.6])), c: 0.27, e: 0.06, to: ton(0.5) }, { m: R(k === "ayaz" ? "#d9f8ff" : "#3a2a30", { r: 0.35 }), g: U(...[-1.15, -0.35, 0.45, 1.2].map((z, i) => ki([0.3, -9.6, z], [0.9, -12.6 + abs4(i - 1.5) * 0.5, z * 1.25 + 0.5], 0.5, -0.2))), c: 0.15, e: 0.04 }];
  if (kum) f.push({ m: c, g: levha(C([0, 0.2, 0], [0, -6.8, 0], 1.55, 1.15), 0.3, (x, y) => uc2(y + x * 0.3, 2.1) - 0.72), c: 0.2, e: 0.06 });
  if (k === "ayaz") f.push({ m: buz, g: U(Mv(E2([0, 0, 0], [0.6, 1.8, 0.6]), [1.5, -3.4, 0], [0, 0, -0.6]), Mv(E2([0, 0, 0], [0.5, 1.3, 0.5]), [1.3, -5, 0.9], [0.3, 0, -0.6])), c: 0.16, e: 0.06 });
  const l2 = [{ m: kum ? d : c2, g: C([0, 0.2, 0], [0, -7.8, 0], 2.7, 2.1), c: 0.32, e: 0.07 }], n = [{ m: kum ? d : c2, g: I(C([0, 0.2, 0], [0, -6.4, 0], 2.25, 2.1), (x, y, z) => -4.8 + uc2(atan23(x, z) * 2.4, 1.6) * 1.3 - y, 0.2), c: 0.28, e: 0.06 }, { m: s2, g: kes9(SU(0.8, C([0, -1, 0], [0, -7, 0], 1.5, 1.35), E2([0, -8.1, 1.2], [1.8, 1.2, 2.9])), -8.95), c: 0.28, e: 0.06, to: ton(0.5) }];
  if (kum) {
    l2.push({ m: c, g: levha(C([0, 0.2, 0], [0, -7.8, 0], 2.7, 2.1), 0.3, (x, y) => uc2(y - x * 0.3, 3) - 0.6), c: 0.24, e: 0.07 });
  }
  return { b: HB2(17, 10.6, 7, 7.4, 9.5, 13, 8, 2.8), p: iki(t, h, u, f, l2, n), s: 0.045 };
}
function kemik2() {
  const b = R("#f2e8cf", { r: 0.55 }), b2 = R("#c9b890", { r: 0.65 }), k = R("#1a1024", { r: 0.7 }), cl2 = R("#a83a6a", { r: 0.9 }), cl22 = R("#6f2350", { r: 0.9 }), e = R("#c98bff", { e: 1, r: 0.2 }), al = R("#f2bd52", { r: 0.3, m: 0.8 });
  const kf = SU(1.2, E2([0, 6.3, -0.3], [4.7, 4.7, 4.8]), E2([0, 2.7, 1.3], [2.9, 2.2, 3.1]), A2(E2([2.7, 4.2, 2.6], [1.5, 1, 1.6]))), so = U(A2(E2([2.05, 5.6, 4.7], [1.5, 1.6, 2.3])), E2([0, 3.9, 5], [0.55, 0.8, 1.2])), kk = SU(1.2, E2([0, 6.2, -1], [6.4, 6.5, 6.3]), T([[0, 11, -3], [0, 11.6, -6], [0, 9.6, -8.4]], 2, 0.4)), ic = SU(1, E2([0, 5.4, 3.6], [4.6, 5.4, 6]), O(kf, 0.3));
  const h = [{ m: b, g: X(X(kf, so, 0.35), (x, y, z) => max4(abs4(y - 1.9) - 0.14, 3 - z, abs4(x) - 2.4), 0.15), c: 0.26, e: 0.045 }, { m: k, g: O(kf, -0.7), c: 0.34, e: 0.07 }, { m: e, g: A2(E2([2, 5.6, 3.9], 0.75)), c: 0.14, e: 0.035 }, { m: k, g: des(kf, 0.05, [-2.4, 2.4, 0.8, 3], (x, y) => max4(uc2(x, 0.9) * -1 + 0.36, abs4(y - 1.9) - 0.75) * 1), c: 0.1, e: 0.03, uz: 0 }, { m: cl2, g: I(X(kk, ic, 0.5), (x, y) => -1 - y + uc2(x * 1.2, 2) * 0.8, 0.4), c: 0.32, e: 0.06, to: ton(0.4, 0.84, 1.1) }, { m: al, g: I(I(O(kk, 0.16), (x, y, z) => abs4(E2([0, 5.4, 3.6], [4.6, 5.4, 6]).f(x, y, z)) - 0.3, 0.12), (x, y) => -0.2 - y, 0.2), c: 0.2, e: 0.05 }];
  const t = [{ m: b2, g: U(...[0, 1, 2, 3, 4, 5, 6].map((i) => E2([0, 1 + i * 2, -1.4 + sin3(i) * 0.2], [1.15, 0.95, 1.25]))), c: 0.24, e: 0.06 }, { m: b, g: U(...[0, 1, 2, 3].map((i) => A2(T([[0, 5.4 + i * 1.85, -1.8], [3 + i * 0.25, 5.6 + i * 1.85, -2.2], [4.2 + i * 0.35, 5 + i * 1.8, 0.2], [2.8 + i * 0.2, 4.3 + i * 1.8, 2.8], [0.7, 4.2 + i * 1.8, 3.2]], 0.5, 0.42))), C([0, 4.4, 3.2], [0, 10.4, 3.2], 0.62), A2(C([0.6, 12.2, 1.2], [6.6, 12, 0], 0.75, 0.7))), c: 0.19, e: 0.05 }, { m: b, g: X(SU(0.8, E2([0, 0.3, 0], [3.7, 2.1, 2.5]), E2([0, -0.8, 0], [1.6, 1.4, 1.5])), A2(E2([1.5, 0.6, 2], [0.9, 0.8, 1.5])), 0.3), c: 0.25, e: 0.05 }, { m: e, g: E2([0, 7.6, 0.6], [1.3, 1.6, 1.2]), c: 0.18, e: 0.04 }, { m: cl2, g: SU(0.5, levha(E2([0, 11, -0.4], [7.4, 3.4, 4.7]), 0, (x, y, z) => smax(9.6 + uc2(atan23(x, z) * 3.4, 2) * 1.6 - y, y - 13.6, 0.3)), Hk([0, 13, -0.2], 3, 1, 1, 1.15, 0.9)), c: 0.3, e: 0.06, to: ton(0.4, 0.84, 1.1) }, { m: cl22, g: I(I(O(E2([0, 6, -1.4], [5, 9, 4]), 0), (x, y, z) => abs4(E2([0, 6, -1.4], [5, 9, 4]).f(x, y, z)) - 0.3, 0.1), (x, y, z) => max4(z + 2.6, -1 + uc2(x * 1.2, 2.2) * 1.4 - y), 0.2), c: 0.28, e: 0.07, ic: true }, { m: deriY, g: C([-3.6, 3.6, 3.7], [3.4, 11, 4], 0.45), c: 0.2, e: 0.06 }];
  const kol = (L, r) => SU(0.5, C([0, 0, 0], [0, -L, 0], r * 0.72), E2([0, 0, 0], [r * 1.35, r * 1.2, r * 1.3]), E2([0, -L + 0.3, 0], [r * 1.25, r, r * 1.2]));
  const u = [{ m: b, g: kol(7, 1), c: 0.22, e: 0.05 }, { m: cl2, g: I(E2([0.2, 0.8, 0], [2.7, 2.8, 2.8]), (x, y, z) => -0.8 + uc2(atan23(x, z) * 2.4, 1.6) - y, 0.2), c: 0.26, e: 0.06 }], f = [{ m: b, g: U(SU(0.4, C([-0.5, 0, 0], [-0.4, -7.4, 0], 0.5), E2([0, -0.2, 0], [1.15, 1, 1.1])), C([0.6, -0.4, 0], [0.5, -7.2, 0], 0.42), SU(0.4, E2([0, -8.4, 0], [0.9, 1.1, 1.3]), ...[-1, -0.3, 0.4, 1.05].map((z) => T([[0, -8.9, z], [0.5, -10.2, z * 1.1], [0, -11.2, z * 1.1]], 0.36, 0.26, () => 1, 3)))), c: 0.16, e: 0.045 }, { m: deriY, g: Hk([0, -5.6, 0], 0.95, 0.5, 1), c: 0.17, e: 0.05 }], l2 = [{ m: b, g: kol(7.6, 1.2), c: 0.23, e: 0.05 }], n = [{ m: b, g: kes9(SU(0.5, kol(7.4, 1.05), E2([0, -8.3, 1.3], [1.4, 0.9, 2.7])), -8.95), c: 0.22, e: 0.05 }, { m: deriY, g: Hk([0, -6.2, 0], 1, 0.55, 1), c: 0.18, e: 0.05 }];
  return { b: HB2(17, 11.6, 6.8, 7.4, 9.5, 14, 8, 2.4), p: iki(t, h, u, f, l2, n), s: 0.045 };
}
var deriY = R("#6b4630", { r: 0.75 });
function orumcek(k) {
  const [c0, c1, c2] = [["#5b3a86", "#3a2459", "#ff4f86"], ["#e0b25a", "#a26f2e", "#2ff0d8"], ["#d6f0fb", "#7db4dc", "#4fd0ff"]][k], a = R(c0, { r: 0.55 }), d = R(c1, { r: 0.6 }), e = R(c2, { e: 0.95, r: 0.25 }), kar = R("#140d1c", { r: 0.12 }), kn = SU(1.4, E2([0, 3, -10], [8.4, 7.6, 9.2]), E2([0, 2, -17], [3.4, 3.2, 3.6])), gg = E2([0, 0.2, 3], [5.6, 4.2, 6]);
  const b = [{ m: a, g: kn, c: 0.45, e: 0.08, to: ton(0.25, 0.8, 1.15) }, { m: d, g: SU(1, gg, E2([0, 0.8, -3], [2.4, 2.2, 3])), c: 0.38, e: 0.07 }, { m: e, g: levha(kn, 0.12, (x, y, z) => smax(min4(hypot4(x, (z + 10) * 0.8) - 2, abs4(abs4(x) - 3.4 - 1.5 * sin3(z * 0.5)) - 0.62, max4(abs4(x) - 0.5, abs4(z + 10) - 6)), max4(4 - y, z + 2.6), 0.2)), c: 0.24, e: 0.06 }, { m: d, g: U(...Array.from({ length: 22 }, (_, i) => {
    const q = i * 2.4, r = 3 + rnd(i) * 5;
    return ki([sin3(q) * r, 7 - r * 0.35, -10 + cos3(q) * r], [sin3(q) * (r + 2.2), 11 - r * 0.4, -11.4 + cos3(q) * (r + 2)], 0.5, 0.3);
  })), c: 0.22, e: 0.08, uz: 0 }];
  if (k === 2) b.push({ m: R("#e9fbff", { r: 0.1, e: 0.2 }), g: U(...[0, 1, 2, 3, 4].map((i) => Mv(E2([0, 0, 0], [0.95, 3.4 - abs4(i - 2) * 0.5, 0.95]), [(i - 2) * 2.4, 10.4 - abs4(i - 2) * 0.6, -9 - i % 2 * 2], [-0.35, 0, -(i - 2) * 0.3]))), c: 0.22, e: 0.07 });
  const kf = SU(1, E2([0, 0.4, 3], [4.7, 4, 4.8]), A2(E2([1.9, -1.8, 5.6], [1.5, 1.6, 1.7])));
  const h = [{ m: a, g: kf, c: 0.3, e: 0.06, to: ton(0.4, 0.85, 1.12) }, { m: kar, g: A2(U(E2([1.45, 1.2, 7], [1.35, 1.35, 0.9]), E2([3.4, 2.1, 5.7], [0.95, 0.95, 0.9]), E2([1.3, 3.4, 5.9], [0.75, 0.75, 0.7]), E2([3.7, 0.1, 5.7], 0.6))), c: 0.17, e: 0.04 }, { m: e, g: A2(U(E2([1.5, 1.1, 7.45], [0.75, 0.85, 0.6]), E2([3.55, 2.1, 6.2], [0.5, 0.55, 0.5]), E2([1.35, 3.45, 6.25], 0.4))), c: 0.13, e: 0.035 }, { m: R("#fff2d6", { r: 0.3 }), g: A2(T([[1.9, -2.8, 6.4], [2.7, -4.8, 7.8], [1.5, -7, 7.6]], 1, 0.12)), c: 0.19, e: 0.05 }, { m: d, g: A2(T([[3.4, -1.4, 5], [5.4, -1, 8], [4.6, -3.4, 10]], 0.8, 0.4)), c: 0.22, e: 0.06 }];
  const u = [{ m: a, g: SU(0.6, T([[0, 0, 0], [4.6, 0.5, 0], [9, 0, 0]], 1.5, 1.15), E2([0, 0, 0], 1.8), E2([9, 0, 0], 1.6)), c: 0.27, e: 0.06 }, { m: e, g: Hk([7, 0.1, 0], 1.15, 0.42, 0), c: 0.18, e: 0.05 }, { m: d, g: U(...[2, 4, 6].map((x) => ki([x, 1, 0], [x + 0.8, 3, 0], 0.4, 0))), c: 0.17, e: 0.06, uz: 0 }], f = [{ m: d, g: T([[0, 0, 0], [6, 0.9, 0], [12, 0.5, 0], [17.4, -0.4, 0]], 1.35, 0.3), c: 0.25, e: 0.06 }, { m: a, g: U(Hk([4.4, 0.8, 0], 0.85, 0.55, 0), Hk([9, 0.8, 0], 0.65, 0.45, 0)), c: 0.2, e: 0.06, uz: 0 }];
  const B0 = [["hips", null, [0, 9, 0]], ["head", "hips", [0, 0, 7]]], P = [["hips", b], ["head", h]];
  for (let i = 0; i < 4; i++) for (const s2 of [-1, 1]) {
    const n = `l${i}${s2 > 0 ? "L" : "R"}`;
    B0.push([n, "hips", [s2 * 4.6, 0, 6 - i * 3]], [n + "2", n, [9, 0, 0]]);
    P.push([n, u], [n + "2", f]);
  }
  return { b: B0, p: P, s: 0.05 };
}
function fitil2() {
  const kb2 = (r, q) => ({ f: (x, y, z) => {
    const a = atan23(z, x), R0 = r + q * cos3(a * 8) - 0.5, h = hypot4(x, z);
    return (Math.pow(Math.pow(h / R0, 2.2) + Math.pow(abs4(y - 7 + 1.3 * Math.exp(-h * h * 0.12) * (y > 7 ? 1 : 0)) / (r * 0.86), 2.4), 1 / 2.3) - 1) * r * 0.8;
  }, b: [-r - q, r + q, 7 - r, 7 + r, -r - q, r + q] }), g = kb2(9.8, 0.75), yz = (x, y) => {
    const X1 = abs4(x);
    return min4(max4(abs4(y - 10 - (X1 - 3) * 0.42) - 1.5 + (X1 - 3) * 0.1, abs4(X1 - 3.4) - 1.9), smax(abs4(y - 4.9 - x * x * 0.05) - 1.35 + uc2(x, 2.2) * 0.9, X1 - 5.8, 0.3));
  };
  const b = [{ m: R("#ff9a2e", { r: 0.45 }), g: X(g, (x, y, z) => max4(yz(x, y), 2 - z), 0.3), c: 0.36, e: 0.06, to: (x, y, z) => 0.74 + 0.34 * max4(0, cos3(atan23(z, x) * 8)) + (y > 13 ? -0.1 : 0) }, { m: R("#ffd23a", { e: 1, r: 0.3 }), g: O(g, -1), c: 0.45, e: 0.09 }, { m: R("#5d8f3a", { r: 0.7 }), g: SU(0.5, G3([[13.4, 3.4, 3.4], [15, 2, 2], [17, 1.3, 1.3]], 2, 0.5), ...[0, 1, 2, 3, 4].map((i) => T([[0, 14.6, 0], [sin3(i * 1.26) * 3.4, 15, cos3(i * 1.26) * 3.4], [sin3(i * 1.26) * 6, 13.6, cos3(i * 1.26) * 6]], 1.1, 0.3))), c: 0.27, e: 0.06 }, { m: R("#3a2430", { r: 0.8 }), g: T([[0, 16, 0], [1.4, 19, 0], [-0.6, 22, 0.8], [1, 25, 0]], 0.85, 0.65), c: 0.22, e: 0.05 }, { m: R("#ff7a1c", { e: 1, r: 0.3 }), g: SU(0.6, E2([1, 25.4, 0], 1.5), ki([1, 25.6, 0], [1.6, 29, 0.3], 1, 0), ki([0.6, 25.6, 0.2], [-0.6, 27.8, 0.4], 0.7, 0)), c: 0.2, e: 0.05 }, { m: R("#6b4630", { r: 0.8 }), g: U(...[17.4, 18.6].map((y) => Hk([0.6, y, 0], 0.9, 0.3, 1))), c: 0.16, e: 0.05, uz: 0 }];
  const l2 = [{ m: R("#8a4a2c", { r: 0.7 }), g: C([0, 1.4, 0], [0, -3.6, 0], 1.7, 1.5), c: 0.28, e: 0.06 }, { m: R("#5a2f45", { r: 0.6 }), g: kes9(SU(1, C([0, -3.4, 0], [0, -5, 0], 2.2, 2.2), E2([0, -4.8, 1.4], [2.4, 1.6, 3.2])), -5.95), c: 0.28, e: 0.06 }, { m: R("#ffd36a", { r: 0.4 }), g: Hk([0, -3, 0], 2.05, 0.5), c: 0.2, e: 0.05 }];
  return { b: [["hips", null, [0, 6, 0]], ["legR", "hips", [-4, 0, 0]], ["legL", "hips", [4, 0, 0]]], p: [["hips", b], ["legR", l2], ["legL", l2]], s: 0.05 };
}
function kandil2() {
  const c = R("#4a3aa0", { r: 0.85 }), c2 = R("#7d63e0", { r: 0.8 }), e = R("#6affd8", { e: 1, r: 0.2 }), al = R("#f2bd52", { r: 0.28, m: 0.85 }), kar = R("#100a20", { r: 0.9 });
  const et = G3([[-17, 2.2, 2, 0, -1.6], [-12, 4.6, 4.2, 0, -0.8], [-5, 5.6, 4.8], [1, 5.2, 4.4], [4.6, 6.6, 4.4], [7, 4, 3.6]], 2.1, 1), dal = (x, y, z) => -10 - 5 * rnd(floor3(atan23(x, z) * 1.6 + 9)) * 0 + 3.4 * uc2(atan23(x, z) * 3.2 + 1, 2) - y - 4, kk = SU(1.6, E2([0, 9.4, -0.4], [6.6, 7, 6.6]), T([[0, 14.6, -2], [0, 17, -5], [0, 15.6, -8.4]], 2.6, 0.4)), ic = E2([0, 8.6, 5], [4.7, 5.2, 6]);
  const b = [{ m: c, g: I(et, dal, 0.5), c: 0.4, e: 0.07, to: (x, y) => 0.72 + 0.4 * max4(0, min4(1, (y + 16) / 22)) }, { m: c, g: X(kk, ic, 0.5), c: 0.38, e: 0.07 }, { m: kar, g: I(E2([0, 8.8, 0.4], [5.4, 5.8, 5]), (x, y, z) => -z, 0.3), c: 0.4, e: 0.08 }, { m: c2, g: I(O(kk, 0.2), (x, y, z) => abs4(ic.f(x, y, z)) - 0.5, 0.15), c: 0.24, e: 0.05 }, { m: e, g: A2(Mv(E2([0, 0, 0], [1.15, 1.5, 0.7]), [2, 8.8, 5.2], [0, 0.2, -0.25])), c: 0.17, e: 0.04 }, { m: c2, g: SU(0.5, levha(et, 0.5, (x, y, z) => smax(3.2 + abs4(x) * 0.1 + uc2(atan23(x, z) * 3.2, 2) * 1.2 - y, y - 7, 0.3)), Hk([0, 5, 0], 4.2, 1, 1, 1.2, 0.9)), c: 0.32, e: 0.07 }, { m: al, g: U(E2([0, 4.4, 5], [1.1, 1.3, 0.6]), ...[-2, -1, 1, 2].map((i) => E2([i * 1.5, 4.8 - abs4(i) * -0.2, 4.8 - abs4(i) * 0.35], 0.5))), c: 0.16, e: 0.05 }, { m: e, g: E2([0, 4.4, 5.4], [0.6, 0.8, 0.5]), c: 0.12, e: 0.035 }];
  const a = [{ m: c, g: X(G3([[-12, 3, 3.2, 0, 1], [-6, 2.4, 2.4, 0, 0.5], [0, 2, 2], [1.4, 1.4, 1.4]], 2.1, 0.4), G3([[-13, 2.4, 2.6, 0, 1], [-9, 1.6, 1.8, 0, 0.7], [-7, 0.6, 0.6, 0, 0.5]], 2.1, 0.2), 0.2), c: 0.3, e: 0.06, ic: true }, { m: c2, g: I(Hk([0, -11.8, 1], 2.85, 0.42, 1, 1, 1.06), (x, y, z) => -9, 0), c: 0.2, e: 0.05 }, { m: R("#a9ffe6", { e: 0.45, r: 0.3 }), g: SU(0.4, E2([0, -12, 1], [0.9, 1.3, 1]), ...[-0.7, 0, 0.7].map((x) => ki([x, -12.6, 1.2], [x * 1.3, -15, 1.9], 0.42, 0))), c: 0.16, e: 0.05 }];
  const la = [{ m: al, g: U(Hk([0, -0.6, 0], 0.9, 0.28, 2), G3([[-5, 3.5, 3.5], [-4, 2.9, 2.9], [-2, 0.8, 0.8], [-1.4, 0.5, 0.5]], 3, 0.2), D([0, -11, 0], 3.2, 0.75, 0.3, 1), D([0, -12.2, 0], 1.6, 0.6, 0.3, 1), ...[0, 1, 2, 3].map((i) => T([[cos3(i * PI3 / 2 + 0.78) * 3.1, -4.8, sin3(i * PI3 / 2 + 0.78) * 3.1], [cos3(i * PI3 / 2 + 0.78) * 3.6, -8, sin3(i * PI3 / 2 + 0.78) * 3.6], [cos3(i * PI3 / 2 + 0.78) * 3, -11, sin3(i * PI3 / 2 + 0.78) * 3]], 0.42, 0.42))), c: 0.2, e: 0.05 }, { m: e, g: SU(0.5, G3([[-10.4, 1.8, 1.8], [-8.4, 2.3, 2.3], [-5.2, 1.2, 1.2]], 2, 0.8), ki([0, -6, 0], [0, -4.4, 0], 0.8, 0)), c: 0.25, e: 0.05 }];
  return { b: [["hips", null, [0, 24, 0]], ["armR", "hips", [-7, 3, 1]], ["armL", "hips", [7, 3, 1]], ["lamp", "armR", [0, -14, 2]]], p: [["hips", b], ["armR", a], ["armL", a], ["lamp", la]], s: 0.05 };
}
function ifrit2() {
  const a = R("#c62a3a", { r: 0.5 }), k = R("#4a1526", { r: 0.6 }), e = R("#ffb03a", { e: 1, r: 0.3 }), hn = R("#3a2036", { r: 0.35 }), al = R("#ff6a1c", { e: 1, r: 0.4 }), dis = R("#fff0c8", { r: 0.4 }), t0 = G3([[-1.4, 3.2, 2.6], [2, 3.2, 2.7], [6, 4.8, 3.3], [8.8, 5.2, 3.4], [10.4, 2.6, 2.4]], 2.3, 0.8), dm = damar(0.32, 0.045, 3);
  const t = [{ m: a, g: SU(0.5, t0, A2(E2([2.2, 6.6, 2.2], [2.3, 1.7, 1.5]))), c: 0.28, e: 0.055, to: ton(0.35, 0.8, 1.12) }, { m: e, g: levha(t0, 0.3, (x, y, z) => smax(dm(x, y, z), 5.6 - abs4(y - 1.6) * -1 - 6.4 * (y < 5 ? 1 : 0), 0.1)), c: 0.2, e: 0.05 }, { m: k, g: SU(0.4, levha(t0, 0.55, (x, y) => y + 0.2), ...[0, 1, 2, 3, 4, 5, 6].map((i) => ki([sin3(i * 0.9) * 3.2, -0.4, cos3(i * 0.9) * 2.6], [sin3(i * 0.9) * 4, -4.4 + i % 2, cos3(i * 0.9) * 3.4], 1.1, 0))), c: 0.27, e: 0.07 }, { m: R("#f2bd52", { r: 0.28, m: 0.85 }), g: U(levha(t0, 0.75, (x, y) => abs4(y - 0.4) - 0.5), E2([0, 0.5, 3.4], [1.1, 1.1, 0.6])), c: 0.19, e: 0.05 }, { m: al, g: SU(0.4, ...[0, 1, 2, 3, 4].map((i) => ki([0, 2 + i * 2, -2.6], [0, 4 + i * 2.2, -5.4 + abs4(i - 2) * 0.5], 1, 0.2))), c: 0.22, e: 0.06 }];
  const kf = SU(1.2, E2([0, 4.8, 0], [5.5, 4.7, 4.8]), E2([0, 2, 1.4], [3.8, 2.3, 3.5]));
  const gz2 = (x, y) => {
    const X1 = abs4(x);
    return max4(abs4(y - 5 - (X1 - 2.4) * 0.5) - 1.05 + (X1 - 2.4) * 0.12, abs4(X1 - 2.5) - 1.6);
  }, ag2 = (x, y) => smax(abs4(y - 1.9 - x * x * 0.06) - 0.95, abs4(x) - 3.6, 0.3);
  const h = [{ m: a, g: X(SU(0.5, kf, A2(T([[4.6, 4.4, -0.4], [8, 5.6, -1.4], [11, 7.4, -2.4]], 1.5, 0.15))), (x, y, z) => max4(min4(gz2(x, y), ag2(x, y)), 1.4 - z), 0.2), c: 0.26, e: 0.05, to: ton(0.4, 0.84, 1.12) }, { m: e, g: O(kf, -0.65), c: 0.32, e: 0.06 }, { m: dis, g: U(...[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x, i) => C([x, 2.9 + x * x * 0.06, 4.5 - abs4(x) * 0.3], [x, 1.7 + x * x * 0.06, 4.7 - abs4(x) * 0.3], 0.45, 0.12))), c: 0.14, e: 0.04, uz: 0 }, { m: hn, g: A2(T([[3.4, 7.8, 0.4], [6.6, 9.4, 0.6], [7.9, 13, 2], [6.8, 16, 3.8]], 1.7, 0.16)), c: 0.27, e: 0.06 }, { m: R("#f2bd52", { r: 0.28, m: 0.85 }), g: A2(U(Hk([0, 0, 0], 0.01, 0.01), Mv(Hk([0, 0, 0], 1.5, 0.32), [5.2, 8.6, 0.5], [0, 0, -1]))), c: 0.16, e: 0.05 }, { m: al, g: SU(0.8, ...[0, 1, 2, 3, 4, 5, 6].map((i) => ki([sin3(i * 2) * 2, 8.4, -1 + cos3(i * 2) * 2], [sin3(i * 2) * 3, 13 + i % 3 * 1.8, -2.6 + cos3(i * 2) * 2], 1.6, 0.4))), c: 0.26, e: 0.06 }, { m: R("#ffe27a", { e: 1, r: 0.3 }), g: SU(0.5, ki([0, 9, 0.4], [0.4, 13.4, -0.6], 1.2, 0), ki([1.4, 9, -1], [2, 12, -2], 0.9, 0)), c: 0.22, e: 0.06 }];
  const u = [{ m: a, g: SU(0.6, C([0, 0.2, 0], [0, -5, 0], 1.8, 1.3), E2([0.2, 0.4, 0], [2.4, 2.2, 2.4])), c: 0.27, e: 0.06 }, { m: k, g: ki([1, 2, 0], [3.4, 4.4, 0], 0.9, 0), c: 0.2, e: 0.06 }], fr = SU(0.8, C([0, 0, 0], [0, -4.6, 0], 1.35, 1.7), E2([0, -6, 0.2], [2, 1.9, 2])), f = [{ m: k, g: fr, c: 0.27, e: 0.06 }, { m: e, g: levha(fr, 0.14, damar(0.45, 0.06, 8)), c: 0.19, e: 0.05 }, { m: R("#ffd98a", { e: 0.4, r: 0.3 }), g: U(...[-1.3, 0, 1.3].map((x) => ki([x, -7.2, 0.8], [x * 1.4, -10, 1.8], 0.55, 0)), ki([0.8, -5.6, 1.6], [0.4, -7.6, 3], 0.5, 0)), c: 0.16, e: 0.05 }, { m: R("#f2bd52", { r: 0.28, m: 0.85 }), g: Hk([0, -2.6, 0], 1.65, 0.5), c: 0.2, e: 0.05 }];
  const l2 = [{ m: a, g: C([0, 0.4, 0], [0, -4.6, 0.6], 2.1, 1.5), c: 0.28, e: 0.06 }], n = [{ m: k, g: kes9(SU(0.7, C([0, 0, 0.4], [0, -4, -0.8], 1.5, 1.05), E2([0, -4.7, 0.7], [1.7, 1.3, 2.5])), -5.4), c: 0.26, e: 0.06 }, { m: dis, g: A2(ki([0.8, -4.7, 2.6], [1, -5.2, 4], 0.5, 0.1)), c: 0.17, e: 0.05, uz: 0 }];
  return { b: HB2(10, 8.4, 6.4, 5, 6.5, 10, 4.6, 2.4), p: iki(t, h, u, f, l2, n), s: 0.05 };
}
function bekci() {
  const a = R("#8f9ab0", { r: 0.85 }), a2 = R("#69738c", { r: 0.85 }), m = R("#6fae3c", { r: 0.95 }), g = R("#ffc04a", { e: 1, r: 0.3 }), T1 = ton(0.12, 0.78, 1.12, 3), rn = (k, d, r) => ({ m: g, g: levha(k, d, (x, y, z) => max4(r(x, y), 1 - z), 0.1), c: 0.3, e: 0.07 }), yos = (k, y0, s2 = 1) => ({ m, g: levha(k, 0.55, (x, y, z) => y0 + 2.2 * (vn3(x * 0.3, 0, z * 0.3, 4) - 0.5) * 2 * s2 - y, 0.5), c: 0.45, e: 0.1, to: ton(0.5, 0.75, 1.2, 9) });
  const ka = kaya([0, 17, 0], [17.6, 9.4, 11.4], 2, 1.6, 18), kb2 = kaya([0, 5, 0], [10.4, 7, 8], 5, 1.3), t = [{ m: a, g: ka, c: 0.6, e: 0.11, to: T1 }, { m: a2, g: kb2, c: 0.55, e: 0.11, to: T1 }, yos(ka, 22.6), rn(ka, 0.35, (x, y) => min4(abs4(hypot4(x, y - 16.4) - 4) - 0.5, max4(abs4(abs4(x) - (y - 16) * 0.55) - 0.5, abs4(y - 16.8) - 2.6), max4(abs4(abs4(x) - 8.4) - 2.6, abs4(y - 16.4 - (abs4(x) - 8.4) * 0.5) - 0.45))), { m: g, g: U(E2([0, 16.4, 10], [1.5, 1.8, 1.4])), c: 0.3, e: 0.06 }, { m, g: U(...[0, 1, 2].map((i) => T([[-6 + i * 5, 10, 8.6], [-6.4 + i * 5.4, 6.4 - i, 8.8], [-5.4 + i * 5, 3.6 - i * 1.6, 8]], 0.7, 0.3))), c: 0.28, e: 0.09, uz: 0 }];
  const kh = kaya([0, 6, 1], [7, 6.8, 6.8], 7, 1.2), yr = (x, y) => max4(abs4(y - 6.2) - 1.7, abs4(x) - 5), h = [{ m: a, g: X(kh, (x, y, z) => max4(yr(x, y), 3 - z), 0.3), c: 0.42, e: 0.08, to: T1 }, { m: R("#1c1a2a", { r: 0.9 }), g: O(kh, -1.3), c: 0.55, e: 0.12 }, { m: g, g: A2(E2([2.6, 6.2, 5.9], [1.2, 1.2, 1])), c: 0.22, e: 0.05 }, yos(kh, 9.6, 0.8), { m: a2, g: U(kaya([0, 9, 6], [5.6, 1.5, 2.2], 11, 0.5), kaya([0, 1.8, 5.2], [4.6, 2, 2.6], 13, 0.6)), c: 0.33, e: 0.08 }, { m: R("#ff7ab0", { r: 0.7 }), g: U(...[0, 1, 2, 3, 4].map((i) => E2([-3 + sin3(i * 1.26) * 0.9, 13.4, -1 + cos3(i * 1.26) * 0.9], [0.7, 0.4, 0.7]))), c: 0.2, e: 0.06, uz: 0 }];
  const ku = kaya([0, 0, 0], [7.4, 7.2, 7], 17, 1.3), u = [{ m: a, g: ku, c: 0.5, e: 0.1, to: T1 }, { m: a2, g: kaya([0, -10.4, 0], [4.7, 6, 4.6], 19, 1), c: 0.45, e: 0.1, to: T1 }, yos(ku, 3.8, 0.8)], kw = kaya([0, -15.4, 0], [8.6, 8, 8], 23, 1.4), f = [{ m: a2, g: kaya([0, -4, 0], [5.6, 6.6, 5.4], 29, 1), c: 0.45, e: 0.1, to: T1 }, { m: a, g: SU(0.5, kw, ...[-4.5, -1.5, 1.5, 4.5].map((x) => kaya([x, -20.6, 3.6], [1.9, 2.8, 3], x + 40, 0.6, 10))), c: 0.5, e: 0.1, to: T1 }, { m: g, g: levha(kw, 0.3, (x, y, z) => max4(min4(abs4(y + 13.5) - 0.5, max4(abs4(uc2(x + z, 4) - 1) - 0.35, abs4(y + 13.5) - 1.8)), -9), 0.1), c: 0.3, e: 0.08 }], l2 = [{ m: a2, g: kaya([0, -4, 0], [6, 7, 6], 31, 1), c: 0.48, e: 0.1, to: T1 }], n = [{ m: a, g: kes9(kaya([0, -5.4, 0.8], [7.2, 5.8, 8], 37, 1.1), -10), c: 0.5, e: 0.1, to: T1 }, { m, g: levha(kaya([0, -5.4, 0.8], [7.2, 5.8, 8], 37, 1.1), 0.35, (x, y, z) => -8 + 2.4 * vn3(x * 0.4, 1, z * 0.4, 6) - y > 0 ? 1 : y + 8 - 1.8 * vn3(x * 0.4, 1, z * 0.4, 6)), c: 0.5, e: 0.12, uz: 0 }];
  return { b: HB2(20, 20, 20, 15, 18, 25, 10, 7), p: iki(t, h, u, f, l2, n), s: 0.06 };
}
var kgz = R("#22161f", { r: 0.1 });
var ak = R("#ffffff", { e: 0.5, r: 0.2 });
var goz2 = (x, y, z, r = 1) => [{ m: kgz, g: A2(E2([x, y, z], [r * 0.75, r * 1.15, r * 0.9])), c: 0.15, e: 0.035 }, { m: ak, g: A2(E2([x + r * 0.32, y + r * 0.42, z + r * 0.55], r * 0.36)), c: 0.1, e: 0.03, uz: 0 }];
var hayvan = (o) => ({ b: [["hips", null, [0, o.leg + o.h * 0.7, 0]], ["head", "hips", [0, o.hy, o.hz]], ["legFR", "hips", [-o.w * 0.6, -o.h * 0.7, o.l * 0.62]], ["legFL", "hips", [o.w * 0.6, -o.h * 0.7, o.l * 0.62]], ["legBR", "hips", [-o.w * 0.6, -o.h * 0.7, -o.l * 0.62]], ["legBL", "hips", [o.w * 0.6, -o.h * 0.7, -o.l * 0.62]], ["tail", "hips", [0, o.h * 0.4, -o.l]]], p: [["hips", o.g], ["head", o.k], ["legFR", o.b], ["legFL", o.b], ["legBR", o.b], ["legBL", o.b], ["tail", o.q]], s: o.s });
var bacak = (m, t, L, r, r2 = r * 0.7) => [{ m, g: SU(0.8, C([0, 1.4, 0], [0, -L * 0.5, 0], r * 1.35, r * 0.9), C([0, -L * 0.5, 0], [0, -L + 1.4, 0], r2 * 1.1, r2)), c: 0.24, e: 0.06 }, { m: t, g: X(G3([[-L, r2 * 1.55, r2 * 1.7], [-L + 1.2, r2 * 1.35, r2 * 1.4], [-L + 2.2, r2, r2]], 2.4, 0.3), (x, y, z) => max4(abs4(x) - 0.14, 0 - z), 0.1), c: 0.2, e: 0.05 }];
function yunak() {
  const y = R("#fff4e0", { r: 0.95 }), yz = R("#7a5048", { r: 0.7 }), bn = R("#e0b068", { r: 0.5 }), pf = [];
  for (let i = 0; i < 46; i++) {
    const u = 1 - 2 * (i + 0.5) / 46, a = i * 2.39996, q = Math.sqrt(1 - u * u);
    pf.push(E2([q * cos3(a) * 5.6, 0.8 + u * 5.2, q * sin3(a) * 8.8], 2.5 + rnd(i) * 0.6));
  }
  const pg = SU(0.9, E2([0, 0.8, 0], [6.4, 6, 9.6]), ...pf), ks = [];
  for (let i = 0; i < 12; i++) ks.push(E2([sin3(i * 2.4) * 2.8, 5 + cos3(i * 1.7) * 1.1, -0.6 + cos3(i * 2.4) * 2.2], 1.7));
  const kf = SU(1, E2([0, 1.4, 2.4], [3.8, 3.9, 4.2]), E2([0, -0.3, 6], [2.4, 2, 2.4]));
  return hayvan({ h: 6.4, w: 7, l: 10, leg: 9, hy: 5, hz: 10, s: 0.046, g: [{ m: y, g: pg, c: 0.42, e: 0.09, to: (x, Y2) => 0.82 + 0.24 * max4(0, min4(1, (Y2 + 6) / 12)) }], k: [{ m: yz, g: SU(0.4, kf, A2(Mv(E2([0, 0, 0], [2.2, 0.7, 1.2]), [5, 2.4, 0.6], [0, 0, -0.35]))), c: 0.26, e: 0.05 }, { m: y, g: SU(0.7, ...ks), c: 0.3, e: 0.08 }, { m: bn, g: A2(T([[3.2, 4.6, -0.4], [6.6, 6, -2], [8.6, 3, -2], [7.4, -0.4, 1], [6.4, 1, 3.4]], 1.7, 0.35, (t) => 1, 6)), c: 0.25, e: 0.05 }, { m: R("#4d2c30", { r: 0.4 }), g: U(E2([0, 0.2, 8.1], [1.2, 0.7, 0.6]), des(kf, 0.06, [-1.6, 1.6, -2.2, 0], (x, Y2) => max4(abs4(Y2 + 1.2 - x * x * 0.25) - 0.14, abs4(x) - 1.3))), c: 0.13, e: 0.04, uz: 0 }, ...goz2(2.5, 2.4, 5.3)], b: bacak(yz, R("#3a2430", { r: 0.5 }), 9, 1.7, 1.2), q: [{ m: y, g: SU(0.5, E2([0, -0.6, -0.4], 1.9), E2([0, -2.4, -1], 1.3)), c: 0.3, e: 0.08 }] });
}
function geyik() {
  const a = R("#cf8446", { r: 0.75 }), k = R("#fbe6c2", { r: 0.8 }), kr = R("#3a2228", { r: 0.4 }), bn = R("#f0dcae", { r: 0.5 }), g = SU(2.4, E2([0, 0.4, 4.6], [4.9, 5.4, 6]), E2([0, 0.8, -4.6], [4.8, 5, 6]), C([0, 2.6, 7], [0, 6.4, 9.6], 3.4, 2.8)), kf = SU(1.2, C([0, -5, -1.4], [0, 4.6, 1.8], 3, 2.3), E2([0, 7.2, 2.6], [3.1, 3.1, 3.7]), C([0, 6.2, 5], [0, 5.6, 9], 2, 1.55));
  return hayvan({ h: 5.4, w: 5, l: 10.5, leg: 14, hy: 7, hz: 9, s: 0.05, g: [{ m: a, g, c: 0.4, e: 0.07, to: (x, y) => 0.84 + 0.24 * max4(0, min4(1, (y + 5) / 10)) }, { m: k, g: levha(g, 0.1, (x, y, z) => min4(y + 2.6 + sin3(z * 0.8) * 0.3, max4(hypot4(x, y - 2, z + 11) - 3.4, -9))), c: 0.34, e: 0.08 }, { m: k, g: U(...Array.from({ length: 14 }, (_, i) => {
    const s2 = i % 2 ? 1 : -1, z = -8 + floor3(i / 2) * 2, y = 2.6 + sin3(i * 2.1) * 1.1;
    let x = 6;
    while (g.f(x * s2, y, z) > 0 && x > 0) x -= 0.1;
    return E2([s2 * (x - 0.25), y, z], [0.5, 0.75, 0.75]);
  })), c: 0.2, e: 0.06, uz: 0 }], k: [{ m: a, g: SU(0.4, kf, A2(Mv(X(E2([0, 0, 0], [2.6, 1.15, 0.7]), E2([0.2, 0, 0.6], [1.9, 0.7, 0.6]), 0.1), [5, 9.2, 0.8], [0, -0.2, 0.35]))), c: 0.27, e: 0.05 }, { m: k, g: U(levha(kf, 0.1, (x, y, z) => max4(5.4 - z + (y - 6) * 0.9, y - 6.2)), levha(kf, 0.1, (x, y, z) => max4(1.2 - z, y - 1 + abs4(x) * 0.5))), c: 0.25, e: 0.06 }, { m: kr, g: E2([0, 6.3, 10.3], [1.15, 0.85, 0.75]), c: 0.15, e: 0.04 }, { m: bn, g: A2(SU(0.3, T([[1.5, 9.6, 1.6], [3.4, 13.4, -0.6], [7, 16.6, -0.4], [7.6, 21.6, 2]], 0.85, 0.2), T([[3.4, 13.4, -0.6], [2.8, 16.6, 1], [3, 19, 2.4]], 0.6, 0.15), T([[7, 16.6, -0.4], [10, 18, 0.4], [11.4, 20.6, 1]], 0.6, 0.15))), c: 0.2, e: 0.06 }, ...goz2(2.6, 7.7, 5)], b: bacak(a, kr, 14, 1.4, 0.95), q: [{ m: k, g: SU(0.5, E2([0, -0.4, -0.8], [1.5, 1.6, 1.5]), ki([0, -0.6, -1], [0, -4.4, -2.6], 1.3, 0)), c: 0.26, e: 0.07 }] });
}
function domuz() {
  const a = R("#94573f", { r: 0.8 }), k = R("#e39a86", { r: 0.55 }), kr = R("#43263a", { r: 0.85 }), g = SU(2.4, E2([0, 0.6, 3.6], [7, 6.6, 7.4]), E2([0, 0, -4], [6.6, 6, 7])), kf = SU(1.4, E2([0, 1, 1.6], [5.4, 5.2, 5.4]), C([0, -0.4, 5], [0, -0.6, 9.4], 3, 2.6));
  return hayvan({ h: 6.4, w: 7, l: 10.5, leg: 6, hy: 0, hz: 10.5, s: 0.05, g: [{ m: a, g, c: 0.42, e: 0.08, to: (x, y) => 0.82 + 0.26 * max4(0, min4(1, (y + 6) / 12)) }, { m: kr, g: SU(0.8, ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].flatMap((i) => [-0.8, 0.8].map((x) => ki([x, 5.8 - abs4(i) * 0.15, i * 2], [x * 1.8, 9.8 - abs4(i) * 0.5, i * 2 - 2.2], 1.05, 0.3)))), c: 0.3, e: 0.08 }], k: [{ m: a, g: SU(0.4, kf, A2(Mv(E2([0, 0, 0], [1.6, 2.6, 0.8]), [4.4, 6.4, 0], [-0.2, 0, -0.5]))), c: 0.3, e: 0.06 }, { m: k, g: X(D([0, -0.4, 11], 2.9, 1.1, 0.7), A2(E2([1.1, -0.3, 12.2], [0.55, 0.85, 0.7])), 0.15), c: 0.2, e: 0.05 }, { m: R("#fff2d6", { r: 0.35 }), g: A2(T([[2.6, -2.2, 8.4], [4.9, -1.4, 10], [5.2, 2.4, 10.4]], 0.95, 0.12)), c: 0.2, e: 0.05 }, { m: kr, g: A2(C([1.4, 4.7, 5.8], [4, 4.4, 4.6], 0.5, 0.35)), c: 0.16, e: 0.05, uz: 0 }, ...goz2(2.9, 2.9, 5.6, 0.95)], b: bacak(a, R("#3a2228", { r: 0.5 }), 6, 2, 1.5), q: [{ m: a, g: T([[0, 0, 0], [0, -0.6, -2.4], [1.2, 0.8, -3.2], [0, 1.6, -2.6]], 0.7, 0.35), c: 0.2, e: 0.06 }] });
}
function tombul() {
  const a = R("#ffd24f", { r: 0.85 }), k = R("#fff2c4", { r: 0.9 }), t = R("#ff9a35", { r: 0.8 }), g = SU(1.4, E2([0, 0, 0], [6, 6, 6.4]), E2([0, 3.4, 1.4], [4.4, 3.6, 4.4])), kf = E2([0, 2, 0], [4.2, 4.2, 4.1]);
  return hayvan({ h: 6.4, w: 6, l: 6.4, leg: 5, hy: 5, hz: 2, s: 0.045, g: [{ m: a, g, c: 0.36, e: 0.07, to: (x, y) => 0.86 + 0.2 * max4(0, min4(1, (y + 6) / 12)) }, { m: k, g: levha(g, 0.1, (x, y, z) => el(x, y, 0, -1, 4, 4) + max4(0, 2 - z) * 2), c: 0.3, e: 0.07 }, { m: t, g: A2(SU(0.5, E2([6, 0.4, -0.6], [1.3, 3.4, 4]), ...[0, 1, 2].map((i) => ki([6.2, 0.6 - i * 1.2, -2.6], [6.8, -0.6 - i * 1.4, -6.6 + i * 0.8], 1.2, 0)))), c: 0.27, e: 0.07 }], k: [{ m: a, g: kf, c: 0.28, e: 0.055 }, { m: R("#ff7a3c", { r: 0.45 }), g: SU(0.3, G3([[-0.8, 0.3, 0.3], [1.6, 1.5, 1.2], [2.4, 0.3, 0.3]], 2, 0.3), E2([0, 1.3, 4.6], [1.6, 1, 1.9])), c: 0.17, e: 0.045 }, { m: R("#ff4f6a", { r: 0.6 }), g: SU(0.5, ...[0, 1, 2].map((i) => E2([0, 6.4 + (i === 1 ? 0.8 : 0), 1.6 - i * 1.7], [0.7, 1.7, 1.15])), E2([0, -0.8, 4], [0.7, 1.1, 0.7])), c: 0.2, e: 0.05 }, { m: R("#ff9f8a", { r: 0.8 }), g: des2(kf, 0.05, [2, 4, 0.4, 2.2], (x, y) => el(x, y, 3, 1.4, 0.8, 0.55)), c: 0.12, e: 0.04, uz: 0 }, ...goz2(2.3, 2.9, 3.2, 0.85)], b: [{ m: t, g: U(C([0, 1, 0], [0, -4.4, 0], 0.75, 0.55), ...[-1, 0, 1].map((i) => C([0, -4.5, 0], [i * 1.1, -4.6, 2 - abs4(i) * 0.3], 0.5, 0.35)), C([0, -4.5, 0], [0, -4.6, -1.3], 0.45, 0.3)), c: 0.19, e: 0.05 }], q: [{ m: t, g: SU(0.5, ...[-1, 0, 1].map((i) => ki([i * 0.6, 0, 0], [i * 1.6, 4 - abs4(i), -3.6], 1.2, 0.4))), c: 0.24, e: 0.06 }] });
}
function drake2(c0 = "#ff8a2e", c1 = "#fff0c4", c2 = "#c2185b", tas2 = false) {
  const a = R(c0, { r: tas2 ? 0.9 : 0.5 }), k = R(c1, { r: tas2 ? 0.9 : 0.6 }), z = R(c2, { r: tas2 ? 0.9 : 0.65 }), bn = R(tas2 ? "#b9bfc9" : "#fff2d6", { r: 0.4 }), pul = (x, y, q) => 0.86 + 0.2 * vn3(x * 0.5, y * 0.5, q * 0.5, 2), g = SU(2, E2([0, 0.4, 1.6], [4.6, 4.8, 5.6]), E2([0, -0.2, -3.6], [4, 4.2, 4.8]), C([0, 2, 4.6], [0, 4, 6.4], 2.9, 2.5));
  const b = [{ m: a, g, c: 0.33, e: 0.06, to: pul }, { m: k, g: levha(g, 0.16, (x, y, q) => smax(abs4(x) - 2.7 + max4(0, y) * 0.2, y - 2.4 - max4(0, q - 3) * 0.9, 0.3)), c: 0.26, e: 0.06 }, { m: z, g: SU(0.3, ...[0, 1, 2, 3, 4].map((i) => ki([0, 4.4 - abs4(i - 1.4) * 0.3, 4 - i * 2.6], [0, 7.6 - abs4(i - 1.4) * 0.6, 2 - i * 2.8], 1, 0.2))), c: 0.22, e: 0.06 }];
  const n = [{ m: a, g: C([0, -0.6, -0.4], [0, 6, 3.2], 2.7, 2.3), c: 0.3, e: 0.06, to: pul }, { m: k, g: levha(C([0, -0.6, -0.4], [0, 6, 3.2], 2.7, 2.3), 0.14, (x, y, q) => max4(abs4(x) - 1.7, y * 0.54 - q + 0.5)), c: 0.24, e: 0.06 }, { m: z, g: SU(0.3, ki([0, 1.8, -1.6], [0, 4, -4], 0.9, 0.2), ki([0, 4.6, -0.2], [0, 7, -2.4], 0.9, 0.2)), c: 0.2, e: 0.06 }];
  const kf = SU(1.3, E2([0, 2.8, 0.4], [4.4, 4, 4.2]), E2([0, 1.5, 5.2], [2.9, 2, 3.4]), A2(E2([1.3, 2.4, 7.4], [0.9, 0.8, 0.9]))), h = [{ m: a, g: SU(0.4, kf, A2(E2([2.7, 5.4, 2.4], [1.4, 0.8, 1.6]))), c: 0.27, e: 0.05, to: pul }, { m: k, g: levha(kf, 0.1, (x, y, q) => y - 1 + abs4(x) * -0.05), c: 0.26, e: 0.06 }, { m: bn, g: A2(T([[2.2, 6, -1], [3.6, 9, -2.8], [3, 12, -2.8]], 1.05, 0.14)), c: 0.2, e: 0.05 }, { m: z, g: U(A2(SU(0.3, ...[0, 1, 2].map((i) => T([[4, 3.4 - i * 0.8, -0.6], [6.4 - i * 0.4, 4.6 - i * 1.6, -2.4], [7.6 - i * 0.8, 5.4 - i * 2.4, -4.4]], 0.75, 0.15)))), ki([0, 6.4, 0.4], [0, 9, -2], 1, 0.3)), c: 0.2, e: 0.06 }, { m: kgz, g: A2(E2([1.3, 2.9, 8.2], [0.34, 0.3, 0.3])), c: 0.1, e: 0.03, uz: 0 }, { m: bn, g: A2(U(C([1.7, 0.3, 7.4], [1.8, -0.8, 7.6], 0.34, 0.1), C([2.4, 0.3, 5.8], [2.5, -0.6, 5.9], 0.3, 0.1))), c: 0.12, e: 0.035, uz: 0 }];
  if (!tas2) h.push({ m: R("#fffdf8", { r: 0.2 }), g: A2(E2([3.35, 3.4, 2.5], [1.05, 1.5, 1.3])), c: 0.17, e: 0.04 }, { m: R(c2, { e: 0.15, r: 0.15 }), g: A2(E2([3.85, 3.35, 2.95], [0.75, 1.12, 0.95])), c: 0.14, e: 0.035 }, { m: kgz, g: A2(E2([4.15, 3.35, 3.2], [0.55, 0.8, 0.72])), c: 0.12, e: 0.03 }, { m: ak, g: A2(E2([4.45, 3.9, 3.65], 0.33)), c: 0.09, e: 0.025, uz: 0 });
  else h.push({ m: R("#565d70", { r: 0.9 }), g: A2(E2([3.4, 3.4, 2.7], [1.05, 1.4, 1.2])), c: 0.18, e: 0.05 });
  const j = [{ m: a, g: X(SU(0.8, E2([0, -0.2, 2.6], [2.5, 1.1, 3.6]), E2([0, 0, -0.6], [2.4, 1.2, 1.8])), (x, y) => 0.5 - y, 0.2), c: 0.24, e: 0.05 }, { m: R(tas2 ? "#7d8496" : "#ff6f8a", { r: 0.5 }), g: E2([0, 0.1, 2.8], [1.4, 0.55, 2.6]), c: 0.2, e: 0.06, uz: 0 }];
  const ty = (r0, r1, L) => [{ m: a, g: C([0, 0, 0.6], [0, 0, -L], r0, r1), c: 0.28, e: 0.06, to: pul }, { m: z, g: SU(0.3, ki([0, r0 * 0.7, -1], [0, r0 + 2, -3], 0.8, 0.1), ki([0, r1 * 0.8, -L + 1.4], [0, r1 + 1.8, -L - 0.8], 0.7, 0.1)), c: 0.19, e: 0.06, uz: 0 }], t2 = [{ m: a, g: C([0, 0, 0.6], [0, 0, -5.4], 1.35, 0.6), c: 0.24, e: 0.06 }, { m: z, g: { f: (x, y, q) => smax(abs4(y) - 0.3, (abs4(x) + abs4(q + 7.4) * 0.62 - 2.4) * 0.7, 0.2), b: [-2.6, 2.6, -0.4, 0.4, -11.6, -3.4] }, c: 0.2, e: 0.05 }];
  const zar = (p) => {
    const n0 = p.length;
    return { f: (x, y, q) => {
      let d = 1e9, ic = 1;
      for (let i = 0; i < n0; i++) {
        const A = p[i], Q = p[(i + 1) % n0], ex = Q[0] - A[0], ey = Q[1] - A[1], px = x - A[0], py = y - A[1], t = max4(0, min4(1, (px * ex + py * ey) / (ex * ex + ey * ey)));
        d = min4(d, hypot4(px - ex * t, py - ey * t));
        if (A[1] > y !== Q[1] > y && x < (Q[0] - A[0]) * (y - A[1]) / (Q[1] - A[1]) + A[0]) ic = -ic;
      }
      return smax(ic < 0 ? -d : d, abs4(q) - 0.24, 0.15);
    }, b: [min4(...p.map((v) => v[0])), max4(...p.map((v) => v[0])), min4(...p.map((v) => v[1])), max4(...p.map((v) => v[1])), -0.3, 0.3] };
  };
  const w0 = (s2) => [{ m: a, g: T([[0, 0, 0], [s2 * 5, 3.2, 0], [s2 * 9, 5, 0]], 1.15, 0.85), c: 0.22, e: 0.06 }, { m: z, g: zar([[0, 0.4], [s2 * 9, 5], [s2 * 8.6, -3.8], [s2 * 6, -2.2], [s2 * 4, -4.6], [s2 * 1.6, -2.6]]), c: 0.24, e: 0.06 }], w1 = (s2) => [{ m: a, g: U(T([[0, 0, 0], [s2 * 6, 1, 0], [s2 * 12.6, -1.4, 0]], 0.85, 0.2), T([[0, 0, 0], [s2 * 5, -3.4, 0], [s2 * 7.4, -7.6, 0]], 0.5, 0.18), T([[0, 0, 0], [s2 * 0.6, -4.6, 0], [s2 * -0.2, -8.6, 0]], 0.5, 0.18)), c: 0.19, e: 0.05 }, { m: z, g: zar([[0, 0.2], [s2 * 6, 1], [s2 * 12.6, -1.4], [s2 * 9.4, -3.8], [s2 * 7.4, -7.6], [s2 * 4, -6], [s2 * -0.2, -8.6]]), c: 0.24, e: 0.06 }, { m: bn, g: ki([0, 0.4, 0], [s2 * 0.6, 2.6, 0.2], 0.55, 0), c: 0.16, e: 0.05, uz: 0 }], lg = [{ m: a, g: kes9(SU(0.8, E2([0, 0.2, 0], [2, 2.6, 2.4]), C([0, -1, 0], [0, -5.6, 0.2], 1.5, 1.35), E2([0, -6.6, 0.9], [1.8, 1.1, 2.4])), -7.35), c: 0.27, e: 0.06, to: pul }, { m: bn, g: U(...[-1, 0, 1].map((x) => ki([x, -6.7, 2.7], [x * 1.15, -7.2, 4], 0.45, 0.1))), c: 0.15, e: 0.04, uz: 0 }];
  return { b: [["hips", null, [0, 11, 0]], ["neck", "hips", [0, 2.6, 6]], ["head", "neck", [0, 6, 3.4]], ["jaw", "head", [0, -0.4, 2]], ["t0", "hips", [0, 0, -7]], ["t1", "t0", [0, 0, -6]], ["t2", "t1", [0, 0, -6]], ["wR0", "hips", [-4, 4, 2]], ["wR1", "wR0", [-9, 5, 0]], ["wL0", "hips", [4, 4, 2]], ["wL1", "wL0", [9, 5, 0]], ["legFR", "hips", [-3.8, -3.6, 4]], ["legFL", "hips", [3.8, -3.6, 4]], ["legBR", "hips", [-3.8, -3.6, -4.4]], ["legBL", "hips", [3.8, -3.6, -4.4]]], p: [["hips", b], ["neck", n], ["head", h], ["jaw", j], ["t0", ty(2.7, 2, 5.6)], ["t1", ty(2, 1.35, 5.6)], ["t2", t2], ["wR0", w0(-1)], ["wR1", w1(-1)], ["wL0", w0(1)], ["wL1", w1(1)], ["legFR", lg], ["legFL", lg], ["legBR", lg], ["legBL", lg]], s: 0.042 };
}
function ay() {
  const a = R("#a394b4", { r: 0.95, e: 0.1 }), b = R("#5f4f7c", { r: 0.95, e: 0.06 }), kr = R("#2a0a1c", { r: 0.6 }), gz2 = R("#ff2a2a", { e: 1, r: 0.2 }), gs = R("#ffd23a", { e: 1, r: 0.2 }), ds = R("#fff4d6", { r: 0.3, e: 0.12 }), et = R("#a3183a", { r: 0.4, e: 0.15 }), S2 = 25, cr = [];
  for (let i = 0; i < 30; i++) {
    const u = rnd(i + 3) * 2 - 1, f = rnd(i + 40) * 2 * PI3, q = Math.sqrt(1 - u * u), r = 1.8 + rnd(i + 80) * 3.8, p = [cos3(f) * q, u, sin3(f) * q];
    if (p[2] > 0.45 && abs4(p[1]) < 0.62) continue;
    cr.push([p[0] * (S2 + r * 0.35), p[1] * (S2 + r * 0.35), p[2] * (S2 + r * 0.35), r]);
  }
  const agz = (x) => -3.6 + x * x * 0.017, kure = { f: (x, y, z) => hypot4(x, y, z) - S2 - 0.5 * (vn3(x * 0.16, y * 0.16, z * 0.16, 6) - 0.5) * 2, b: [-S2 - 1, S2 + 1, -S2 - 1, S2 + 1, -S2 - 1, S2 + 1] }, ust = I(kure, (x, y, z) => z > -4 ? agz(x) - y : -9 - y, 0.6), kra = U(...cr.map((c) => E2(c, c[3]))), bosl = { f: (x, y, z) => max4(hypot4(x, y * 1.05 + 4, z + 2) - 19.6, -9 - z), b: [-20, 20, -24, 16, -9, 20] }, sok = A2(Mv(E2([0, 0, 0], [6.4, 4.5, 7]), [9.6, 7.4, 21], [0.1, 0.42, 0.42]));
  const h = [{ m: a, g: X(X(X(ust, kra, 0.7), bosl, 0.6), sok, 0.8), c: 0.72, e: 0.1, to: (x, y, z) => 0.8 + 0.32 * vn3(x * 0.14, y * 0.14, z * 0.14, 12) }, { m: b, g: X(O(X(ust, bosl, 0.3), -0.5), sok, 0.5), c: 1, e: 0.2 }, { m: kr, g: I(O(sok, 0.35), (x, y, z) => kure.f(x, y, z) + 1.2, 0.3), c: 0.5, e: 0.1 }, { m: gz2, g: A2(E2([9.4, 6.9, 18.6], [3.7, 3.4, 3])), c: 0.36, e: 0.06 }, { m: gs, g: A2(E2([9.1, 6.8, 20.7], [1.5, 2.2, 1.5])), c: 0.26, e: 0.05 }, { m: kr, g: A2(E2([9, 6.8, 21.7], [0.55, 1.6, 0.9])), c: 0.2, e: 0.05 }, { m: b, g: A2(SU(1.2, T([[2.4, 8.2, 24.2], [8, 12, 22.4], [15.6, 16.2, 15.6]], 2.4, 1.1), E2([4, 9, 22.6], [3, 2.4, 2.6]))), c: 0.5, e: 0.1 }, { m: kr, g: X(E2([0, -1.5, -1], [22.6, 20.5, 22.4]), E2([0, -6, 17], [17, 11, 17]), 1.5), c: 0.9, e: 0.2, ic: true }, { m: et, g: U(T(Array.from({ length: 7 }, (_, i) => {
    const x = (i - 3) * 6.2;
    return [x, agz(x) + 0.9, Math.sqrt(max4(4, 23.6 ** 2 - x * x - 12))];
  }), 1.7, 1.7, () => 1, 4)), c: 0.5, e: 0.1 }, { m: ds, g: U(...Array.from({ length: 13 }, (_, i) => {
    const x = (i - 6) * 3.05, z = Math.sqrt(max4(9, 23.9 ** 2 - x * x - 14));
    return ki([x, agz(x) + 1.4, z], [x * 0.97, agz(x) - (i % 2 ? 8.6 : 5.4), z - 0.4], 1.75, 0);
  })), c: 0.36, e: 0.07 }, { m: R("#ff5a7a", { e: 0.85, r: 0.4 }), g: levha(X(X(ust, kra, 0.7), sok, 0.8), 0.12, (x, y, z) => smax(damar(0.09, 0.022, 4)(x, y, z), 9 - y * 0.7 - abs4(z) * 0.5, 0.3)), c: 0.5, e: 0.12 }];
  const alt = I(O(kure, -0.35), (x, y, z) => y + (z < 0 ? 9.4 : 7.2 - x * x * 0.012 + max4(0, 6 - z) * 0.1), 0.6), j = [{ m: a, g: X(X(alt, kra, 0.7), bosl, 0.6), c: 0.72, e: 0.1, to: (x, y, z) => 0.78 + 0.32 * vn3(x * 0.14, y * 0.14, z * 0.14, 12) }, { m: et, g: I(E2([0, -14, 5], [13, 4, 14]), (x, y, z) => kure.f(x, y, z) + 2, 0.4), c: 0.7, e: 0.14 }, { m: ds, g: U(...Array.from({ length: 12 }, (_, i) => {
    const x = (i - 5.5) * 3.05, z = Math.sqrt(max4(9, 23 ** 2 - x * x - 62));
    return ki([x, -9, z], [x * 0.97, -9 + (i % 2 ? 8 : 5), z - 0.2], 1.6, 0);
  })), c: 0.36, e: 0.07 }];
  return { b: [["hips", null, [0, 0, 0]], ["jaw", "hips", [0, 0, 0]]], p: [["hips", h], ["jaw", j]], s: 1 / 25 };
}
function oburgok2() {
  const s2 = R("#28526b", { r: 0.5 }), s22 = R("#173549", { r: 0.5 }), d = R("#142c40", { r: 0.45 }), a = R("#ffa63d", { e: 1, r: 0.3 }), e = R("#3dffe0", { e: 1, r: 0.2 }), kn = R("#fff0cc", { r: 0.35 }), kar = R("#04161a", { r: 0.1 }), t9 = ton(0.09, 0.74, 1.18, 7);
  const gv0 = SU(4, { f: (x, y, z) => {
    const an = atan23(y, x);
    return hypot4((hypot4(x, y) - 21 - 1.4 * sin3(an * 8)) / 8.4, (z - 8) / 10) * 8.4 - 8.4;
  }, b: [-32, 32, -32, 32, -3, 19] }, { f: (x, y, z) => {
    const q2 = max4(0, min4(1, (6 - z) / 30));
    return smax((hypot4(x, y) - 24 + Math.pow(q2, 1.6) * 17) * 0.85, max4(z - 6, -24 - z), 2);
  }, b: [-25, 25, -25, 25, -25, 7] }), bog = { f: (x, y, z) => smax((hypot4(x, y) - 13.8 + max4(0, -z) * 0.75) * 0.8, -14 - z, 1), b: [-15, 15, -15, 15, -15, 22] }, gvd = X(gv0, bog, 2.4), c = [{ m: s2, g: gvd, c: 1, e: 0.3, to: t9 }, { m: a, g: levha(gvd, 0.4, (x, y, z) => smax(smax(abs4(uc2(atan23(y, x) * 8 / PI3 + 1 + 0.7 * sin3(hypot4(x, y) * 0.32), 2) - 0.5) * 5 - 0.8, 15.4 - hypot4(x, y), 0.4), z < 2 ? 1 : -9, 0.3)), c: 0.75, e: 0.27 }, { m: R("#ff7a2e", { e: 0.9, r: 0.4 }), g: I(O(gv0, -0.6), (x, y, z) => max4(hypot4(x, y) - 15.6, -13.4 - z, z - 9), 0.4), c: 1.1, e: 0.47 }, { m: kn, g: U(...[0, 1, 2].flatMap((j) => Array.from({ length: 14 }, (_, i) => {
    const g = (i + j * 0.5) / 14 * 2 * PI3, r = 15.8 - j * 1.7, z = 12 - j * 6.4;
    return ki([cos3(g) * r, sin3(g) * r, z], [cos3(g) * (r - 6.4), sin3(g) * (r - 6.4), z + 1.6], 1.75 - j * 0.2, 0);
  }))), c: 0.6, e: 0.21 }, { m: d, g: U(...Array.from({ length: 12 }, (_, i) => {
    const g = i / 12 * 2 * PI3 + 0.13;
    return T([[cos3(g) * 24, sin3(g) * 24, 4], [cos3(g) * 30, sin3(g) * 30, -1], [cos3(g) * 33, sin3(g) * 33, -11]], 3.4, 0.35);
  })), c: 0.75, e: 0.27 }, { m: e, g: U(...Array.from({ length: 6 }, (_, i) => {
    const g = i / 6 * 2 * PI3 + 0.5;
    return E2([cos3(g) * 22.5, sin3(g) * 22.5, 17.4], [1.9, 1.9, 1.3]);
  })), c: 0.5, e: 0.11 }];
  const cz = (y) => 5.4 * sin3(y / 36 * 2.6), yp = { f: (x, y, z) => {
    const q2 = max4(0, min4(1, y / 36)), w = 13 * sin3(min4(1, q2 * 1.25 + 0.28) * PI3 * 0.62 + 0.25) * (q2 > 0.7 ? 1 - Math.pow((q2 - 0.7) / 0.3, 1.7) * 0.92 : 1);
    return smax(smax((abs4(x) - w) * 0.8, abs4(z - cz(y) + x * x * 0.02) - 2.6, 2), max4(-y - 1, y - 36), 1);
  }, b: [-14.5, 14.5, -1, 36.4, -8, 9] }, gzl = [[0, 15, 3.6], [-6, 23.4, 2.1], [6, 22.4, 2.3], [1, 29, 1.7]], p = [{ m: s2, g: yp, c: 0.85, e: 0.27, to: t9 }, { m: s22, g: levha(yp, 0.3, (x, y, z) => max4(abs4(uc2(y + abs4(x) * 0.5, 5) - 1.2) - 0.5, z - cz(y) + 1, 3 - y)), c: 0.7, e: 0.3, uz: 0 }, { m: a, g: levha(yp, 0.3, (x, y, z) => smax(min4(abs4(abs4(x) - 1 - 0.012 * Math.pow(max4(0, y - 2), 2) * 1.05) - 0.5, abs4(x) - 0.45), max4(cz(y) - z, y - 31, 2 - y, ...gzl.map((g) => g[2] + 1.6 - hypot4(x - g[0], y - g[1]))), 0.3)), c: 0.55, e: 0.23 }, { m: kn, g: A2(U(...[0, 1, 2, 3, 4, 5, 6].map((i) => {
    const y = 4 + i * 4.3, q2 = y / 36, w = 13 * sin3(min4(1, q2 * 1.25 + 0.28) * PI3 * 0.62 + 0.25) * (q2 > 0.7 ? 1 - Math.pow((q2 - 0.7) / 0.3, 1.7) * 0.92 : 1);
    return T([[w - 1, y, cz(y)], [w + 2.6, y + 1.6, cz(y) + 1.6], [w + 2.2, y + 3, cz(y) + 5.4]], 1.35, 0.2, () => 1, 4);
  }))), c: 0.5, e: 0.19 }, { m: d, g: U(...gzl.map(([x, y, r]) => E2([x, y, cz(y) + 2], [r + 1.5, r + 1.5, 2.2]))), c: 0.5, e: 0.11 }, { m: e, g: U(...gzl.map(([x, y, r]) => E2([x, y, cz(y) + 2.6], [r, r * 0.92, 2.4]))), c: 0.42, e: 0.09 }, { m: kar, g: U(...gzl.map(([x, y, r]) => E2([x, y, cz(y) + 4.3], [r * 0.3, r * 0.72, 1.1]))), c: 0.3, e: 0.07 }];
  const g1 = { f: (x, y, z) => smax(hypot4(x, y) - 16 + abs4(z + 5) * 0.55, abs4(z + 5) - 6.4, 3), b: [-17, 17, -17, 17, -12, 2] }, sg2 = [{ m: s2, g: g1, c: 1, e: 0.32, to: t9 }, { m: a, g: levha(g1, 0.35, (x, y, z) => abs4(z + 5 + sin3(atan23(y, x) * 5) * 0.9) - 0.7), c: 0.75, e: 0.3 }, { m: d, g: U(...[0, 1, 2, 3, 4].map((i) => {
    const k = i / 5 * 2 * PI3 + PI3 / 2;
    return T([[cos3(k) * 14, sin3(k) * 14, -4], [cos3(k) * 19, sin3(k) * 19, -6], [cos3(k) * 21.6, sin3(k) * 21.6, -11]], 2.8, 0.3);
  })), c: 0.7, e: 0.27 }, { m: e, g: U(...[0, 1, 2, 3, 4].map((i) => {
    const k = (i + 0.5) / 5 * 2 * PI3 + PI3 / 2;
    return E2([cos3(k) * 15.4, sin3(k) * 15.4, -5], [1.6, 1.6, 2]);
  })), c: 0.5, e: 0.19, uz: 0 }];
  const a1g = C([0, 1, 0], [0, -26, 0], 4.6, 3.1), a1 = [{ m: s2, g: a1g, c: 0.7, e: 0.25, to: t9 }, { m: d, g: U(...[0, 1, 2, 3].map((i) => Hk([0, -4 - i * 6, 0], 3.9 - i * 0.32, 1.15))), c: 0.5, e: 0.21 }, { m: a, g: levha(a1g, 0.3, (x, y, z) => max4(abs4(uc2(atan23(z, x) * 3 / PI3, 2) - 0.5) * 3 - 0.5, uc2(y + 1, 6) - 2)), c: 0.5, e: 0.25, uz: 0 }], a2g = C([0, 0, 0], [0, -22, 0], 3.1, 2.3), a2 = [{ m: s2, g: a2g, c: 0.6, e: 0.25, to: t9 }, { m: d, g: SU(1, E2([0, -25, 0], 5.4), E2([0, 0, 0], 3.9)), c: 0.6, e: 0.23 }, { m: e, g: U(Hk([0, -25, 0], 5.2, 0.9), E2([0, -30, 0], 1.7)), c: 0.4, e: 0.11 }, { m: a, g: U(...[0, 1, 2, 3].map((i) => {
    const k = i * PI3 / 2;
    return T([[cos3(k) * 4, -28, sin3(k) * 4], [cos3(k) * 9.4, -33, sin3(k) * 9.4], [cos3(k) * 5, -40, sin3(k) * 5]], 2, 0.25);
  })), c: 0.5, e: 0.21 }];
  const ada = (S2, n, sd) => {
    const K2 = [[], [], []], ct = [], H = (i, j) => rnd(i * 7.3 + sd * 13.1 + j * 31.7);
    for (let i = 0; i < n; i++) {
      const k = (i + H(i, 0) * 0.7) / n * 2 * PI3, r = S2 + (H(i, 1) - 0.5) * 9, x = cos3(k) * r, z = sin3(k) * r, y = (H(i, 2) - 0.5) * 9, q2 = 1.9 + H(i, 3) * 3.6, tas2 = kaya([x, y - q2 * 0.5, z], [q2 * 1.25, q2 * 1.55, q2 * 1.25], i + sd, 0.5, 14), g = I(tas2, (X1, Y2, Z) => Y2 - y - q2 * 0.3 + (hypot4(X1 - x, Z - z) - q2) * 0.1, 0.5), tur = i % 4 === 3 ? 2 : i % 3 ? 1 : 0;
      K2[tur].push(g);
      if (!tur) ct.push(I(I(O(tas2, 0.3), (_x, Y2) => Y2 - y - q2 * 0.3 - 0.5, 0.4), (X1, Y2, Z) => y - q2 * 0.1 - Y2 + 0.5 * sin3(X1 * 1.7) * cos3(Z * 1.7), 0.2));
    }
    const M = [R("#a86a3d", { r: 0.9 }), R("#93a0ba", { r: 0.85 }), R("#f0c878", { r: 0.9 })], L = K2.map((k, i) => ({ m: M[i], g: k, i })).filter((q2) => q2.g.length).flatMap((q2) => q2.g.map((g) => ({ m: q2.m, g, c: 0.8, e: 0.34, to: ton(0.3, 0.82, 1.12) })));
    L.push(...ct.map((g) => ({ m: R("#7fd04a", { r: 0.95 }), g, c: 0.7, e: 0.3 })));
    return L;
  };
  const B0 = [["core", null, [0, 0, 0]]], P = [["core", c]];
  for (let i = 0; i < 4; i++) {
    const k = i * PI3 / 2 + PI3 / 4;
    B0.push(["p" + i, "core", [cos3(k) * 20, sin3(k) * 20, 15]]);
    P.push(["p" + i, p, void 0, 1, [0, 0, k - PI3 / 2]]);
  }
  let q = "core";
  for (let i = 0; i < 7; i++) {
    B0.push(["s" + i, q, [0, 0, i ? -10 * (1 - i * 0.08) : -22]]);
    P.push(["s" + i, sg2, void 0, 1 - i * 0.115]);
    q = "s" + i;
  }
  for (let i = 0; i < 6; i++) {
    const k = -PI3 / 2 + (i - 2.5) * 0.55;
    B0.push(["a" + i, "core", [cos3(k) * 25, sin3(k) * 23, i % 2 ? 4 : -6]], ["b" + i, "a" + i, [0, -26, 0]]);
    P.push(["a" + i, a1], ["b" + i, a2]);
  }
  B0.push(["r0", "core", [0, 0, 0]], ["r1", "core", [0, 0, -14]]);
  P.push(["r0", ada(40, 17, 3), void 0, 1.05], ["r1", ada(34, 13, 9), void 0, 1.5]);
  return { b: B0, p: P, s: 0.3 };
}
var CANAVAR = { curuk: () => husk2("curuk"), kumsarik: () => husk2("kum"), ayazcuruk: () => husk2("ayaz"), kemikokcu: kemik2, agci: () => orumcek(0), kumagci: () => orumcek(1), buzagci: () => orumcek(2), fitil: fitil2, kandil: kandil2, ifrit: ifrit2, bekci, yunak, geyik, domuz, tombul, drake: () => drake2(), drake1: () => drake2("#2fd0c4", "#eafff4", "#2a5fd0"), drake2: () => drake2("#a568ff", "#ffe0f6", "#5a22b0"), drake3: () => drake2("#6acb4c", "#fff6b0", "#1f7a58"), drake4: () => drake2("#f6f2ff", "#ffdf9a", "#7f8fe0"), drake5: () => drake2("#4a4260", "#ff8a5a", "#d8304a"), heykel: () => drake2("#9aa3b6", "#bcc3d0", "#7a8398", true), ay, oburgok: oburgok2 };

// tools/model/firtina.ts
var { abs: abs5, hypot: hypot5, max: max5, min: min5, sin: sin4, cos: cos4, PI: PI4, atan2: atan24, pow: pow3, sqrt } = Math;
var dz = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));
var hal = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI4, i));
function oburgok3() {
  const de = R("#1a2434", { r: 0.4, m: 0.2 }), d2 = R("#0b0f18", { r: 0.5 }), ob = R("#0d1220", { r: 0.18, m: 0.35 }), km = R("#b9a983", { r: 0.5 }), kd = R("#7d6c50", { r: 0.55 }), ci = R("#3dffe0", { e: 1.3, r: 0.2 }), mo = R("#7a2dff", { e: 0.9, r: 0.3 }), et = R("#3a1330", { r: 0.35 }), kar = R("#020508", { r: 0.2 }), t9 = ton(0.09, 0.62, 1.4, 7);
  const yp = (z) => 24.4 - 17.4 * pow3(max5(0, min5(1, (6 - z) / 32)), 1.5), gv0 = SU(3, { f: (x, y, z) => {
    const an = atan24(y, x);
    return hypot5((hypot5(x, y) - 20.6 - 1.1 * sin4(an * 7 + 1)) / 7.4, (z - 7) / 9) * 7.4 - 7.4;
  }, b: [-31, 31, -31, 31, -3, 17] }, { f: (x, y, z) => smax((hypot5(x, y * 0.94) - yp(z)) * 0.85, max5(z - 6, -26 - z), 2), b: [-26, 26, -27, 27, -27, 7] }, E2([0, 13, -7], [13, 13, 13])), bog = { f: (x, y, z) => smax((hypot5(x, y) - 14 + max5(0, 4 - z) * 0.5) * 0.85, -15 - z, 1), b: [-15, 15, -15, 15, -16, 22] };
  const pl = kat(gv0, (x, y, z) => -z / 5.6 + 0.32 * sin4(atan24(y, x) * 9) + 0.22 * vn3(x * 0.3, y * 0.3, z * 0.3, 3), 1.9), gvd = X(pl, bog, 1.6), gz2 = [[0.42, 21.8, 3.1], [1.02, 22.6, 2.3], [2.62, 21.6, 3.5], [2.1, 23, 1.9], [3.9, 22.2, 2.2], [5.5, 22.4, 2.6], [4.72, 22.8, 1.7]], gk = (a, r, z) => [cos4(a) * r, sin4(a) * r, z];
  const c = [{ m: de, g: X(gvd, U(...gz2.map(([a, r, q2]) => E2(gk(a, r, 15.6), [q2 * 1.15, q2 * 1.15, 3]))), 1), c: 0.92, e: 0.2, to: t9 }, { m: ci, g: U(catlak({ f: gvd.f, b: [-29, 29, -29, 29, -25, 6] }, -0.35, 0.1, 0.04, 11, (x, y) => 9 - hypot5(x, y)), ...gz2.map(([a, r, q2]) => E2(gk(a, r, 14.2), [q2, q2, 1.9]))), c: 0.52, e: 0.09 }, { m: kar, g: U(...gz2.map(([a, r, q2]) => Mv(E2([0, 0, 0], [q2 * 0.24, q2 * 0.92, 1]), gk(a, r - 0.1, 15.7), [0, 0, a + 1.2]))), c: 0.3, e: 0.06 }, { m: ob, g: U(...gz2.map(([a, r, q2]) => bicak([gk(a - q2 * 0.085, r + 1.8, 13), gk(a - q2 * 0.02, r + q2 * 0.95, 17.4), gk(a + q2 * 0.1, r + 2.6, 12)], 1.7, 1.2, [cos4(a), sin4(a), 0.4], (t) => 0.35 + sin4(t * PI4) * 0.8))), c: 0.45, e: 0.09 }, { m: et, g: I(O(gv0, -0.5), (x, y, z) => max5(hypot5(x, y) - 16, -14.6 - z, z - 13), 0.4), c: 1, e: 0.3 }, { m: mo, g: U(E2([0, 0, -13], [11, 11, 3]), ...hal(9, (a, i) => T([[cos4(a) * 9, sin4(a) * 9, -11], [cos4(a + 0.4) * 11.6, sin4(a + 0.4) * 11.6, -3], [cos4(a + 0.7) * 13.4, sin4(a + 0.7) * 13.4, 6]], 0.8, 0.25))), c: 0.6, e: 0.14 }, { m: ci, g: E2([0, 0, -12], [6, 6, 3.6]), c: 0.6, e: 0.14 }];
  c.push({ m: km, g: U(...[0, 1, 2, 3].flatMap((j) => hal(17 - j * 2, (a0, i) => {
    const a = a0 + j * 0.37, L = (j ? 7 : 9.4) * (0.65 + rnd(i * 3 + j) * 0.7), r = 16.4 - j * 1.5, z = 13.4 - j * 5.6;
    return T([gk(a, r, z), gk(a + 0.05, r - L * 0.5, z + 1.8), gk(a + 0.1, r - L, z + (j ? 0.6 : 3.4))], 1.25 - j * 0.12, 0.1, () => 1, 3);
  }))), c: 0.5, e: 0.1, to: (x, y, z) => 0.5 + 0.6 * max5(0, min5(1, (18 - hypot5(x, y)) / 9)) });
  c.push({ m: km, g: U(...dz(13, (i, t) => {
    const a = -0.62 + t * (PI4 + 1.24), y0 = sin4(a), L = 15 + 15 * max5(0, y0) + rnd(i) * 6 * (i & 1 ? 1 : -0.4);
    return bicak([gk(a, 22, 4), gk(a, 28 + L * 0.22, 1 - L * 0.1), gk(a + (t - 0.5) * 0.12, 27 + L * 0.72, -9 - L * 0.3), gk(a + (t - 0.5) * 0.2, 24 + L, -20 - L * 0.55)], 2.9, 2, [cos4(a), sin4(a), 0.3], (q2) => 1.12 - q2 * 1.06, 4);
  })), c: 0.62, e: 0.13, to: (x, y, z) => 0.5 + 0.55 * max5(0, min5(1, (hypot5(x, y) - 24) / 18)) }, { m: kd, g: U(...dz(5, (i) => {
    const z = -3 - i * 4.6, r = yp(z) + 1.6;
    return U(...[-1, 1].map((s2) => T(dz(7, (_j, t) => {
      const a = PI4 / 2 + s2 * (0.26 + t * 2.2);
      return gk(a, r + 1.5 * sin4(t * PI4) + (t > 0.95 ? 1.4 : 0), z + 2.4 * t);
    }), 1.25 - i * 0.08, 0.5, () => 1, 2)));
  })), c: 0.55, e: 0.12 }, { m: d2, g: U(...dz(7, (i) => bicak([[0, yp(2 - i * 4) * 0.92, 2 - i * 4], [0, yp(2 - i * 4) + 5.4, -1.6 - i * 4.2], [0, yp(2 - i * 4) + 8.6 - i * 0.4, -8 - i * 4.2]], 2.6, 1.6, [1, 0, 0], (t) => 1.08 - t))), c: 0.55, e: 0.13 });
  const ce = bicak([[0, -2, 0], [0, 9, 4.6], [0, 21, 6.2], [0, 32, 2.6], [0, 38, -3]], 10.4, 4.4, [0, 0, 1], (t) => t < 0.16 ? 0.55 + t * 2.8 : 1.02 - pow3(max5(0, t - 0.16) / 0.84, 1.7) * 0.95, 5), ck = kat(ce, (x, y, z) => z < 1.6 + y * 0.16 ? y / 5.4 + abs5(x) * 0.09 : 0.1, 1.5), p = [{ m: de, g: ck, c: 0.74, e: 0.16, to: t9 }, { m: ci, g: U(levha(ce, 0.35, (x, y, z) => smax(abs5(abs5(x) - 0.7 - 0.5 * sin4(y * 0.55)) - 0.3 - 0.012 * y, max5(5 - y, y - 30, 3 - z + y * 0.05 - (y > 20 ? (y - 20) * 0.5 : 0)), 0.3)), ...dz(5, (i) => A2(E2([4.4 - i * 0.5, 8 + i * 4.4, 6 - abs5(i - 2.4) * 0.6], [0.95 - i * 0.08, 1.7 - i * 0.15, 1.4])))), c: 0.42, e: 0.08 }, { m: km, g: A2(U(...dz(9, (i, t) => {
    const y = 5 + i * 3.4, w = 9.6 - pow3(t, 1.7) * 7, L = 5.4 - t * 2 + rnd(i) * 1.8;
    return T([[w - 1.6, y, 3.4 + sin4(t * PI4) * 2], [w + 1.7, y + 1, 4.8 + sin4(t * PI4) * 2], [w + 0.6, y + 2.2, 4 + L + sin4(t * PI4) * 2]], 1.25 - t * 0.4, 0.1, () => 1, 3);
  }))), c: 0.44, e: 0.09, to: ton(0.4, 0.7, 1.12) }, { m: km, g: bicak([[0, 30, 2.6], [0, 37, 0.6], [0, 43, -1.4], [0, 48, 3]], 3, 2, [0, 0, 1], (t) => 1.1 - t), c: 0.46, e: 0.1 }, { m: d2, g: A2(U(...dz(4, (i) => bicak([[5 - i * 0.6, 6 + i * 6, 0.4 + i * 0.4], [9 - i * 0.8, 9 + i * 6, -3], [9.6 - i, 13.4 + i * 6, -7]], 1.7, 1, [0, 1, 1], (t) => 1.08 - t)))), c: 0.5, e: 0.12, uz: 0 }];
  const g1 = kat({ f: (x, y, z) => smax(hypot5(x, y) - 14.4 + abs5(z + 4.4) * 0.8, abs5(z + 4.6) - 5.6, 2), b: [-15, 15, -15, 15, -11, 2] }, (x, y, z) => -z / 4 + 0.2 * sin4(atan24(y, x) * 7), 1.5), sg2 = [{ m: de, g: g1, c: 0.9, e: 0.22, to: t9 }, { m: ci, g: Hk([0, 0, -9.7], 7.4, 1.5, 2), c: 0.7, e: 0.18 }, { m: km, g: U(bicak([[0, 11, -1], [0, 19, -4], [0, 24, -12]], 3.6, 1.8, [1, 0, 0], (t) => 1.1 - t), ...[-1, 1].flatMap((s2) => [bicak([[s2 * 11, 3, -2], [s2 * 18, 5, -5], [s2 * 22, 3, -14]], 2.7, 1.3, [0, 1, 0], (t) => 1.1 - t), bicak([[s2 * 9, -8, -2], [s2 * 13, -12, -5], [s2 * 13, -16, -12]], 2.2, 1.2, [s2, 1, 0], (t) => 1.1 - t)])), c: 0.62, e: 0.15, to: ton(0.2, 0.6, 1.1) }], uk2 = [{ m: km, g: bicak([[0, 0, -8], [0, 5, -20], [0, 4, -34], [0, -8, -46]], 8, 2.6, [1, 0, 0], (t) => 0.5 + sin4(t * 2.4) * 0.75 - t * 0.5), c: 0.6, e: 0.14 }, { m: ci, g: E2([0, 1.4, -15], [2.9, 4, 5]), c: 0.5, e: 0.14 }];
  const a1g = SU(1.6, C([0, 1, 0], [0, -27, 0], 4.4, 2.9), E2([0, -6, 0], [5, 6.4, 5]), E2([0, -18, 0.4], [4, 5.4, 4])), a1 = [{ m: de, g: kat(a1g, (x, y, z) => -y / 4.6 + 0.18 * sin4(atan24(z, x) * 5), 1.1), c: 0.66, e: 0.16, to: t9 }, { m: km, g: U(...dz(4, (i) => bicak([[0, -2 - i * 6, -3.6], [0, -1 - i * 6, -8.4 + i * 0.6], [0, 3.6 - i * 6, -11.4 + i]], 1.9, 1, [1, 0, 0], (t) => 1.08 - t)), ...dz(3, (i) => A2(bicak([[3.4, -6 - i * 6.4, 0], [7, -6.4 - i * 6.4, -0.6], [9, -2.6 - i * 6.4, -2]], 1.4, 0.8, [0, 0, 1], (t) => 1.08 - t)))), c: 0.5, e: 0.12 }, { m: ci, g: catlak(a1g, 0.1, 0.14, 0.03, 5), c: 0.5, e: 0.12, uz: 0 }], a2g = SU(1.4, C([0, 0, 0], [0, -21, 0], 3.1, 2), E2([0, -5, 0], [3.7, 5, 3.7])), a2 = [{ m: de, g: kat(a2g, (_x, y) => -y / 4, 0.9), c: 0.56, e: 0.14, to: t9 }, { m: ob, g: SU(1.2, E2([0, -24, 0], [5.2, 4, 5.2]), ...hal(4, (a) => C([cos4(a) * 3.4, -24, sin4(a) * 3.4], [cos4(a) * 7.6, -27, sin4(a) * 7.6], 2, 1.6))), c: 0.55, e: 0.12 }, { m: ci, g: U(E2([0, -27, 0], [3.4, 3, 3.4]), Hk([0, -20.4, 0], 3.3, 0.7)), c: 0.44, e: 0.1 }, { m: km, g: U(...hal(4, (a) => bicak([[cos4(a) * 7, -26, sin4(a) * 7], [cos4(a) * 11, -31.6, sin4(a) * 11], [cos4(a) * 9.6, -39, sin4(a) * 9.6], [cos4(a) * 3.4, -44.6, sin4(a) * 3.4]], 2.5, 1.5, [cos4(a), 0, sin4(a)], (t) => 1.12 - t)), bicak([[0, -4, -3], [0, -3, -7.6], [0, 1.6, -10.4]], 1.7, 0.9, [1, 0, 0], (t) => 1.08 - t)), c: 0.46, e: 0.1 }];
  const orak = (n, r, L, w, z) => [{ m: ob, g: U(...hal(n, (a) => bicak([gk(a - 0.06, r - 5, z), gk(a, r + L * 0.3, z + 1), gk(a + 0.16, r + L * 0.72, z), gk(a + 0.46, r + L, z - 3)], w, 1.5, [0, 0, 1], (t) => 0.5 + sin4(t * 2.3) * 0.8 - t * 0.42, 4))), c: 0.72, e: 0.16 }, { m: ci, g: U(...hal(n, (a) => T([gk(a - 0.04, r - 3, z + 1), gk(a, r + L * 0.3, z + 1.9), gk(a + 0.15, r + L * 0.7, z + 1)], 0.75, 0.2, () => 1, 3)), ...hal(n, (a) => E2(gk(a - 0.06, r - 6, z), [1.5, 1.5, 1.5]))), c: 0.5, e: 0.12 }];
  const ts = R("#5d5a5e", { r: 0.92 }), t2 = R("#40383a", { r: 0.95 }), ot = R("#3f5a31", { r: 0.98 }), tg = R("#83796c", { r: 0.9 }), ag2 = R("#2c211d", { r: 0.9 }), kb0 = dz(13, (i) => {
    const a = 0.2 + i % 5 / 4 * 2.75 + (i > 9 ? 0.3 : 0), z = -1 - floor4(i / 5) * 8.4 - rnd(i) * 3, r = yp(z) + 0.4, q2 = 4 + rnd(i + 4) * 3;
    return kaya(gk(a, r, z), [q2 * 1.15, q2, q2 * 1.2], i * 3 + 2, 0.35, 15);
  }), k0 = [{ m: ts, g: U(...kb0.filter((_, i) => i % 2 === 0)), c: 0.8, e: 0.22, to: ton(0.2, 0.7, 1.2) }, { m: t2, g: U(...kb0.filter((_, i) => i % 2)), c: 0.8, e: 0.22, to: ton(0.2, 0.8, 1.3) }];
  const dag = SU(1.6, kaya([0, 21, -15], [17, 10, 16], 5, 0.6, 26), kaya([-9, 27, -10], [8, 7, 8], 15, 0.4, 16), kaya([9.6, 26, -20], [7.6, 9, 7.4], 25, 0.4, 16), kaya([1, 32, -19], [7, 10, 7], 35, 0.4, 18)), kule = (x, z, y0, r, h, sd) => X({ f: (X1, Y2, Z) => {
    const q2 = hypot5(X1 - x, Z - z), a = atan24(Z - z, X1 - x), k = Math.round((Y2 - y0) / 1.7), s2 = abs5(Y2 - y0 - k * 1.7) < 0.13 ? 0.16 : 0, v = abs5(((a * r / 2 + (k & 1) * 0.5) % 1 + 1) % 1 - 0.5) < 0.05 ? 0.14 : 0;
    return max5(abs5(q2 - r + 0.7) - 0.7 + s2 + v, y0 - Y2, Y2 - y0 - h * (0.72 + 0.28 * sin4(a * 2.3 + sd) + 0.1 * sin4(a * 7))) * 0.8;
  }, b: [x - r - 0.4, x + r + 0.4, y0, y0 + h * 1.15, z - r - 0.4, z + r + 0.4] }, U(...hal(4, (a) => B([x + cos4(a) * r, y0 + h * 0.5, z + sin4(a) * r], [0.8, 1.5, 0.8], 0.2))), 0.1), k1 = [{ m: t2, g: { f: (x, y, z) => dag.f(x, y, z) - 0.5 * vn3(x * 0.5, y * 0.5, z * 0.5, 4), b: dag.b }, c: 0.85, e: 0.22, to: (x, y, z) => 0.7 + 0.5 * vn3(x * 0.3, y * 1.1, z * 0.3, 9) }, { m: ot, g: I(O(dag, 0.55), (x, y, z) => max5(29.4 - y + 2.4 * sin4(x * 0.5) * cos4(z * 0.6), -0.6 + 1.8 * vn3(x * 0.4, y * 0.4, z * 0.4, 2) - 1), 0.5), c: 0.8, e: 0.22 }, { m: tg, g: U(kule(-9, -10, 31, 4, 13, 1), kule(10, -20, 33, 3, 8, 4), ...dz(5, (i) => B([-3 + i * 2.6 + rnd(i), 30 + rnd(i + 2) * 2, -5 - rnd(i + 4) * 3], [1.2, 0.8 + rnd(i + 7), 0.9], 0.15, [rnd(i), rnd(i + 1), rnd(i + 2)]))), c: 0.5, e: 0.12 }, { m: ag2, g: U(...[[5, 33, -10], [-14, 29, -18], [2, 41, -20], [13, 31, -13]].map(([x, y, z], i) => U(T([[x, y - 2, z], [x + 0.8, y + 4, z], [x - 0.6 + rnd(i), y + 8.4, z + 1]], 0.8, 0.22, () => 1, 3), T([[x + 0.7, y + 3.4, z], [x + 3.4, y + 6.4, z - 1]], 0.4, 0.12), T([[x + 0.2, y + 5, z], [x - 3, y + 7.8, z + 1.6]], 0.38, 0.12))), ...dz(9, (i) => {
    const a = i * 0.7, x = cos4(a) * 14, z = -15 + sin4(a) * 13;
    return T([[x, 18, z], [x * 1.06, 12 - rnd(i) * 3, z], [x * 1.02, 6 - rnd(i + 3) * 7, z + 1]], 0.6, 0.12, () => 1, 3);
  })), c: 0.4, e: 0.1 }, { m: ci, g: catlak(dag, 0.12, 0.15, 0.03, 8, (_x, y) => y - 27), c: 0.55, e: 0.14 }];
  const B0 = [["core", null, [0, 0, 0]]], P = [["core", c]];
  for (let i = 0; i < 4; i++) {
    const k = i * PI4 / 2 + PI4 / 4;
    B0.push(["p" + i, "core", [cos4(k) * 20, sin4(k) * 20, 12]]);
    P.push(["p" + i, p, void 0, 1, [0, 0, k - PI4 / 2]]);
  }
  let q = "core";
  for (let i = 0; i < 7; i++) {
    B0.push(["s" + i, q, [0, 0, i ? -10 * (1 - i * 0.08) : -23]]);
    P.push(["s" + i, sg2, void 0, 0.86 - i * 0.1]);
    q = "s" + i;
  }
  P.push(["s6", uk2, void 0, 0.62]);
  for (let i = 0; i < 6; i++) {
    const k = -PI4 / 2 + (i - 2.5) * 0.55;
    B0.push(["a" + i, "core", [cos4(k) * 23, sin4(k) * 21, i % 2 ? 2 : -8]], ["b" + i, "a" + i, [0, -26, 0]]);
    P.push(["a" + i, a1], ["b" + i, a2]);
  }
  B0.push(["h0", "core", [0, 4, -10]], ["h1", "core", [0, 6, -20]], ["k0", "core", [0, 0, 0]], ["k1", "core", [0, 2, 0]]);
  P.push(["h0", orak(7, 40, 20, 4.4, 0)], ["h1", orak(9, 62, 30, 5.6, 0)], ["k0", k0], ["k1", k1]);
  return { b: B0, p: P, s: 0.3 };
}
var { floor: floor4 } = Math;
function ay2() {
  const ta = R("#8d8398", { r: 0.96, e: 0.07 }), kr = R("#12040c", { r: 0.6 }), gz2 = R("#ff1c2c", { e: 1.3, r: 0.2 }), gs = R("#ffb52a", { e: 1.5, r: 0.2 }), ds = R("#d9cba6", { r: 0.34, e: 0.05 }), et = R("#5e0f24", { r: 0.3, e: 0.06 }), kz = R("#ff3a2a", { e: 1.2, r: 0.4 }), S2 = 25;
  const cr = [[0.4, 0.3, 0.866, 7.4, 2.5], [-0.36, 0.27, 0.893, 5.9, 2.4]];
  for (let i = 0; i < 74; i++) {
    const u = rnd(i + 3) * 2 - 1, f = rnd(i + 40) * 2 * PI4, q = sqrt(1 - u * u), r = 1.2 + pow3(rnd(i + 80), 2.4) * 6.4, p = [cos4(f) * q, u, sin4(f) * q];
    if (p[2] > 0.5 && p[1] < 0.56 && p[1] > -0.5 && r > 2.4) continue;
    cr.push([...p, r, 1]);
  }
  const kure = { f: (x, y, z) => {
    const l2 = hypot5(x, y, z) || 1, nx = x / l2 * S2, ny = y / l2 * S2, nz = z / l2 * S2;
    let d = 1.5 * (vn3(nx * 0.13, ny * 0.13, nz * 0.13, 6) - 0.5) + 0.7 * (vn3(nx * 0.4, ny * 0.4, nz * 0.4, 16) - 0.5);
    for (const c of cr) {
      const q = hypot5(nx - c[0] * S2, ny - c[1] * S2, nz - c[2] * S2) / c[3];
      if (q > 1.5) continue;
      d += c[3] * 0.2 * (q < 1 ? c[4] * (q * q - 1) + 0.42 : 0.42 * pow3(1 - (q - 1) / 0.5, 2));
    }
    return (l2 - S2 - d) * 0.8;
  }, b: [-S2 - 2.6, S2 + 2.6, -S2 - 2.6, S2 + 2.6, -S2 - 2.6, S2 + 2.6] };
  const agz = (x) => -4 + x * x * 0.019 + 0.8 * sin4(x * 1.35 + 1) + 0.45 * sin4(x * 2.9), kop = E2([-15, 17, 3], [9.6, 9, 9]), ust = I(X(kure, kop, 0.5), (x, y, z) => z > -4 ? agz(x) - y : -9 - y, 0.4), bosl = { f: (x, y, z) => max5(hypot5(x, y * 1.05 + 4, z + 2) - 19.4, -9 - z), b: [-20, 20, -24, 16, -9, 20] }, kas = A2(SU(0.8, T([[2.6, 6.4, 24.4], [8.4, 12.6, 23], [15.6, 15.2, 16.4]], 2.2, 0.8), E2([4, 7.4, 23.6], [2.6, 1.8, 2]))), cts = damar(0.075, 0.02, 4), ct2 = damar(0.16, 0.014, 14);
  const isin = (x, y, z) => smin(cts(x, y, z), ct2(x, y, z), 0.2), yk = (x, y, z) => max5(-6 - z, min5(hypot5(x - 10, y - 7.4, z - 21), hypot5(x + 9, y - 6.8, z - 22), abs5(y - agz(x)) + 3, hypot5(x + 15, y - 17, z - 3)) - 13 - 5 * vn3(x * 0.2, y * 0.2, z * 0.2, 3)), dis = (n, z0, y0, sg2, L, r, sd) => U(...dz(n, (i, t) => {
    const x = (t - 0.5) * z0 * 1.84 + (rnd(i + sd) - 0.5) * 0.9, z = sqrt(max5(4, z0 * z0 - x * x)), l2 = L(i) * (0.7 + rnd(i * 5 + sd) * 0.6), y = agz(x) * (sg2 < 0 ? 1 : 0) + y0(i);
    return T([[x, y, z], [x * 1.02 + (rnd(i + sd + 9) - 0.5) * 0.8, y + sg2 * l2 * 0.55, z + 0.9], [x * 0.98 + (rnd(i + sd + 4) - 0.5) * 1.4, y + sg2 * l2, z - 0.4]], r * (0.8 + rnd(i + sd + 2) * 0.5), 0.1, () => 1, 3);
  }));
  const h = [{ m: ta, g: X(X(ust, bosl, 0.5), (x, y, z) => smax(isin(x, y, z), yk(x, y, z), 0.3), 0.3), c: 0.66, e: 0.09, to: (x, y, z) => 0.5 + 0.8 * vn3(x * 0.09, y * 0.09, z * 0.09, 12) * (0.8 + 0.4 * vn3(x * 0.5, y * 0.5, z * 0.5, 2)) }, { m: kz, g: I(O(X(ust, bosl, 0.2), -0.42), (x, y, z) => max5(isin(x, y, z) - 0.4, yk(x, y, z)), 0.2), c: 0.5, e: 0.1 }, { m: ta, g: kas, c: 0.42, e: 0.08, to: ton(0.3, 0.55, 1) }, { m: gz2, g: U(E2([10, 7.5, 18.9], [4.2, 3.4, 2.6]), E2([-8.9, 6.8, 20.4], [3.2, 2.7, 2.1])), c: 0.36, e: 0.06 }, { m: gs, g: U(E2([10.2, 7.4, 20.7], [1.9, 2.4, 1.2]), E2([-9, 6.7, 21.9], [1.5, 1.9, 1])), c: 0.26, e: 0.05 }, { m: kr, g: U(E2([10.3, 7.4, 21.8], [0.42, 2.1, 0.6]), E2([-9.1, 6.7, 22.8], [0.34, 1.7, 0.5])), c: 0.18, e: 0.04 }, { m: kz, g: I(O(kop, 0.5), (x, y, z) => hypot5(x, y, z) - S2 + 2.6, 0.6), c: 0.7, e: 0.18 }, { m: ta, g: U(...dz(7, (i) => kaya([-15 - 6 * rnd(i) - i * 0.5, 17 + (rnd(i + 3) - 0.4) * 11, 3 + (rnd(i + 6) - 0.5) * 13], [1 + rnd(i + 8) * 1.8, 1 + rnd(i + 9) * 1.6, 1.4], i + 4, 0.3, 12))), c: 0.4, e: 0.1, to: ton(0.4, 0.7, 1.1) }, { m: kr, g: X(E2([0, -1.5, -1], [22.4, 20.3, 22.2]), E2([0, -6, 17], [17, 11, 17]), 1.5), c: 0.9, e: 0.2, ic: true }, { m: et, g: U(T(dz(9, (i) => {
    const x = (i - 4) * 5;
    return [x, agz(x) + 1, sqrt(max5(4, 23.3 ** 2 - x * x - 12))];
  }), 1.8, 1.8, () => 1, 4), T(dz(7, (i) => {
    const x = (i - 3) * 5.4;
    return [x, agz(x) + 0.8, sqrt(max5(4, 19 ** 2 - x * x))];
  }), 1.7, 1.7, () => 1, 3)), c: 0.5, e: 0.1, to: ton(0.5, 0.6, 1.3) }, { m: ds, g: U(dis(17, 23.6, () => 0.9, -1, (i) => i % 4 === 1 ? 10.5 : 6.4, 1.35, 1), dis(13, 19.4, () => 0.8, -1, () => 5, 1.1, 21)), c: 0.34, e: 0.06, to: (x, y, z) => 0.5 + 0.6 * max5(0, min5(1, (agz(x) - y) / 5)) * (0.8 + 0.3 * vn3(x, y, z, 4)) }];
  const alt = I(O(kure, -0.35), (x, y, z) => y + (z < 0 ? 9.4 : 7.4 - x * x * 0.012 + max5(0, 6 - z) * 0.1 + 0.7 * sin4(x * 1.7)), 0.5), j = [{ m: ta, g: X(X(alt, bosl, 0.5), (x, y, z) => smax(isin(x, y, z), -6 - z, 0.3), 0.3), c: 0.66, e: 0.1, to: (x, y, z) => 0.48 + 0.8 * vn3(x * 0.09, y * 0.09, z * 0.09, 12) }, { m: kz, g: I(O(X(alt, bosl, 0.2), -0.42), (x, y, z) => max5(isin(x, y, z) - 0.4, -7 - z), 0.2), c: 0.5, e: 0.11 }, { m: et, g: U(I(E2([0, -14, 5], [13.6, 4.4, 14.6]), (x, y, z) => kure.f(x, y, z) + 1.8, 0.4), T([[0, -10, 2], [2, -8.4, 12], [-1, -9.4, 21], [-3, -12, 26], [-5, -17, 27]], 3.4, 0.7)), c: 0.6, e: 0.12, to: ton(0.5, 0.6, 1.3) }, { m: ds, g: U(dis(15, 22.4, () => -8.8, 1, (i) => i % 4 === 2 ? 9.4 : 5.6, 1.25, 41), dis(11, 18.4, () => -10, 1, () => 5, 1, 61)), c: 0.34, e: 0.06, to: (_x, y) => 0.5 + 0.6 * max5(0, min5(1, (y + 9.4) / 4.4)) }];
  return { b: [["hips", null, [0, 0, 0]], ["jaw", "hips", [0, 0, 0]]], p: [["hips", h], ["jaw", j]], s: 1 / 25 };
}
var FIR_N = { oburgok: [4e4, 9500], ay: [15e3, 3400] };

// tools/model/dev.ts
var { abs: abs6, hypot: hypot6, max: max6, min: min6, sin: sin5, cos: cos5, PI: PI5, atan2: atan25, exp: exp2, pow: pow4 } = Math;
var dz2 = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));
var hal2 = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI5, i));
var disR = R("#e4d9bd", { r: 0.38 });
var disK = R("#a8977a", { r: 0.5 });
var kara2 = R("#08080c", { r: 0.5 });
var disler = (n, p, L, r, y = -1, ic = 0) => U(...dz2(n, (i, t) => {
  const a = p(t), l2 = L(t, i);
  return T([a, [a[0] - ic * 0.3, a[1] + y * l2 * 0.55, a[2] + 0.25], [a[0] - ic, a[1] + y * l2, a[2] - 0.15]], r, r * 0.1, () => 1, 2);
}));
function buzboynuz2() {
  const ku = R("#46586f", { r: 0.9, m: 0.07 }), ku2 = R("#1f2c44", { r: 0.9, m: 0.07 }), bz = R("#8fcbe0", { r: 0.08, e: 0.1 }), bk = R("#2f6a90", { r: 0.1, e: 0.05 }), is = R("#5ff2ff", { e: 1.25, r: 0.1 }), km = R("#cfd0c6", { r: 0.6 }), kb2 = R("#1c2a3c", { r: 0.45 }), t1 = (x, y, z) => (0.62 + 0.5 * max6(0, min6(1, (y + 6) / 14))) * (0.86 + 0.3 * vn3(x * 0.5, y * 0.2, z * 0.5, 4));
  const gv2 = SU(3, E2([0, 1.2, 8], [8.2, 9, 8]), E2([0, -0.4, -1], [6.2, 6.8, 9.6]), E2([0, 0.6, -9.4], [6.2, 6.8, 6.4]), E2([0, 7, 6], [5.4, 5.4, 6.6]), A2(E2([5.6, -0.4, 8.4], [3.6, 6.4, 4.8])), A2(E2([4.6, -1.4, -9.4], [3.4, 5.8, 5]))), pt = post2(gv2, 130, 5.6, 1.25, { sd: 3 }), sr = (i, t) => {
    const z = 11 - i * 2.9, y = 11.6 - abs6(z - 5) * 0.33 - (z < -4 ? 0.6 : 0), L = 3.2 + 6.6 * sin5(min6(1, t * 1.25 + 0.16) * PI5) + rnd(i) * 1.6;
    return kristal([(rnd(i + 5) - 0.5) * 1.6, y - 2.4, z], [(rnd(i + 9) - 0.5) * 4.4, y + L, z - 2.6 - t * 2], 1.5 + L * 0.09);
  };
  const b = [{ m: ku, g: pt, c: 0.46, e: 0.09, to: t1 }, { m: bz, g: U(...dz2(9, sr), A2(U(...dz2(8, (i, t) => {
    const z = 10.4 - i * 2.8, y = 9.6 - abs6(z - 5) * 0.34;
    return kristal([2.6, y - 2.4, z], [5.4 + rnd(i + 20) * 3, y + 2.2 + rnd(i + 30) * 4.6, z - 2.4 - t], 1.05 + rnd(i + 3) * 0.5);
  })))), c: 0.34, e: 0.06 }, { m: bk, g: A2(U(...[[8.6, 11], [-9.4, 9]].flatMap(([cz2, n2], w) => dz2(n2, (i) => {
    const a = i * 2.4, q = Math.sqrt((i + 0.5) / n2), X0 = 5.4 - w * 0.9 + q * 1.4, y = 5 - w * 1.4 + cos5(a) * q * 3.6, z = cz2 + sin5(a) * q * 4.2, L = 6.4 - q * 2.6 + rnd(i + w * 9) * 1.6;
    return kristal([X0 - 1.6, y - 1.2, z], [X0 + 3.4 + rnd(i + 5) * 1.4, y + L * 0.72, z - 2.4 - rnd(i) * 1.4], 1.75 - q * 0.5, 6, 0.5);
  })))), c: 0.34, e: 0.05, to: ton(0.4, 0.8, 1.25) }, { m: is, g: U(I({ f: catlak(gv2, 0.5, 0.22, 0.035, 9).f, b: [-7, 7, -9, 5, 9, 17.4] }, (_x, y) => max6(y - 4.5, -7 - y), 0.2), E2([0, -0.6, 15.6], [1.9, 2.6, 1.6])), c: 0.3, e: 0.06 }, { m: bz, g: A2(U(...dz2(7, (i, t) => {
    const z = 13 - i * 3.6;
    return kristal([4.2 - abs6(z) * 0.06, -5.2, z], [4.4 - abs6(z) * 0.1 + rnd(i) - 0.5, -9.6 - rnd(i + 2) * 3.2, z - 0.4], 0.75, 6, 0.8);
  }))), c: 0.26, e: 0.06, uz: 0 }, { m: ku2, g: SU(0.4, ...dz2(5, (i, t) => T([[(i - 2) * 0.8, 2.4, -14.6], [(i - 2) * 1.7, -0.6, -17.6 - rnd(i)], [(i - 2) * 2, -5.4 - rnd(i + 4) * 2, -17.4]], 1.3, 0.15))), c: 0.34, e: 0.08, to: t1 }];
  const bo = SU(1.4, C([0, -1, -3], [0, 7.4, 4.4], 6, 4.2), E2([0, 1, 1], [5.4, 5.6, 5.6])), ye = SU(0.35, ...hal2(22, (a, i) => {
    const s2 = sin5(a), c = cos5(a), y = 5.2 - 0.4 * c;
    return T([[s2 * 4.2, y, 2.4 + c * 3.6], [s2 * 6.4, y - 3.4, 1.6 + c * 5.6], [s2 * 7.4, y - 8.4 - rnd(i) * 3.4 - (c > 0 ? 3 : 0), 0.8 + c * 6]], 1.35, 0.12);
  }), ...hal2(17, (a, i) => {
    const s2 = sin5(a), c = cos5(a);
    return T([[s2 * 3.8, 8, 4 + c * 3], [s2 * 6.2, 5.6, 3.2 + c * 5], [s2 * 6.8, 1.2 - rnd(i + 9) * 2.6, 2.4 + c * 5.6]], 1.2, 0.12);
  })), n = [{ m: ku, g: post2(bo, 40, 4.4, 1.15, { sd: 5 }), c: 0.42, e: 0.1, to: t1 }, { m: ku2, g: ye, c: 0.36, e: 0.08, to: (x, y, z) => 0.8 + 0.75 * max6(0, min6(1, (-2 - y) / 6)) + 0.2 * vn3(x, y * 0.3, z, 2) }, { m: bz, g: U(...hal2(11, (a, i) => {
    const s2 = sin5(a), c = cos5(a);
    return c < -0.35 ? kristal([s2 * 4, 6, 3 + c * 3], [s2 * 7.4, 10.4 + rnd(i) * 3, 0.6 + c * 6], 1.1) : kristal([s2 * 7, -4.4 - rnd(i) * 2, 1 + c * 6], [s2 * 7, -8.6 - rnd(i + 3) * 3, 1 + c * 6], 0.55, 6, 0.8);
  })), c: 0.28, e: 0.06, uz: 0 }];
  const kf = SU(1.1, E2([0, 1.6, 0.4], [4.1, 3.9, 4.4]), C([0, 1.2, 3], [0, -0.4, 10.6], 2.7, 1.65), A2(C([2.6, 1.1, 2.4], [1.7, 0.1, 8.4], 1.15, 0.7))), oy = A2(E2([2.05, 2, 4.9], [1.25, 1.05, 1.7])), kt = X(X(kf, oy, 0.5), A2(E2([0.6, 0.4, 11.7], [0.42, 0.75, 1.6])), 0.25), br = A2(T([[0.5, 3.5, 6.6], [2.3, 4.1, 5.4], [4.3, 3.2, 2.6]], 0.95, 0.55)), by = (s2, r) => T(s2, r, r * 0.34);
  const boy = A2(SU(0.35, by([[2, 4.4, 0.6], [5, 7.4, -1.4], [9.6, 9.4, -1.8], [13.6, 13, 0.4], [15, 19.6, 3.4]], 1.75), by([[4.4, 7, -1.1], [5, 11, 0.8], [4.8, 16.4, 3.7]], 1), by([[8, 9, -1.8], [9.4, 13.4, -0.4], [9.4, 19, 2.9]], 1.05), by([[11.4, 10.8, -0.9], [15.6, 12, -2.6], [20.3, 16.4, -2]], 0.95), by([[3.6, 6, 0], [4.8, 6.8, 3.4], [5.2, 9.4, 6]], 0.8)));
  const h = [{ m: km, g: SU(0.45, kt, br), c: 0.27, e: 0.05, to: (x, y, z) => (0.62 + 0.42 * max6(0, min6(1, (y + 2) / 6))) * (0.8 + 0.3 * vn3(x * 0.8, y * 0.8, z * 0.5, 7)) }, { m: is, g: U(A2(E2([2.2, 2, 4.9], [0.95, 0.72, 1.05])), catlak({ f: SU(0.45, kt, br).f, b: [-3, 3, 2, 6.4, 1, 8] }, 0.06, 0.42, 0.03, 5, (x) => 0.6 - abs6(x))), c: 0.18, e: 0.04 }, { m: kb2, g: boy, c: 0.3, e: 0.06, to: (x, y, z) => 0.75 + 0.16 * sin5(y * 1.6 + x * 0.7) + max6(0, y - 9) * 0.09 }, { m: bz, g: A2(U(kristal([14.8, 16.4, 2.3], [15.4, 23.6, 5], 1.05), kristal([9.4, 15.8, 1.2], [9.6, 21.4, 4.2], 0.9), kristal([18.4, 14, -2.2], [22, 18.6, -1.7], 0.82), kristal([4.85, 13.6, 2.3], [4.6, 18.4, 5], 0.82), kristal([7, 8.6, -1.8], [7.4, 12.4, -4], 0.8), kristal([12, 11.6, -0.6], [13, 15, -3], 0.7))), c: 0.25, e: 0.05 }, { m: bz, g: U(kristal([0, 4, 3.4], [0, 11.6, 1.6], 1.1), A2(kristal([1.4, 4.2, 2.6], [2.4, 9.6, 0.8], 0.8))), c: 0.26, e: 0.05 }, { m: disR, g: A2(U(disler(7, (t) => [1.4 + t * 1.2, -0.9 + t * 0.3, 10.6 - t * 7], (t, i) => i === 1 ? 4.6 : 1.5 + rnd(i) * 0.9, 0.48), T([[2.6, -0.4, 7.4], [4.4, -1.6, 9], [4.6, -4.8, 10.4]], 0.7, 0.07))), c: 0.18, e: 0.045 }, { m: ku2, g: SU(0.3, ...hal2(13, (a, i) => {
    const s2 = sin5(a), c = cos5(a);
    return c > 0.3 ? E2([0, 2, 0], 1) : T([[s2 * 3, 3.6, c * 2.6], [s2 * 5, 1.6, c * 4.6 - 0.6], [s2 * 5.6, -3 - rnd(i) * 2.4, c * 5 - 1]], 1.1, 0.12);
  })), c: 0.32, e: 0.08, to: t1 }];
  const ce = X(SU(0.7, A2(C([2.2, -0.4, -2.4], [1, -1, 5.4], 1.35, 0.85)), E2([0, -1.2, 5], [1.7, 1, 2])), E2([0, 0.6, 2], [1.3, 1.4, 6]), 0.3), j = [{ m: km, g: ce, c: 0.24, e: 0.05, to: ton(0.5, 0.66, 0.98) }, { m: disR, g: A2(U(disler(6, (t) => [1.1 + t * 1.1, -0.4, 6 - t * 6.6], (t, i) => 1.2 + rnd(i + 8) * 0.9, 0.4, 1), T([[1.7, -0.8, 5], [3.4, 0.2, 6.8], [3.7, 4.2, 7.4]], 0.75, 0.07))), c: 0.18, e: 0.045 }, { m: bz, g: U(...dz2(9, (i, t) => {
    const x = (t - 0.5) * 4.4;
    return kristal([x, -1.2, 5.6 - abs6(x) * 1.6], [x * 1.1, -5.6 - 4.4 * cos5(x * 0.6) - rnd(i), 5.2 - abs6(x) * 1.4], 0.62, 6, 0.8);
  })), c: 0.22, e: 0.05 }];
  const cz = (L, uy) => [{ m: ku, g: post2(SU(1, E2([0, -0.6, 0], [3.3, 5.4, 4.1]), C([0, -3, 0], [0, -L, 0.1], 2.9, 2.2)), 34, 4.4, 1.05, { sd: uy + 7 }), c: 0.4, e: 0.09, to: t1 }, { m: bk, g: uy ? U(...dz2(3, (i) => bicak([[2.4, 2 - i * 2.6, 0.6], [4.4, 0.6 - i * 2.6, 0.2], [5.6, 2.2 - i * 2.4, -1.4]], 1.7, 0.55, [0, 0.6, 1], (t) => 1.05 - t))) : E2([0, -3, 0], 0.2), c: 0.26, e: 0.06, uz: 0 }];
  const ay3 = kes9(SU(0.8, C([0, 0, 0], [0, -6.6, 0.2], 2.35, 1.95), E2([0, -8, 1.2], [2.9, 2, 3.8]), ...[-1.7, -0.6, 0.6, 1.7].map((x) => E2([x, -8.4, 4], [0.85, 1.1, 1.5]))), -9.4), kl = [{ m: ku2, g: kes9(post2(ay3, 22, 3, 0.75, { sd: 9, kos: (_x, y) => y > -7.4 }), -9.4), c: 0.34, e: 0.08, to: ton(0.4, 0.75, 1.2) }, { m: ku, g: SU(0.3, ...hal2(11, (a, i) => T([[sin5(a) * 2.2, -3.4, cos5(a) * 2.2], [sin5(a) * 3.3, -5, cos5(a) * 3.3], [sin5(a) * 3.6, -7.8 - rnd(i) * 0.8, cos5(a) * 3.8]], 0.95, 0.12, () => 1, 3))), c: 0.32, e: 0.09, to: t1 }, { m: bk, g: U(...[[0, 1], [-1.3, 0.8], [1.3, 0.8], [-0.7, 0.62], [0.7, 0.62]].map(([x, q], i) => kristal([x, -0.6 - i * 0.5, 1.7], [x * 1.9, 2.4 * q + 1.4 - i * 0.7, 5.2 - abs6(x) * 0.8], 1.05 * q + 0.2, 6, 0.6)), ...[-1.1, 0, 1.1].map((x, i) => kristal([x, -2, 2], [x * 1.5, -5.6 - (i & 1) * 1.2, 3.6], 0.85, 6, 0.7))), c: 0.24, e: 0.05 }, { m: kb2, g: U(...[-1.8, -0.6, 0.6, 1.8].map((x) => T([[x, -8, 5], [x * 1.1, -8.1, 6.4], [x * 1.15, -9.2, 7.6]], 0.62, 0.08))), c: 0.18, e: 0.045 }];
  const F1 = cz(7.4, 1), K1 = cz(7.4, 0), P = [["hips", b], ["neck", n], ["head", h], ["jaw", j]];
  for (const s2 of ["R", "L"]) P.push(["legF" + s2, F1], ["legB" + s2, K1], ["shinF" + s2, kl], ["shinB" + s2, kl]);
  return { b: [["hips", null, [0, 20, 0]], ["neck", "hips", [0, 3, 11]], ["head", "neck", [0, 8, 6]], ["jaw", "head", [0, -1.5, 3]], ["legFR", "hips", [-6, -3.4, 8.5]], ["shinFR", "legFR", [0, -7.4, 0]], ["legFL", "hips", [6, -3.4, 8.5]], ["shinFL", "legFL", [0, -7.4, 0]], ["legBR", "hips", [-5, -3.4, -9]], ["shinBR", "legBR", [0, -7.4, 0]], ["legBL", "hips", [5, -3.4, -9]], ["shinBL", "legBL", [0, -7.4, 0]]], p: P, s: 0.17 };
}
function akrepsah2() {
  const kt = R("#1d1b2a", { r: 0.28, m: 0.42 }), k2 = R("#0f0e18", { r: 0.4, m: 0.3 }), al = R("#c4933a", { r: 0.28, m: 0.9 }), alk = R("#7a5520", { r: 0.42, m: 0.8 }), zh = R("#2fffae", { e: 1.2, r: 0.15 }), km = R("#cdbd97", { r: 0.6 }), tk = ton(0.3, 0.72, 1.3);
  const g0 = SU(1.8, E2([0, 0.4, 5], [7.4, 4.4, 9.4]), E2([0, 0.4, -7], [5.9, 4, 8])), un = (x, _y, z) => -z / 3.4 + abs6(x) * 0.07 + 0.3, zg = kat(g0, un, 1.15), kn = (x, y, z) => {
    const q2 = un(x, y, z), t = q2 - Math.floor(q2);
    return max6(0.8 - t, 0.6 - y);
  };
  const gn = Mv(U(I(Hk([0, 0, 0], 7.4, 0.95, 2), (x, y) => y - 6.4 + x * 0.9 - 1, 0.2), I(Hk([0, 0, 0], 5.4, 0.4, 2), (x, y) => y - 9 + x, 0.2), ...hal2(13, (a, i) => i === 1 || i === 2 ? E2([0, -7, 0], 0.4) : bicak([[sin5(a) * 7.6, cos5(a) * 7.6, 0], [sin5(a) * 9.6, cos5(a) * 9.6, 0], [sin5(a) * (11.4 + i % 2 * 1.8), cos5(a) * (11.4 + i % 2 * 1.8), 0]], 1, 0.36, [0, 0, 1], (t) => 1.05 - t)), A2(T([[0, -7, 0], [1.2, -9.4, 0.6], [2.6, -11.4, 1.6]], 1, 0.9))), [0, 14.8, -3], [-0.16, 0, 0]);
  const b = [{ m: kt, g: zg, c: 0.44, e: 0.07, to: tk }, { m: al, g: { f: levha(zg, 0.2, kn, 0.12).f, b: [-9, 9, 0.4, 7, -16, 15.6] }, c: 0.28, e: 0.05 }, { m: al, g: gn, c: 0.26, e: 0.05, to: ton(0.5, 0.72, 1.1) }, { m: zh, g: U(Mv(kristal([0, -3.4, 0], [0, 4.2, 0], 1.6, 6, 0.45), [0, 14.8, -3], [-0.16, 0, 0]), A2(U(...dz2(6, (i, t) => E2([5.4 - t * 1.6, 2.4 - t * 0.2, 9 - i * 4], [0.6, 0.5, 0.85]))))), c: 0.24, e: 0.05 }, { m: k2, g: A2(U(...dz2(6, (i, t) => bicak([[5.2 - t, 1.6, 10 - i * 4.4], [8.6 - t * 1.4, 2.6, 8.8 - i * 4.4], [11 - t * 2, 5.6 - t, 6.4 - i * 4.4]], 1.5, 0.6, [0, 1, 0.3], (q2) => 1.05 - q2)))), c: 0.3, e: 0.06 }, { m: k2, g: U(...dz2(5, (i, t) => bicak([[0, 3.6, -2 - i * 2.6], [0, 7 - t * 2, -4 - i * 2.6], [0, 8.4 - t * 3, -6.8 - i * 2.4]], 1.5, 0.6, [1, 0, 0], (q2) => 1.05 - q2))), c: 0.3, e: 0.06 }, { m: km, g: U(...[[-4.2, 6.2], [4, 3.4], [-3, -6.4]].map(([x, z], i) => {
    const y = 4.8 - i * 0.4;
    return X(SU(0.35, E2([x, y, z], [1.25, 1.15, 1.3]), E2([x, y - 0.7, z + 0.9], [0.8, 0.6, 0.7])), U(E2([x - 0.45, y + 0.05, z + 1.15], [0.34, 0.36, 0.5]), E2([x + 0.45, y + 0.05, z + 1.15], [0.34, 0.36, 0.5])), 0.08);
  })), c: 0.17, e: 0.04, uz: 0 }];
  const hg = SU(1, E2([0, 0.2, 0], [4.4, 3, 4]), E2([0, 0.8, 2.4], [3.2, 2.4, 2.6])), h = [{ m: kt, g: hg, c: 0.3, e: 0.06, to: tk }, { m: al, g: X(plak(hg, 0.3, (x, y, z) => smax(max6(0.6 - z, -1.6 - y + abs6(x) * 0.5), abs6(x) - 3 - y * 0.1, 0.2), 0.3, 0.1), A2(U(E2([1.3, 1.7, 4.5], [0.85, 0.5, 1]), E2([2.4, 1.1, 3.6], [0.5, 0.4, 1]), E2([0.8, 0.5, 4.8], [0.42, 0.3, 0.8]))), 0.15), c: 0.2, e: 0.045 }, { m: zh, g: A2(U(E2([1.25, 1.7, 4.1], [0.68, 0.4, 0.5]), E2([2.35, 1.1, 3.3], [0.44, 0.34, 0.5]), E2([0.8, 0.5, 4.5], [0.34, 0.24, 0.4]))), c: 0.14, e: 0.03 }, { m: al, g: U(A2(bicak([[2.6, 1.4, 1.4], [5.4, 3.8, -0.4], [5.2, 8, -2.4]], 2.1, 0.4, [0.4, 0, 1], (t) => 0.5 + sin5(t * 2.7) * 0.8)), bicak([[0, 2.6, 2.8], [0, 5.6, 2.8], [0, 8.6, 0.6]], 1.1, 0.8, [0, 0, 1], (t) => 1.1 - t)), c: 0.22, e: 0.05 }, { m: k2, g: A2(SU(0.3, C([1.4, -1.2, 3], [1.9, -2, 5.4], 1.1, 0.8), T([[1.9, -2, 5.4], [2, -3.2, 7], [0.9, -4.8, 7.2]], 0.75, 0.1), T([[2.6, -1.2, 2.6], [4, -2, 5], [2.8, -3, 7.6]], 0.5, 0.1))), c: 0.2, e: 0.05 }];
  const l1 = [{ m: kt, g: SU(0.6, C([-0.4, 0, 0], [8, 0, 0], 1.55, 1.2), E2([3.6, 0.5, 0], [3.8, 1.3, 1.6])), c: 0.26, e: 0.06, to: tk }, { m: al, g: U(Hk([1.2, 0, 0], 1.55, 0.3, 0), Hk([7.2, 0, 0], 1.35, 0.3, 0)), c: 0.2, e: 0.05, uz: 0 }, { m: k2, g: U(...dz2(3, (i) => bicak([[2 + i * 2.2, 1, 0], [1.8 + i * 2.2, 3, 0], [0.8 + i * 2.2, 4.4 - i * 0.4, 0]], 0.9, 0.4, [0, 0, 1], (t) => 1.05 - t))), c: 0.2, e: 0.05, uz: 0 }], l2 = [{ m: kt, g: bicak([[-1, 0, 0], [5, 1.4, 0], [12, 1, 0], [18.4, -0.4, 0]], 1.9, 1.1, [0, 0, 1], (t) => t < 0.1 ? 0.7 + t * 3 : 1.08 - t * 0.95), c: 0.26, e: 0.06, to: tk }, { m: al, g: U(E2([0, 0, 0], [1.75, 1.5, 1.6]), Hk([6, 1.2, 0], 1.45, 0.28, 0)), c: 0.22, e: 0.05 }];
  const c1 = [{ m: kt, g: SU(0.6, C([0, 0, -0.6], [0, 0.4, 8], 2.3, 1.9), E2([0, 0.8, 4], [2.9, 2.2, 3.8])), c: 0.3, e: 0.06, to: tk }, { m: al, g: plak(E2([0, 0.8, 4], [2.9, 2.2, 3.8]), 0.3, (_x, y, z) => max6(1.2 - y, abs6(z - 4) - 2.8), 0.3, 0.1), c: 0.24, e: 0.05 }, { m: k2, g: A2(bicak([[2, 1.4, 4], [4, 2.6, 3.4], [5, 5, 2]], 1, 0.45, [0, 0, 1], (t) => 1.05 - t)), c: 0.22, e: 0.06, uz: 0 }];
  const ka = SU(1.2, E2([0, 0.2, 4], [4.6, 3.7, 5.4]), T([[1.8, 0, 7], [4.4, 0.2, 11], [4.6, 0.2, 15], [1.4, 0.1, 19.4]], 2.4, 0.3)), c2 = [{ m: kt, g: kat(ka, (x, y, z) => z / 4.6 + abs6(y) * 0.08, 0.6), c: 0.34, e: 0.06, to: tk }, { m: al, g: U(plak(E2([0, 0.2, 4], [4.6, 3.7, 5.4]), 0.5, (x, y, z) => max6(1.6 - y + abs6(x) * 0.2, abs6(z - 3.6) - 3.2), 0.4, 0.15), Hk([0, 0.2, 0.4], 2.9, 0.5, 2)), c: 0.26, e: 0.05 }, { m: zh, g: U(E2([0, 3.9, 4], [1.2, 0.8, 1.6]), catlak({ f: ka.f, b: [-1, 7, -3, 3.6, 6, 17] }, 0.34, 0.4, 0.035, 3, (_x, y) => 0.3 - y)), c: 0.22, e: 0.05 }, { m: disK, g: U(...dz2(6, (i, t) => T([[3.2 + sin5(t * 2.6) * 0.8, 0.1, 9 + i * 1.7], [1.9 + sin5(t * 2.6) * 0.8, 0.1, 9.6 + i * 1.7]], 0.8 - t * 0.3, 0.1))), c: 0.2, e: 0.05 }];
  const c3 = [{ m: kt, g: T([[0, 0, -1], [-2.2, 0.1, 3], [-2.4, 0.1, 7], [0.6, 0, 11]], 1.9, 0.22), c: 0.3, e: 0.06, to: tk }, { m: disK, g: U(...dz2(5, (i, t) => T([[-1.2 + t * 0.8, 0, 2 + i * 1.7], [0.4 + t * 0.6, 0, 2.6 + i * 1.7]], 0.7 - t * 0.25, 0.1))), c: 0.2, e: 0.05, uz: 0 }, { m: al, g: Hk([-1, 0, 0.8], 1.9, 0.4, 2), c: 0.22, e: 0.05, uz: 0 }];
  const q = (i) => {
    const w = 3 - i * 0.32;
    return [{ m: kt, g: SU(0.5, E2([0, 3.2, 0.2], [w, 3.9, w]), E2([0, 5.4, 0.3], [w * 1.12, 1.6, w * 1.1])), c: 0.3, e: 0.06, to: tk }, { m: zh, g: C([0, 6.8, 0], [0, 7.6, 0], w * 0.72), c: 0.3, e: 0.08 }, { m: al, g: U(Hk([0, 5.9, 0.2], w * 1.12, 0.42), Hk([0, 0.9, 0.1], w * 0.86, 0.3)), c: 0.24, e: 0.05 }, { m: k2, g: U(bicak([[0, 4.6, -w], [0, 6.6, -w - 2.4], [0, 9.6, -w - 3.4]], 1.3, 0.6, [1, 0, 0], (t) => 1.05 - t), A2(bicak([[w * 0.9, 4.8, -0.6], [w + 1.8, 6, -1.6], [w + 2.4, 8, -2.4]], 0.9, 0.4, [0, 0, 1], (t) => 1.05 - t))), c: 0.24, e: 0.06 }];
  };
  const t4 = [{ m: kt, g: X(SU(0.8, E2([0, 3.4, 0], [3.5, 4, 3.5]), T([[0, 6.4, -0.8], [0, 10, -1.2], [0, 13, 1.8], [0, 12.4, 6.4]], 2, 0.14)), U(...hal2(6, (a) => E2([sin5(a) * 3.6, 3.2, cos5(a) * 3.6], [1.25, 2.3, 1.25]))), 0.3), c: 0.3, e: 0.05, to: tk }, { m: zh, g: E2([0, 3.3, 0], [2.95, 3.4, 2.95]), c: 0.34, e: 0.07 }, { m: al, g: U(Hk([0, 7, -0.7], 2.1, 0.5), Hk([0, 0.4, 0], 2.2, 0.5), A2(bicak([[1.6, 8, -1], [4.6, 9.6, -0.6], [4.4, 12.6, 1.6]], 1.1, 0.4, [0, 0, 1], (t) => 1.05 - t))), c: 0.22, e: 0.05 }];
  const P = [["hips", b], ["head", h], ["t0", q(0)], ["t1", q(1)], ["t2", q(2)], ["t3", q(3)], ["t4", t4]], K2 = [["hips", null, [0, 10, 0]], ["head", "hips", [0, 1, 13]]];
  for (let i = 0; i < 3; i++) for (const s2 of ["R", "L"]) {
    K2.push([`l${i}${s2}`, "hips", [s2 === "R" ? -5.5 : 5.5, -1, 6.5 - i * 6]], [`l${i}${s2}2`, `l${i}${s2}`, [8, 0, 0]]);
    P.push([`l${i}${s2}`, l1], [`l${i}${s2}2`, l2]);
  }
  for (const s2 of ["R", "L"]) {
    K2.push(["c1" + s2, "hips", [s2 === "R" ? -5.8 : 5.8, 0, 12]], ["c2" + s2, "c1" + s2, [0, 0, 8]], ["c3" + s2, "c2" + s2, [-1.8, 0, 8.5]]);
    P.push(["c1" + s2, c1], ["c2" + s2, c2], ["c3" + s2, c3]);
  }
  for (let i = 0; i < 5; i++) K2.push(["t" + i, i ? "t" + (i - 1) : "hips", i ? [0, 7, 0] : [0, 1.5, -13]]);
  return { b: K2, p: P, s: 0.17 };
}
function kozkabuk2() {
  const bz = R("#2c2526", { r: 0.9 }), b2 = R("#4a3d3a", { r: 0.92 }), de = R("#5b3f36", { r: 0.8 }), lv = R("#ff6a14", { e: 1.35, r: 0.4 }), sr = R("#ffc23a", { e: 1.5, r: 0.3 }), ob = R("#17131c", { r: 0.16, m: 0.25 }), tb = ton(0.22, 0.66, 1.3);
  const vol = G3([[0, 13.2, 14.4], [5, 11, 12], [9.6, 6.4, 7], [13.4, 3.6, 3.9], [14.6, 3.3, 3.6]], 2, 0.4), kub = SU(1.2, kaya([0, 4, 0], [15.4, 10.4, 18], 3, 0.7, 30), Mv(vol, [0, 4, -1]), kaya([8.6, 8, 8.6], [5.4, 6.4, 5], 11, 0.4), kaya([-8.8, 7.4, 7.6], [5, 7, 5.4], 21, 0.4), kaya([-7.4, 8, -9.4], [5.4, 6, 5.2], 31, 0.4), kaya([7.6, 7, -10], [5, 5.6, 5], 41, 0.4)), kr = E2([0, 20, -1], [2.9, 6, 3.1]), kab = X({ f: (x, y, z) => kub.f(x, y, z) - 0.55 * (vn3(x * 0.5, y * 0.5, z * 0.5, 8) - 0.5), b: kub.b }, kr, 0.5), ck = (x, y, z) => min6(damar(0.17, 0.035, 6)(x, y, z), damar(0.3, 0.026, 16)(x, y, z)), cks = (x, y, z) => max6(ck(x, y, z), y - 17.4);
  const b = [{ m: de, g: SU(2, E2([0, -2, 0], [12.4, 6, 17]), A2(E2([9.6, -2, 9.6], [4.6, 5, 5])), A2(E2([9.4, -2, -10.6], [4.4, 5, 5]))), c: 0.7, e: 0.16, to: tb }, { m: bz, g: I(X(kab, (x, y, z) => cks(x, y, z) - 0.1, 0.35), (x, _y, z) => -1.2 + 0.8 * sin5(x * 1.1) * cos5(z * 0.9) - _y, 0.4), c: 0.56, e: 0.1, to: (x, y, z) => tb(x, y, z) * (0.75 + 0.035 * y) }, { m: lv, g: I(O(kab, -0.42), (x, y, z) => max6(cks(x, y, z) - 0.5, -0.8 - y), 0.2), c: 0.52, e: 0.11 }, { m: sr, g: U(E2([0, 16.6, -1], [2.9, 1.2, 3.1]), ...hal2(5, (a, i) => T([[sin5(a) * 3.3, 18.2, cos5(a) * 3.6 - 1], [sin5(a) * 5, 15, cos5(a) * 5.6 - 1], [sin5(a) * 9 + rnd(i), 9.6, cos5(a) * 10 - 1]], 0.85, 0.4))), c: 0.4, e: 0.08 }, { m: ob, g: U(...hal2(15, (a, i) => {
    const s2 = sin5(a), c = cos5(a), k = 1 + rnd(i) * 0.5;
    return c > 0.93 ? E2([0, 3, 0], 1) : bicak([[s2 * 13.4, 2.4, c * 15.6], [s2 * 17.6, 4.6, c * 19.8], [s2 * (19.6 + k), 9.4 + k * 1.6, c * (21.4 + k)]], 2.3, 1.3, [c, 0, -s2], (t) => 1.08 - t);
  }), ...dz2(12, (i) => {
    const a = i * 2.4 + 0.4, r = 7.6 + i % 3 * 2, y = 11.6 - i % 3 * 1.8;
    return kristal([sin5(a) * r, y - 2.6, cos5(a) * r * 1.1 - 1], [sin5(a) * (r + 2.4), y + 4.4 + rnd(i) * 3.6, cos5(a) * (r + 2.4) * 1.1 - 1], 1.4 + rnd(i + 4) * 0.5, 5, 0.5);
  })), c: 0.4, e: 0.07 }, { m: b2, g: U(...dz2(11, (i) => {
    const a = -1.2 + i * 0.24, h0 = 3 + rnd(i) * 5;
    return A2(kristal([sin5(a + 1.57) * 11.4, 3, cos5(a + 1.57) * 13.4], [sin5(a + 1.57) * 11.8, 7 + h0, cos5(a + 1.57) * 13.8], 1.7, 6, 0.06));
  })), c: 0.42, e: 0.09, to: tb }];
  const n = [{ m: de, g: SU(1, C([0, 0.6, -3], [0, 1.6, 6.4], 6, 4.4), E2([0, 1, 2], [5.6, 5, 5])), c: 0.5, e: 0.12, to: tb }, { m: bz, g: U(...dz2(3, (i) => plak(C([0, 0.6, -3], [0, 1.6, 6.4], 6.2, 4.8), 0.5, (x, y, z) => max6(abs6(z - i * 3 + 1.4 - abs6(x) * 0.16) - 1.5, 1 - y), 0.8, 0.3)), ...dz2(3, (i) => bicak([[0, 5.6, i * 3 - 1.6], [0, 9 - i * 0.6, i * 3 - 2.8], [0, 11 - i, i * 3 - 5]], 1.8, 1, [1, 0, 0], (t) => 1.05 - t))), c: 0.4, e: 0.09, to: tb }, { m: lv, g: U(...dz2(2, (i) => Hk([0, 1.2, i * 3 + 0.4], 5.1 - i * 0.3, 0.5, 2))), c: 0.34, e: 0.08, uz: 0 }];
  const kf = SU(1, kaya([0, 1.4, 2.4], [5, 4.6, 5.4], 7, 0.4, 18), kaya([0, 0.4, 8], [3.5, 2.9, 4.6], 13, 0.35, 16), A2(kaya([3.4, 0.2, 3.4], [2.4, 2.4, 3.6], 17, 0.3))), gz2 = A2(E2([3, 2.4, 6.4], [1.5, 0.95, 1.6])), kfa = X(kf, gz2, 0.4), h = [{ m: bz, g: X(kfa, (x, y, z) => max6(damar(0.3, 0.04, 4)(x, y, z), 2.6 - y), 0.12), c: 0.32, e: 0.06, to: tb }, { m: lv, g: U(I(O(kfa, -0.3), (x, y, z) => max6(damar(0.3, 0.04, 4)(x, y, z) - 0.3, 2.4 - y), 0.1), E2([0, -1.6, 4], [2.8, 1.6, 5])), c: 0.28, e: 0.06 }, { m: sr, g: A2(E2([2.9, 2.3, 5.9], [1.1, 0.6, 1])), c: 0.18, e: 0.04 }, { m: b2, g: U(A2(T([[0.6, 4.2, 8], [2.8, 4.4, 7.2], [5.2, 3, 4.4]], 1.15, 0.7)), bicak([[0, 2.6, 11.4], [0, 5.6, 12.6], [0, 9.4, 11.6]], 1.6, 1.1, [1, 0, 0], (t) => 1.05 - t), bicak([[0, 4.6, 6.6], [0, 7.4, 6.8], [0, 10, 5]], 1.5, 0.9, [1, 0, 0], (t) => 1.05 - t)), c: 0.28, e: 0.06, to: tb }, { m: ob, g: A2(SU(0.3, T([[3.4, 4.4, 1], [7.4, 6.2, -0.6], [10.4, 5.4, 4], [9.8, 5.6, 9.6]], 2, 0.16), T([[4, 1.4, 0.6], [6.8, 0.4, 1.4], [7.6, -1.6, 5]], 1.2, 0.12))), c: 0.3, e: 0.06 }, { m: disR, g: A2(disler(6, (t) => [2.4 + t * 1, -1.6 + t * 0.3, 11 - t * 7.4], (t, i) => i === 1 ? 3 : 1.5 + rnd(i), 0.6)), c: 0.2, e: 0.05 }];
  const cn = SU(0.8, kaya([0, -1.6, 3.4], [3.6, 2, 5], 9, 0.7), A2(kaya([2.6, -0.8, -0.4], [1.6, 2, 3], 15, 0.5))), j = [{ m: bz, g: X(cn, E2([0, 0.5, 3], [2.4, 1.5, 5]), 0.4), c: 0.3, e: 0.06, to: tb }, { m: lv, g: E2([0, -0.4, 3], [2.4, 0.8, 4.6]), c: 0.3, e: 0.08 }, { m: disR, g: A2(U(disler(5, (t) => [2.1 + t * 0.8, -0.6, 7.2 - t * 5.8], (t, i) => 1.4 + rnd(i + 3), 0.55, 1), T([[3, -1.4, 4.4], [5, -0.2, 6.4], [4.8, 3.6, 7.8]], 1, 0.1))), c: 0.2, e: 0.05 }, { m: ob, g: U(...dz2(4, (i) => bicak([[(i - 1.5) * 1.3, -2.8, 4.6], [(i - 1.5) * 1.6, -4.8, 5.2], [(i - 1.5) * 1.7, -6.4 + abs6(i - 1.5) * 0.5, 4.4]], 0.7, 0.4, [1, 0, 0], (t) => 1.05 - t))), c: 0.22, e: 0.06, uz: 0 }];
  const by = SU(1, E2([0, -1, 0], [5, 6, 5.2]), C([0, -3, 0], [0, -10, 0], 4.3, 4.7)), lg = [{ m: de, g: kes9(SU(0.8, by, E2([0, -10.2, 1], [5.4, 2.6, 5.8])), -11), c: 0.5, e: 0.12, to: tb }, { m: bz, g: U(kaya([0, -1.6, 1.6], [5.6, 4.4, 5.2], 51, 0.3, 18), kaya([0.4, -6.4, 2.4], [4.8, 3.6, 4], 61, 0.3, 18), kes9(kaya([0, -10.4, 2.6], [5.6, 2.4, 5.4], 71, 0.3, 18), -11)), c: 0.42, e: 0.09, to: tb }, { m: lv, g: U(C([-3, -4.3, 3], [3.2, -4.4, 2.8], 0.7), C([-3, -8.6, 3.8], [3.2, -8.4, 3.6], 0.7), catlak({ f: by.f, b: [-5.4, 5.4, -10.6, 3, -5.4, 5.4] }, 0.16, 0.26, 0.035, 5)), c: 0.34, e: 0.08 }, { m: ob, g: U(...[-3.4, -1.1, 1.1, 3.4].map((x) => T([[x, -9.6, 6.6], [x * 1.08, -9.4, 9], [x * 1.12, -10.8, 11]], 1.15, 0.12))), c: 0.25, e: 0.06 }];
  const ku = [{ m: de, g: C([0, 0, 2], [0, -1.6, -13], 4.4, 1.9), c: 0.45, e: 0.12, to: tb }, { m: bz, g: U(...dz2(4, (i) => plak(C([0, 0, 2], [0, -1.6, -13], 4.7 - i * 0.1, 2.2), 0.4, (x, y, z) => max6(abs6(z + i * 3.3 + 0.6) - 1.5, -0.6 - y), 0.7, 0.3)), kaya([0, -2, -16.4], [5, 4.6, 4.6], 81, 0.3, 18)), c: 0.4, e: 0.09, to: tb }, { m: ob, g: U(...hal2(8, (a, i) => bicak([[sin5(a) * 3, -2 + cos5(a) * 3, -16.4], [sin5(a) * 6, -2 + cos5(a) * 5.6, -17], [sin5(a) * 8.4, -2 + cos5(a) * 8, -18.6]], 1.4, 0.9, [0, 0, 1], (t) => 1.05 - t))), c: 0.28, e: 0.06 }, { m: lv, g: Hk([0, -2, -14.2], 3.2, 0.8, 2), c: 0.3, e: 0.08 }];
  const P = [["hips", b], ["neck", n], ["head", h], ["jaw", j], ["tail", ku]], K2 = [["hips", null, [0, 15, 0]], ["neck", "hips", [0, -1.5, 16]], ["head", "neck", [0, 2, 7]], ["jaw", "head", [0, -0.5, 3]]];
  for (const [f, x, z] of [["F", 12.6, 10], ["B", 12.4, -11]]) for (const s2 of ["R", "L"]) {
    K2.push([`leg${f}${s2}`, "hips", [s2 === "R" ? -x : x, -4, z]]);
    P.push([`leg${f}${s2}`, lg]);
  }
  K2.push(["tail", "hips", [0, -2.5, -17]]);
  return { b: K2, p: P, s: 0.2 };
}
function vorlun2() {
  const ku = R("#332b49", { r: 0.9, m: 0.07 }), k2 = R("#14101e", { r: 0.9, m: 0.07 }), ay3 = R("#8f88ab", { r: 0.55, e: 0.08 }), ayk = R("#857a9e", { r: 0.7 }), kz = R("#ff2438", { e: 1.3, r: 0.25 }), et = R("#4a1626", { r: 0.5 }), km = R("#cbbfa8", { r: 0.55 }), pn = R("#2a1c18", { r: 0.3 }), tk = (x, y, z) => 0.72 + 0.5 * vn3(x * 0.5, y * 0.18, z * 0.5, 4);
  const gv2 = SU(1.4, G3([[-2.4, 3.5, 2.9], [1.6, 3.4, 2.5, 0, 0.3], [5, 5, 3.6, 0, 0.5], [9, 7.2, 5, 0, 0.6], [12, 7.4, 4.8, 0, 0.2], [14.4, 4, 3.6]], 2.2, 0.8), A2(E2([4.4, 9.6, 3], [3.4, 2.7, 2.6])), E2([0, 11, -2.6], [6, 4, 3.6])), oy = E2([0, 6.6, 4.8], [3, 4, 3.4]), hil = (() => {
    const n2 = 13, p = dz2(n2, (_i, t) => {
      const a = -2.15 + t * 4.3;
      return [sin5(a) * 11.4, 12.4 + cos5(a) * 11.4, -6.6 - 0.8 * cos5(a)];
    });
    return bicak(p, 3.7, 1.1, [0, 0, 1], (t) => 0.06 + pow4(sin5(t * PI5), 0.7), 3);
  })();
  const b = [{ m: ku, g: X(post2(gv2, 120, 3.6, 0.85, { sd: 4, kos: (x, y, z) => oy.f(x, y, z) > 1 }), oy, 0.8), c: 0.32, e: 0.07, to: tk }, { m: et, g: I(O(gv2, -0.6), (x, y, z) => max6(oy.f(x, y, z) - 0.8, 1.4 - z), 0.3), c: 0.4, e: 0.1 }, { m: kz, g: U(E2([0, 7, 2.9], [1.7, 2, 1.4]), ...hal2(6, (a) => T([[sin5(a) * 1.2, 7 + cos5(a) * 1.4, 3.2], [sin5(a) * 2.6, 7 + cos5(a) * 3, 3.6], [sin5(a + 0.4) * 3.6, 7 + cos5(a + 0.4) * 4.4, 3.2]], 0.34, 0.1))), c: 0.22, e: 0.05 }, { m: km, g: U(...dz2(5, (i, t) => A2(T([[0.6, 10.4 - i * 1.7, 5.9 - t * 0.9], [2.8 - t * 0.4, 10.5 - i * 1.75, 6.3 - t * 1.4], [4.4 - t * 1, 10 - i * 1.75, 3.6 - t * 0.6]], 0.5 - t * 0.1, 0.3))), C([0, 11.2, 5.7], [0, 5, 5], 0.62, 0.4), ...dz2(7, (i, t) => bicak([[0, 13 - i * 2, -5.4 + t * 2.2], [0, 14.4 - i * 2, -7.6 + t * 2.2], [0, 14.8 - i * 2.1, -9.6 + t * 2.6]], 0.8, 0.5, [1, 0, 0], (q) => 1.05 - q))), c: 0.22, e: 0.05, to: ton(0.6, 0.76, 1.08) }, { m: ay3, g: X({ f: (x, y, z) => hil.f(x, y, z) - 0.25 * (vn3(x * 0.5, y * 0.5, z * 0.5, 5) - 0.5), b: hil.b }, U(...dz2(9, (i) => {
    const a = -1.7 + i * 0.42;
    return E2([sin5(a) * (11.4 + (rnd(i) - 0.5) * 3), 12.4 + cos5(a) * (11.4 + (rnd(i) - 0.5) * 3), -5.8], 0.7 + rnd(i + 7) * 0.6);
  })), 0.25), c: 0.28, e: 0.05, to: ton(0.28, 0.74, 1.12) }, { m: kz, g: catlak(hil, 0.06, 0.3, 0.045, 7), c: 0.2, e: 0.05 }, { m: ayk, g: A2(SU(0.6, T([[2, 11, -4], [4.6, 14.4, -6], [7.8, 17.4, -6.8]], 1.2, 0.6), T([[2, 9, -4], [6, 8.4, -6.4], [10.4, 8.8, -6.6]], 1.1, 0.5))), c: 0.26, e: 0.06 }, { m: k2, g: SU(0.25, ...hal2(19, (a, i) => {
    const s2 = sin5(a), c = cos5(a);
    return T([[s2 * 3.4, 14.6, c * 2.6 + 0.4], [s2 * 6, 13.2, c * 4.6 + 0.4], [s2 * 7.4, 9 - rnd(i) * 2.6, c * 5.8 + 0.6]], 1.15, 0.1);
  }), ...hal2(13, (a, i) => {
    const s2 = sin5(a), c = cos5(a);
    return T([[s2 * 2.6, 15.6, c * 2 + 0.8], [s2 * 4.8, 14.8, c * 3.8 + 0.8], [s2 * 5.8, 11.6 - rnd(i + 7) * 1.8, c * 4.8 + 1]], 1, 0.1);
  })), c: 0.28, e: 0.065, to: tk }, { m: pn, g: levha(gv2, 0.55, (_x, y) => abs6(y + 0.6) - 0.75), c: 0.26, e: 0.07 }, { m: k2, g: SU(0.3, ...dz2(9, (i, t) => {
    const x = (t - 0.5) * 6.6;
    return T([[x, -0.8, 2.8 - x * x * 0.08], [x * 1.05, -4, 3.2 - x * x * 0.08], [x * 1.1, -7.4 - rnd(i) * 2, 3 - x * x * 0.06]], 0.85, 0.1, () => 1, 3);
  }), ...dz2(9, (i, t) => {
    const x = (t - 0.5) * 6.6;
    return T([[x, -0.8, -2.6 + x * x * 0.08], [x * 1.05, -4, -3.2 + x * x * 0.08], [x * 1.1, -8 - rnd(i + 5) * 2, -3.2 + x * x * 0.06]], 0.85, 0.1, () => 1, 3);
  })), c: 0.28, e: 0.07, to: tk }];
  const kf = SU(0.55, E2([0, 2, -0.4], [2.8, 2.5, 3.2]), A2(C([0.7, 2.2, 2.4], [0.5, 1, 8.8], 1.15, 0.6)), A2(C([1.55, 0.3, 1.8], [0.8, -0.1, 8.3], 1, 0.62)), C([0, 0.9, 3], [0, 0.5, 8.4], 1.3, 0.8), A2(C([2.5, 0.8, 3.9], [2.9, 0.9, -0.2], 0.5, 0.75))), kas = A2(T([[0.5, 2.5, 5.5], [1.8, 3.35, 4.2], [3.2, 3.5, 1.2]], 0.62, 0.3)), sk2 = A2(E2([1.85, 1.75, 4], [0.95, 0.85, 1.35])), kfy = SU(0.3, kf, kas, bicak([[0, 3.4, 3.4], [0, 4.9, 0.4], [0, 4.6, -3]], 1, 0.4, [1, 0, 0], (t) => 0.4 + sin5(t * 3) * 0.8)), h = [{ m: km, g: X(X(I(kfy, (_x, _y, z) => -0.9 - z, 0.4), sk2, 0.25), A2(E2([0.42, 0.9, 9.2], [0.34, 0.5, 1])), 0.15), c: 0.19, e: 0.035, to: (x, y, z) => (0.6 + 0.42 * max6(0, min6(1, (y + 1) / 4))) * (0.76 + 0.36 * vn3(x * 1.2, y * 1.2, z * 0.6, 7)) }, { m: ku, g: post2(SU(0.8, E2([0, 1.4, -1.6], [3.3, 3.3, 3]), E2([0, -0.6, -1], [2.7, 2.4, 2.6])), 34, 3, 0.75, { sd: 6, ak: [0, -0.7, -1] }), c: 0.27, e: 0.07, to: tk }, { m: kz, g: U(A2(E2([1.9, 1.75, 3.9], [0.72, 0.6, 0.95])), catlak({ f: kfy.f, b: [-1.4, 1.4, 1.6, 5, -0.8, 8] }, 0.05, 0.5, 0.035, 5)), c: 0.14, e: 0.03 }, { m: k2, g: A2(SU(0.2, bicak([[1.9, 3.4, -0.6], [3.6, 6, -1.8], [4.6, 8.6, -4.6]], 1.7, 0.7, [0.5, -0.2, 1], (t) => 0.55 + 0.75 * sin5(t * 2.7) - t * 0.3), ...dz2(6, (i) => T([[2.2, 2.6 - i * 0.9, -1], [4.1, 2.2 - i * 1.2, -2.8], [5.4, 0.6 - i * 1.6, -5 - i * 0.3]], 0.9, 0.08, () => 1, 3)))), c: 0.22, e: 0.05, to: tk }, { m: ay3, g: U(A2(bicak([[1.1, 4, 0.6], [2, 7, -0.8], [1.6, 10.6, -4]], 0.8, 0.45, [1, 0, 0.4], (t) => 1.05 - t)), bicak([[0, 4.2, 1.4], [0, 8, 0.4], [0, 12, -3.4]], 1, 0.55, [1, 0, 0], (t) => 1.05 - t)), c: 0.2, e: 0.05 }, { m: disR, g: A2(disler(8, (t) => [0.62 + t * 1.15, -0.3 + t * 0.3, 8.7 - t * 6.2], (t, i) => i === 1 ? 3.3 : i === 4 ? 2 : 1.1 + rnd(i) * 0.6, 0.42)), c: 0.14, e: 0.03 }];
  const ce = X(SU(0.5, A2(C([1.7, -0.4, -1.8], [0.7, -0.7, 5.2], 1, 0.62)), E2([0, -0.8, 4.8], [1.1, 0.7, 1.5])), E2([0, 0.5, 2], [0.9, 1, 5]), 0.2), j = [{ m: km, g: ce, c: 0.2, e: 0.04, to: ton(0.6, 0.62, 0.92) }, { m: disR, g: A2(disler(7, (t) => [0.7 + t * 0.85, -0.3, 5.8 - t * 5.4], (t, i) => i === 1 ? 2.7 : 1 + rnd(i + 5) * 0.6, 0.38, 1)), c: 0.14, e: 0.03 }, { m: et, g: T([[0, -0.4, 0], [0, 0.1, 3.4], [0.6, -0.9, 7], [1, -2.6, 7.6]], 0.75, 0.2, () => 1, 3), c: 0.2, e: 0.05, uz: 0 }];
  const ug = SU(0.8, C([0, 0.6, 0], [0, -8.8, 0], 2.7, 1.7), E2([0.4, -0.6, 0], [3.1, 3.3, 3.2]), E2([0, -5, 0.8], [2, 2.7, 1.9])), u = [{ m: ku, g: post2(ug, 40, 3.2, 0.8, { sd: 7, ak: [0, -1, -0.2] }), c: 0.3, e: 0.07, to: tk }, { m: ay3, g: U(...dz2(3, (i) => bicak([[1.6, 2.6 - i * 1.7, 0], [3.8, 3.4 - i * 1.8, -0.8], [5.4 - i * 0.4, 6 - i * 2.2, -2.6]], 1.4, 0.55, [0, 0.4, 1], (t) => 1.05 - t))), c: 0.22, e: 0.055 }], fg = SU(0.7, C([0, 0.2, 0], [0, -10.6, 0], 1.7, 1.25), E2([0, -3, 0], [2.2, 3.2, 2.2])), f = [{ m: ku, g: post2(fg, 34, 2.9, 0.65, { sd: 8, ak: [0, -1, -0.5], kos: (_x, y) => y > -8 }), c: 0.28, e: 0.07, to: tk }, { m: ay3, g: U(...dz2(3, (i) => bicak([[0.6, -2.6 - i * 2.6, -1.6], [1, -2 - i * 2.6, -4], [0.8, 0.6 - i * 2.4, -6]], 1, 0.4, [1, 0, 0], (t) => 1.05 - t))), c: 0.2, e: 0.055 }, { m: pn, g: U(levha(fg, 0.55, (_x, y) => abs6(y + 8.6) - 0.8)), c: 0.22, e: 0.06 }, { m: kz, g: levha(fg, 0.68, (x, y, z) => max6(abs6(y + 8.6) - 0.2, uc2(atan25(x, z) * 2, 1) - 0.2)), c: 0.16, e: 0.05, uz: 0 }, { m: k2, g: SU(0.35, E2([0, -12.4, 0.2], [1.9, 2.1, 1.3]), ...[-1.4, -0.45, 0.5, 1.4].map((x) => T([[x, -13.4, 0.3], [x * 1.3, -15.2, 0.8], [x * 1.35, -16.8, 0.3]], 0.68, 0.5)), T([[-1.4, -12, 0.8], [-2.6, -13.2, 1.8], [-2.6, -14.4, 2]], 0.65, 0.45)), c: 0.22, e: 0.055 }, { m: disR, g: U(...[-1.4, -0.45, 0.5, 1.4].map((x) => T([[x * 1.35, -16.6, 0.4], [x * 1.4, -19, 1], [x * 1.3, -21, -0.6]], 0.56, 0.05)), T([[-2.6, -14.2, 2], [-2.7, -15.8, 2.8], [-2.4, -17.2, 2.4]], 0.5, 0.05)), c: 0.16, e: 0.045 }];
  const lg = SU(0.8, E2([0, -0.6, 0], [2.8, 3.6, 3.2]), C([0, -1, 0.2], [0, -7, 1.5], 2.4, 1.6)), l2 = [{ m: ku, g: post2(lg, 32, 3, 0.78, { sd: 9, ak: [0, -1, -0.3] }), c: 0.3, e: 0.08, to: tk }], ng = SU(0.6, C([0, 0.2, 0], [0, -4.4, -2.6], 1.7, 1), C([0, -4.4, -2.6], [0, -7, -0.8], 1.05, 0.95), E2([0, -7.3, 1], [1.8, 1, 2.8])), n = [{ m: k2, g: kes9(post2(ng, 16, 2, 0.5, { sd: 2, kos: (_x, y) => y > -6 }), -8), c: 0.25, e: 0.06, to: tk }, { m: ay3, g: bicak([[0, 0.8, 1.2], [0, 1.8, 2.6], [0, 4, 3]], 1, 0.5, [1, 0, 0], (t) => 1.05 - t), c: 0.2, e: 0.055, uz: 0 }, { m: disR, g: U(...[-1.2, 0, 1.2].map((x) => T([[x, -7.1, 3], [x * 1.15, -6.9, 4.6], [x * 1.2, -7.9, 5.8]], 0.5, 0.06))), c: 0.16, e: 0.045 }];
  return { b: [["hips", null, [0, 15, 0]], ["torso", "hips", [0, 0, 0]], ["head", "torso", [0, 14, 3.4]], ["jaw", "head", [0, -0.4, 1.8]], ["armR", "torso", [-7.4, 11.4, 0]], ["foreR", "armR", [0, -9.2, 0]], ["handR", "foreR", [0, -12, 0]], ["armL", "torso", [7.4, 11.4, 0]], ["foreL", "armL", [0, -9.2, 0]], ["handL", "foreL", [0, -12, 0]], ["legR", "hips", [-3.5, 0, 0]], ["shinR", "legR", [0, -7, 1.5]], ["legL", "hips", [3.5, 0, 0]], ["shinL", "legL", [0, -7, 1.5]]], p: [...iki(b, h, u, f, l2, n), ["jaw", j]], s: 0.15 };
}
var DEV = { buzboynuz: buzboynuz2, akrepsah: akrepsah2, kozkabuk: kozkabuk2, vorlun: vorlun2, oburgok: oburgok3, ay: ay2 };
var DEV_N = { buzboynuz: [21e3, 3400], akrepsah: [19e3, 3200], kozkabuk: [19e3, 3200], vorlun: [2e4, 3200], ...FIR_N };

// tools/model/esya.ts
var tek = (v, s2) => model([["r", null, [0, 0, 0]]], [["r", v]], s2);
var WS = 0.04;
var PAL2 = [["#b98a56", "#8a6038", "#5e3c26", "#d8b27a", ""], ["#9aa0ab", "#6d7380", "#6b472d", "#c4c9d2", ""], ["#d4dbe6", "#8791a3", "#5a2f28", "#d9a94a", ""], ["#7fc4ff", "#3a6fc4", "#26304f", "#e8f6ff", "#5fe0ff"], ["#ff7a3c", "#8a1f3c", "#2a1626", "#ffd166", "#ffb52e"]];
var mats = (v, t) => {
  const p = PAL2[t], me = t > 1 ? 0.75 : 0, r = [0.8, 0.75, 0.28, 0.22, 0.3][t];
  return { m: v.m(p[0], { m: me, r, v: 0.07 }), d: v.m(p[1], { m: me * 0.8, r: r + 0.1, v: 0.1 }), g: v.m(p[2], { v: 0.18 }), o: v.m(p[3], { m: t > 1 ? 0.8 : 0, r: 0.35 }), e: p[4] ? v.m(p[4], { e: 1, v: 0.1 }) : v.m(p[3]) };
};
var grip = (v, g, o, a, b, r = 0.95) => {
  v.cap([0, a, 0], [0, b, 0], r, r, g);
  v.on((x, y) => y > a && y < b && Math.floor(y + (x > 0 ? 0.5 : 0)) % 2 === 0, o);
};
var W = {
  sword: (t) => {
    const v = new Vox(8, 48, 16, -8), c = mats(v, t), L = 26 + t * 2, w = 2.2 + t * 0.25;
    v.fill((x, y, z) => {
      const e = y > L - 5 ? (L - y) / 5 : 1, wv = t === 4 ? Math.sin(y * 0.55) * 0.8 : t === 3 ? y % 7 < 1.4 ? -0.7 : 0 : 0;
      return y > 3 && y < L && Math.abs(x) < (Math.abs(z) < w * 0.4 ? 1 : 0.8) && Math.abs(z) < (w + wv) * e;
    }, c.m);
    v.on((x, y, z) => y > 4 && y < L - 3 && Math.abs(z) < 0.9, t > 2 ? c.e : c.d);
    v.on((x, y, z) => z < -w + 0.6 && y > 3, c.o);
    grip(v, c.g, c.d, -5, 2);
    v.box(-1.4, 1.4, 1, 3.4, -4.6 - t * 0.4, 4.6 + t * 0.4, c.o, 0.8);
    if (t > 1) for (const s2 of [-1, 1]) v.chain([[0, 2.4, s2 * 4], [0, 4.4, s2 * 6]], 1.1, 0.5, c.o);
    v.ell(0, -6, 0, 1.6, 1.6, 1.8, t > 2 ? c.e : c.o);
    return v;
  },
  dagger: (t) => {
    const v = new Vox(8, 30, 12, -6), c = mats(v, t), L = 15 + t;
    v.fill((x, y, z) => {
      const q = (y - 2) / (L - 2), cz = q * q * 2.6;
      return y > 2 && y < L && Math.abs(x) < 0.9 && Math.abs(z - cz) < 1.9 * (1 - Math.pow(q, 3));
    }, c.m);
    v.on((x, y, z) => y > 3 && z < (y - 2) * (y - 2) / 80, t > 2 ? c.e : c.d);
    grip(v, c.g, c.d, -4, 1.6, 0.85);
    v.box(-1.2, 1.2, 1, 2.6, -2.8, 2.8, c.o, 0.6);
    v.ell(0, -4.6, 0, 1.2, 1.2, 1.4, c.o);
    return v;
  },
  axe: (t) => {
    const v = new Vox(8, 40, 22, -10), c = mats(v, t);
    v.cap([0, -8, 0], [0, 22, 0], 1, 1, c.g);
    v.fill((x, y, z) => z > 0.4 && z < 8.6 + t * 0.4 && Math.abs(x) < 1.7 - z * 0.12 && Math.abs(y - 18) < 2.4 + z * z * 0.05 && Math.hypot(y - 18, z - 1) < 9 + t * 0.3, c.m);
    v.on((x, y, z) => z > 6.8 + t * 0.3, c.o);
    v.box(-1.6, 1.6, 15.6, 20.4, -2.2, 1.4, c.d, 0.5);
    if (t > 1) v.cap([0, 18, -2], [0, 18.6, -5.6], 1.2, 0.4, c.m);
    if (t > 2) v.on((x, y, z) => Math.abs(Math.hypot(y - 18, z - 3.6) - 2) < 0.6, c.e);
    return v;
  },
  pickaxe: (t) => {
    const v = new Vox(8, 40, 28, -10), c = mats(v, t);
    v.cap([0, -8, 0], [0, 20, 0], 1, 1, c.g);
    v.fill((x, y, z) => {
      const Y2 = 20.4 - z * z * 0.042, w = 2.1 * (1 - Math.pow(Math.abs(z) / 12.4, 2.4));
      return Math.abs(z) < 12 && Math.abs(y - Y2) < Math.max(0.6, w) && Math.abs(x) < Math.max(0.6, w * 0.62);
    }, c.m);
    v.on((x, y, z) => Math.abs(z) > 9, t > 2 ? c.e : c.o);
    v.box(-1.7, 1.7, 17.6, 22.6, -1.9, 1.9, c.d, 0.6);
    return v;
  },
  shovel: (t) => {
    const v = new Vox(12, 40, 8, -10), c = mats(v, t);
    v.cap([0, -8, 0], [0, 16, 0], 0.95, 0.95, c.g);
    v.box(-2.6, 2.6, -9.4, -7.8, -0.9, 0.9, c.d, 0.5);
    v.fill((x, y, z) => y > 14 && y < 27 && Math.abs(x) < 3.8 * Math.min(1, (27 - y) / 4.4) && Math.abs(z - 0.4 + x * x * 0.05) < 0.8, c.m);
    v.on((x, y) => y > 24.4, c.o);
    v.box(-1.4, 1.4, 12, 17, -1.2, 1.2, c.d, 0.5);
    return v;
  },
  hammer: (t) => {
    const v = new Vox(18, 48, 26, -12), c = mats(v, t);
    v.cap([0, -10, 0], [0, 24, 0], 1.15, 1.15, c.g);
    for (const y of [-6, 2, 10]) v.fill((x, Y2, z) => Math.abs(Y2 - y) < 0.8 && Math.hypot(x, z) < 1.6, c.o);
    v.box(-4.6, 4.6, 20, 30, -8 - t * 0.4, 8 + t * 0.4, c.d, 1.4);
    v.box(-5, 5, 19.4, 30.6, 5.6, 9 + t * 0.4, c.m, 1);
    v.box(-5, 5, 19.4, 30.6, -9 - t * 0.4, -5.6, c.m, 1);
    v.fill((x, y, z) => Math.abs(z) < 1.6 && Math.abs(x) < 5.2 && y > 19 && y < 31.4, c.o);
    if (t > 1) v.on((x, y, z) => Math.abs(x) > 4 && Math.abs(z) < 5 && (Math.abs(y - 25 - Math.abs(z) * 0.7) < 0.8 || Math.abs(z) < 0.8), t > 2 ? c.e : c.o);
    return v;
  },
  spear: (t) => {
    const v = new Vox(12, 66, 14, -26), c = mats(v, t);
    v.cap([0, -24, 0], [0, 24, 0], 0.9, 0.9, c.g);
    v.fill((x, y, z) => {
      const q = (y - 22) / 14;
      return q > 0 && q < 1 && Math.abs(z) < 3 * Math.sin(Math.min(1, q * 1.15 + 0.12) * Math.PI) + 0.3 && Math.abs(x) < 1.1 * (1 - q * 0.5);
    }, c.m);
    v.on((x, y, z) => y > 24 && Math.abs(z) < 0.7, t > 2 ? c.e : c.d);
    if (t > 1) for (const s2 of [-1, 1]) v.chain([[0, 21, s2], [0, 24, s2 * 4], [0, 28, s2 * 4.6]], 1, 0.4, c.o);
    v.fill((x, y, z) => Math.hypot(x, z) < 1.7 && y > 18 && y < 22.4, c.o);
    v.fill((x, y, z) => y < 18 && y > 13 - 3 * vn2(x, z) && Math.hypot(x, z) < 2, v.m(t > 2 ? "#e9f4ff" : "#c8344c", { v: 0.2 }));
    v.cap([0, -24, 0], [0, -25.6, 0], 1.2, 0.5, c.o);
    return v;
  },
  bow: (t) => {
    const v = new Vox(8, 52, 20, -26), c = mats(v, t);
    const pts = [];
    for (let i = -8; i <= 8; i++) {
      const q = i / 8;
      pts.push([0, q * 22, 5 - Math.abs(q) ** 1.7 * 9 + (Math.abs(q) > 0.85 ? 2.4 : 0)]);
    }
    for (let i = 0; i < 16; i++) v.cap(pts[i], pts[i + 1], 1.5 - Math.abs(i - 7.5) * 0.07, 1.5 - Math.abs(i - 6.5) * 0.07, i % 5 === 2 ? c.o : t > 2 ? c.m : t === 2 ? c.d : c.g);
    v.box(-1.5, 1.5, -3, 3, 3.6, 6.6, c.d, 0.6);
    if (t > 2) for (const s2 of [-1, 1]) {
      v.chain([[0, s2 * 9, 5], [0, s2 * 13, 7.4], [0, s2 * 17, 7]], 1.2, 0.4, c.e);
    }
    v.cap([0, -21.6, -2], [0, 21.6, -2], 0.5, 0.5, v.m("#f4ecd8", { e: t > 2 ? 0.6 : 0.15 }));
    return v;
  },
  staff: (t) => {
    const v = new Vox(20, 70, 20, -26), c = mats(v, t), or = v.m(["#8fe388", "#74c7ff", "#ff6ad5", "#6af0ff", "#ffb52e"][t], { e: 1, v: 0.1 });
    v.chain([[0, -24, 0], [0.6, -8, 0], [-0.4, 8, 0], [0, 24, 0]], 1, 1.1, c.g);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + 0.4, C3 = Math.cos(a), S2 = Math.sin(a);
      v.chain([[C3, 22, S2], [C3 * 5, 27, S2 * 5], [C3 * 5.4, 33, S2 * 5.4], [C3 * 2.6, 38 + t * 0.6, S2 * 2.6]], 1.2, 0.5, t > 1 ? c.o : c.g);
    }
    v.ell(0, 31, 0, 2.8 + t * 0.2, 3.4 + t * 0.2, 2.8 + t * 0.2, or);
    v.fill((x, y, z) => Math.hypot(x, z) < 1.8 && y > 18 && y < 22, c.o);
    if (t > 2) for (let i = 0; i < 3; i++) v.fill((x, y, z) => Math.hypot(x, z) < 1.6 && Math.abs(y + 6 - i * 8) < 0.7, c.e);
    return v;
  },
  shield: (t) => {
    const v = new Vox(28, 34, 10, -17), c = mats(v, t), f = (x, y) => Math.abs(x) < (y > 2 ? 11 : 11 * Math.pow(Math.max(0, (y + 15) / 17), 0.55)) && y > -15 && y < 13 - Math.abs(x) * 0.12;
    v.fill((x, y, z) => f(x, y) && Math.abs(z - 1.4 + x * x * 0.018) < 1.1, t < 2 ? c.m : c.d);
    v.fill((x, y, z) => f(x, y) && !f(x * 1.2, y * 1.16 + 0.2) && Math.abs(z - 1.8 + x * x * 0.018) < 1.5, c.o);
    v.front((x, y) => {
      const X2 = Math.abs(x);
      if (t < 2) return Math.floor(x + 30) % 5 === 0 && f(x * 1.25, y * 1.2) ? c.d : 0;
      if (!f(x * 1.3, y * 1.25)) return 0;
      return y < 7 - X2 * 0.9 && y > 1 - X2 * 1.4 && X2 < 6 || X2 < 1.2 && y < 4 && y > -9 || y < -4 + X2 * 0.8 && y > -7 + X2 * 0.8 && X2 < 5 ? t > 2 ? c.e : c.o : 0;
    });
    v.ell(0, 1, 3, 2.4, 2.4, 2.4, c.o);
    return v;
  }
};
var leg = (sh, t, f) => () => {
  const v = W[sh](t);
  const n = new Vox(v.w + 16, v.h + 12, v.l + 16, v.y0 - 4);
  n.mats = [...v.mats];
  n.ix = new Map(v.ix);
  v.each((x, y, z, i) => {
    if (v.d[i]) n.nok(x, y, z, v.d[i]);
  });
  f(n);
  return n;
};
var LEGEND = {
  dunyayutan: leg("sword", 3, (v) => {
    const e = v.m("#3dffe0", { e: 1 }), d = v.m("#17303c", { v: 0.2 }), a = v.m("#ffa63d", { e: 1 });
    v.on((x, y) => y > 3, d);
    v.on((x, y, z) => y > 3 && Math.abs(Math.sin(y * 0.7 + z)) < 0.28, a);
    for (let i = 0; i < 6; i++) {
      const s2 = i % 2 ? 1 : -1;
      v.cap([0, 7 + i * 3.6, s2 * 2], [0, 10 + i * 3.6, s2 * (5.6 - i * 0.3)], 1.3, 0.3, e);
    }
    v.fill((x, y, z) => {
      const q = Math.hypot(y - 2.4, z);
      return q < 4.6 && q > 2.8 && Math.abs(x) < 1.6;
    }, d);
    v.ell(0, 2.4, 0, 1.8, 2, 2, a);
  }),
  aypence: leg("dagger", 3, (v) => {
    const w = v.m("#e9e4f4", { r: 0.2, m: 0.3 }), r = v.m("#ff2a3c", { e: 1 });
    v.on((x, y) => y > 2, w);
    v.on((x, y, z) => y > 3 && Math.abs(Math.sin(y * 0.9 + z * 1.4)) < 0.26, r);
    for (const s2 of [-1, 1]) v.chain([[0, 3, s2 * 2], [0, 7, s2 * 4.4 + 0.5], [0, 13, s2 * 4 + 2]], 1, 0.3, w);
  }),
  akrepkuyruk: leg("spear", 3, (v) => {
    const g = v.m("#d9a441", { m: 0.8, r: 0.3 }), e = v.m("#2ff0d8", { e: 1 }), k = v.m("#2b2233");
    v.on((x, y) => y > 22, g);
    for (let i = 0; i < 5; i++) v.ell(0, 14 + i * 3.4, 0, 2.2 - i * 0.1, 1.5, 2.2 - i * 0.1, i % 2 ? g : k);
    v.chain([[0, 33, 0], [0, 38, 2], [0, 40, 6]], 1.6, 0.3, e);
  }),
  buzkiran: leg("hammer", 3, (v) => {
    const e = v.m("#8fe9ff", { e: 0.7, r: 0.1 }), w = v.m("#e6f1fa", { v: 0.1 });
    v.on((x, y) => y > 19, w);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, s2 = i % 2 ? 1 : -1;
      v.cap([Math.cos(a) * 3, 25 + Math.sin(a) * 3, s2 * 8], [Math.cos(a) * 5.4, 25 + Math.sin(a) * 6, s2 * (12 + i % 3)], 1.7, 0.3, e);
    }
  }),
  kozdisi: leg("axe", 4, (v) => {
    const k = v.m("#3b3440", { v: 0.2 }), e = v.m("#ff7a1a", { e: 1 });
    v.on((x, y, z) => y > 8 && Math.abs(z) > 1.4, k);
    v.on((x, y, z) => y > 8 && Math.abs(z) > 1 && Math.abs(Math.sin(y * 0.6 + z * 0.8) + Math.sin(z * 1.1)) < 0.3, e);
    v.fill((x, y, z) => z < -0.4 && z > -9 && Math.abs(x) < 1.6 + z * 0.1 && Math.abs(y - 18) < 2.4 + z * z * 0.05, k);
    v.on((x, y, z) => Math.abs(z) > 7.4, e);
  })
};
var N = (w, h, l2, f) => () => {
  const v = new Vox(w, h, l2, -h / 2);
  f(v);
  return v;
};
var lump = (c, c2, o = {}) => N(22, 18, 20, (v) => {
  const a = v.m("#7c8494", { v: 0.16 }), b = v.m(c, o), d = v.m(c2, o);
  v.ell(-1, -1, 0, 8, 6, 7, a);
  v.ell(4, 1, 2, 4.6, 4.4, 4.6, a);
  v.on((x, y, z) => vn3(x * 0.42, y * 0.42, z * 0.42, 3) > 0.52, b);
  v.on((x, y, z) => vn3(x * 0.42, y * 0.42, z * 0.42, 3) > 0.82, d);
});
var ingot = (c, c2, o = {}) => N(26, 14, 16, (v) => {
  const a = v.m(c, { m: 0.85, r: 0.25, v: 0.05, ...o }), b = v.m(c2, { m: 0.85, r: 0.35, ...o });
  v.fill((x, y, z) => Math.abs(y) < 4 && Math.abs(x) < 11 - (y + 4) * 0.45 && Math.abs(z) < 6 - (y + 4) * 0.35, a);
  v.on((x, y, z) => y > 2.6 && Math.abs(x) < 6 && Math.abs(z) < 2.4, b);
});
var shard = (c, c2, n = 5, e = 0.6) => N(24, 28, 24, (v) => {
  const a = v.m(c, { e, r: 0.1, v: 0.12 }), b = v.m(c2, { e: e * 0.7, r: 0.1 });
  for (let i = 0; i < n; i++) {
    const an = i * 2.4, d = i ? 4 : 0;
    v.cap([Math.cos(an) * d * 0.4, -11, Math.sin(an) * d * 0.4], [Math.cos(an) * d * 1.8, i ? 1 + i * 1.6 : 12, Math.sin(an) * d * 1.8], i ? 2.6 : 4, 0.4, i % 2 ? b : a);
  }
});
var potion = (c) => N(18, 24, 18, (v) => {
  const g = v.m("#cfe6f2", { r: 0.08, v: 0.03 }), q = v.m(c, { e: 0.85, v: 0.12 });
  v.ell(0, -4, 0, 7.4, 7, 7.4, q);
  v.fill((x, y, z) => Math.hypot(x, z) < 2.6 && y > 1 && y < 7, g);
  v.fill((x, y, z) => Math.hypot(x, z) < 3.6 && y > 6 && y < 8, g);
  v.fill((x, y, z) => Math.hypot(x, z) < 2.2 && y > 7.6 && y < 11, v.m("#a8743f"));
  v.on((x, y, z) => y > -1.4 && y < 2.6 && Math.hypot(x, z) > 3, g);
  v.fill((x, y, z) => Math.abs(y + 1.4) < 0.9 && Math.hypot(x, z) < 7.6, v.m("#d9a94a", { m: 0.8, r: 0.3 }));
});
var helm = (t) => N(24, 26, 24, (v) => {
  const c = mats(v, [0, 2, 3, 4][t - 1]), L = t === 1, a = L ? v.m("#9a5b34", { v: 0.16 }) : c.m, b = L ? v.m("#6e3d24", { v: 0.16 }) : c.d, o = c.o;
  v.fill((x, y, z) => {
    const q = Math.pow(Math.abs(x) / 8.4, 2.6) + Math.pow(Math.abs(z) / 8.6, 2.6) + Math.pow(Math.max(0, y) / 8.6, 2.6);
    return q < 1 && q > 0.56 && y > -9 && !(z > 4 && y < 1 && y > -5 && Math.abs(x) < 6) && !(z > 4 && y <= -5 && Math.abs(x) < 1.6);
  }, a);
  v.on((x, y) => y > 0 && y < 2, o);
  if (t > 1) v.fill((x, y, z) => Math.abs(x) < 1 && y > 3 && y < 11.6 && Math.abs(z) < 9 - (y - 4) * 0.8, t > 2 ? c.e : v.m("#c8344c", { v: 0.2 }));
  if (t === 4) for (const s2 of [-1, 1]) v.chain([[s2 * 7, 3, 0], [s2 * 10, 7, -2], [s2 * 9.4, 11.6, -5]], 1.9, 0.5, o);
  void b;
});
var chest = (t) => N(32, 28, 18, (v) => {
  const c = mats(v, [0, 2, 3, 4][t - 1]), L = t === 1, a = L ? v.m("#9a5b34", { v: 0.16 }) : c.m, b = L ? v.m("#6e3d24", { v: 0.16 }) : c.d;
  v.box(-7.6, 7.6, -11, 9, -4.6, 4.6, a, 2);
  v.cut((x, y) => y > 6 && Math.abs(x) < 3.2);
  for (const s2 of [-1, 1]) v.ell(s2 * 9.6, 6, 0, 4.4, 4.4, 5.2, L ? b : c.d);
  v.on((x, y) => y > -7 && y < -4, L ? b : c.o);
  v.front((x, y) => Math.abs(y - 3 + Math.abs(x) * 0.8) < 1.3 && Math.abs(x) < 6 ? t > 2 ? c.e : L ? b : c.o : 0);
});
var legs = (t) => N(22, 26, 14, (v) => {
  const c = mats(v, [0, 2, 3, 4][t - 1]), L = t === 1, a = L ? v.m("#9a5b34", { v: 0.16 }) : c.m, b = L ? v.m("#6e3d24", { v: 0.16 }) : c.d;
  v.box(-7, 7, 5, 11, -4, 4, b, 1);
  for (const s2 of [-1, 1]) {
    v.box(s2 * 4 - 3.2, s2 * 4 + 3.2, -12, 7, -3.6, 3.6, a, 1);
    v.ell(s2 * 4, -3, 2.6, 3, 2.6, 2.6, t > 2 ? c.e : L ? b : c.o);
  }
});
var boots = (t) => N(26, 20, 22, (v) => {
  const c = mats(v, [0, 2, 3, 4][t - 1]), L = t === 1, a = L ? v.m("#9a5b34", { v: 0.16 }) : c.m, b = L ? v.m("#6e3d24", { v: 0.16 }) : c.d;
  for (const s2 of [-1, 1]) {
    v.box(s2 * 5.4 - 3.4, s2 * 5.4 + 3.4, -9, 8, -7, 0, a, 1.2);
    v.box(s2 * 5.4 - 3.4, s2 * 5.4 + 3.4, -9, -3, -7, 8, a, 1.6);
    v.box(s2 * 5.4 - 3.9, s2 * 5.4 + 3.9, 5, 8.6, -7.6, 0.6, t > 2 ? c.e : L ? b : c.o, 1);
    v.on((x, y) => y < -7.4, b);
  }
});
var orb = (c, c2, f) => N(26, 28, 26, (v) => {
  const g = v.m("#d9a94a", { m: 0.85, r: 0.3 }), k = v.m("#2a1a34", { v: 0.2 });
  v.ell(0, 1, 0, 7.6, 7.6, 7.6, v.m(c, { e: 0.9, v: 0.2 }));
  v.on((x, y, z) => Math.abs(Math.sin(x * 0.5 + y * 0.3) + Math.sin(z * 0.5 - y * 0.4)) < 0.3, v.m(c2, { e: 1 }));
  v.fill((x, y, z) => {
    const q = Math.hypot(x, z);
    return Math.abs(y - 1) < 1 && q < 9.4 && q > 7;
  }, g);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.78;
    v.chain([[Math.cos(a) * 4, -11, Math.sin(a) * 4], [Math.cos(a) * 8.6, -4, Math.sin(a) * 8.6], [Math.cos(a) * 8.4, 3, Math.sin(a) * 8.4]], 1.6, 0.7, g);
  }
  v.fill((x, y, z) => y < -9 && y > -12 && Math.hypot(x, z) < 6, k);
  f?.(v);
});
var meat = (c, c2) => N(26, 18, 16, (v) => {
  v.ell(2, 0, 0, 8.4, 6.4, 6, v.m(c, { v: 0.14 }));
  v.on((x, y) => y > 3 || Math.floor(x + 20) % 4 === 0 && c2 === "#5a2c18", v.m(c2, { v: 0.1 }));
  v.cap([-6, -1, 0], [-11, -2, 0], 1.4, 1.2, v.m("#f4ead4"));
  v.ell(-11.4, -0.6, 0, 1.6, 1.6, 1.6, v.m("#f4ead4"));
  v.ell(-11.4, -3, 0, 1.6, 1.6, 1.6, v.m("#f4ead4"));
});
var glob = (a, b, r, sp = 0) => N(22, 22, 22, (v) => {
  v.ell(0, 0, 0, r, r, r, v.m(a, { e: 1, v: 0.25 }));
  v.on((x, y, z) => Math.sin(x * 1.3) + Math.sin(y * 1.1 + 1) + Math.sin(z * 1.2) > 1.1, v.m(b, { e: 1 }));
  if (sp) for (let i = 0; i < 6; i++) {
    const d = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][i];
    v.chain([[0, 0, 0], d.map((q) => q * (r + sp))], 2, 0.4, v.m(b, { e: 1 }));
  }
});
var ITEMV = {
  orbfire: glob("#ff6a1c", "#ffe08a", 5.6),
  orbghost: glob("#3ddcc0", "#e6fff6", 5.6),
  orbacid: glob("#2ff0a8", "#d8ffe6", 5),
  orbvoid: glob("#16323a", "#3dffe0", 7),
  star: glob("#8fb4ff", "#ffffff", 3.4, 5),
  rockfx: N(22, 22, 22, (v) => {
    v.ell(0, 0, 0, 9, 7.4, 8, v.m("#4a3a40", { v: 0.3 }));
    v.on((x, y, z) => Math.sin(x * 0.8 + y) + Math.sin(z * 0.9 - y * 0.6) > 1.2, v.m("#ff6a1c", { e: 1 }));
  }),
  iceshard: N(12, 34, 12, (v) => {
    v.fill((x, y, z) => Math.abs(x) + Math.abs(z) < 4.6 * (1 - Math.abs(y + 3) / 14), v.m("#9fe9ff", { e: 0.7, r: 0.1, v: 0.16 }));
  }),
  spirit: N(12, 44, 12, (v) => {
    v.cap([0, -20, 0], [0, 10, 0], 0.9, 1.1, v.m("#5affc8", { e: 1 }));
    v.fill((x, y, z) => y > 8 && Math.abs(x) + Math.abs(z) * 2.4 < (22 - y) * 0.42, v.m("#eafff6", { e: 1 }));
    v.fill((x, y, z) => Math.abs(y - 8) < 1.2 && Math.hypot(x, z) < 3, v.m("#22c3a0", { e: 0.8 }));
  }),
  knife: N(8, 26, 8, (v) => {
    v.fill((x, y, z) => y > -3 && Math.abs(z) + Math.abs(x) * 3 < (11 - y) * 0.3, v.m("#d9b8ff", { e: 0.7, m: 0.6 }));
    v.cap([0, -10, 0], [0, -4, 0], 0.9, 0.9, v.m("#3a2458"));
    v.box(-1, 1, -4, -3, -3, 3, v.m("#a45cff", { e: 0.6 }));
  }),
  turret: N(26, 40, 26, (v) => {
    const m = v.m("#5a6478", { m: 0.5, r: 0.5, v: 0.12 }), g = v.m("#5fe0ff", { e: 1 }), b = v.m("#d9a94a", { m: 0.85, r: 0.3 });
    v.fill((x, y, z) => y < -12 && Math.abs(x) + Math.abs(z) < 13 && Math.max(Math.abs(x), Math.abs(z)) < 9.5, m);
    v.cap([0, -13, 0], [0, -2, 0], 4, 3, m);
    v.box(-7, 7, -2, 9, -6, 6, m);
    v.box(-4, 4, 1, 7, 5.6, 11, b);
    v.box(-2, 2, 2.4, 5.6, 9, 12, g);
    v.on((x, y, z) => y > -2 && Math.abs(y - 3.5) < 1 && Math.abs(x) > 5.6, g);
    v.fill((x, y, z) => y >= 9 && Math.abs(x) + Math.abs(z) < 7 - (y - 9) * 0.9, b);
    v.ell(0, 16, 0, 2.6, 2.6, 2.6, g);
  }),
  crate_loot: N(24, 20, 18, (v) => {
    const w = v.m("#8a4a2e", { v: 0.16 }), g = v.m("#ffc94a", { m: 0.9, r: 0.25 });
    v.box(-10, 10, -8, 4, -7, 7, w);
    v.on((x, y) => Math.abs(Math.abs(x) - 7) < 1.1 || y > 2.4 || y < -6.6, g);
    v.box(-2, 2, -3, 2, 6, 8.4, v.m("#ff5a3c", { e: 0.8 }));
  }),
  stick: N(8, 30, 8, (v) => {
    v.chain([[0, -13, 0], [1, -3, 0], [-0.4, 5, 0], [0.6, 13, 0]], 1.3, 1, v.m("#8a5c36", { v: 0.2 }));
    v.cap([0, 3, 0], [3, 7, 1], 0.8, 0.5, v.m("#8a5c36"));
  }),
  fiber: N(22, 26, 14, (v) => {
    const a = v.m("#a8c25a", { v: 0.22 }), b = v.m("#7f9a3c", { v: 0.2 });
    for (let i = 0; i < 9; i++) v.chain([[(i - 4) * 0.6, -11, 0], [(i - 4) * 0.8, 0, (i % 3 - 1) * 1.6], [(i - 4) * 2.1, 11 - Math.abs(i - 4), (i % 3 - 1) * 2]], 0.9, 0.5, i % 2 ? a : b);
    v.fill((x, y, z) => Math.abs(y + 3) < 1.4 && Math.hypot(x, z) < 3.8, v.m("#c99a5a"));
  }),
  petal: N(24, 14, 24, (v) => {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047;
      v.ell(Math.cos(a) * 6, 0, Math.sin(a) * 6, 4, 1.8, 4, v.m(i % 2 ? "#ff6a7c" : "#ff9ab0", { v: 0.1 }));
    }
    v.ell(0, 1.4, 0, 3, 2.4, 3, v.m("#ffd166", { e: 0.2 }));
  }),
  glowcap: N(22, 24, 22, (v) => {
    const s2 = v.m("#e6e0f0"), c = v.m("#3fe8cf", { e: 0.7, v: 0.16 });
    v.cap([0, -11, 0], [0, 2, 0], 2, 1.6, s2);
    v.fill((x, y, z) => (x / 9) ** 2 + ((y - 1) / 8) ** 2 + (z / 9) ** 2 < 1 && y > 1, c);
    v.on((x, y, z) => y > 2 && vn3(x * 0.5, y * 0.5, z * 0.5) > 0.78, v.m("#e0fff8", { e: 1 }));
    v.cap([5, -11, 3], [6, -4, 4], 1.2, 1, s2);
    v.ell(6, -3, 4, 3.4, 2.6, 3.4, c);
  }),
  berries: N(22, 20, 20, (v) => {
    const r = v.m("#ff3550", { r: 0.2, v: 0.1 }), h = v.m("#ff9aa8", { r: 0.1 });
    for (const [x, y, z] of [[-4, -3, 1], [4, -4, 2], [0, 2, 0], [0, -4, -4], [6, 1, -2]]) {
      v.ell(x, y, z, 4, 4, 4, r);
      v.ell(x - 1.4, y + 1.8, z + 2.4, 1.1, 1.1, 1.1, h);
    }
    for (const s2 of [-1, 1]) v.fill((x, y, z) => Math.abs(y - 6 - Math.abs(x) * 0.16) < 0.9 && ((x - s2 * 4) / 4.6) ** 2 + (z / 2.8) ** 2 < 1, v.m("#4faa4a", { v: 0.15 }));
  }),
  gem: shard("#5af0ff", "#2ab4e8"),
  coal: N(22, 18, 20, (v) => {
    v.ell(-2, 0, 0, 7.4, 6.4, 7, v.m("#23212b", { v: 0.3, r: 0.4 }));
    v.ell(5, -2, 2, 4.6, 4.4, 4.4, v.m("#34313f", { v: 0.3, r: 0.3 }));
    v.on((x, y, z) => vn3(x * 0.5, y * 0.5, z * 0.5) > 0.8, v.m("#565268", { r: 0.2 }));
  }),
  rawiron: lump("#e0a37e", "#ffd9bd"),
  rawgold: lump("#ffc53a", "#fff0a0", { m: 0.6, r: 0.3 }),
  rawsky: lump("#5ab4ff", "#d8f4ff", { e: 0.3, r: 0.2 }),
  dragonshard: shard("#ff5a2e", "#ffb52e", 4, 0.8),
  ironbar: ingot("#cfd6e2", "#eef3fa"),
  goldbar: ingot("#ffc53a", "#fff0a8"),
  skybar: ingot("#5aa8f4", "#c4f0ff", { e: 0.12 }),
  dragonbar: ingot("#e8502e", "#ffd166", { e: 0.25 }),
  leather: N(26, 22, 8, (v) => {
    v.fill((x, y, z) => Math.abs(z) < 1.2 && Math.pow(Math.abs(x) / 11, 3) + Math.pow(Math.abs(y) / 9, 3) < 1 - 0.3 * Math.abs(Math.sin(Math.atan2(y, x) * 4)), v.m("#a8683c", { v: 0.18 }));
    v.on((x, y) => Math.abs(Math.abs(x) - 7) < 0.7 && Math.floor(y + 20) % 3 === 0, v.m("#e8c090"));
  }),
  wool: N(22, 20, 20, (v) => v.fill((x, y, z) => x * x + y * y * 1.2 + z * z < 74 - 26 * vn3(x * 0.4, y * 0.4, z * 0.4), v.m("#f6eddc", { v: 0.08 }))),
  feather: N(14, 28, 6, (v) => {
    v.cap([0, -13, 0], [1, 11, 0], 0.6, 0.4, v.m("#e8d8b8"));
    v.fill((x, y, z) => Math.abs(z) < 0.8 && y > -6 && Math.abs(x - 0.4) < 4.4 * Math.sin((y + 6) / 18.5 * Math.PI) ** 0.7 && Math.floor(y + x + 40) % 6 !== 0, v.m("#ffcf5a", { v: 0.12 }));
  }),
  rawmeat: meat("#e0566a", "#ffd2cc"),
  cookedmeat: meat("#a85a30", "#5a2c18"),
  bonepiece: N(28, 16, 12, (v) => {
    const b = v.m("#efe4c8", { v: 0.08 });
    v.cap([-8, -3, 0], [8, 3, 0], 1.8, 1.8, b);
    for (const [x, y] of [[-9, -5.4], [-11, -2.4], [9, 5.4], [11, 2.4]]) v.ell(x, y, 0, 2.8, 2.8, 2.6, b);
  }),
  silk: N(22, 22, 22, (v) => {
    v.ell(0, 0, 0, 8, 7, 8, v.m("#e9e4f4", { v: 0.06 }));
    v.on((x, y, z) => Math.floor(y * 1.2 + x * 0.5 + z * 0.3 + 60) % 3 === 0, v.m("#bcb2d8"));
    v.cap([6, -4, 4], [10, -9, 7], 0.7, 0.5, v.m("#e9e4f4"));
  }),
  spore: N(20, 22, 20, (v) => {
    v.ell(0, -1, 0, 7, 7, 7, v.m("#e8a04a", { v: 0.2 }));
    v.on((x, y, z) => vn3(x * 0.5, y * 0.5, z * 0.5) > 0.74, v.m("#ff7a1c", { e: 1 }));
    v.cap([0, 6, 0], [1, 10, 0], 1, 0.7, v.m("#4a2c20"));
  }),
  ectoplasm: N(20, 26, 20, (v) => {
    v.fill((x, y, z) => Math.hypot(x, z) < 6.6 * Math.sqrt(Math.max(0, 1 - ((y + 3) / 8.4) ** 2)) || y > 0 && y < 12 && Math.hypot(x - Math.sin(y * 0.6) * 1.6, z) < 3.6 * (1 - y / 12), v.m("#58f5cf", { e: 0.8, v: 0.2 }));
  }),
  ember: orb("#ff7a1c", "#fff0a0"),
  golemcore: orb("#ffb347", "#fff6d0"),
  scale: N(20, 24, 8, (v) => {
    v.fill((x, y, z) => Math.abs(z + x * x * 0.03) < 1.3 && y < 9 && Math.abs(x) < (y > 0 ? 7.4 : 7.4 * Math.pow(Math.max(0, (y + 11) / 11), 0.6)), v.m("#d8432e", { v: 0.14, r: 0.3 }));
    v.on((x, y) => Math.abs(x) < 0.8 || Math.floor(y + Math.abs(x) * 0.7 + 40) % 5 === 0, v.m("#ff9a4a", { e: 0.2 }));
  }),
  // boss ganimetleri ve çağırma taşları
  icehorn: N(22, 28, 14, (v) => {
    v.chain([[-6, -11, 0], [0, -4, 0], [3, 4, 0], [2, 12, 2]], 4, 0.6, v.m("#9fe9ff", { e: 0.5, r: 0.1, v: 0.14 }));
    v.fill((x, y, z) => y < -8 && Math.hypot(x + 6, z) < 5, v.m("#dfeaf4"));
  }),
  stinger: N(20, 28, 20, (v) => {
    v.ell(0, -5, 0, 6, 7, 6, v.m("#d9a441", { m: 0.6, r: 0.3 }));
    v.chain([[0, 0, 0], [0, 7, 2], [0, 11, 7]], 3, 0.4, v.m("#2ff0d8", { e: 1 }));
  }),
  moltencore: orb("#ff4a1a", "#ffe08a"),
  moonfang: N(16, 30, 14, (v) => {
    v.chain([[-1, 12, 0], [1, 3, 0], [0, -5, 1], [-3, -13, 3]], 4.4, 0.4, v.m("#efe8f8", { r: 0.2 }));
    v.on((x, y, z) => Math.abs(Math.sin(y * 0.5 + x)) < 0.24, v.m("#ff2a3c", { e: 1 }));
  }),
  voidheart: orb("#1c4a58", "#ffa63d", (v) => {
    v.on((x, y, z) => vn3(x * 0.4, y * 0.4, z * 0.4) > 0.8, v.m("#3dffe0", { e: 1 }));
  }),
  call_ice: orb("#7fe3ff", "#ffffff"),
  call_sand: orb("#ffce5a", "#2ff0d8"),
  call_fire: orb("#ff5a1c", "#ffd84a"),
  call_moon: orb("#cfc6e4", "#ff1f2e"),
  call_sky: orb("#235060", "#3dffe0"),
  call_tooth: orb("#a394b4", "#ff2a2a"),
  arrow: N(8, 32, 8, (v) => {
    v.cap([0, -12, 0], [0, 10, 0], 0.8, 0.8, v.m("#b98a56"));
    v.fill((x, y, z) => y > 9 && y < 15 && Math.abs(x) + Math.abs(z) < (15 - y) * 0.45, v.m("#d4dbe6", { m: 0.8, r: 0.3 }));
    v.fill((x, y, z) => y < -7 && y > -14 && (Math.abs(x) < 0.6 || Math.abs(z) < 0.6) && Math.abs(x) + Math.abs(z) < 2.8, v.m("#ff5a5a"));
  }),
  bread: N(28, 16, 18, (v) => {
    v.ell(0, 0, 0, 11, 6, 6.6, v.m("#d9923f", { v: 0.12 }));
    v.on((x, y) => y > 2 && Math.abs((x + 20) % 5 - 2.5) < 0.8, v.m("#ffe0a0"));
  }),
  stew: N(26, 18, 26, (v) => {
    v.fill((x, y, z) => {
      const q = Math.hypot(x, z);
      return y < 3 && y > -8 && q < 6 + (y + 8) * 0.42 && (q > 4 + (y + 8) * 0.4 || y < -5.6);
    }, v.m("#7a4a2c", { v: 0.14 }));
    v.fill((x, y, z) => Math.abs(y - 1) < 0.8 && Math.hypot(x, z) < 8.4, v.m("#e87a2e", { v: 0.2 }));
    for (let i = 0; i < 6; i++) v.ell(Math.cos(i * 2.4) * 4.6, 2, Math.sin(i * 2.4) * 4.6, 1.7, 1.4, 1.7, v.m(["#ffd166", "#7ed957", "#c8485a"][i % 3]));
  }),
  skewer: N(8, 32, 10, (v) => {
    v.cap([0, -14, 0], [0, 14, 0], 0.6, 0.6, v.m("#b98a56"));
    for (let i = 0; i < 4; i++) v.ell(0, -5 + i * 4.8, 0, 3.2, 2.2, 3.2, v.m(["#a85a30", "#3fe8cf", "#a85a30", "#ff3550"][i], { v: 0.15, e: i === 1 ? 0.4 : 0 }));
  }),
  p_heal: potion("#ff3b5c"),
  p_stam: potion("#7ed957"),
  p_fire: potion("#ff8a2a"),
  p_might: potion("#a45cff"),
  p_moon: potion("#cfe0ff"),
  bomb: N(20, 26, 20, (v) => {
    v.ell(0, -3, 0, 7.6, 7.6, 7.6, v.m("#2b2838", { r: 0.3, v: 0.14 }));
    v.fill((x, y, z) => Math.hypot(x, z) < 2.6 && y > 3.6 && y < 6.4, v.m("#d9a94a", { m: 0.8, r: 0.3 }));
    v.chain([[0, 6, 0], [1.6, 9, 0], [0, 12, 0.6]], 0.8, 0.6, v.m("#e8d8b8"));
    v.ell(0, 12, 0.6, 1.4, 1.4, 1.4, v.m("#ffb52e", { e: 1 }));
    v.front((x, y) => Math.hypot(Math.abs(x) - 2.4, y + 2) < 1.2 ? v.m("#ff7a1c", { e: 1 }) : 0);
  }),
  coin: N(20, 20, 6, (v) => {
    v.fill((x, y, z) => Math.hypot(x, y) < 8.6 && Math.abs(z) < 1.2, v.m("#ffc53a", { m: 0.8, r: 0.25 }));
    v.front((x, y) => Math.abs(Math.hypot(x, y) - 7) < 0.8 || Math.abs(x) + Math.abs(y) < 3.6 ? v.m("#fff0a8", { m: 0.7, r: 0.2 }) : 0);
  }),
  scroll: N(24, 20, 10, (v) => {
    v.box(-8, 8, -6, 6, -1, 1, v.m("#f0dcae", { v: 0.08 }));
    for (const s2 of [-1, 1]) {
      v.cap([-9.6, s2 * 7, 0], [9.6, s2 * 7, 0], 2, 2, v.m("#c99a5a"));
    }
    v.front((x, y) => Math.abs(y) < 4 && Math.floor(y + 20) % 3 === 0 && Math.abs(x) < 6 ? v.m("#a8743f") : 0);
  }),
  egg: N(22, 28, 22, (v) => {
    v.fill((x, y, z) => {
      const r = y > -2 ? 8.4 * Math.sqrt(Math.max(0, 1 - ((y + 2) / 14) ** 2)) : 8.4 * Math.sqrt(Math.max(0, 1 - ((y + 2) / 9.4) ** 2));
      return Math.hypot(x, z) < r;
    }, v.m("#ff7a4a", { v: 0.14, r: 0.3 }));
    v.on((x, y, z) => (Math.floor(y * 0.5 + 20) + Math.floor(Math.atan2(z, x) * 2.5 + 10)) % 3 === 0, v.m("#ffd089", { e: 0.25 }));
  }),
  helm1: helm(1),
  helm2: helm(2),
  helm3: helm(3),
  helm4: helm(4),
  chest1: chest(1),
  chest2: chest(2),
  chest3: chest(3),
  chest4: chest(4),
  legs1: legs(1),
  legs2: legs(2),
  legs3: legs(3),
  legs4: legs(4),
  boots1: boots(1),
  boots2: boots(2),
  boots3: boots(3),
  boots4: boots(4)
};
var BV = (w, h, l2, f) => () => {
  const v = new Vox(w, h, l2, 0);
  f(v);
  return v;
};
var BLOCKV = {
  torch: BV(6, 18, 6, (v) => {
    v.box(-1, 1, 0, 9, -1, 1, v.m("#7a5030", { v: 0.2 }));
    v.box(-1.6, 1.6, 8, 11, -1.6, 1.6, v.m("#3a2620"));
    v.fill((x, y, z) => y > 10 && y < 16 && Math.abs(x) + Math.abs(z) < (16 - y) * 0.7, v.m("#ff9a2a", { e: 1, v: 0.2 }));
    v.fill((x, y, z) => y > 10 && y < 14 && Math.abs(x) + Math.abs(z) < (14 - y) * 0.5, v.m("#fff0a0", { e: 1 }));
  }),
  lantern: BV(12, 18, 12, (v) => {
    const g = v.m("#c9923a", { m: 0.7, r: 0.3 }), k = v.m("#3a2a3a");
    v.box(-4, 4, 0, 2, -4, 4, k, 0.6);
    v.box(-2.8, 2.8, 2, 9, -2.8, 2.8, v.m("#ffb64a", { e: 1, v: 0.14 }));
    for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) v.box(x - 0.8, x + 0.8, 2, 9, z - 0.8, z + 0.8, g);
    v.box(-4.6, 4.6, 9, 10.4, -4.6, 4.6, k, 0.6);
    v.box(-3, 3, 10, 12, -3, 3, g, 0.8);
    v.fill((x, y, z) => {
      const q = Math.hypot(x, y - 14);
      return q < 2.6 && q > 1.3 && Math.abs(z) < 0.8;
    }, k);
  }),
  campfire: BV(18, 18, 18, (v) => {
    const w = v.m("#6b4428", { v: 0.24 }), s2 = v.m("#7c8494", { v: 0.2 });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698;
      v.ell(Math.cos(a) * 7, 1, Math.sin(a) * 7, 1.9, 1.9, 1.9, s2);
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      v.cap([Math.cos(a) * 5.4, 1, Math.sin(a) * 5.4], [0, 6, 0], 1.3, 1, w);
    }
    v.fill((x, y, z) => y > 2 && y < 15 && Math.hypot(x - Math.sin(y * 0.7) * 0.8, z - Math.cos(y * 0.6) * 0.8) < 4 * (1 - y / 15), v.m("#ff8a24", { e: 1, v: 0.25 }));
    v.fill((x, y, z) => y > 2 && y < 9 && Math.hypot(x, z) < 2.2 * (1 - y / 9.6), v.m("#fff3a8", { e: 1 }));
    v.fill((x, y, z) => y < 2 && Math.hypot(x, z) < 5, v.m("#ff4a1a", { e: 0.8, v: 0.4 }));
  }),
  workbench: BV(20, 24, 18, (v) => {
    const w = v.m("#a8713f", { v: 0.18 }), d = v.m("#6e4426", { v: 0.2 }), i = v.m("#c9d0dc", { m: 0.8, r: 0.3 });
    v.box(-8, 8, 11, 14, -8, 8, w);
    v.on((x) => Math.floor(x + 20) % 4 === 0, d);
    for (const x of [-6, 6]) for (const z of [-6, 6]) v.box(x - 1.6, x + 1.6, 0, 11, z - 1.6, z + 1.6, d);
    v.box(-6, 6, 3, 5, -6, 6, w);
    v.box(-5, -1, 14, 15, -5, 4, i);
    v.box(3, 4, 14, 19, -3, -2, d);
    v.box(1.6, 5.6, 18, 21, -4, -1, i, 0.5);
    v.box(2, 6, 14, 15.4, 2, 6, v.m("#ff7a4a"));
    v.box(-8, 8, 12, 13, -8.4, 8.4, v.m("#d9a94a", { m: 0.6 }));
  }),
  furnace: BV(18, 26, 18, (v) => {
    const s2 = v.m("#6d7380", { v: 0.2 }), d = v.m("#474b58", { v: 0.2 }), f = v.m("#ff8a24", { e: 1, v: 0.3 });
    v.box(-8, 8, 0, 15, -8, 8, s2, 1);
    v.on((x, y, z) => Math.floor(y) % 5 === 0 || Math.floor(x + z + 40 + Math.floor(y / 5) % 2 * 3) % 7 === 0, d);
    v.box(-4, 4, 15, 24, -7, 0, s2, 0.8);
    v.box(-4.8, 4.8, 22, 24, -7.8, 0.8, d);
    v.cut((x, y, z) => z > 3 && Math.abs(x) < 4.6 && y > 2 && y < 9 - Math.abs(x) * 0.3);
    v.fill((x, y, z) => z > 2 && z < 4.6 && Math.abs(x) < 4.6 && y > 1.6 && y < 8 - Math.abs(x) * 0.4, f);
    v.fill((x, y, z) => z > 6.6 && z < 9 && Math.abs(Math.hypot(x, y - 3) - 6.4) < 0.9 && y > 2, v.m("#c9923a", { m: 0.7, r: 0.3 }));
  }),
  anvil: BV(18, 18, 14, (v) => {
    const k = v.m("#3a4052", { m: 0.7, r: 0.35, v: 0.1 }), l2 = v.m("#6d7894", { m: 0.8, r: 0.25 }), e = v.m("#5fe0ff", { e: 1 });
    v.box(-6, 6, 0, 3, -5, 5, k, 0.8);
    v.box(-3, 3, 3, 8, -3, 3, k, 0.6);
    v.box(-6, 7, 8, 13, -4.4, 4.4, k, 0.6);
    v.fill((x, y, z) => x < -5 && x > -9 && Math.abs(y - 11.4) < 1.6 + (x + 9) * 0.2 && Math.abs(z) < (x + 9) * 0.9, k);
    v.box(-6, 7, 12.4, 13.6, -4.4, 4.4, l2);
    v.on((x, y, z) => Math.abs(z) > 4 && y > 9 && y < 12 && Math.floor(x + 20) % 3 === 0, e);
  }),
  cauldron: BV(20, 20, 20, (v) => {
    const k = v.m("#34303f", { m: 0.5, r: 0.45, v: 0.14 }), g = v.m("#7dff5a", { e: 0.9, v: 0.25 });
    v.fill((x, y, z) => {
      const r = 7.4 * Math.sqrt(Math.max(0, 1 - ((y - 8) / 7.4) ** 2)) + (y > 13 ? 2 : 0), q = Math.hypot(x, z);
      return y > 1 && y < 15 && q < Math.max(r, y > 12 ? 7 : 0) && (q > 5.6 || y < 4);
    }, k);
    v.fill((x, y, z) => y > 11.6 && y < 13 && Math.hypot(x, z) < 6, g);
    v.ell(2, 13, 2, 1.6, 1.4, 1.6, g);
    v.ell(-2.4, 13, -1, 1.2, 1.2, 1.2, g);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09;
      v.cap([Math.cos(a) * 5, 3, Math.sin(a) * 5], [Math.cos(a) * 7, 0, Math.sin(a) * 7], 1.4, 1, k);
    }
    v.fill((x, y, z) => Math.abs(y - 9) < 0.8 && Math.hypot(x, z) < 8.2 && Math.hypot(x, z) > 7, v.m("#c9923a", { m: 0.7, r: 0.3 }));
  }),
  chest: BV(18, 18, 16, (v) => {
    const w = v.m("#a86a3a", { v: 0.18 }), d = v.m("#6e4022", { v: 0.18 }), g = v.m("#ffc24a", { m: 0.8, r: 0.28 });
    v.box(-7.4, 7.4, 0, 8, -6, 6, w);
    v.fill((x, y, z) => y >= 8 && Math.abs(x) < 7.4 && Math.hypot(z, y - 8) < 6, w);
    v.on((x, y) => Math.floor(x + 20) % 4 === 0, d);
    v.fill((x, y, z) => Math.abs(Math.abs(x) - 5.6) < 1 && (y < 8 && Math.abs(z) < 6.6 || y >= 8 && Math.hypot(z, y - 8) < 6.6), g);
    v.fill((x, y, z) => Math.abs(y - 8) < 0.8 && Math.abs(x) < 7.8 && Math.abs(z) < 6.6, g);
    v.box(-1.8, 1.8, 5.4, 10.4, 5.6, 7.8, g, 0.5);
    v.box(-0.6, 0.6, 7, 8.6, 7.4, 8, v.m("#3a1f2a"));
  }),
  bed: BV(18, 14, 34, (v) => {
    const w = v.m("#8a5832", { v: 0.2 }), c = v.m("#d8344f", { v: 0.1 }), p = v.m("#f6eddc", { v: 0.06 });
    v.box(-7.4, 7.4, 2, 5, -15, 15, w);
    for (const x of [-6.6, 6.6]) for (const z of [-14, 14]) v.box(x - 1.2, x + 1.2, 0, z < 0 ? 12 : 8, z - 1.2, z + 1.2, w);
    v.box(-7, 7, 6, 11, -15.4, -13.6, w);
    v.box(-6.6, 6.6, 5, 8, -13, 13, p, 1);
    v.box(-7, 7, 5, 9, -5, 13.6, c, 1.2);
    v.on((x, y, z) => y > 7 && Math.abs(z + 3) < 1.4, v.m("#ffd166"));
    v.box(-5, 5, 8, 10.4, -12, -7, p, 1.2);
  }),
  altar: BV(22, 26, 22, (v) => {
    const s2 = v.m("#4a4660", { v: 0.16 }), g = v.m("#d9a94a", { m: 0.8, r: 0.3 }), e = v.m("#ff7a2f", { e: 1, v: 0.2 });
    v.box(-8, 8, 0, 3, -8, 8, s2, 1);
    v.box(-5, 5, 3, 10, -5, 5, s2, 1);
    v.box(-8, 8, 10, 13, -8, 8, s2, 1);
    v.on((x, y, z) => y > 10.6 && y < 12 && (Math.abs(x) > 7 || Math.abs(z) > 7), g);
    v.on((x, y, z) => y > 4 && y < 9 && Math.abs(x + z) % 4 < 1, e);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.78;
      v.chain([[Math.cos(a) * 7, 13, Math.sin(a) * 7], [Math.cos(a) * 9, 17, Math.sin(a) * 9], [Math.cos(a) * 5.4, 21, Math.sin(a) * 5.4]], 1.5, 0.4, g);
    }
    v.ell(0, 17, 0, 3, 3.4, 3, e);
  }),
  door: BV(18, 34, 6, (v) => {
    const w = v.m("#8a5832", { v: 0.18 }), d = v.m("#5e3a20", { v: 0.16 }), g = v.m("#d9a94a", { m: 0.8, r: 0.3 });
    v.box(-8, 8, 0, 32, -1.4, 1.4, w);
    v.on((x) => Math.floor(x + 20) % 4 === 0, d);
    for (const y of [4, 26]) v.box(-8, 8, y - 1, y + 1.4, -1.9, 1.9, g);
    v.box(4.6, 6.4, 14, 16.4, -2.6, 2.6, g);
    v.fill((x, y, z) => Math.hypot(x, y - 22) < 3 && Math.abs(z) < 1.6, v.m("#ffb64a", { e: 0.6 }));
  }),
  barrel: BV(18, 18, 18, (v) => {
    const w = v.m("#9a6236", { v: 0.2 }), g = v.m("#6d7894", { m: 0.7, r: 0.35 });
    v.fill((x, y, z) => y < 16 && Math.hypot(x, z) < 6 + 1.6 * Math.sin(y / 16 * Math.PI), w);
    v.on((x, y, z) => Math.floor(Math.atan2(z, x) * 4 + 30) % 3 === 0, v.m("#7a4a28", { v: 0.2 }));
    for (const y of [3, 13]) v.fill((x, Y2, z) => Math.abs(Y2 - y) < 1 && Math.hypot(x, z) < 7.3, g);
  }),
  crate: BV(18, 18, 18, (v) => {
    const w = v.m("#b5814a", { v: 0.18 }), d = v.m("#7a4f2a", { v: 0.16 });
    v.box(-7, 7, 0, 14, -7, 7, w);
    const E3 = (a, b) => Math.abs(a) > 5.4 || Math.abs(b - 7) > 5.4 || Math.abs(Math.abs(a) - Math.abs(b - 7)) < 1;
    v.on((x, y, z) => Math.abs(z) > 6 && E3(x, y) || Math.abs(x) > 6 && E3(z, y) || y > 13 && (Math.abs(x) > 5.4 || Math.abs(z) > 5.4), d);
  }),
  fence: BV(18, 18, 6, (v) => {
    const w = v.m("#9a6a3e", { v: 0.2 });
    v.box(-1.8, 1.8, 0, 17, -1.8, 1.8, w, 0.5);
    for (const y of [6, 12]) v.box(-8, 8, y - 1.2, y + 1.2, -0.9, 0.9, w);
  }),
  statue_base: BV(2, 2, 2, (v) => v.box(-1, 1, 0, 2, -1, 1, v.m("#888888")))
};

// tools/model/pisir.ts
var BUT = { bas: [2600, 420], sac: [2700, 420], sakal: [1500, 260], be: [1900, 300], mg: [2500, 420], g: [6800, 950], ge: [2600, 400], pe: [2400, 380], uk: [2300, 330], ok: [1900, 260], ub: [1400, 210], ab: [1700, 250], kn: [1300, 260] };
var azalt = (o, L, n) => {
  let r = L, e = 0.025;
  for (let i = 0; i < 26 && r.length > n * 3; i++) r = sade(o, e *= 1.22, 0, r);
  return r;
};
if (process.env.BIRLES) {
  const Y2 = process.env.BIRLES.split(",").flatMap((f) => v8.deserialize(fs.readFileSync(f))), dp = process.env.DEPO, m = /* @__PURE__ */ new Map();
  if (process.env.SUZ && fs.existsSync(dp)) for (const q of v8.deserialize(fs.readFileSync(dp))) m.set(q.k, q);
  for (const q of Y2) m.set(q.k, q);
  fs.writeFileSync(dp, v8.serialize([...m.values()]));
  const L = [...m.values()].sort((a, b2) => a.k < b2.k ? -1 : 1);
  const b = paketle(L, { y: Object.keys(MK) }), out = process.env.CIKTI || "client/public/model.bin";
  fs.writeFileSync(out, b);
  const T2 = (a) => a.i / 3;
  console.log([...L].sort((a, b2) => T2(b2) - T2(a)).slice(0, +(process.env.LIST || 24)).map((t) => `${t.k} ${T2(t)}/${t.j / 3}`).join("  "));
  console.log(L.length, "model", Math.round(L.reduce((s2, a) => s2 + T2(a), 0)), "\xFC\xE7gen", (b.length / 1024).toFixed(0) + " KB \u2192", out);
} else {
  await hazir();
  const [pi, pn] = (process.env.PAY || "0/1").split("/").map(Number), f = process.argv[2], isler = [];
  const at = (k, h, a, b, c, d, yuk = 1) => {
    if (!f || new RegExp(f).test(k)) isler.push([k, () => hamPaket(k, h(), a, b, c, d), yuk]);
  };
  for (const k in DEV) if (!f || new RegExp(f).test("c_" + k)) isler.push(["c_" + k, () => canavarPaket("c_" + k, DEV[k](), ...DEV_N[k]), 9]);
  for (const k in CANAVAR) if (!DEV[k]) {
    if (!f || new RegExp(f).test("c_" + k)) isler.push(["c_" + k, () => canavarPaket("c_" + k, CANAVAR[k](), ...{ oburgok: [48e3, 12e3], ay: [12e3, 3e3], bekci: [7e3, 1500] }[k] || []), k === "oburgok" ? 9 : 4]);
  }
  for (const k in MK) {
    if (CANAVAR[k] || DEV[k]) continue;
    const dev = /^(buzboynuz|akrepsah|kozkabuk|vorlun|oburgok|ay)$/.test(k);
    at("c_" + k, MK[k], 0.14, 0.6, k === "oburgok" ? 26e3 : dev ? 9e3 : 4200, k === "oburgok" ? 8e3 : dev ? 2400 : 800, dev ? 40 : 8);
  }
  for (const [k, g] of KAHRAMAN) if (!f || new RegExp(f).test(k)) isler.push([k, () => {
    const r = form(g()), q = k.split("_")[1], [n0, n1] = BUT[q.replace(/\d/g, "")] || [2e3, 400];
    return parca(k, r.o, r.mats, 0.043, 0, 0, {}, 0, 0, [azalt(r.o, r.a, n0), azalt(r.o, r.b, n1)]);
  }, 5]);
  for (const k in W) for (let t = 0; t < 5; t++) at(`w_${k}${t}`, () => tek(W[k](t), WS), 0.12, 0.5, 900, 260);
  for (const k in LEGEND) at("w_" + k, () => tek(LEGEND[k](3), WS), 0.12, 0.5, 1500, 400, 3);
  for (const k in ITEMV) at("i_" + k, () => tek(ITEMV[k](), 0.025), 0.14, 0.6, 700, 200);
  for (const k in BLOCKV) at("b_" + k, () => tek(BLOCKV[k](), 1 / 16), 0.16, 0.6, 700, 220, 2);
  const yk = Array(pn).fill(0), R2 = [];
  for (const [i, [k, h, y]] of isler.map((x, i2) => [i2, x]).sort((a, b) => b[1][2] - a[1][2])) {
    const p = yk.indexOf(Math.min(...yk));
    yk[p] += y;
    if (p !== pi) continue;
    const t = Date.now();
    R2.push({ ...h(), sira: i });
    if (process.env.SURE && Date.now() - t > 1500) console.log(k, Date.now() - t, "ms");
  }
  fs.writeFileSync(process.env.PARCA, v8.serialize(R2));
}
