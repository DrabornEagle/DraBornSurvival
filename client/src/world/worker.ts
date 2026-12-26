import { Gen } from './gen'; import { mesh, biomeTint } from './mesher'; import { BIOMES } from '../data/biomes'; import { BLOCKS, B, SEA } from '../data/blocks'; import { hash2, clamp } from '../core/noise';
let gen: Gen; const post = (m: any, t: Transferable[] = []) => (self as any).postMessage(m, t);
/** karışık tipli köşe akışını konum + bayt dizisine ayırır */
function dei(a: Float32Array) { const n = a.length / 6, p = new Float32Array(n * 3), u = new Uint8Array(n * 12), b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < n; i++) { p[i * 3] = a[i * 6]; p[i * 3 + 1] = a[i * 6 + 1]; p[i * 3 + 2] = a[i * 6 + 2]; const s = i * 24 + 12, d = i * 12; for (let k = 0; k < 12; k++) u[d + k] = b[s + k]; } return { p, u }; }
self.onmessage = (e: MessageEvent) => {
  const m = e.data;
  if (m.t === 'init') { gen = new Gen(m.seed); return; }
  if (m.t === 'gen') { const v = gen.chunk(m.cx, m.cz), tint = biomeTint(gen, m.cx, m.cz), bio = new Uint8Array(16); for (let i = 0; i < 16; i++) bio[i] = gen.raw(m.cx * 16 + (i & 3) * 4 + 2, m.cz * 16 + (i >> 2) * 4 + 2).b; return post({ t: 'gen', cx: m.cx, cz: m.cz, v, tint, bio }, [v.buffer, tint.buffer, bio.buffer]); }
  if (m.t === 'mesh') { const r = mesh(m.nb, m.tint, m.cx, m.cz, m.fol); const d = { cards: dei(r.cards), fol: dei(r.fol), water: dei(r.water) }; const o: any = { ...r, ...d }; return post({ t: 'mesh', cx: m.cx, cz: m.cz, ver: m.ver, fol: m.fol, r: o }, [r.solid.buffer, r.deep.buffer, r.leaf.buffer, r.models.buffer, r.light.buffer, d.cards.p.buffer, d.cards.u.buffer, d.fol.p.buffer, d.fol.u.buffer, d.water.p.buffer, d.water.u.buffer] as any); }
  if (m.t === 'map') { // harita şeridi: renk + yükseklik (1 piksel = 2 blok)
    const S = 1024, y0 = m.row, n = m.n, px = new Uint8ClampedArray(S * n * 4), hh = new Uint8Array(S * n), bb = new Uint8Array(S * n); const hs = new Float32Array(S + 1); let prev = new Float32Array(S + 1);
    for (let i = 0; i <= S; i++) prev[i] = gen.col((i - 512) * 2, (y0 - 1 - 512) * 2).h;
    for (let j = 0; j < n; j++) { const z = (y0 + j - 512) * 2; let left = gen.col(-1026, z).h; for (let i = 0; i < S; i++) { const x = (i - 512) * 2, c = gen.col(x, z), h = c.h, o = (j * S + i) * 4, r = hash2(i, y0 + j, 5); hs[i] = h; let col = BIOMES[c.b].map, sh = 0; const dx = h - left, dz = h - prev[i]; left = h;
      if (h < SEA) { const d = clamp((SEA - h) / 20); col = [58 - d * 40, 156 - d * 84, 196 - d * 62]; if (c.b === 3 || c.b === 4) col = [150, 200, 226]; } else { sh = clamp((dx + dz) * -.085, -.42, .42); if (h < SEA + 2.2) col = c.b === 9 ? [70, 62, 70] : [226, 206, 150]; const steep = Math.abs(dx) + Math.abs(dz); if (steep > 5) { const k = clamp((steep - 5) / 5) * .6, rc = c.b === 6 ? [150, 66, 44] : c.b === 9 ? [50, 44, 54] : [120, 120, 130]; col = col.map((v, q) => v + (rc[q] - v) * k); } if (c.b === 3 && h > 80) col = [246, 250, 255]; if (c.b === 9 && Math.hypot(x - gen.volcano.x, z - gen.volcano.z) < 27) col = [255, 122, 30]; if (c.road) col = [222, 196, 148]; else { const td = [.1, .42, .36, .12, .5, .01, .05, .55, .34, .06, .14, 0][c.b]; if (r < td) { const tc = BIOMES[c.b].grass; const f = c.b === 2 ? [214, 96, 40] : c.b === 8 ? [196, 74, 214] : c.b === 4 || c.b === 3 ? [70, 124, 112] : c.b === 9 ? [50, 40, 50] : tc.map(v => v * .55); col = col.map((v, q) => v * .35 + f[q] * .65); } } if (Math.abs(((h / 12) % 1 + 1) % 1) < .06 && h > SEA + 6) sh -= .07; }
      for (const s of gen.isles) if (gen.isleTop(s, x, z) > 0) { col = r < .15 ? [70, 170, 110] : [150, 236, 180]; sh = .12; }
      px[o] = col[0] * (1 + sh); px[o + 1] = col[1] * (1 + sh); px[o + 2] = col[2] * (1 + sh); px[o + 3] = 255; hh[j * S + i] = Math.max(0, h); bb[j * S + i] = c.b; } prev.set(hs); }
    return post({ t: 'map', row: y0, n, px, hh, bb }, [px.buffer, hh.buffer, bb.buffer]);
  }
};
void BLOCKS; void B;
