// Gece ayları ve hava olayları: bütün oyuncular aynı sonucu bulur, türler sırayla değil karışık ama eksiksiz gelir
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild';
const src = `export { AYLAR, ayTuru, ayDef, ayYuz } from './client/src/game/aylar'; export { Sky, DILIM } from './client/src/game/sky'; export { SECENEK, OLAY } from './client/src/game/hava'; export { ITEMS } from './client/src/data/items'; export { MOBS, BOSSES } from './client/src/data/defs'; export { P as SVG } from './client/src/ui/svg';`;
const r = await build({ stdin: { contents: src, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', define: { FHD: 'false' }, loader: { '.json': 'json' }, logLevel: 'error' });
const M = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')); const { AYLAR, ayTuru, ayDef, ayYuz, Sky, DILIM, SECENEK, OLAY, ITEMS, MOBS, BOSSES } = M;

test('her destede bütün aylar birer kez çıkar, aynı ay iki gece üst üste gelmez', () => {
  const N = AYLAR.length, G = N * 10, ilk = new Set(); assert.equal(N, 11); for (const s of [1, 77, 4242, 987654321, 2 ** 31 + 5]) { const L = Array.from({ length: G }, (_, i) => ayTuru(s, i + 1)); assert.deepEqual(L, Array.from({ length: G }, (_, i) => ayTuru(s, i + 1))); for (let i = 1; i < G; i++) assert.notEqual(L[i], L[i - 1], `tohum ${s}, gece ${i + 1}`); for (let i = 0; i < G; i += N) assert.equal(new Set(L.slice(i, i + N)).size, AYLAR.length); ilk.add(L.slice(0, N).join()); } assert.ok(ilk.size > 3, 'her dünyada sıra farklı');
});

test('ay türlerinin ganimeti, yardımcıları ve mermileri oyunda vardır', () => {
  AYLAR.forEach((t, i) => { const d = ayDef(i); assert.equal(d.key, 'disliay'); assert.ok(d.name && d.title && d.tip && d.intro); for (const [k] of d.loot) assert.ok(ITEMS[k], `${t.ad}: ${k}`); assert.ok(MOBS[t.mini], `${t.ad}: ${t.mini}`); assert.ok(ayYuz(i)); assert.ok(t.ilan); }); assert.equal(new Set(AYLAR.map(t => t.ad)).size, AYLAR.length); assert.equal(ayDef(0).name, BOSSES.disliay.name);
});

test('hava saatten türetilir: aynı anda aynı yerde herkes aynı olayı görür', () => {
  const kur = weather => { const s = Object.create(Sky.prototype); s.w = { biome: () => ({ weather }) }; s.zorla = null; s.sabit = false; s.ayT = 0; return s; }; const say = {}; for (const k of ['rain', 'storm', 'snow', 'sand', 'dust', 'ash', 'spore', 'clear']) { const a = kur(k), b = kur(k); for (let i = 0; i < 4000; i++) { const t = i * 71.3, x = (i * 97) % 3000 - 1500, z = (i * 53) % 3000 - 1500, p = a.havaAt(t, x, z), q = b.havaAt(t, x, z); assert.deepEqual(p, q); assert.ok(p.k >= 0 && p.k <= 1); if (p.o) { assert.ok(OLAY[p.o], p.o); say[p.o] = (say[p.o] || 0) + 1; } } }
  for (const o of ['firtina', 'hortum', 'dolu', 'tipi', 'kumhortum', 'simsek', 'deprem', 'goktasi']) assert.ok(say[o] > 20, `${o}: ${say[o] || 0}`); assert.equal(kur('clear').havaAt(500, 0, 0).o, '');
  const s = kur('clear'); s.zorla = { k: 'rain', o: 'hortum', w: 1, t: 1000, b: 1180, x: 0, z: 0 }; assert.equal(s.havaAt(1090, 0, 0).o, 'hortum'); assert.equal(s.havaAt(1090, 0, 0).k, 1); assert.equal(s.havaAt(1200, 0, 0).o, ''); for (const k in SECENEK) { const [ad, tur, olay, w] = SECENEK[k]; assert.ok(ad && tur && w >= 0 && w <= 1); if (olay) assert.ok(OLAY[olay], olay); } assert.ok(DILIM > 60);
});
