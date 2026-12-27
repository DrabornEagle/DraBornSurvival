// Görüntü paketleri: HD (her zaman kurulu) ve isteğe bağlı Full HD Texture paketi (v0.7.0 çizimi). İndirme, geçiş, silme.
import { lget, lset } from './store';
/** derleyici gerçek boyu yazar */
const BOY = parseInt(String('@@FHDBOY@@')) || 0;
export const paketMB = () => (BOY / 1048576).toFixed(1).replace('.', ',');
export const surumAd = FHD ? 'Full HD' : 'HD';
const Y = () => (window as any).Yerel; const SW = () => navigator.serviceWorker?.controller || null;
/** Android kabuğu paket indirmeyi biliyor mu (0.7.3 ve sonrası) */
export const destek = () => !Y() || typeof Y().paketIndir === 'function';
const sor = (m: any, bitti: (o: any) => boolean, sure = 20000, ilerle?: (d: number, t: number) => void) => new Promise<any>((ok, no) => {
  let to = setTimeout(() => son(() => no(new Error('Yanıt gelmedi'))), sure); const son = (f: () => void) => { clearTimeout(to); navigator.serviceWorker.removeEventListener('message', al); f(); };
  const al = (e: MessageEvent) => { const o = e.data; if (o?.k === 'pk') { clearTimeout(to); to = setTimeout(() => son(() => no(new Error('İndirme durdu. Bağlantını denetle.'))), sure); ilerle?.(o.done, o.total); } else if (o?.k === 'pkhata') son(() => no(new Error(o.m))); else if (o && bitti(o)) son(() => ok(o)); };
  navigator.serviceWorker.addEventListener('message', al); SW()!.postMessage(m);
});
export async function kurulu(): Promise<boolean> { if (Y()) return destek() && !!Y().paketVar('fhd'); if (SW()) try { return !!(await sor({ k: 'paketvar' }, o => o.k === 'pkvar', 4000)).var; } catch { /* eski hizmet çalışanı */ } return !!lget('fhdvar', 0); }
let suren: Promise<void> | null = null; let dinle: ((d: number, t: number) => void) | null = null; let sonD = 0;
export const iniyor = () => !!suren; export const ilerleme = () => sonD;
export function indir(on: (d: number, t: number) => void): Promise<void> {
  dinle = on; const ile = (d: number, t: number) => { sonD = t ? d / t : 0; dinle?.(d, t); };
  return suren ||= (async () => {
    if (Y()) await new Promise<void>((ok, no) => { (window as any).yerelPaket = (o: any) => { if (o.k === 'pk') ile(o.done, o.total); else if (o.k === 'pkhata') no(new Error(o.m)); else if (o.k === 'pktamam') ok(); }; Y().paketIndir('fhd'); });
    else if (SW()) await sor({ k: 'paket' }, o => o.k === 'pktamam', 45000, ile);
    else { const v = await (await fetch('version.json', { cache: 'no-store' })).json(), F = Object.entries<any>(v.paketler?.fhd?.files || {}); let d = 0; const t = F.reduce((s, [, q]) => s + q.s, 0); if (!t) throw new Error('Paket bulunamadı'); for (const [f, q] of F) { const r = await fetch(f); if (!r.ok) throw new Error(f + ' inmedi'); await r.arrayBuffer(); d += q.s; ile(d, t); } }
    lset('fhdvar', 1);
  })().finally(() => { suren = null; sonD = 0; });
}
export async function sil() { lset('fhdvar', undefined); if (Y()) Y().paketSil('fhd'); else if (SW()) await sor({ k: 'paketsil' }, o => o.k === 'pksilindi', 8000).catch(() => 0); }
/** sonraki açılışta hangi çizim kullanılsın; bas.js okur */
export function gec(v: 'hd' | 'fhd') { lset('goruntu', v === 'fhd' ? 'fhd' : undefined); lset('fhddeneme', undefined); location.reload(); }
/** oyun sorunsuz açıldı: çökme sayacını sıfırla. Full HD iki kez açılamadıysa bas.js HD'ye döner ve not bırakır */
export function acildi(): string { lset('fhddeneme', undefined); const n = lget('fhdnot', 0); if (n) lset('fhdnot', undefined); return n ? 'Full HD bu cihazda açılamadı, HD sürüme dönüldü.' : ''; }
