// DraBornSurvival sunucusu — tek Worker + iki Durable Object
//  Realm : hesaplar, arkadaşlar, karakter kayıtları, dünya listesi, çevrimiçi durumu
//  World : dünya başına oda (konum aktarımı, blok değişimleri, sandıklar, saat)
import { Realm } from './realm.js'; import { World } from './world.js'; import { cors, json } from './util.js'; import { SAYFA } from './yonetim.js';
export { Realm, World };
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json', ico: 'image/x-icon' };
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (p.startsWith('/api/') || p === '/ws') return env.REALM.get(env.REALM.idFromName('ana')).fetch(req);
    if (p.startsWith('/w/')) { const id = p.slice(3); if (!/^[a-z0-9]{6,24}$/.test(id)) return json({ e: 'Dünya bulunamadı' }, 404); return env.WORLD.get(env.WORLD.idFromName(id)).fetch(req); }
    if (p === '/yonetim') return new Response(SAYFA, { headers: { 'content-type': TYPES.html, 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';connect-src 'self';base-uri 'none';form-action 'self'" } });
    // oyun dosyaları: GitHub deposundaki son yayın
    if (req.method !== 'GET' && req.method !== 'HEAD') return json({ e: 'yok' }, 405); let f = p.slice(1) || 'index.html'; if (f.includes('..') || !/^[\w./-]+$/.test(f)) return json({ e: 'yok' }, 404); const ext = f.split('.').pop(), v = url.searchParams.get('v');
    const r = await fetch(env.DIST + f, { cf: { cacheEverything: true, cacheTtl: v ? 31536000 : 120, cacheKey: env.DIST + f + (v ? '?v=' + v : '') } }); if (!r.ok) return new Response('Bulunamadı', { status: 404 });
    return new Response(r.body, { headers: { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': v ? 'public, max-age=31536000, immutable' : 'public, max-age=60', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*' } });
  }
};
