// Topluluk: metin sayfaları (gizlilik, koşullar), koşulların onayı, oyuncu şikâyeti ve engelleme
import type { App } from '../main'; import { h, btn } from './dom';
const SITE = 'https://www.draborneagle.com/DraBornSurvival/';
const pencere = (ad: string, ic: HTMLElement[], kapanir = true) => { const e = h('div.gzl.full', { role: 'dialog', 'aria-modal': 'true', 'aria-label': ad }, h('div.fr', {}, ic)), tus = (k: KeyboardEvent) => { k.stopPropagation(); if (k.key === 'Escape' && kapanir) kapat(); }, kapat = () => { e.remove(); removeEventListener('keydown', tus, true); }; addEventListener('keydown', tus, true); document.body.append(e); return { e, kapat }; };
/** pakette gelen metin sayfası; internet olmadan da açılır */
export async function metin(dosya: string, ad: string) {
  if (document.querySelector('.gzl .gzt')) return; const b = h('div.scr.gzt', { tabindex: '0' }, 'Yükleniyor'), x = btn('Kapat', () => p.kapat(), 'go', 'close'), p = pencere(ad, [b, x]); x.focus();
  try { const r = await fetch(dosya); if (!r.ok) throw 0; const d = new DOMParser().parseFromString(await r.text(), 'text/html'); b.replaceChildren(...d.querySelector('main')!.children); b.onclick = q => { const a = (q.target as HTMLElement).closest('a'); if (!a) return; const u = a.getAttribute('href')!; q.preventDefault(); if (u[0] === '#') b.querySelector(u)?.scrollIntoView({ block: 'start' }); else open(/^https:/.test(u) ? u : SITE + u, '_blank', 'noopener'); }; } catch { b.textContent = `Metin açılamadı. draborneagle.com/DraBornSurvival/${dosya} adresinden okuyabilirsin.`; }
}
export const gizlilik = () => metin('gizlilik.html', 'Gizlilik Politikası'); export const kosullar = () => metin('kosullar.html', 'Kullanım Koşulları ve Topluluk Kuralları');
const lnk = (t: string, f: () => void) => h('button.lnk', { type: 'button', onclick: (e: Event) => { e.preventDefault(); f(); } }, t);
/** koşulların onay kutusu: hesap açarken ve eski hesaplarda bir kez */
export function onay(on: (v: boolean) => void) { const k = h<HTMLInputElement>('input', { type: 'checkbox', onchange: () => on(k.checked) }); return h('label.kbl', {}, k, h('span', {}, '13 yaşında ya da daha büyüğüm. ', lnk('Kullanım Koşulları ve Topluluk Kurallarını', kosullar), ' ve ', lnk('Gizlilik Politikasını', gizlilik), ' okudum, kabul ediyorum.')); }
/** 0.7.3 öncesi açılmış hesap: çevrimiçi oynamadan önce koşulları onaylar */
export function kuralKapisi(a: App) {
  const m = a.net.me; if (!m || m.guest || m.kural !== 0 || document.querySelector('.kkp')) return;
  const er = h('div.err'), ok = btn('Kabul et ve oyna', async () => { ok.disabled = true; try { await a.net.api('kural'); m.kural = 1; p.kapat(); } catch (e: any) { er.textContent = e.message; ok.disabled = false; } }, 'go', 'check'); ok.disabled = true;
  const p = pencere('Topluluk kuralları', [h('div.scr', { css: 'display:grid;gap:12px;align-content:start;width:100%;line-height:1.4' }, h('h2', { css: 'color:var(--gold)' }, 'Topluluk kuralları'), h('p', { css: 'margin:0' }, 'Dostlarınla oynarken saygılı ol. Hakaret, nefret söylemi, cinsel içerik, tehdit ve spam yasaktır. Kurallara uymayan oyuncuyu Dostlar ekranından şikâyet edebilir ya da engelleyebilirsin.'), onay(v => ok.disabled = !v), er), h('div.rw', {}, ok, btn('Çıkış yap', () => { p.kapat(); a.logout(true); }, 'gh', 'out'))], false); p.e.classList.add('kkp', 'kck');
}
const NEDEN: [string, string][] = [['hakaret', 'Hakaret, zorbalık'], ['nefret', 'Nefret söylemi'], ['cinsel', 'Cinsel içerik'], ['tehdit', 'Tehdit'], ['spam', 'Spam, reklam'], ['ad', 'Uygunsuz oyuncu adı'], ['hile', 'Hile'], ['diger', 'Başka bir neden']];
/** bir oyuncu için: şikâyet et, engelle, dostluktan çıkar */
export function oyuncu(a: App, id: string, ad: string, bitti: () => void = () => 0) {
  if (document.querySelector('.oym') || !a.net.me || a.net.me.guest || id === a.net.me.id) return; const m = a.net.me, g = h('div', { css: 'display:grid;gap:9px;width:100%' }), dost = m.friends.some(f => f.id === id), eng = a.net.engelli(id);
  const yap = async (p: Promise<any>, ok: string) => { try { await p; a.note(ok, 'good'); w.kapat(); bitti(); } catch (e: any) { a.note(e.message, 'warn'); } };
  const ana = () => g.replaceChildren(btn('Şikâyet et', sikayet, '', 'flame'), eng ? btn('Engeli kaldır', () => yap(a.net.engelle('del', id), `${ad} artık engelli değil`), '', 'eye') : btn('Engelle', () => yap(a.net.engelle('add', id), `${ad} engellendi`), '', 'lock'), h('small.dim', { css: 'line-height:1.35' }, 'Engellediğin oyuncunun mesajlarını görmezsin, sana dostluk isteği ve davet gönderemez.'), ...(dost ? [btn('Dostluktan çıkar', () => { if (confirm(`${ad} dost listenden silinsin mi?`)) yap(a.net.friend('del', { id }), `${ad} dost listenden çıktı`); }, 'gh', 'trash')] : []));
  const sikayet = () => g.replaceChildren(h('b', {}, 'Neden şikâyet ediyorsun?'), h('div.ndn', {}, NEDEN.map(([k, n]) => btn(n, () => yap(a.net.api('report', { id, s: k }), 'Şikâyetin alındı. Teşekkürler.'), 'sm'))), h('small.dim', { css: 'line-height:1.35' }, 'Oyuncunun bu dünyadaki son sohbet satırları incelenmek üzere şikâyete eklenir.'), btn('Geri', ana, 'gh sm'));
  const w = pencere(ad, [h('div.scr', { css: 'display:grid;gap:12px;align-content:start;width:100%' }, h('h2', { css: 'color:var(--gold)' }, ad), g), btn('Kapat', () => w.kapat(), 'go', 'close')]); w.e.classList.add('oym', 'kck'); ana();
}
