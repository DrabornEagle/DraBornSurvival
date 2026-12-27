// Dünya üretici: 2048×2048 kıta. Aynı tohum → her cihazda birebir aynı dünya.
import { Simplex, RNG, hash2, hash3, clamp, lerp, smooth } from '../core/noise';
import { B, BLOCKS, IDK, K, H, SEA, bi } from '../data/blocks'; import { Hat } from './hat'; import { koyYerleri, koyKur, KR } from './koy';
export interface Site { key: string; name: string; x: number; z: number; y: number; r: number; type: 'village' | 'arena' | 'camp' | 'ruin' | 'bones' | 'rampa'; boss?: string; biome: number; rot: number }
const TEMPLATE = [[4, 3, 3, 3, 4], [9, 4, 4, 1, 8], [9, 2, 0, 1, 8], [6, 6, 10, 7, 7], [6, 5, 5, 5, 7]];
const STEP = 380;
export interface Col { h: number; b: number; amp: number; road: number }
export class Gen {
  a: Simplex; b: Simplex; c: Simplex; d: Simplex; cells: { x: number; z: number; b: number }[] = []; sites: Site[] = []; roads: number[][] = []; isles: { x: number; y: number; z: number; r: number }[] = []; volcano = { x: 0, z: 0 }; /** tren yolu */ hat: Hat; lat = new Map<number, number>();
  constructor(public seed: number) {
    this.a = new Simplex(seed); this.b = new Simplex(seed + 101); this.c = new Simplex(seed + 202); this.d = new Simplex(seed + 303);
    const r = new RNG(seed ^ 0x5bd1e995), rot = r.int(0, 3), mir = r.int(0, 1);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      let u = i - 2, v = j - 2; if (mir) u = -u; for (let k = 0; k < rot; k++) [u, v] = [-v, u];
      const c0 = i === 2 && j === 2, jx = c0 ? 0 : r.range(-85, 85), jz = c0 ? 0 : r.range(-85, 85); this.cells.push({ x: Math.round(u * STEP + jx), z: Math.round(v * STEP + jz), b: TEMPLATE[j][i] });
    }
    const near = (b: number, n = 0) => this.cells.filter(c => c.b === b).sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))[n] || this.cells[0];
    const vol = near(9); this.volcano = { x: vol.x, z: vol.z };
    const site = (key: string, name: string, type: Site['type'], x: number, z: number, rad: number, boss?: string) => { const s: Site = { key, name, type, x: Math.round(x), z: Math.round(z), y: 0, r: rad, boss, biome: 0, rot: r.int(0, 3) }; const c = this.raw(s.x, s.z); s.y = type === 'village' ? SEA + 9 : Math.max(SEA + 4, Math.round(c.h)); s.biome = c.b; this.sites.push(s); return s; };
    site('home', 'Ejder Ocağı', 'village', 0, 0, 50);
    const sn = near(3), de = near(5), re = near(6), fo = near(1), sh = near(8), is = near(10), ju = near(7), au = near(2), ta = near(4), as2 = near(9, 1), re2 = near(6, 1), de2 = near(5, 1);
    site('arena_ice', 'Buz Tahtı', 'arena', sn.x, sn.z, 19, 'buzboynuz'); site('arena_sand', 'Akrep Mabedi', 'arena', de.x, de.z, 19, 'akrepsah'); site('arena_fire', 'Köz Ağzı', 'arena', vol.x + 128, vol.z + 40, 19, 'kozkabuk'); site('arena_moon', 'Ay Gözlemevi', 'arena', fo.x, fo.z, 19, 'vorlun'); site('arena_sky', 'Gök Yarası', 'arena', re.x, re.z, 22, 'oburgok');
    site('bones1', 'Kadim Ejder Mezarı', 'bones', de2.x + 60, de2.z - 40, 0); site('bones2', 'Kızıl Ejderin Kaburgası', 'bones', re2.x, re2.z, 0); site('bones3', 'Külde Yatan', 'bones', as2.x, as2.z, 0);
    [[au, 'Kehribar Kampı'], [ta, 'Ayaz Kampı'], [ju, 'Yağmur Kampı'], [sh, 'Fısıltı Kampı'], [is, 'Gökaltı Kampı']].forEach(([c, n]: any, i) => site('camp' + i, n, 'camp', c.x + 24, c.z - 18, 11));
    [[150, 90, 'Yıkık Bekçi Kulesi'], [-170, -60, 'Sessiz Kule'], [au.x - 90, au.z + 80, 'Kehribar Kulesi'], [ju.x + 70, ju.z - 90, 'Sarmaşık Kulesi'], [sh.x - 80, sh.z + 70, 'Işıl Kule']].forEach(([x, z, n]: any, i) => site('ruin' + i, n, 'ruin', x, z, 7));
    for (const s of this.sites) if (s.type !== 'village' && s.type !== 'bones') this.roads.push([0, 0, s.x, s.z]);
    for (let i = 0; i < 11; i++) { const an = i / 11 * Math.PI * 2 + r.range(-.2, .2), d = i ? r.range(44, 120) : 0; this.isles.push({ x: Math.round(is.x + Math.cos(an) * d), z: Math.round(is.z + Math.sin(an) * d), y: i ? r.int(92, 122) : 104, r: i ? r.int(11, 22) : 31 }); }
    // eskiden kurulmuş dünyalar değişmesin diye en sonda: önce demiryolu, sonra ona ve bütün yerlere uzak bir fırlatma rampası
    this.hat = new Hat(this); let rx = 220, rz = 0, rc = 1e9; for (let i = 0; i < 64; i++) { const an = i / 32 * Math.PI + .1, d = i < 32 ? 205 : 265, x = Math.cos(an) * d, z = Math.sin(an) * d, q = this.raw(x, z); let c = Math.abs(q.h - SEA - 9) * 2 + (q.h < SEA + 1 ? 200 : 0) + (i > 31 ? 14 : 0); for (const s of this.sites) if (s.r) c += Math.max(0, s.r + 62 - Math.hypot(x - s.x, z - s.z)) * 4; for (let k = 0; k < this.hat.n; k += 6) { const e = Math.hypot(x - this.hat.X[k], z - this.hat.Z[k]); if (e < 62) c += (62 - e) * 2; } if (Math.hypot(x - vol.x, z - vol.z) < 210) c += 300; if (c < rc) { rc = c; rx = x; rz = z; } }
    site('rampa', 'Şafak Rampası', 'rampa', rx, rz, 24);
    // güvenli köyler: beş iklimde birer tane, en yakın istasyona birer patika
    for (const q of koyYerleri(this)) { const s = site(q.k.key, q.k.name, 'village', q.x, q.z, KR); s.y = q.y; let d = this.hat.duraklar[0], m = 1e9; for (const t of this.hat.duraklar) { const e = Math.hypot(t.px - q.x, t.pz - q.z); if (e < m) { m = e; d = t; } } if (m < 260) this.roads.push([q.x, q.z, d.px, d.pz]); }
  }
  hb(b: number, x: number, z: number, cx: number, cz: number): number {
    const { a, b: q, c } = this;
    switch (b) {
      case 0: return SEA + 8 + a.fbm(x * .006, z * .006, 4) * 11;
      case 1: return SEA + 11 + a.fbm(x * .007, z * .007, 5) * 20;
      case 2: { const h = a.fbm(x * .0065, z * .0065, 4) * 17, s = 5; return SEA + 11 + lerp(h, Math.round(h / s) * s, .55); }
      case 3: return SEA + 14 + Math.pow(q.ridge(x * .0042, z * .0042, 5), 1.7) * 118;
      case 4: return SEA + 13 + a.fbm(x * .006, z * .006, 5) * 24 + q.ridge(x * .005, z * .005, 3) * 10;
      case 5: { const w = q.n2(x * .004, z * .004) * 3; return SEA + 7 + Math.pow(1 - Math.abs(Math.sin(x * .022 + z * .034 + w)), 1.6) * 13 + a.fbm(x * .008, z * .008, 3) * 6; }
      case 6: { const m = a.fbm(x * .0052, z * .0052, 4) + .12; const t = [0, .1, .28, .44], hs = [0, 20, 40, 58]; let h = 0; for (let i = 1; i < 4; i++) h += (hs[i] - hs[i - 1]) * smooth(t[i] - .022, t[i] + .022, m); return SEA + 7 + h + c.fbm(x * .02, z * .02, 3) * 4; }
      case 7: return SEA + 8 + Math.max(0, a.fbm(x * .008, z * .008, 5) + .15) * 44 + q.n2(x * .02, z * .02) * 2;
      case 8: return SEA + 9 + a.fbm(x * .007, z * .007, 4) * 18 + Math.pow(Math.max(0, q.n2(x * .009, z * .009)), 3) * 24;
      case 9: { let h = SEA + 9 + a.fbm(x * .009, z * .009, 5) * 15 + q.ridge(x * .01, z * .01, 3) * 7; const d = Math.hypot(x - this.volcano.x, z - this.volcano.z) + a.n2(x * .02, z * .02) * 9; if (d < 170) { const cone = Math.pow(1 - d / 170, 1.45) * 118; h = Math.max(h, SEA + 6 + cone); if (d < 27) h = Math.min(h, SEA + 58 + d * d * .032); } return h; }
      case 10: return SEA + 8 + a.fbm(x * .006, z * .006, 4) * 12;
    } return SEA;
  }
  /** düzleştirme/yol uygulanmamış kolon */
  raw(x: number, z: number): Col {
    const wx = x + this.c.fbm(x * .005, z * .005, 3) * 70, wz = z + this.d.fbm(x * .005, z * .005, 3) * 70; let d0 = 1e9, d1 = 1e9, d2 = 1e9, c0: any, c1: any, c2: any;
    for (const c of this.cells) { const d = Math.hypot(wx - c.x, wz - c.z); if (d < d0) { d2 = d1; c2 = c1; d1 = d0; c1 = c0; d0 = d; c0 = c; } else if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = c; } else if (d < d2) { d2 = d; c2 = c; } }
    const BL = 78, w1 = Math.pow(clamp(1 - (d1 - d0) / BL), 2), w2 = Math.pow(clamp(1 - (d2 - d0) / BL), 2); let h = this.hb(c0.b, x, z, c0.x, c0.z), t = 1;
    if (w1 > .002 && c1.b !== c0.b) { h += this.hb(c1.b, x, z, c1.x, c1.z) * w1; t += w1; } if (w2 > .002 && c2.b !== c0.b) { h += this.hb(c2.b, x, z, c2.x, c2.z) * w2; t += w2; } h /= t;
    let b = c0.b; const amp = [0, 2.5, 0, 9, 3, 0, 6, 7, 2, 3, 0, 0][b] * (1 - w1 * .7);
    // nehirler
    const rv = Math.abs(this.d.fbm(x * .0021 + 40, z * .0021 - 9, 3)), rr = Math.hypot(x, z); if (b !== 5 && rr > 95) { const k = smooth(.034, .012, rv) * smooth(95, 150, rr); if (k > 0) h = lerp(h, Math.min(h, SEA - 4), k * smooth(64, 20, h - SEA)); }
    const land = smooth(985, 850, rr + this.a.fbm(x * .004, z * .004, 4) * 120); if (land < 1) { h = lerp(SEA - 22 + this.a.fbm(x * .01, z * .01, 3) * 7, h, land); if (h < SEA - .5 && land < .8) b = 11; }
    return { h: Math.min(h, H - 14), b, amp: land < 1 ? 0 : amp, road: 0 };
  }
  col(x: number, z: number): Col {
    const c = this.raw(x, z);
    for (const s of this.sites) { if (!s.r) continue; const dx = x - s.x, dz = z - s.z, R = s.r + 30; if (dx > R || dx < -R || dz > R || dz < -R) continue; const k = smooth(R, s.r, Math.hypot(dx, dz)); if (k > 0) { c.h = lerp(c.h, s.y + .5, k); c.amp *= 1 - k; if (s.key === 'home' && k > .3) c.b = 0; } }
    const wob = this.c.n2(x * .02, z * .02) * 5;
    for (const [x0, z0, x1, z1] of this.roads) { const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz, t = clamp(((x - x0) * dx + (z - z0) * dz) / L); if (t <= 0.02 || t >= .985) continue; const l = Math.sqrt(L), side = ((x - x0) * dz - (z - z0) * dx) / l + Math.sin(t * l * .021) * 16 * smooth(0, .12, t) * smooth(1, .88, t) + wob * smooth(0, .1, t); if (Math.abs(side) < 2.6) { c.road = Math.abs(side) < 1.7 ? 2 : 1; c.amp *= .15; } }
    return c;
  }
  l3(ix: number, iy: number, iz: number) { const k = (ix + 512) * 1048576 + (iz + 512) * 64 + iy; let v = this.lat.get(k); if (v === undefined) { if (this.lat.size > 60000) this.lat.clear(); v = this.a.n3(ix * .2, iy * .17, iz * .2); this.lat.set(k, v); } return v; }
  n3l(x: number, y: number, z: number) { const ix = x >> 2, iy = y >> 2, iz = z >> 2, fx = (x & 3) / 4, fy = (y & 3) / 4, fz = (z & 3) / 4; const l = (j: number) => lerp(lerp(this.l3(ix, j, iz), this.l3(ix + 1, j, iz), fx), lerp(this.l3(ix, j, iz + 1), this.l3(ix + 1, j, iz + 1), fx), fz); return lerp(l(iy), l(iy + 1), fy); }
  top(x: number, z: number, c = this.col(x, z)) { if (c.amp < .5) return Math.floor(c.h); for (let y = Math.floor(c.h + c.amp); y > c.h - c.amp - 1; y--) if (c.h - y + c.amp * this.n3l(x, y, z) > 0) return y; return Math.floor(c.h - c.amp - 1); }
  entrance(x: number, z: number) { return this.b.n2(x * .011, z * .011) > .38; }
  chunk(cx: number, cz: number): Uint16Array {
    const V = new Uint16Array(256 * H), X0 = cx * 16, Z0 = cz * 16, cols: Col[] = [], hs = new Float32Array(18 * 18), { b: nb, c: nc } = this;
    for (let z = -1; z < 17; z++) for (let x = -1; x < 17; x++) { const c = this.col(X0 + x, Z0 + z); hs[(z + 1) * 18 + x + 1] = c.h; if (x >= 0 && z >= 0 && x < 16 && z < 16) cols[z * 16 + x] = c; }
    const LY = 41, n1 = new Float32Array(25 * LY), n2 = new Float32Array(25 * LY), n3 = new Float32Array(25 * LY); let hm = 0; for (const c of cols) hm = Math.max(hm, c.h + c.amp);
    for (let j = 0; j < LY && j * 4 < hm + 8; j++) for (let z = 0; z < 5; z++) for (let x = 0; x < 5; x++) { const i = j * 25 + z * 5 + x, wx = X0 + x * 4, y = j * 4, wz = Z0 + z * 4; n1[i] = nb.n3(wx * .017, y * .026, wz * .017); n2[i] = nc.n3(wx * .017 + 50, y * .026, wz * .017 - 20); n3[i] = this.d.n3(wx * .011, y * .022, wz * .011); }
    const tri = (N: Float32Array, x: number, y: number, z: number) => { const i = (y >> 2) * 25 + (z >> 2) * 5 + (x >> 2), fx = (x & 3) / 4, fy = (y & 3) / 4, fz = (z & 3) / 4; const a = N[i] + (N[i + 1] - N[i]) * fx, b = N[i + 5] + (N[i + 6] - N[i + 5]) * fx, c = N[i + 25] + (N[i + 26] - N[i + 25]) * fx, d = N[i + 30] + (N[i + 31] - N[i + 30]) * fx, p = a + (b - a) * fz, q = c + (d - c) * fz; return p + (q - p) * fy; };
    const tops = new Int16Array(256);
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const c = cols[z * 16 + x], wx = X0 + x, wz = Z0 + z, i = (z + 1) * 18 + x + 1, slope = Math.max(Math.abs(hs[i + 1] - hs[i - 1]), Math.abs(hs[i + 18] - hs[i - 18])) * .5, top = this.top(wx, wz, c), b = c.b, r = hash2(wx, wz, this.seed), soil = 3 + (r * 2 | 0); tops[z * 16 + x] = top;
      let s0 = B.grass, s1 = B.dirt, s2 = B.stone, dep = soil; const beach = top <= SEA + 1 && top >= SEA - 6;
      if (b === 3) { s0 = B.snow; s1 = top > SEA + 34 ? B.snow : B.dirt; if (slope > 1.7) { s0 = r > .5 ? B.stone : B.snow; s1 = B.stone; } } else if (b === 4) { s0 = this.a.n2(wx * .03, wz * .03) > -.1 ? B.snow : B.grass; if (slope > 1.9) s0 = s1 = B.stone; }
      else if (b === 5) { s0 = s1 = B.sand; s2 = B.sandstone; dep = 5; } else if (b === 6) { s0 = top < SEA + 14 ? B.redsand : (slope > 1.1 ? B.redrock : B.grass); s1 = B.redrock; s2 = B.redrock; dep = 6; } else if (b === 9) { s0 = B.ash; s1 = B.basalt; s2 = B.basalt; const dv = Math.hypot(wx - this.volcano.x, wz - this.volcano.z); if (slope > 1.2 || dv < 60) s0 = r > .75 ? B.blackglass : B.basalt; if (s0 === B.blackglass && dv > 30) s0 = B.basalt; }
      else if (b === 11) { s0 = s1 = top > SEA - 12 ? B.sand : B.gravel; } else if (b === 7) { if (slope > 1.6) { s0 = B.moss_stone; s1 = B.stone; } else if (top <= SEA + 2) s0 = B.mud; } else if (slope > 1.75) { s0 = s1 = b === 1 ? B.moss_stone : B.stone; }
      if (beach && b !== 9 && b !== 3 && b !== 7) { s0 = s1 = b === 6 ? B.redsand : B.sand; if (top < SEA - 3) s0 = B.gravel; } if (c.road && top > SEA) s0 = (c.road === 2 || r > .5) && b !== 5 ? B.path : s0; if (c.road && b === 5 && r > .3) s0 = B.sandstone;
      const lo = c.amp < .5 ? top : Math.floor(c.h - c.amp - 1), ent = !c.road && this.entrance(wx, wz) && top > SEA + 3 && Math.hypot(wx, wz) > 90, capY = ent ? 999 : top - 7; let since = 0;
      for (let y = Math.min(H - 2, Math.max(top, 0)); y >= 0; y--) {
        let id = 0; if (y <= lo || c.h - y + c.amp * this.n3l(wx, y, wz) > 0) {
          id = since === 0 ? s0 : since < dep ? s1 : y < 24 + r * 3 ? B.deepstone : since < dep + (b === 5 || b === 6 ? 26 : 0) ? s2 : (b === 9 ? B.basalt : B.stone);
          if (since > 0 && since < dep && b === 3 && slope > 1.7) id = B.stone; since++;
          if (y < 2) id = B.core; else if (y < capY && (top > SEA + 2 || y < top - 11)) { const p = tri(n1, x, y, z), q = tri(n2, x, y, z), w = .0052 + (y < 30 ? .0035 : 0); if (p * p + q * q < w || (tri(n3, x, y, z) > .56 && y < 46)) id = y < 9 ? B.lava : 0; }
        } else since = 0; if (id) V[bi(x, y, z)] = id;
      }
      if (top < SEA) for (let y = SEA; y > top; y--) { const i = bi(x, y, z); if (!V[i]) V[i] = y === SEA && (b === 3 || b === 4) && this.a.n2(wx * .05, wz * .05) > -.25 ? B.ice : B.water; }
      if (b === 9) { const dv = Math.hypot(wx - this.volcano.x, wz - this.volcano.z); if (dv < 40) for (let y = SEA + 60; y > top; y--) if (!V[bi(x, y, z)]) V[bi(x, y, z)] = B.lava; }
      if (c.road === 2 && top < SEA) { V[bi(x, SEA + 1, z)] = B.planks; }
    }
    // damarlar
    const r = new RNG(hash2(cx, cz, this.seed) * 4e9); const vein = (id: number, n: number, y0: number, y1: number, size: number) => { for (let k = 0; k < n; k++) { let x = r.int(0, 15), y = r.int(y0, y1), z = r.int(0, 15); for (let s = 0; s < size; s++) { if (x >= 0 && x < 16 && z >= 0 && z < 16 && y > 2) { const i = bi(x, y, z), v = V[i]; if (v === B.stone || v === B.deepstone || v === B.basalt || v === B.redrock || v === B.sandstone) V[i] = id; } const q = r.int(0, 5); if (q === 0) x++; else if (q === 1) x--; else if (q === 2) y++; else if (q === 3) y--; else if (q === 4) z++; else z--; } } };
    const cb = cols[136].b; vein(B.ore_coal, 9, 20, 110, 10); vein(B.ore_iron, 8, 8, 90, 7); vein(B.ore_gold, cb === 6 || cb === 5 ? 5 : 2, 6, 44, 6); vein(B.ore_sky, cb === 3 || cb === 10 ? 4 : 2, 4, 32, 5); vein(B.ore_dragon, cb === 9 ? 3 : 1, 3, 20, 4); vein(B.gravel, 2, 10, 60, 18);
    // mağara süsleri
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const t = tops[z * 16 + x], wx = X0 + x, wz = Z0 + z; const zone = this.b.n2(wx * .012 + 9, wz * .012); for (let y = 6; y < t - 8; y++) { const i = bi(x, y, z); if (V[i] || !V[i - 256]) continue; const f = V[i - 256]; if (IDK[f] !== K.SOLID) continue; const h = hash3(wx, y, wz, this.seed); if (zone > .25) { if (h < .35) V[i - 256] = B.glowmoss; if (h < .1) V[i] = B.glowcap; } else if (zone < -.3) { if (h < .05) V[i] = B.gemcluster; else if (h < .1) { V[i - 256] = B.crystal; if (h < .075) V[i] = B.crystal; } } else if (h < .012) V[i] = B.glowcap; } }
    const put = (wx: number, y: number, wz: number, id: number, soft = 0) => { const x = wx - X0, z = wz - Z0; if (x < 0 || z < 0 || x > 15 || z > 15 || y < 1 || y >= H) return; const i = bi(x, y, z); if (soft) { const k = IDK[V[i] & 255]; if (k !== K.AIR && k !== K.PLANT && !(soft === 2 && k === K.LEAF)) return; } V[i] = id; };
    this.isleFill(X0, Z0, put); this.features(X0, Z0, V, cols, tops, put); this.structures(X0, Z0, V, put); this.hat.kur(X0, Z0, V, tops, put); return V;
  }
  isleFill(X0: number, Z0: number, put: any) {
    for (const s of this.isles) { if (X0 > s.x + s.r + 4 || X0 + 16 < s.x - s.r - 4 || Z0 > s.z + s.r + 4 || Z0 + 16 < s.z - s.r - 4) continue;
      for (let z = Z0; z < Z0 + 16; z++) for (let x = X0; x < X0 + 16; x++) { const t = this.isleTop(s, x, z); if (t < 0) continue; const e = this.isleEdge(s, x, z), dep = Math.floor(Math.pow(e, .7) * s.r * .95 * (1 + .45 * this.c.n2(x * .11, z * .11)) + 1); for (let y = t; y > t - dep - 1; y--) put(x, y, z, y === t ? B.grass : y > t - 4 ? B.dirt : hash3(x, y, z) < .035 ? B.ore_sky : B.stone); if (hash2(x, z, 7) < .16) put(x, t + 1, z, hash2(x, z, 8) < .7 ? B.tallgrass : hash2(x, z, 9) < .5 ? B.bluebell : B.sunbloom, 1); }
      if (s.r > 14) { const an = hash2(s.x, s.z) * 6.28; let wx = s.x, wz = s.z; for (let q = 0; q < s.r + 4; q++) { const nx = Math.round(s.x + Math.cos(an) * q), nz = Math.round(s.z + Math.sin(an) * q); if (this.isleTop(s, nx, nz) < 0) break; wx = nx; wz = nz; if (q > s.r * .3) { const ty = this.isleTop(s, nx, nz); put(nx, ty, nz, B.water); put(nx, ty + 1, nz, 0); } } const ox = Math.round(wx + Math.cos(an)), oz = Math.round(wz + Math.sin(an)); if (ox >= X0 && ox < X0 + 16 && oz >= Z0 && oz < Z0 + 16) { const g = this.top(ox, oz); for (let y = this.isleTop(s, wx, wz); y > Math.max(g, SEA); y--) put(ox, y, oz, B.water, 1); } }
    }
  }
  isleEdge(s: any, x: number, z: number) { return clamp(1 - Math.hypot(x - s.x, z - s.z) / (s.r * (1 + .22 * this.a.n2(x * .06, z * .06)))); }
  isleTop(s: any, x: number, z: number) { return this.isleEdge(s, x, z) > 0 ? Math.round(s.y + this.a.n2(x * .05, z * .05) * 1.6 + this.isleEdge(s, x, z) * 2.4) : -1; }
  inSite(x: number, z: number, pad = 3) { for (const s of this.sites) if (s.r && Math.abs(x - s.x) < s.r + pad && Math.abs(z - s.z) < s.r + pad && Math.hypot(x - s.x, z - s.z) < s.r + pad) return true; return false; }
  features(X0: number, Z0: number, V: Uint16Array, cols: Col[], tops: Int16Array, put: any) {
    const G = 5; // ağaç ızgarası
    for (let gz = Math.floor((Z0 - 8) / G); gz <= Math.floor((Z0 + 23) / G); gz++) for (let gx = Math.floor((X0 - 8) / G); gx <= Math.floor((X0 + 23) / G); gx++) {
      const h1 = hash2(gx, gz, this.seed + 1), x = gx * G + Math.floor(hash2(gx, gz, 2) * G), z = gz * G + Math.floor(hash2(gx, gz, 3) * G); if (Math.hypot(x, z) > 1015) continue;
      const patch = this.b.n2(x * .014, z * .014); const c = this.raw(x, z), p = [.09, .3, .27, .1, .42, .035, .05, .42, .3, .07, .14, 0][c.b] * (1 + patch * .8); if (h1 > p) continue;
      if (this.inSite(x, z) || this.hat.dolu(x, z, 6.5)) continue; const cc = this.col(x, z); if (cc.road) continue; const t = this.top(x, z, cc); if (t <= SEA + 1 || (this.entrance(x, z) && t > SEA + 3)) continue; if (cc.b === 3 && t > SEA + 48) continue; if (cc.b === 9 && Math.hypot(x - this.volcano.x, z - this.volcano.z) < 100) continue;
      this.tree(cc.b, x, t + 1, z, h1 / p, new RNG(hash2(x, z, this.seed + 5) * 4e9), put);
    }
    for (const s of this.isles) if (Math.abs(s.x - X0 - 8) < s.r + 16 && Math.abs(s.z - Z0 - 8) < s.r + 16) { const r = new RNG(s.x * 31 + s.z); for (let i = 0; i < s.r / 4; i++) { const x = s.x + r.int(-s.r * .7, s.r * .7), z = s.z + r.int(-s.r * .7, s.r * .7), t = this.isleTop(s, x, z); if (t > 0) this.tree(10, x, t + 1, z, r.next(), new RNG(x * 7 + z), put); } }
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { // bitkiler
      const c = cols[z * 16 + x], t = tops[z * 16 + x], wx = X0 + x, wz = Z0 + z, i = bi(x, t + 1, z); if (t < SEA || t > H - 4 || V[i] || c.road) continue; const g = V[bi(x, t, z)], r = hash2(wx, wz, this.seed + 9), q = hash2(wx, wz, 77), n = this.c.n2(wx * .05, wz * .05); let p = 0;
      if (g === B.grass) { const dens = [.2, .3, .16, .1, .08, .1, .1, .42, .2, .05, .3][c.b] * (1 + n); if (r < dens) p = c.b === 1 || c.b === 7 ? (q < .5 ? B.fern : B.tallgrass) : B.tallgrass; else if (r > 1 - .055 * (1 + n * 1.5)) p = c.b === 8 ? B.glowcap : c.b === 4 || c.b === 3 ? B.frostlily : c.b === 2 ? (q < .6 ? B.poppy : B.sunbloom) : q < .35 ? B.poppy : q < .65 ? B.bluebell : B.sunbloom; else if (r > .935 && r < .9375 && c.b !== 6) p = B.berry; if (t === SEA && r < .3) p = B.reed; }
      else if ((g === B.sand || g === B.redsand) && t > SEA + 1) { if (r < .008) p = B.deadbush; } else if (g === B.ash && r < .02) p = r < .008 ? B.emberbloom : B.deadbush; else if (g === B.snow && r < .006) p = B.frostlily; else if (g === B.mud && r < .25) p = B.reed;
      if (p) V[i] = p;
    }
  }
  tree(b: number, x: number, y: number, z: number, v: number, r: RNG, put: any) {
    const blob = (cx: number, cy: number, cz: number, rx: number, ry: number, id: number, rough = .34) => { const R = Math.ceil(rx), Q = Math.ceil(ry); for (let dy = -Q; dy <= Q; dy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = (dx * dx + dz * dz) / (rx * rx) + dy * dy / (ry * ry); if (d < 1 - rough * hash3(Math.round(cx) + dx, Math.round(cy) + dy, Math.round(cz) + dz)) put(Math.round(cx) + dx, Math.round(cy) + dy, Math.round(cz) + dz, id, 1); } };
    const trunk = (h: number, id: number, w = 1) => { for (let k = -1; k < h; k++) for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) put(x + i, y + k, z + j, id); };
    const oak = (leaf: number, wood: number) => { const h = r.int(5, 8); blob(x, y + h, z, 3.1 + r.next() * .7, 2.3, leaf); for (let i = 0; i < 3; i++) { const a = r.next() * 6.28; blob(x + Math.cos(a) * 2, y + h - 1 + r.next() * 1.6, z + Math.sin(a) * 2, 2.1, 1.7, leaf); } trunk(h, wood); };
    const giant = (leaf: number, wood: number) => { const h = r.int(15, 22); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + r.next(), d = 3 + r.next() * 1.6, yy = y + h - 5 + r.next() * 5; blob(x + .5 + Math.cos(a) * d, yy, z + .5 + Math.sin(a) * d, 3.2 + r.next(), 2, leaf); for (let k = 0; k < d; k++) put(Math.round(x + .5 + Math.cos(a) * k), Math.floor(yy - 1), Math.round(z + .5 + Math.sin(a) * k), wood); } blob(x + .5, y + h, z + .5, 4.3, 2.9, leaf); trunk(h, wood, 2); for (const [dx, dz] of [[-1, 0], [2, 1], [0, 2], [1, -1]]) { const q = r.int(1, 4); for (let k = -1; k < q; k++) put(x + dx, y + k, z + dz, wood); } };
    const pine = (leaf: number, tall: number) => { const h = r.int(8, 11) + tall; let rad = 1; for (let k = h + 1; k > 2; k--) { const f = (h + 1 - k); rad = .7 + f * .36 - (f % 3) * .55; if (rad > 4) rad = 4 - (f % 3) * .6; const R = Math.ceil(rad); for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dz * dz <= rad * rad + .3 * hash3(x + dx, k, z + dz)) put(x + dx, y + k, z + dz, leaf, 1); } trunk(h, B.logdark); };
    const palm = () => { const h = r.int(7, 11), a = r.next() * 6.28; let px = x, pz = z; for (let k = -1; k < h; k++) { const o = Math.pow(k / h, 2) * 2.6; px = Math.round(x + Math.cos(a) * o); pz = Math.round(z + Math.sin(a) * o); put(px, y + k, pz, B.log); } for (let i = 0; i < 8; i++) { const q = i / 8 * 6.28; for (let k = 0; k < 5; k++) put(Math.round(px + Math.cos(q) * k), Math.round(y + h + .8 - k * k * .13), Math.round(pz + Math.sin(q) * k), B.leaves, 1); } };
    switch (b) {
      case 0: v < .14 ? oak(B.leavesrose, B.logdark) : v < .35 ? oak(B.leaves, B.logpale) : oak(B.leaves, B.log); break;
      case 1: v < .3 ? giant(B.leaves, B.log) : oak(B.leaves, v < .5 ? B.logdark : B.log); break;
      case 2: v < .12 ? giant(B.leavesamber, B.logdark) : oak(v < .55 ? B.leavesamber : B.leavesruby, v < .35 || v > .8 ? B.logpale : B.logdark); break;
      case 3: case 4: pine(v < .6 || b === 3 ? B.snowneedles : B.needles, v < .25 ? 6 : 0); break;
      case 5: if (v < .25) palm(); else { const h = r.int(3, 6); for (let k = 0; k < h; k++) put(x, y + k, z, B.cactus); for (const s of [-1, 1]) if (r.next() < .7) { const k = r.int(1, h - 2); put(x + s, y + k, z, B.cactus); put(x + s * 2, y + k, z, B.cactus); put(x + s * 2, y + k + 1, z, B.cactus); } } break;
      case 6: if (v < .3) { const h = r.int(6, 13); for (let k = -1; k < h; k++) { const w = k > h - 3 ? 1.9 : 1 + .5 * hash2(k, x); for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dz * dz <= w * w) put(x + dx, y + k, z + dz, B.redrock); } } else oak(B.leavesamber, B.logdark); break;
      case 7: if (v < .22) giant(B.leaves, B.logdark); else if (v < .4) palm(); else { const h = r.int(9, 15); blob(x, y + h, z, 4.2, 1.6, B.leaves); blob(x, y + h - 3, z, 2.6, 1.2, B.leaves); trunk(h, B.log); } break;
      case 8: { const h = v < .3 ? r.int(9, 14) : r.int(4, 7), R = h * .36 + 1.4, Q = Math.ceil(R); for (let dy = 0; dy <= Q; dy++) for (let dz = -Q; dz <= Q; dz++) for (let dx = -Q; dx <= Q; dx++) { const d = Math.sqrt(dx * dx + dz * dz + (dy * 1.55) ** 2); if (d <= R && (d > R - 1.35 || dy === 0 && d > R - 2)) put(x + dx, y + h - 1 + dy, z + dz, B.shroom, 1); } trunk(h, B.shroomstem, h > 8 ? 2 : 1); break; }
      case 9: { const h = r.int(4, 8); trunk(h, B.logdark); for (let i = 0; i < 4; i++) { const a = r.next() * 6.28, yy = y + r.int(2, h - 1); for (let k = 1; k < 4; k++) put(Math.round(x + Math.cos(a) * k), yy + (k >> 1), Math.round(z + Math.sin(a) * k), B.logdark, 1); } break; }
      default: v < .5 ? oak(B.leavesrose, B.logpale) : oak(B.leaves, B.logpale);
    }
  }
  structures(X0: number, Z0: number, V: Uint16Array, put: any) {
    for (const s of this.sites) { const R = s.type === 'bones' ? 46 : s.r + 8; if (X0 > s.x + R || X0 + 16 < s.x - R || Z0 > s.z + R || Z0 + 16 < s.z - R) continue; (this as any)['b_' + s.type](s, put); }
  }
  house(put: any, x: number, y: number, z: number, w: number, d: number, st: number, door: number) {
    const wall = [B.whitebrick, B.planks, B.redbrick, B.stonebrick][st % 4], frame = st % 2 ? B.logdark : B.log, roof = st % 3 === 1 ? B.roofblue : B.roof, h = 4;
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { for (let k = -2; k < 0; k++) put(x + i, y + k, z + j, B.cobble); put(x + i, y - 1, z + j, B.planks); const ex = i === 0 || i === w - 1, ez = j === 0 || j === d - 1; for (let k = 0; k < h; k++) { let id = 0; if (ex && ez) id = frame; else if (ex || ez) { id = k === 0 ? B.cobble : wall; const q = ex ? j : i, L = ex ? d : w; if ((k === 1 || k === 2) && q % 3 === 2 && q < L - 2) id = B.glass; } put(x + i, y + k, z + j, id); } }
    const long = w >= d, span = long ? d : w, len = long ? w : d, half = Math.ceil(span / 2);
    for (let k = 0; k <= half; k++) for (let i = -1; i <= len; i++) for (const s of [k - 1, span - k]) { const gx = long ? x + i : x + s, gz = long ? z + s : z + i; put(gx, y + h + k - 1, gz, roof); if ((i === 0 || i === len - 1) && k > 0) for (let q = k; q < span - k; q++) { const px = long ? x + i : x + q, pz = long ? z + q : z + i; put(px, y + h + k - 1, pz, wall); } }
    const m = [[w >> 1, 0], [w >> 1, d - 1], [0, d >> 1], [w - 1, d >> 1]][door], o = [[0, -1], [0, 1], [-1, 0], [1, 0]][door]; put(x + m[0], y, z + m[1], 0); put(x + m[0], y + 1, z + m[1], 0); put(x + m[0] + o[0], y - 1, z + m[1] + o[1], B.path); put(x + m[0] + o[0] + (o[0] ? 0 : 1), y + 2, z + m[1] + o[1] + (o[0] ? 1 : 0), B.lantern);
    put(x + 1, y, z + 1, B.bed); put(x + w - 2, y, z + d - 2, B.barrel); put(x + (w >> 1), y + h - 1, z + (d >> 1), B.lamp);
  }
  b_village(s: Site, put: any) {
    if (s.key !== 'home') { koyKur(this, s, put); return; }
    const { x, z } = s, y = s.y + 1;
    for (let dz = -50; dz <= 50; dz++) for (let dx = -50; dx <= 50; dx++) { const d = Math.hypot(dx, dz), px = x + dx, pz = z + dz, rnd = hash2(px, pz, 12);
      if (d < 50) for (let k = 0; k < 12; k++) if (d < 45) put(px, y + k, pz, 0);
      if (d < 11.5 || Math.abs(d - 24) < 1.9 || ((Math.abs(dx) < 2.5 || Math.abs(dz) < 2.5) && d < 50)) put(px, y - 1, pz, d < 11.5 && Math.abs(d - 9) < .7 ? B.whitebrick : B.path);
      else if (d < 43 && rnd < .11) put(px, y, pz, rnd < .05 ? B.tallgrass : rnd < .07 ? B.poppy : rnd < .09 ? B.sunbloom : B.bluebell);
      const an = Math.atan2(dz, dx), gate = Math.min(Math.abs(dx), Math.abs(dz)) < 4.2; if (Math.abs(d - 46) < 1.25 && !gate) { const hh = 5 + (Math.floor((an + 4) * 23) % 2); for (let k = -3; k < hh; k++) put(px, y + k, pz, k === 4 ? B.planksdark : k < 1 ? B.cobble : B.stonebrick); }
    }
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const q of [-6, 6]) { const tx = x + ax * 46 + (ax ? 0 : q), tz = z + az * 46 + (az ? 0 : q); for (let k = -3; k < 12; k++) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const e = Math.max(Math.abs(i), Math.abs(j)); if (k < 9 ? e === 2 || k < 0 : e <= 3 - (k - 8)) put(tx + i, y + k, tz + j, k >= 9 ? B.roofblue : (k === 5 || k === 6) && (i === 0 || j === 0) ? B.lamp : k === 4 ? B.planksdark : B.stonebrick); } for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (k9(i, j)) put(tx + i, y + 8, tz + j, B.roofblue); }
    function k9(i: number, j: number) { return Math.max(Math.abs(i), Math.abs(j)) === 3; }
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = 0; k < 2; k++) if (k === 0 || Math.max(Math.abs(i), Math.abs(j)) < 2) put(x + i, y + k, z + j, k ? B.rune : B.whitebrick);
    [[-22, -21, 9, 7, 0, 3], [12, -22, 8, 8, 1, 2], [13, 12, 9, 7, 2, 2], [-22, 13, 8, 8, 3, 3], [-37, -12, 7, 8, 1, 3], [30, -13, 7, 8, 0, 2], [31, 7, 6, 8, 3, 2], [-37, 6, 7, 7, 2, 3], [-13, -38, 8, 7, 3, 1], [6, -39, 8, 7, 0, 1], [6, 32, 8, 7, 1, 0], [-14, 32, 8, 7, 0, 0]].forEach(a => this.house(put, x + a[0], y, z + a[1], a[2], a[3], a[4], a[5]));
    // demirci avlusu, pazar, fenerler
    for (const [i, id] of [[0, B.furnace], [1, B.anvil], [2, B.workbench], [3, B.cauldron], [4, B.chest]] as number[][]) put(x + 5 + i * 1, y, z - 8, id);
    [[-9, 6, B.clothred], [7, 7, B.clothblue], [-10, -8, B.clothgold]].forEach(([ax, az, c]) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { put(x + ax + i, y + 3, z + az + j, (i & 1) ? c : B.cloth); if ((i === 0 || i === 3) && (j === 0 || j === 2)) for (let k = 0; k < 3; k++) put(x + ax + i, y + k, z + az + j, B.fence); else if (j === 1) put(x + ax + i, y, z + az + j, i & 1 ? B.barrel : B.hay); } });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26, px = Math.round(x + Math.cos(a) * 21), pz = Math.round(z + Math.sin(a) * 21); for (let k = 0; k < 3; k++) put(px, y + k, pz, B.fence); put(px, y + 3, pz, B.lantern); }
    [[-30, -28], [28, -30], [30, 27], [-29, 27], [-16, 26], [17, -27]].forEach(([a, b], i) => this.tree(i % 2 ? 0 : 10, x + a, y, z + b, i % 2 ? .1 : .2, new RNG(i + 3), put));
  }
  /** dev roketin kalktığı yer: ateş kuyusu, servis kulesi, ışık direkleri, gözlem sığınağı */
  b_rampa(s: Site, put: any) {
    const { x, z } = s, y = s.y + 1; for (let dz = -24; dz <= 24; dz++) for (let dx = -24; dx <= 24; dx++) { const d = Math.hypot(dx, dz), px = x + dx, pz = z + dz, m = Math.max(Math.abs(dx), Math.abs(dz)); if (d > 24) continue; for (let k = 0; k < 9; k++) put(px, y + k, pz, 0); const cz = d > 21.4 && d < 22.8, ok = Math.abs(d - 13) < .6; put(px, y - 1, pz, cz ? B.clothgold : ok ? B.whitebrick : m === 8 || Math.abs(dx) < 1 && dz > 8 ? B.clothred : hash2(px, pz, 5) < .2 ? B.cobble : B.stonebrick); for (let k = -7; k < -1; k++) put(px, y + k, pz, B.stonebrick); if (m < 7) { for (let k = -9; k < 0; k++) put(px, y + k, pz, k === -9 ? B.blackglass : k === -8 && m === 6 ? B.lamp : 0); if (Math.abs(dx) === Math.abs(dz) && m > 3) { put(px, y - 1, pz, B.ironblock); if (m > 4) put(px, y - 2, pz, B.ironblock); } } else if (m === 7) { for (let k = -9; k < 0; k++) put(px, y + k, pz, B.darkbrick); put(px, y, pz, Math.abs(dx) < 3 || Math.abs(dz) < 3 ? 0 : B.ironblock); } }
    const kule = (cx: number, cz: number, h: number) => { for (let k = 0; k < h; k++) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = Math.abs(i), b = Math.abs(j), ko = a === 2 && b === 2, yz = a === 2 || b === 2, ca = yz && !ko && ((k + (a === 2 ? j : i)) & 7) === 2 || yz && !ko && ((k - (a === 2 ? j : i)) & 7) === 6, kat = k % 12 === 11; if (ko) put(cx + i, y + k, cz + j, B.ironblock); else if (kat) put(cx + i, y + k, cz + j, a === 0 && b === 0 ? B.lamp : B.planksdark); else if (ca) put(cx + i, y + k, cz + j, B.redrock); } for (let k = 0; k < 6; k++) put(cx, y + h + k, cz, B.fence); put(cx, y + h + 6, cz, B.lantern); };
    kule(x + 11, z, 50); for (const h of [15, 27, 39]) for (let i = h > 30 ? 4 : 8; i < 9; i++) for (const j of [-1, 0, 1]) { put(x + i, y + h, z + j, B.planksdark); if (j && i === (h > 30 ? 4 : 8)) put(x + i, y + h + 1, z + j, B.lantern); }
    for (const [i, j] of [[-15, -15], [-15, 15], [15, 15], [15, -15]]) { for (let k = 0; k < 13; k++) put(x + i, y + k, z + j, k ? B.fence : B.stonebrick); for (const q of [-1, 0, 1]) put(x + i + q, y + 13, z + j, q ? B.ironblock : B.lamp); put(x + i, y + 13, z + j, B.lamp); }
    for (let i = -4; i <= 4; i++) for (let j = 0; j < 5; j++) for (let k = 0; k < 5; k++) { const e = Math.abs(i) === 4 || j === 0 || j === 4; put(x + i, y + k, z + 17 + j, k === 4 ? B.roofblue : e ? (k === 2 && j === 0 && Math.abs(i) < 4 ? B.glass : B.stonebrick) : 0); } for (let k = 0; k < 2; k++) put(x, y + k, z + 21, 0); put(x - 3, y, z + 20, B.chest); put(x + 3, y, z + 20, B.workbench); put(x, y + 3, z + 19, B.lamp);
  }
  b_arena(s: Site, put: any) {
    const th: Record<string, number[]> = { buzboynuz: [B.deepice, B.snow, B.ice], akrepsah: [B.sandstone, B.goldblock, B.sandstone], kozkabuk: [B.basalt, B.darkbrick, B.blackglass], vorlun: [B.moonrock, B.darkbrick, B.moonrock], oburgok: [B.voidrock, B.redrock, B.voidrock] }, [p, q, f] = th[s.boss!], R = s.r - 2, y = s.y;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = Math.hypot(dx, dz); if (d > R) continue; for (let k = 1; k < 14; k++) put(s.x + dx, y + k, s.z + dz, 0); const an = Math.atan2(dz, dx), star = Math.abs(Math.sin(an * 4)) < .16 + 1 / d; put(s.x + dx, y, s.z + dz, d > R - 1.5 || Math.abs(d - R * .55) < .8 ? q : star ? B.rune : f); put(s.x + dx, y - 1, s.z + dz, p); }
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283, px = Math.round(s.x + Math.cos(a) * (R - 2)), pz = Math.round(s.z + Math.sin(a) * (R - 2)), h = i % 3 === 1 ? 4 : 8; for (let k = 1; k <= h; k++) for (let i2 = 0; i2 < 2; i2++) for (let j = 0; j < 2; j++) put(px + i2, y + k, pz + j, k === h && h === 8 ? B.lamp : k % 4 === 0 ? q : p); }
    put(s.x, y + 1, s.z, B.altar); put(s.x + 5, y + 1, s.z + 5, B.chest);
  }
  b_camp(s: Site, put: any) { const y = s.y + 1; put(s.x, y, s.z, B.campfire); put(s.x + 3, y, s.z + 4, B.chest); [[5, -3, B.clothred], [-6, 1, B.clothgold], [-1, -7, B.clothblue]].forEach(([dx, dz, c]) => { for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) for (const q of [-2 + k, 2 - k]) put(s.x + dx + q, y + k, s.z + dz + j, c); put(s.x + dx, y, s.z + dz + 3, B.hay); }); for (const [dx, dz] of [[6, 5], [-7, -5]]) { for (let k = 0; k < 3; k++) put(s.x + dx, y + k, s.z + dz, B.fence); put(s.x + dx, y + 3, s.z + dz, B.lantern); } }
  b_ruin(s: Site, put: any) { const y = s.y + 1, HT = 17; for (let k = -2; k < HT; k++) for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) { const d = Math.hypot(dx, dz), brk = HT - 8 * hash2(Math.round(Math.atan2(dz, dx) * 2.2), s.x); if (d > 5.2) continue; if (d > 3.9) { if (k < brk && !(dx > 3 && Math.abs(dz) < 2 && k < 3 && k >= 0)) put(s.x + dx, y + k, s.z + dz, hash3(dx, k, dz, 4) < .35 ? B.moss_stone : (k === 7 || k === 12) ? B.darkbrick : B.stonebrick); } else put(s.x + dx, y + k, s.z + dz, k < 0 ? B.stonebrick : (k === 7 || k === 12) && Math.atan2(dz, dx) < 1.7 ? B.planksdark : 0); } for (let k = 0; k < 13; k++) { const a = k * .62 + 2; for (const q of [2.6, 3.4]) put(Math.round(s.x + Math.cos(a) * q), y + k, Math.round(s.z + Math.sin(a) * q), B.planksdark); } put(s.x - 2, y, s.z, B.chest); put(s.x - 1, y + 8, s.z - 2, B.chest); put(s.x, y, s.z, B.lantern); }
  b_bones(s: Site, put: any) { // ~80 blokluk ejder iskeleti
    const a = s.rot * Math.PI / 2 + .35, cx = Math.cos(a), sx = Math.sin(a), at = (u: number, v: number): [number, number] => [Math.round(s.x + u * cx - v * sx), Math.round(s.z + u * sx + v * cx)];
    for (let u = -38; u <= 24; u += .5) { const bend = Math.sin(u * .06) * 6, w = u < -10 ? Math.max(.4, (u + 38) / 28) * 1.4 : 1.4, y = s.y + 3 + Math.sin((u + 20) * .05) * 3 + (u > 12 ? (u - 12) * .5 : 0); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (Math.abs(i) + Math.abs(k) <= w) { const [x, z] = at(u, bend + i); put(x, Math.round(y + k), z, B.bone); }
      if (u % 4 === 0 && u > -12 && u < 14) for (const sd of [-1, 1]) for (let t = 0; t < 1; t += .05) { const R = 9 - Math.abs(u) * .22, an = t * 2.5, [x, z] = at(u + t * 2, bend + sd * Math.sin(an) * R); put(x, Math.round(y + 1 + (Math.cos(an) - 1) * R * .55 + t * 1.5), z, B.bone); } }
    const by = Math.sin(24 * .06) * 6, hy = s.y + 11; for (let u = 0; u < 13; u++) for (let v = -4; v <= 4; v++) for (let k = -2; k <= 3; k++) { const w = 4.2 - u * .2, tk = 3 - u * .16, d = (v * v) / (w * w) + (k * k) / (tk * tk); if (d < 1 && !(u > 1 && u < 5 && Math.abs(v) > 1.6 && k > -1 && k < 2) && !(k === -1 && u > 5)) { const [x, z] = at(24 + u, by + v); put(x, hy + k, z, B.bone); } }
    for (const sd of [-1, 1]) for (let t = 0; t < 1; t += .06) { const [x, z] = at(25 - t * 9, by + sd * (3 + t * 3)); put(x, Math.round(hy + 3 + t * 6 - t * t * 2), z, B.bone); } }
}
export const blockName = (id: number) => BLOCKS[id & 255]?.name;
