// Başlatıcının güncelleme katmanı: yalnızca değişen dosyaları indirir, SHA-256 ile doğrular, sonra yeni sürüme geçer.
const B = '__BUILD__', F = __FILES__, C = 'dbs-' + B, KEY = f => new URL(f + '?h=' + F[f][0], registration.scope).href;
const tell = async m => { for (const c of await clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(m); };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function pull(f) { const r = await fetch(KEY(f), { cache: 'no-store' }); if (!r.ok) throw new Error(f + ' ' + r.status); const b = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', b)) !== F[f][0]) throw new Error(f + ' doğrulanamadı'); return new Response(b, { headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream', 'content-length': b.byteLength } }); }
/** ses öğeleri parça ister: önbellekteki dosyadan 206 üret */
async function part(q, r) { const g = /^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range') || ''); if (!g) return r; const b = await r.arrayBuffer(), n = b.byteLength, s = +g[1], t = Math.min(n - 1, g[2] ? +g[2] : n - 1); if (s >= n) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${n}` } }); return new Response(b.slice(s, t + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type') || 'audio/mpeg', 'content-length': String(t - s + 1), 'content-range': `bytes ${s}-${t}/${n}`, 'accept-ranges': 'bytes' } }); }
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C), need = []; let done = 0, total = 0;
  for (const f in F) { const k = KEY(f); if (await c.match(k)) continue; const old = await caches.match(k); if (old) await c.put(k, old); else if (F[f][2]) { need.push(f); total += F[f][1]; } }
  let last = 0; const one = async () => { for (let f; (f = need.shift());) { let r, i = 0; for (;;) try { r = await pull(f); break; } catch (x) { if (++i > 2) throw x; await new Promise(q => setTimeout(q, 800 * i)); } await c.put(KEY(f), r); done += F[f][1]; if (Date.now() - last > 60 || done === total) { last = Date.now(); tell({ k: 'dl', done, total }); } } };
  await Promise.all([one(), one(), one(), one()]); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('dbs-') && k !== C) await caches.delete(k); await clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(registration.scope)) return; const f = decodeURIComponent(u.href.slice(registration.scope.length).split(/[?#]/)[0]) || 'index.html'; if (!Object.hasOwn(F, f)) return;
  e.respondWith((async () => { const c = await caches.open(C), k = KEY(f), h = await c.match(k); try { let r = h; if (!r) { r = await pull(f); await c.put(k, r.clone()); } return part(e.request, r); } catch { return fetch(e.request); } })());
});
