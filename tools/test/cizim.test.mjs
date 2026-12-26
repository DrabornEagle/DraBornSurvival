// Çizim altyapısı: ortak arabellek yerleşimi ve kalite uyarlaması
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild';
const src = `export { Havuz, KAP } from './client/src/world/havuz'; export { Uyar } from './client/src/render/engine'; export { mesh } from './client/src/world/mesher'; export { H, B, bi } from './client/src/data/blocks'; export { YON } from './client/src/world/havuz'; export * as THREE from 'three';`;
const r = await build({ stdin: { contents: src, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', loader: { '.json': 'json' }, logLevel: 'error' });
const { Havuz, KAP, Uyar, mesh, H, B, bi, YON, THREE } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));

test('ortak arabellek: rastgele yükleme ve boşaltmada yerler çakışmaz, boşalan yer geri kazanılır', () => {
  const g = new THREE.Group(), h = new Havuz(true, { solid: [new THREE.MeshBasicMaterial(), false, 0] }, g, g), can = new Map(); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 4000; i++) { const cx = Math.floor(R() * 20) - 10, cz = Math.floor(R() * 20) - 10, k = cx + ',' + cz, e = can.get(k); if (e) { e.b.birak(e.a, e.n); can.delete(k); } if (R() < .7) { const y = h.al(cx, cz, 1 + Math.floor(R() * 2500)); assert.ok(y && y.a >= 0 && y.a + y.n <= KAP); can.set(k, y); } }
  for (const b of h.bk) { const L = [...can.values()].filter(e => e.b === b).sort((a, c) => a.a - c.a); for (let i = 1; i < L.length; i++) assert.ok(L[i].a >= L[i - 1].a + L[i - 1].n, 'çakışma'); assert.equal(L.reduce((t, e) => t + e.n, 0), b.dolu); }
  for (const e of can.values()) e.b.birak(e.a, e.n); for (const b of h.bk) { assert.deepEqual(b.bos, [[0, KAP]]); assert.equal(b.dolu, 0); }
});
test('yüz yönleri: sayılar ve düzlem aralıkları köşe verisiyle uyuşur', () => {
  const nb = Array.from({ length: 9 }, () => new Uint16Array(256 * H)); for (const c of nb) for (let i = 0; i < 256; i++) for (let y = 0; y < 20 + (i * 7 % 5); y++) c[y << 8 | i] = B.stone; nb[4][bi(5, 22, 5)] = 0; const m = mesh(nb, new Uint8Array(768).fill(120), 0, 0, 0);
  let q = 0; YON.forEach((f, i) => { for (let k = 0; k < m.say[i]; k++, q++) for (let c = 0; c < 4; c++) { const a = m.solid[(q * 4 + c) * 2]; assert.equal(a >>> 18 & 7, f); const v = f < 2 ? a & 31 : f < 4 ? a >>> 5 & 255 : a >>> 13 & 31; assert.ok(v >= m.uc[i * 2] && v <= m.uc[i * 2 + 1]); } }); assert.equal(q * 8, m.solid.length);
});
/** sahte ekran kartı: kare süresi = sabit yük + piksel yükü */
const dene = (sabit, piksel, cpu = 6) => { let t = 1000; const eski = performance.now; performance.now = () => t; try { const e = { auto: true, scale: 1, q: { min: 1.8 }, base: () => 2.75, size() { } }, u = new Uyar(e); e.adapt = u; let kd = 0; u.onKademe = k => { kd = k; }; u.last = t; for (let i = 0; i < 6000; i++) { const ham = Math.max(cpu, sabit * (1 - kd * .12) + piksel * e.scale ** 2); t += Math.ceil(ham / 8.33) * 8.33; u.cpu = cpu; u.tick(0); } return { s: e.scale, kd }; } finally { performance.now = eski; } };
test('uyarlama: darboğaz piksel değilse netlik düşürülmez', () => { const r = dene(36, 2); assert.ok(r.s > .95, 'ölçek ' + r.s); assert.ok(r.kd > 0); });
test('uyarlama: darboğaz pikselse çözünürlük yeteri kadar iner ve hedefe varır', () => { const r = dene(4, 22); assert.ok(r.s < .85 && r.s >= .65, 'ölçek ' + r.s); });
test('uyarlama: hızlı telefonda hiçbir şey düşmez', () => { const r = dene(4, 8); assert.equal(r.s, 1); assert.equal(r.kd, 0); });
