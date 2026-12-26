import { DurableObject } from 'cloudflare:workers'; import { json, verify } from './util.js';
const MAXP = 10, NOON = 60; // yeni dünya sabahın ilk ışıklarında başlar
export class World extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS ch(k INTEGER PRIMARY KEY,d BLOB);CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT);CREATE TABLE IF NOT EXISTS box(k TEXT PRIMARY KEY,v TEXT);'); this.chunks = new Map(); this.dirty = new Set(); this.sec = +(this.kv('sec') || NOON); this.t0 = +(this.kv('t0') || 0); this.rips = JSON.parse(this.kv('rips') || '[]'); this.ripD = false; this.last = new Map(); }
  kv(k) { return this.sql.exec('SELECT v FROM kv WHERE k=?', k).toArray()[0]?.v; } put(k, v) { this.sql.exec('INSERT OR REPLACE INTO kv VALUES(?,?)', k, String(v)); }
  async wipe() { for (const w of this.ctx.getWebSockets()) try { w.close(4004, 'Dünya silindi'); } catch { /* kapalı */ } await this.ctx.storage.deleteAlarm(); this.sql.exec('DELETE FROM ch;DELETE FROM kv;DELETE FROM box;'); this.chunks.clear(); this.dirty.clear(); this.rips = []; this.sec = NOON; this.t0 = 0; }
  now() { return this.sec + (this.t0 ? (Date.now() - this.t0) / 1000 : 0); }
  chunk(k) { let c = this.chunks.get(k); if (!c) { c = new Map(); const r = this.sql.exec('SELECT d FROM ch WHERE k=?', k).toArray()[0]; if (r) { const a = new Uint16Array(r.d.slice(0)); for (let i = 0; i < a.length; i += 2) c.set(a[i], a[i + 1]); } this.chunks.set(k, c); } return c; }
  save() { for (const k of this.dirty) { const c = this.chunks.get(k), a = new Uint16Array(c.size * 2); let i = 0; for (const [b, v] of c) { a[i++] = b; a[i++] = v; } this.sql.exec('INSERT OR REPLACE INTO ch VALUES(?,?)', k, a.buffer); } this.dirty.clear(); if (this.ripD) { this.ripD = false; this.put('rips', JSON.stringify(this.rips)); } }
  async mark() { if (await this.ctx.storage.getAlarm() == null) await this.ctx.storage.setAlarm(Date.now() + 5000); }
  alarm() { this.save(); }
  live() { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && w.deserializeAttachment()?.hi); }
  async fetch(req) {
    const url = new URL(req.url); if (req.headers.get('upgrade') !== 'websocket') return json({ e: 'ws' }, 426); const t = await verify(url.searchParams.get('t'), this.env.SECRET); if (!t || 'w' in t === false || url.pathname.slice(3) !== t.w) return json({ e: 'Bilet geçersiz' }, 401); for (const w of this.ctx.getWebSockets('p:' + t.i)) try { w.serializeAttachment(null); w.close(4001, 'Başka yerden bağlandın'); } catch { /* kapalı */ } if (this.live().length >= MAXP) return json({ e: 'Dünya dolu' }, 403);
    const [c, s] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(s, ['p:' + t.i]); s.serializeAttachment({ i: t.i, n: t.n, o: t.o, m: t.m }); return new Response(null, { status: 101, webSocket: c });
  }
  cast(from, list, only) { let all, m; for (const w of this.live()) { const a = w.deserializeAttachment(); if (a.i === from) continue; const l = only ? list.filter(e => !e[2] || e[2] === a.i) : list; if (!l.length) continue; if (l.length === list.length && !only) m = all ||= JSON.stringify([from, list]); else m = JSON.stringify([from, l.map(e => [e[0], e[1]])]); try { w.send(m); } catch { /* kapalı */ } } }
  async webSocketMessage(ws, msg) {
    try {
      if (typeof msg !== 'string' || msg.length > 700000) return; const a = ws.deserializeAttachment(); if (!a) return; const L = JSON.parse(msg); if (!Array.isArray(L)) return this.hello(ws, a, L); if (!a.hi) return; let sv = false, only = false; const out = [];
      for (const e of L) { const [k, d, to] = e; if (to) only = true; if (k === 'b') { for (const [x, y, z, v] of d) { if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z) || y < 1 || y > 158 || Math.abs(x) > 1024 || Math.abs(z) > 1024) continue; const key = ((x >> 4) + 128) << 8 | ((z >> 4) + 128), c = this.chunk(key); if (c.size > 16000) continue; c.set(y << 8 | (z & 15) << 4 | (x & 15), v & 65535); this.dirty.add(key); } sv = true; }
        else if (k === 'c') { const key = String(d[0]).slice(0, 24); if (d[1]) { const s = JSON.stringify(d[1]); if (s.length < 8000 && this.sql.exec('SELECT COUNT(*) c FROM box').toArray()[0].c < 600) this.sql.exec('INSERT OR REPLACE INTO box VALUES(?,?)', key, s); } else this.sql.exec('DELETE FROM box WHERE k=?', key); }
        else if (k === 'rip') { if (this.rips.length < 6000) for (const r of d) this.rips.push(r); this.ripD = sv = true; } else if ((k === 'mk' || k === 'md') && /:b/.test(d[0])) { if (this.rips.length) { this.rips = []; this.ripD = sv = true; } }
        else if (k === 'time') { if (a.m !== 'eglence') continue; this.sec = Math.max(0, +d[0] || 0); this.t0 = Date.now(); this.put('sec', this.sec); this.put('t0', this.t0); } else if (k === 'say') { d[0] = String(d[0]).slice(0, 160); } else if (k === 'p') { this.last.set(a.i, d); if (!only && L.length === 1 && this.live().length < 2) return; } else if (k === 'eq') { if (JSON.stringify(d).length > 600) continue; a.eq = d; ws.serializeAttachment(a); } else if (k === 'lk') { if (JSON.stringify(d).length > 300) continue; a.look = d; ws.serializeAttachment(a); }
        out.push(e); }
      if (out.length) this.cast(a.i, out, only); if (sv) await this.mark();
    } catch (e) { console.error(e.stack || e); }
  }
  hello(ws, a, o) {
    if (o.k !== 'hi' || a.hi) return; const L = this.live(); if (!L.length) { this.t0 = Date.now(); this.put('t0', this.t0); if (this.rips.length) { this.rips = []; this.ripD = false; this.put('rips', '[]'); } } a.hi = 1; a.look = o.look && JSON.stringify(o.look).length < 300 ? o.look : {}; a.eq = null; ws.serializeAttachment(a);
    const boxes = {}; for (const r of this.sql.exec('SELECT k,v FROM box').toArray()) boxes[r.k] = JSON.parse(r.v); this.save(); const send = m => ws.send(JSON.stringify(m)); send({ k: 'wel', sec: this.now(), mode: a.m, rips: this.rips, chests: boxes, players: L.map(w => { const b = w.deserializeAttachment(); return { id: b.i, name: b.n, look: b.look, eq: b.eq, p: this.last.get(b.i) || null }; }) }); let part = [], n = 0; for (const r of this.sql.exec('SELECT k,d FROM ch')) { const u = new Uint16Array(r.d.slice(0)); part.push([r.k, Array.from(u)]); n += u.length; if (n > 60000) { send({ k: 'ed', d: part }); part = []; n = 0; } } send({ k: 'ed', d: part, end: 1 }); this.cast(a.i, [['join', { id: a.i, name: a.n, look: a.look }]]);
  }
  webSocketClose(ws) { this.bye(ws); } webSocketError(ws) { this.bye(ws); }
  bye(ws) { const a = ws.deserializeAttachment(); try { ws.close(); } catch { /* kapalı */ } if (!a?.hi) return; ws.serializeAttachment(null); this.last.delete(a.i); const L = this.live().filter(w => w !== ws); this.cast(a.i, [['left', 1]]); if (!L.length) { this.sec = this.now(); this.t0 = 0; this.put('sec', this.sec); this.put('t0', 0); this.save(); this.chunks.clear(); } }
}
