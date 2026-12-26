// Kurulum onayında oyuncunun yapacağı sıradaki dokunuş: uiautomator dökümünden okunur.
// İzin yoksa: uyarıda "Ayarlar" → "Bu kaynaktan izin ver" anahtarı → geri → "Güncelle/Kur"
const orta = n => { const m = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(n); return m ? [(+m[1] + +m[3]) >> 1, (+m[2] + +m[4]) >> 1] : null; };
export const siradaki = xml => {
  const D = xml.match(/<node [^>]*>/g) || [], yaz = r => D.find(n => r.test((/ text="([^"]*)"/.exec(n) || [])[1] || ''));
  let n = yaz(/^(update|install)$/i); if (n) return { ad: 'Android onay penceresi', yer: orta(n) };
  if (yaz(/^allow from this source$/i)) { n = D.find(q => /checkable="true"/.test(q)); return n && /checked="true"/.test(n) ? { ad: 'izin verildi, geri dönülüyor', tus: 4 } : { ad: 'bu kaynaktan kurmaya izin', yer: orta(n || yaz(/^allow from this source$/i)) }; }
  if (yaz(/unknown apps/i)) { n = yaz(/^settings$/i); return n ? { ad: 'izin uyarısından Ayarlar’a geçildi', yer: orta(n) } : { ad: 'izin anahtarı aranıyor', kay: 1 }; }
  return null;
};
