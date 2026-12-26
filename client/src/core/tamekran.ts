// Web: telefon yan çevrilince oyun kendiliğinden tam ekran olur. Tarayıcı buna yön değişimi olayının içinde ya da bir dokunuşla izin verir.
import { lget, lset } from './store';
const d: any = document, kok: any = document.documentElement, yon: any = (window as any).screen?.orientation;
const istek = kok.requestFullscreen || kok.webkitRequestFullscreen;
export const acikMi = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
export const yatay = () => yon?.type ? String(yon.type).startsWith('landscape') : innerWidth > innerHeight;
/** uygulama olarak kuruluysa ya da Android uygulamasıysa zaten tam ekrandır */
const gerekmez = () => !!window.Yerel || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || !!(navigator as any).standalone;
let ben = false;
export function gir(): Promise<boolean> { if (!istek || acikMi()) return Promise.resolve(acikMi()); try { return Promise.resolve(istek.call(kok, { navigationUI: 'hide' })).then(() => acikMi(), () => false); } catch { return Promise.resolve(false); } }
export function cik() { ben = true; try { Promise.resolve((d.exitFullscreen || d.webkitExitFullscreen)?.call(d)).catch(() => 0); } catch { /* yok say */ } }
/** oyun sürerken ekran yatayda kalır: telefon eğilince dönmez */
export function kilit(v: boolean) { try { if (v && acikMi()) yon?.lock?.('landscape')?.catch?.(() => 0); else yon?.unlock?.(); } catch { /* desteklenmiyor */ } }
export function kur(o: { oyunda: () => boolean; not: (t: string) => void }) {
  if (gerekmez() || !matchMedia('(pointer: coarse)').matches) return; let kapatti = false, son = yatay();
  const dene = () => { if (!yatay() || kapatti || acikMi()) return; gir().then(v => { if (v && o.oyunda()) kilit(true); }); };
  const dondu = () => { const y = yatay(); if (y === son) return; son = y; if (y) { kapatti = false; dene(); if (!istek && !lget('iosTam', 0)) { lset('iosTam', 1); o.not('Tam ekran için: Paylaş, sonra Ana Ekrana Ekle'); } } else if (acikMi()) cik(); };
  yon?.addEventListener?.('change', dondu); addEventListener('orientationchange', dondu); addEventListener('resize', () => { if (!yon) dondu(); });
  // Sayfa zaten yatay açıldıysa ya da tarayıcı dönüşte izin vermediyse ilk dokunuş yeter
  const dokun = (e: Event) => { if (!(e.target as HTMLElement)?.closest?.('input,textarea,select')) dene(); }; addEventListener('touchend', dokun, { capture: true, passive: true }); addEventListener('click', dokun, true);
  // Oyuncu kendisi kapattıysa bir sonraki döndürmeye kadar zorlama
  const degis = () => { if (!acikMi()) { if (!ben && yatay()) kapatti = true; ben = false; } }; d.addEventListener('fullscreenchange', degis); d.addEventListener('webkitfullscreenchange', degis);
}
