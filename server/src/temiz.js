// Topluluk süzgeci: sohbet ve adlardaki küfür, nefret ve cinsel içerikli sözleri yıldızlar. Türkçe harfler ve rakamla yazma oyunları sadeleştirilerek bakılır.
const R = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };
const sade = s => s.normalize('NFKC').replace(/İ/g, 'i').replace(/I(?=[^a-zçğöşü]|$)/g, 'i').toLowerCase().replace(/[013457@$!ğüşöçâîû]/g, c => R[c]).replace(/(.)\1{2,}/gu, '$1');
// sözcük başında aranır; ardından ek gelebilir
const KOK = /^(?:amk|amina|amcik|amcig|orospu|orosbu|oruspu|sikt[iu]r|sikey|sikiyi|sikerim|sikerler|sikece|siktim|sikis[mt]|sokayim|yarrak|yarrag|gotver|gotune|gotos|ibne|kahpe|pezevenk|gavat|kaltak|fahise|yavsak|pust(?:lar|luk)?$|surtuk|pornhub|porn|tecavuz|zenci|fuck|motherf|nigg|fag+ot|cunt|whore|slut|bitch|asshole|rapist|retard|kike)/;
// yalnız bütün sözcükse: başka sözcüklerin içinde masum
const TAM = /^(?:aq|pic|picler|piclik|sik|sikik|sikim|yarak|yaragim|got|gote|sex|seks|anal|penis|vajina|dick|pussy|rape|hitler|nazi)$/;
const kotu = t => { const s = sade(t); return KOK.test(s) || TAM.test(s); };
/** kötü sözcükleri yıldızlar; harf aralarına boşluk konmuş yazımı da yakalar */
export const temiz = s => String(s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, '').replace(/(?<![\p{L}\d])(?:[\p{L}\d][ .\-_*]+){2,}[\p{L}\d](?![\p{L}\d])/gu, m => kotu(m.replace(/[ .\-_*]/g, '')) ? '*'.repeat(m.length) : m).replace(/[\p{L}\d@$!]+/gu, m => { const c = m.replace(/^!+|!+$/g, ''); return c && kotu(c) ? '*'.repeat(m.length) : m; });
const AYRIK = /^(?:admin|administrator|moderator|mod|yonetici|yetkili|destek|sistem|sunucu|google|googleplay)$/;
const GIZLI = /orospu|siktir|amcik|yarrak|pezevenk|fahise|porno|fuck|nigger|nigga|faggot|hitler|tecavuz/;
/** ad uygun değilse nedeni */
export const adHatasi = s => { const t = sade(s), d = t.replace(/[_\d]/g, ''); if (GIZLI.test(d) || t.split('_').some(x => x && kotu(x)) || temiz(s) !== s) return 'Bu ad topluluk kurallarına uymuyor'; return AYRIK.test(s.toLowerCase().replace(/[ıi̇]/g, 'i').replace(/[_\d]/g, '')) ? 'Bu ad ayrılmış, başka bir ad seç' : ''; };
