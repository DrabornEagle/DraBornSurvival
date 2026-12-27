export const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-max-age': '86400' };
export const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors } });
const te = new TextEncoder(), td = new TextDecoder(); export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const rid = (n = 12) => { const a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, v => 'abcdefghijkmnpqrstuvwxyz23456789'[v & 31]).join(''); };
let K, KS; const key = async s => { if (!s) throw new Error('SECRET tanımlı değil'); if (KS !== s) { K = await crypto.subtle.importKey('raw', te.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); KS = s; } return K; };
export async function sign(o, s) { const p = b64(te.encode(JSON.stringify(o))); return p + '.' + b64(await crypto.subtle.sign('HMAC', await key(s), te.encode(p))); }
export async function verify(t, s) { try { const [p, g] = String(t).split('.'); if (!p || !g) return null; if (!await crypto.subtle.verify('HMAC', await key(s), unb64(g), te.encode(p))) return null; const o = JSON.parse(td.decode(unb64(p))); return o.x > Date.now() ? o : null; } catch { return null; } }
export async function hash(pw, salt) { const k = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveBits']); return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(salt), iterations: 100000 }, k, 256)); }
/** sabit boylu özet: gizli değerleri karşılaştırmak için */ export const oz = async s => b64(await crypto.subtle.digest('SHA-256', te.encode(s)));
export const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
/** Türkçe büyük/küçük harf farkını yok sayan benzersiz ad */
export const norm = u => String(u || '').normalize('NFKC').trim().replace(/[Iİıi]/g, 'i').toLowerCase();
