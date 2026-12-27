// Çizim altyapısı: ağ örgüsünün doğruluğu ve kalite uyarlaması
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild';
const src = `export { Uyar } from './client/src/render/engine'; export { mesh } from './client/src/world/mesher'; export { H, B, bi } from './client/src/data/blocks';`;
const r = await build({ stdin: { contents: src, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', define: { FHD: 'false' }, loader: { '.json': 'json' }, logLevel: 'error' });
const { Uyar, mesh, H, B, bi } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** taş arazi: inişli çıkışlı yüzey, ortada kapalı bir oyuk ve bir kuyu */
const arazi = () => { const nb = Array.from({ length: 9 }, () => new Uint16Array(256 * H)); for (const c of nb) for (let i = 0; i < 256; i++) for (let y = 0; y < 60 + (i * 7 % 5); y++) c[y << 8 | i] = B.stone; for (let y = 30; y < 33; y++) for (let x = 4; x < 9; x++) nb[4][bi(x, y, 6)] = 0; for (let y = 50; y < H; y++) nb[4][bi(12, y, 12)] = 0; return nb; };
/** dört köşeli yüzleri açar: yön, dokunduğu düzlem ve örttüğü birim kareler */
const yuzler = a => { const L = []; for (let q = 0; q < a.length; q += 8) { const f = a[q] >>> 18 & 7, lo = [99, 999, 99], hi = [0, 0, 0]; for (let c = 0; c < 4; c++) { const w = a[q + c * 2], p = [w & 31, w >>> 5 & 255, w >>> 13 & 31]; assert.equal(w >>> 18 & 7, f, 'yüzün köşeleri aynı yöne bakmalı'); p.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); } const e = f >> 1; assert.equal(lo[e], hi[e], 'yüz düz olmalı'); L.push({ f, lo, hi, e }); } return L; };
test('ağ örgüsü: açıkta kalan her blok yüzü bir kez, kapalı yüzler hiç çizilmez', () => {
  const nb = arazi(), C = nb[4], blok = (x, y, z) => y < 0 ? 1 : y >= H ? 0 : nb[(z < 0 ? 0 : z > 15 ? 2 : 1) * 3 + (x < 0 ? 0 : x > 15 ? 2 : 1)][bi(x & 15, y, z & 15)]; const m = mesh(nb, new Uint8Array(768).fill(120), 0, 0, 0), gor = new Map();
  for (const { f, lo, hi, e } of [...yuzler(m.solid), ...yuzler(m.deep)]) { const a = [0, 1, 2].filter(i => i !== e); for (let u = lo[a[0]]; u < hi[a[0]]; u++) for (let v = lo[a[1]]; v < hi[a[1]]; v++) { const p = [0, 0, 0]; p[a[0]] = u; p[a[1]] = v; p[e] = lo[e] - (f & 1 ? 0 : 1); const k = p.join() + ':' + f; gor.set(k, (gor.get(k) || 0) + 1); } }
  let n = 0; for (let y = 1; y < H - 1; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (C[bi(x, y, z)]) N.forEach((d, f) => { if (!blok(x + d[0], y + d[1], z + d[2])) { n++; assert.equal(gor.get([x, y, z].join() + ':' + f), 1, `yüz ${x},${y},${z} yön ${f}`); } });
  assert.ok(n > 256); for (const k of gor.keys()) { const [p, f] = k.split(':'), [x, y, z] = p.split(',').map(Number); if (y > 0) assert.ok(C[bi(x, y, z)] && !blok(x + N[f][0], y + N[f][1], z + N[f][2]), 'fazladan yüz ' + k); }
});
/** sahte ekran kartı: kare süresi = sabit yük + piksel yükü; ekran 60 Hz */
const dene = (sabit, piksel, cpu = 6) => { let t = 1000; const eski = performance.now; performance.now = () => t; try { const e = { auto: true, scale: 1, q: { min: 1.6 }, base: () => 2.2, size() { } }, u = new Uyar(e); e.adapt = u; let kd = 0; u.onKademe = k => { kd = k; }; u.last = t; let son = 0; for (let i = 0; i < 6000; i++) { const ham = Math.max(cpu, sabit * (1 - kd * .12) + piksel * e.scale ** 2); son = Math.ceil(ham / 16.67 - 1e-6) * 16.67; t += son; u.cpu = cpu; u.tick(0); } return { s: e.scale, kd, son }; } finally { performance.now = eski; } };
const ALT = 1.6 / 2.2;
test('uyarlama: işlemci yetişemiyorsa netlik düşürülmez, ayrıntı kademesi iner', () => { const r = dene(4, 6, 30); assert.equal(r.s, 1); assert.ok(r.kd > 0); });
test('uyarlama: ekran kartı yetişemiyorsa çözünürlük iner ama alt sınırın altına düşmez', () => { const r = dene(4, 18); assert.ok(r.s < 1 && r.s >= ALT - 1e-9, 'ölçek ' + r.s); assert.ok(r.son < 17, 'kare ' + r.son); const a = dene(30, 40); assert.ok(a.s >= ALT - 1e-9, 'ölçek ' + a.s); });
test('uyarlama: hızlı telefonda hiçbir şey düşmez', () => { const r = dene(4, 8); assert.equal(r.s, 1); assert.equal(r.kd, 0); });
