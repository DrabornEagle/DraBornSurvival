// node tools/ara-duzey.mjs: pişmiş model paketine orta ayrıntı düzeyini ekler (client/public/model.bin). Köşeler aynı kalır, yalnız yeni üçgen listeleri yazılır.
// Hata sınırı ekrandaki bir noktadan küçük seçilir: orta düzey oyun kamerasında tam düzeyden ayırt edilmez, ama ekran kartı yarısı kadar üçgen işler.
import fs from 'fs'; import { MeshoptDecoder as D } from 'meshoptimizer/decoder'; import { MeshoptEncoder as E } from 'meshoptimizer/encoder'; import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';
await Promise.all([D.ready, E.ready, S.ready]); const P = 'client/public/model.bin', b = fs.readFileSync(P), hn = b.readUInt32LE(0), J = JSON.parse(b.subarray(4, 4 + hn)), base = 4 + hn, al = (o, n) => new Uint8Array(b.subarray(base + o, base + o + n));
const veri = []; let at = 0; const put = u => { const o = at; veri.push(u); at += u.length; return [o, u.length]; }; let hi = 0, or = 0, lo = 0, lo0 = 0;
/* köşe önbelleğine göre sırala, indisler özgün kalır */
const sira = i => { const c = i.slice(), [rm] = E.reorderMesh(c, true, false), inv = new Uint32Array(rm.length); for (let v = 0; v < rm.length; v++) if (rm[v] !== 0xffffffff) inv[rm[v]] = v; return c.map(x => inv[x]); };
for (const k of J.l) {
  const V = new Uint8Array(k.n * 16); D.decodeVertexBuffer(V, k.n, 16, al(k.o[0], k.o[1])); const I = (n, o, l) => { const u = new Uint32Array(n); if (n) D.decodeIndexBuffer(new Uint8Array(u.buffer), n, 4, al(o, l)); return u; }, a = I(k.i, k.o[2], k.o[3]), j = I(k.j, k.o[4], k.o[5]); let jb = al(k.o[4], k.o[5]), jn = k.j;
  const s16 = new Int16Array(V.buffer), s8 = new Int8Array(V.buffer), q = k.q[0] / 32767, p = new Float32Array(k.n * 3), A = new Float32Array(k.n * 5); let R = 0; for (let i = 0; i < k.n; i++) { for (let e = 0; e < 3; e++) { p[i * 3 + e] = s16[i * 8 + e] * q; R = Math.max(R, Math.abs(p[i * 3 + e])); A[i * 5 + e] = s8[i * 16 + 8 + e] / 127; } A[i * 5 + 3] = V[i * 16 + 11] / 255; A[i * 5 + 4] = V[i * 16 + 12] / 128; }
  /* ayrı kemiklerin parçaları birbirini kilitlemesin */ const pb = p.slice(); for (let i = 0; i < k.n; i++) pb[i * 3] += V[i * 16 + 6] * R * 2.2;
  const sade = (ind, err, w = .5) => S.simplifyWithAttributes(ind, pb, 3, A, 5, [err * w, err * w, err * w, err * w * .8, err * w * .7], null, 0, err, ['ErrorAbsolute', 'Prune'])[0];
  const blok = k.k.startsWith('b_'), err = k.k.startsWith('c_') ? Math.max(.006, (k.h || 1.8) * .0021) : /* ince kumaş ve halka: daha sıkı sınır */ /^h_(pe|g|ge)_|^h_mg/.test(k.k) ? .0035 : .006;
  let m = k.i > 900 && !blok ? sade(a, err, 1) : new Uint32Array(0); if (m.length > k.i * .82) m = new Uint32Array(0);
  /* blok modelleri uzakta: bazılarının uzak düzeyi yok ya da yakınla aynı */ if (blok && (!k.j || k.j > k.i * .45)) { const u = sade(a, .022, .2); if (u.length < (k.j || k.i) * .8 && u.length) { const r = sira(u); jb = E.encodeIndexBuffer(new Uint8Array(r.buffer), r.length, 4); jn = r.length; } }
  const mr = m.length ? sira(m) : m, mb = mr.length ? E.encodeIndexBuffer(new Uint8Array(mr.buffer), mr.length, 4) : new Uint8Array(0); hi += k.i / 3; or += (mr.length || k.i) / 3; lo0 += (k.j || k.i) / 3; lo += (jn || k.i) / 3;
  if (process.env.AYR && k.i > (+process.env.AYR || 3000)) console.log(k.k.padEnd(18), k.i / 3, '→', (mr.length || k.i) / 3, '→', (jn || k.i) / 3);
  k.o = [...put(al(k.o[0], k.o[1])), ...put(al(k.o[2], k.o[3])), ...put(jb), ...put(mb)]; k.j = jn; k.u = mr.length;
}
const js = Buffer.from(JSON.stringify(J)), h = Buffer.alloc(4); h.writeUInt32LE(js.length); const son = Buffer.concat([h, js, ...veri]); fs.writeFileSync(process.argv[2] || P, son); console.log(`üçgen: tam ${hi}, orta ${or}, uzak ${lo0} → ${lo}; paket ${(b.length / 1e6).toFixed(2)} → ${(son.length / 1e6).toFixed(2)} MB`);
