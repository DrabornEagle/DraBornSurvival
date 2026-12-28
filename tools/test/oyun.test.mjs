// Oyun verisi ve dünya üretimi: eksik eşya, yapılamayan tarif, bitirilemeyen görev ve bozuk dünya burada yakalanır
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
const src = `export * from './client/src/data/items'; export * from './client/src/data/defs'; export * from './client/src/data/blocks'; export * from './client/src/data/biomes'; export { Gen } from './client/src/world/gen'; export * from './client/src/game/state'; export { KOYLER } from './client/src/world/koy';`;
const r = await build({ stdin: { contents: src, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', define: { FHD: 'false' }, loader: { '.json': 'json' }, logLevel: 'error' });
const D = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const { ITEMS, RECIPES, SHOP, TEZGAH, HIZMET, KOYU, KOYLER, IDK, newChar, accept, available, progress, refresh, turnIn, quest, MOBS, BOSSES, QUESTS, NPCS, CLASSES, BLOCKS, B, BIOMES, Gen, STN, match } = D;
const icons = JSON.parse(fs.readFileSync('client/src/data/icons.json', 'utf8')); const var_ = k => k === 'coin' || !!ITEMS[k]; const uyar = k => Object.keys(ITEMS).some(i => match(i, k));

test('bütün başvurular var olan eşyaya gider', () => {
  for (const x of RECIPES) { assert.ok(var_(x.out), 'tarif çıktısı yok: ' + x.out); assert.ok(STN[x.st], x.out + ' istasyonu yok: ' + x.st); for (const k of Object.keys(x.in)) assert.ok(k === 'coin' || uyar(k), `${x.out} malzemesi yok: ${k}`); }
  for (const L of [SHOP, ...Object.values(TEZGAH)]) for (const [k, p] of L) assert.ok(var_(k) && p > 0, 'dükkân: ' + k);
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

test('köyler güvenli yerde, köylülerin ve görevlerin yeri var', () => {
  const NK = NPCS.filter(n => n.koy); for (const k of KOYLER) assert.ok(NK.some(n => n.koy === k.key), k.name + ' boş'); for (const n of NPCS) for (const h of HIZMET[n.key] || []) assert.ok(['dukkan', 'ors', 'sifa', 'harita', 'kazan'].includes(h)); for (const k of [...Object.keys(TEZGAH), ...Object.keys(HIZMET)]) assert.ok(NPCS.some(n => n.key === k), k);
  for (const seed of [1, 77, 4242, 987654321]) { const g = new Gen(seed), L = g.sites.filter(s => s.key.startsWith('koy_')); assert.equal(L.length, KOYLER.length, `${seed}: köy sayısı`);
    for (const s of L) { for (const o of g.sites) if (o !== s) assert.ok(Math.hypot(o.x - s.x, o.z - s.z) > s.r + (o.r || 0) + 8, `${seed}: ${s.name} ile ${o.name} iç içe`); let ray = 1e9; for (let i = 0; i < g.hat.n; i++) ray = Math.min(ray, Math.hypot(g.hat.X[i] - s.x, g.hat.Z[i] - s.z)); assert.ok(ray > s.r + 8, `${seed}: ${s.name} rayın üstünde (${ray | 0})`);
      const C = new Map(), id = (x, y, z) => { const cx = x >> 4, cz = z >> 4, k = cx + ',' + cz; let c = C.get(k); if (!c) C.set(k, c = g.chunk(cx, cz)); return c[(y << 8) | ((z & 15) << 4) | (x & 15)] & 255; };
      for (const n of NK.filter(n => n.koy === s.key)) { const x = s.x + n.x, z = s.z + n.z; assert.ok(BLOCKS[id(x, s.y, z)].solid, `${seed}: ${n.name} havada`); for (const u of [1, 2]) assert.ok(!BLOCKS[id(x, s.y + u, z)].solid, `${seed}: ${n.name} duvarın içinde (${BLOCKS[id(x, s.y + u, z)].key})`); }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let r = 21; r < 26; r++) for (const u of [1, 2]) assert.ok(!BLOCKS[id(s.x + dx * r, s.y + u, s.z + dz * r)].solid, `${seed}: ${s.name} kapısı kapalı ${dx},${dz} ${r}`); } }
});
test('köy görevleri kabul edilir, ilerler ve biter', () => {
  const c = newChar('Deneme', { cls: 'sovalye', skin: 0, hair: 0, accent: 0, style: 0 }); c.lv = 14; c.seen = ['home']; assert.ok(!available(c).some(q => KOYU[q.npc]), 'bulunmamış köyün görevi listede'); assert.ok(available(c, 'boran').length, 'köylünün kendisi görev vermeli'); c.quests.m2 = { p: [], s: 2 };
  accept(c, quest('k1')); assert.equal(c.quests.k1.s, 0); c.seen.push('koy_col'); progress(c, 'visit', 'koy_col'); refresh(c); assert.equal(c.quests.k1.s, 1); assert.ok(turnIn(c, quest('k1'))); accept(c, quest('k2')); assert.equal(c.quests.k2.p[0], 1, 'görülen köyler sayılmalı'); for (const k of ['koy_kar', 'koy_orman', 'koy_mantar', 'koy_guz']) { c.seen.push(k); progress(c, 'visit', k); } refresh(c); assert.equal(c.quests.k2.s, 1);
  for (const q of QUESTS.filter(q => KOYU[q.npc] || q.id === 'k3')) { accept(c, q); q.goal.forEach((g, i) => { if (g.t === 'have') return; assert.ok(['bul', 'savun', 'yaris', 'tren', 'roket', 'ay', 'talk', 'visit'].includes(g.t), q.id + ' türü ' + g.t); if (g.t === 'savun') assert.ok(KOYLER.some(k => k.key === g.k), q.id); if (g.t === 'talk') assert.ok(NPCS.some(n => n.key === g.k), q.id); for (let j = 0; j < g.n; j++) progress(c, g.t, g.k || ''); assert.equal(c.quests[q.id].p[i], g.n, q.id); }); }
});

test('APK ve Google Play sürüm kodları eşit, içerik numarası küçülmez', () => {
  const s = JSON.parse(fs.readFileSync(new URL('../../surum.json', import.meta.url), 'utf8'));
  assert.equal(s.code, s.play); assert.equal(s.kabuk.apk.kod, s.code); assert.ok(s.kabuk.play.kod <= s.play); assert.ok(s.icerik >= 10);
});
