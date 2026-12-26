// Dişli Ay'ın yedi yüzü: her gece dünyanın tohumundan biri doğar, bütün oyuncular aynı ayı görür
import { hash2 } from '../core/noise'; import { BOSSES, Boss } from '../data/defs';
export interface AyTur { key: string; md: string; ad: string; title: string; col: string; col2: string; rim: number[]; gok: number[] | null; isik: number[]; hava: string; sal: string; mini: string; mermi: string; etki: Record<string, number>; ilan: string; intro: string; tip: string; ganimet: [string, number, number, number] }
const T = (key: string, ad: string, title: string, col: string, col2: string, rim: number[], gok: number[] | null, isik: number[], hava: string, sal: string, mini: string, mermi: string, etki: AyTur['etki'], ganimet: AyTur['ganimet'], ilan: string, intro: string, tip: string): AyTur => ({ key, md: key ? 'ay_' + key : 'ay', ad, title, col, col2, rim, gok, isik, hava, sal, mini, mermi, etki, ilan, intro, tip, ganimet });
export const AYLAR: AyTur[] = [
  T('', BOSSES.disliay.name, BOSSES.disliay.title, '#ff5a6a', '#ff9aa6', [.3, .05, .09], null, [1, 1, 1], '', 'moonbeams', 'curuk', 'moonfang', {}, ['gem', 1, 2, 4], 'Işığa yakın dur. Kızıl gözler uyanıyor.', BOSSES.disliay.intro, BOSSES.disliay.tip),
  T('buz', 'Buzdiş', 'Ayazın Isırığı', '#7fe3ff', '#d6f7ff', [.05, .2, .34], [.55, 1.05, 1.6], [.72, 1.05, 1.42], 'snow', 'aybuz', 'ayazcuruk', 'iceshard', { slow: 2 }, ['frostlily', 1, 6, 12], 'Hava donuyor. Ateşinin yanından ayrılma.', 'Gök çatladı, ayaz ağzını açtı!', 'Yerden fışkıran dikenler sana doğru yürür: hattın yanına kaç. Dişi saplanınca vur.'),
  T('alev', 'Kordiş', 'Göğü Tutuşturan', '#ff7a1c', '#ffd23a', [.42, .14, .02], [1.75, .72, .3], [1.5, .82, .5], 'ash', 'ayalev', 'ifrit', 'rockfx', { burn: 2 }, ['ember', 1, 6, 12], 'Gökten kor yağıyor. Çimenler bile kızardı.', 'Ay tutuştu. Yelesi göğü yakıyor!', 'Ateş yağmurunda durma, yanan çemberlerin dışına çık. Dişi saplanınca vur.'),
  T('kum', 'Kumdiş', 'Çölün Çenesi', '#ffc24a', '#fff1cf', [.3, .2, .05], [1.5, 1.05, .56], [1.3, 1.02, .62], 'sand', 'aykum', 'kumsarik', 'rockfx', { slow: 1 }, ['goldbar', 1, 2, 4], 'Rüzgâr kum taşıyor. Gözlerini koru.', 'Gömülü bir tapınak gökten iniyor!', 'Çağırdığı hortumlar dolanarak gelir: aralarından geç, içine girme. Dişi saplanınca vur.'),
  T('lav', 'Lavdiş', 'Yanardağ Yürekli', '#ff4a12', '#ffb03a', [.4, .07, .01], [1.65, .5, .24], [1.42, .66, .42], 'ash', 'aylav', 'ifrit', 'rockfx', { burn: 3 }, ['rawgold', 1, 6, 12], 'Tepesinde yanardağlar tütüyor.', 'Yanardağlar gökte patladı!', 'Tepesinden fırlayan lav yerde göl olur, içinde durma. Dişi saplanınca vur.'),
  T('firtina', 'Gökdiş', 'Şimşek Çiğneyen', '#7f9dff', '#dff0ff', [.1, .16, .42], [.66, .85, 1.7], [.82, .95, 1.4], 'simsek', 'aysimsek', 'kandil', 'moonfang', { slow: 1.2 }, ['dragonshard', 1, 2, 4], 'Bulutlar toplandı. Yüksek yerde durma.', 'Boynuzlarında yıldırım çatırdıyor!', 'Ayağının altı parlayınca yıldırım iner: hiç durmadan koş. Dişi saplanınca vur.'),
  T('kuf', 'Küfdiş', 'Çürüyen Ay', '#b6ff3a', '#e6ffb0', [.14, .26, .03], [.72, 1.35, .42], [.86, 1.2, .62], 'spore', 'aykuf', 'curuk', 'orbacid', { poison: 1 }, ['spore', 1, 8, 16], 'Havada spor kokusu var. Derin nefes alma.', 'Mantarların arasından bir göz açıldı!', 'Patlayan sporlar zehirli bulut bırakır: bulutların arasında temiz yol ara. Dişi saplanınca vur.'),
];
/** gecenin ayı: yedi gecelik karışık desteler; aynı ay art arda doğmaz */
export function ayTuru(seed: number, day: number): number {
  const n = AYLAR.length, d = Math.max(0, day - 1), b = Math.floor(d / n), dest = (q: number) => { const L = AYLAR.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(hash2(q * 31 + i, seed & 65535, 717) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const L = dest(b); if (b && dest(b - 1)[n - 1] === L[0]) [L[0], L[1]] = [L[1], L[0]]; return L[d % n];
}
/** türe göre dev tanımı */
export const ayDef = (i: number): Boss => { const t = AYLAR[i] || AYLAR[0], d = BOSSES.disliay; return i ? { ...d, name: t.ad, title: t.title, col: t.col, intro: t.intro, tip: t.tip, loot: [t.ganimet, ...d.loot] } : d; };
/** portre anahtarı */
export const ayYuz = (i: number) => i ? 'b_ay_' + AYLAR[i].key : 'b_disliay';
