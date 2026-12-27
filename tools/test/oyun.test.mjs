// Oyun verisi ve dünya üretimi: eksik eşya, yapılamayan tarif, bitirilemeyen görev ve bozuk dünya burada yakalanır
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
const src = `export * from './client/src/data/items'; export * from './client/src/data/defs'; export * from './client/src/data/blocks'; export * from './client/src/data/biomes'; export { Gen } from './client/src/world/gen'; export * from './client/src/game/state';`;
const r = await build({ stdin: { contents: src, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', define: { FHD: 'false' }, loader: { '.json': 'json' }, logLevel: 'error' });
const D = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const { ITEMS, RECIPES, SHOP, MOBS, BOSSES, QUESTS, NPCS, CLASSES, BLOCKS, B, BIOMES, Gen, STN, match } = D;
const icons = JSON.parse(fs.readFileSync('client/src/data/icons.json', 'utf8')); const var_ = k => k === 'coin' || !!ITEMS[k]; const uyar = k => Object.keys(ITEMS).some(i => match(i, k));

test('bütün başvurular var olan eşyaya gider', () => {
  for (const x of RECIPES) { assert.ok(var_(x.out), 'tarif çıktısı yok: ' + x.out); assert.ok(STN[x.st], x.out + ' istasyonu yok: ' + x.st); for (const k of Object.keys(x.in)) assert.ok(k === 'coin' || uyar(k), `${x.out} malzemesi yok: ${k}`); }
  for (const [k] of SHOP) assert.ok(var_(k), 'dükkân: ' + k);
  for (const m of Object.values(MOBS)) for (const [k, p, a, b] of m.drops) assert.ok(var_(k) && p > 0 && a <= b, `${m.key} ganimeti: ${k}`);
  for (const b of Object.values(BOSSES)) { for (const [k] of b.loot) assert.ok(var_(k), `${b.key} ganimeti: ${k}`); assert.equal(ITEMS[b.call]?.boss, b.key); }
  for (const b of BLOCKS) if (b.drop && b.key !== 'air') assert.ok(var_(b.drop), `${b.key} bloğundan düşen: ${b.drop}`);
  for (const c of CLASSES) { assert.equal(c.skills.length, 4); for (const [k] of c.kit) assert.ok(var_(k), `${c.key} başlangıç eşyası: ${k}`); }
});
test('her eşyanın simgesi var', () => { const eksik = Object.keys(ITEMS).filter(k => !icons.names.includes(k)); assert.deepEqual(eksik, []); });
test('elleri boş başlayan oyuncu her tarife ulaşır', () => {
  const G = new Gen(4242), gorulen = new Set(); for (let cz = -62; cz < 62; cz += 7) for (let cx = -62; cx < 62; cx += 7) for (const v of G.chunk(cx, cz)) gorulen.add(v & 255);
  const el = new Set(['coin']); let sev = 0, deg = true; for (const m of Object.values(MOBS)) for (const [k] of m.drops) el.add(k); const TK = ['wood', 'stone', 'iron', 'sky', 'dragon'];
  const nerede = new Set(['el']);
  while (deg) { deg = false; const ek = k => { if (k && !el.has(k)) { el.add(k); deg = true; } };
    for (const id of gorulen) { const b = BLOCKS[id]; if (b.k !== 4 && b.hard < 50 && b.lvl <= sev) ek(b.drop); }
    for (const x of RECIPES) if ((nerede.has(x.st)) && Object.keys(x.in).every(k => [...el].some(e => match(e, k)))) { ek(x.out); if (STN[x.out] && !nerede.has(x.out)) { nerede.add(x.out); deg = true; } }
    TK.forEach((t, i) => { if (el.has('pickaxe_' + t) && i + 1 > sev) { sev = i + 1; deg = true; } });
    for (const b of Object.values(BOSSES)) if (el.has(b.call)) for (const [k] of b.loot) ek(k); }
  assert.deepEqual(RECIPES.filter(x => !el.has(x.out)).map(x => x.out), [], 'ulaşılamayan tarifler');
  for (const q of QUESTS) for (const g of q.goal) if (g.t === 'have' || g.t === 'craft') assert.ok([...el].some(e => match(e, g.k)), `${q.id} görevi yapılamaz: ${g.k}`);
});
test('görev zinciri kopuk değil', () => {
  const ids = new Set(QUESTS.map(q => q.id)), kisi = new Set(NPCS.map(n => n.key)); assert.equal(ids.size, QUESTS.length);
  for (const q of QUESTS) { assert.ok(kisi.has(q.npc), q.id + ' kişisi yok'); if (q.after || q.pre) assert.ok(ids.has(q.after || q.pre), q.id); for (const g of q.goal) { if (g.t === 'kill') assert.ok(MOBS[g.k] || g.k === '*' || !g.k, `${q.id}: ${g.k}`); if (g.t === 'boss') assert.ok(BOSSES[g.k] || !g.k, `${q.id}: ${g.k}`); } }
});
test('dünya tohumdan birebir aynı üretilir ve sağlamdır', () => {
  for (const seed of [1, 77, 4242, 987654321]) { const a = new Gen(seed), b = new Gen(seed); assert.deepEqual(a.sites, b.sites);
    for (const [x, z] of [[0, 0], [-37, 21], [50, -44]]) assert.ok(Buffer.from(a.chunk(x, z).buffer).equals(Buffer.from(b.chunk(x, z).buffer)), `tohum ${seed} parça ${x},${z}`);
    for (const k of ['home', 'arena_ice', 'arena_sand', 'arena_fire', 'arena_moon', 'arena_sky']) assert.ok(a.sites.some(s => s.key === k), `${seed}: ${k} yok`);
    const bio = new Set(); for (let z = -1000; z <= 1000; z += 50) for (let x = -1000; x <= 1000; x += 50) bio.add(a.col(x, z).b); for (const q of BIOMES) if (q.key !== 'isles') assert.ok(bio.has(q.id), `${seed}: ${q.name} yok`);
    const c = a.chunk(0, 0); assert.ok(c.slice(0, 256).every(v => v), 'taban delik'); }
});
