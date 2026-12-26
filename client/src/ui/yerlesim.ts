// Düğme yerleşimi: dokunmatik düğmeler ve göstergeler parmakla taşınır, büyütülür, saydamlaştırılır; seçim cihazda saklanır
import type { UI } from './ui'; import { h, btn, range, yim, YN } from './dom'; import { saveSet } from './settings';
/** yuvarlak düğme: [sağdan, alttan, çap] (--u birimi); gösterge: [yatay %, dikey %, ölçek] kaydırma */
export type Yer = Record<string, number[]>;
export interface Duzen { y?: Yer; d?: Yer; op: number }
interface Oge { k: string; ad: string; e: HTMLElement; g: boolean }
const AD: Record<string, string> = { atk: 'Saldır', jmp: 'Zıpla', rol: 'Yuvarlan', use: 'Kullan', blk: 'Kalkan', qck: 'İksir', uc: 'Uç', kam: 'Kamera', s1: '1. yetenek', s2: '2. yetenek', s3: '3. yetenek', s4: '4. yetenek', yt: 'Yetenek düğmesi', jh: 'Yürüme çubuğu', me: 'Can ve portre', mnu: 'Menü düğmeleri', mm: 'Mini harita', hb: 'Kuşak', qt: 'Görev bilgisi' };
const kopya = (y: Yer): Yer => Object.fromEntries(Object.entries(y).map(([k, v]) => [k, [...v]]));
export class Yerlesim {
  acik = false; og: Oge[] = []; sec: Oge | null = null; now: Yer = {}; op = 1; geri: { y: Yer; op: number }[] = []; kat!: HTMLElement; ku!: HTMLElement; bas!: HTMLElement; boy!: HTMLInputElement; sil!: HTMLButtonElement; ger!: HTMLButtonElement; cx!: HTMLElement; cy!: HTMLElement; son?: () => void;
  constructor(public ui: UI) { const E = ui.el; for (const k in AD) { const e = E['t_' + k] || (/^s\d$/.test(k) ? E.sk[+k[1] - 1].b : k === 'yt' ? E.yt : k === 'jh' ? E.tch.querySelector('#jh') : E[k]) as HTMLElement; this.og.push({ k, ad: AD[k], e, g: /^(jh|me|mnu|mm|hb|qt)$/.test(k) }); } }
  get yon(): 'y' | 'd' { return innerWidth >= innerHeight ? 'y' : 'd'; }
  /** kayıtlı düzeni ekrana uygular (açılışta, dönüşte, ayar değişince) */
  uygula(y: Yer = this.ui.app.set.dz?.[this.yon] || {}, op = this.ui.app.set.dz?.op ?? 1) {
    for (const o of this.og) { const v = y[o.k], s = o.e.style as any; if (o.g) { s.translate = v ? `${v[0]}vw ${v[1]}vh` : ''; s.scale = v && v[2] !== 1 ? v[2] : ''; if (o.k === 'hb') { const x = this.ui.el.xb.style; x.translate = v ? `${v[0]}vw ${v[1]}vh` : ''; } } else ['--r', '--y', '--b'].forEach((p, i) => v ? s.setProperty(p, v[i].toFixed(1)) : s.removeProperty(p)); }
    const T = this.ui.el.tch.style, S = this.ui.el.skb.style; T.opacity = S.opacity = op < 1 ? String(op) : ''; const j = y.jh; /* yürüme çubuğu sağ yarıya taşındıysa yürüme sağda, bakış solda */ this.ui.app.inp.ters = !!j && j[0] > 38;
  }
  /** öğenin şu anki değerleri */
  oku(o: Oge) { if (this.now[o.k]) return this.now[o.k]; if (o.g) return [0, 0, 1]; const c = getComputedStyle(o.e); return ['--r', '--y', '--b'].map(p => parseFloat(c.getPropertyValue(p)) || 50); }
  u(o: Oge) { return o.e.offsetWidth / (this.oku(o)[2] || 50); }
  ac(son?: () => void) {
    if (this.acik) return; const ui = this.ui, a = ui.app; this.acik = true; this.son = son; this.now = kopya(a.set.dz?.[this.yon] || {}); this.op = a.set.dz?.op ?? 1; this.geri = []; this.sec = null; a.inp.enable(false); if (a.mode !== 'oyun') { YN.set(true); ui.yet(true, true); } document.body.classList.add('yerd', 'touch'); document.body.classList.toggle('yerm', a.mode !== 'oyun'); const uc = ui.el.t_uc; uc.dataset.g = uc.hidden ? '1' : ''; uc.hidden = false; ui.el.sk.forEach((q: any, i: number) => { if (!q.n.innerHTML) { q.n.innerHTML = yim(['flame', 'star', 'heal', 'bolt'][i]); q.n.dataset.b = '1'; q.b.style.setProperty('--k', ['#ff8a5c', '#5fc3ff', '#7dffa8', '#ffd166'][i]); } });
    this.kat = h('div#ykat', {}, this.cx = h('i.yx'), this.cy = h('i.yy')); this.bas = h('b'); this.boy = range(1, .6, 1.8, .05, v => this.boyut(v)) as HTMLInputElement; this.boy.addEventListener('pointerdown', () => this.isle()); const op = range(this.op, .3, 1, .05, v => { this.op = v; this.uygula(this.now, v); }) as HTMLInputElement; op.addEventListener('pointerdown', () => this.isle()); this.opE = op; this.ger = btn('Geri al', () => this.geriAl(), 'gh sm'); this.sil = btn('Bunu sıfırla', () => { if (!this.sec) return; this.isle(); delete this.now[this.sec.k]; this.yenile(); }, 'gh sm');
    this.ku = h('div#yku.fr', {}, this.bas, h('div.ysr', {}, 'Boyut', this.boy, 'Görünürlük', op), h('div.yds', {}, this.ger, this.sil, btn('Varsayılan', () => this.hazir('v'), 'gh sm'), btn('Büyük', () => this.hazir('b'), 'gh sm'), btn('Sol el', () => this.hazir('s'), 'gh sm')), h('div.yds', {}, btn('Vazgeç', () => this.kapat(false), 'gh'), btn('Kaydet', () => this.kapat(true), 'go')));
    ui.root.append(this.kat, this.ku); this.surukle(); this.uygula(this.now, this.op); this.yenile();
  }
  opE!: HTMLInputElement;
  isle() { const s = { y: kopya(this.now), op: this.op }, e = this.geri[this.geri.length - 1]; if (e && JSON.stringify(e) === JSON.stringify(s)) return; this.geri.push(s); if (this.geri.length > 40) this.geri.shift(); this.ger.disabled = false; }
  geriAl() { const s = this.geri.pop(); if (!s) return; this.now = s.y; this.op = s.op; this.opE.value = String(s.op); this.yenile(); }
  boyut(k: number) { const o = this.sec; if (!o) return; const v = [...this.oku(o)]; v[2] = o.g ? k : this.ilk(o) * k; this.now[o.k] = v; this.uygula(this.now, this.op); this.sinirla(o); this.cerceve(); }
  /** düğmenin varsayılan çapı */
  ilk(o: Oge) { const s = o.e.style, t = s.getPropertyValue('--b'); s.removeProperty('--b'); const v = parseFloat(getComputedStyle(o.e).getPropertyValue('--b')) || 50; if (t) s.setProperty('--b', t); return v; }
  hazir(m: string) {
    this.isle(); this.now = {}; this.uygula({}, this.op); if (m === 'b') for (const o of this.og) if (!o.g && !/^s\d$/.test(o.k)) { const v = this.oku(o); this.now[o.k] = [v[0], v[1], v[2] * 1.14]; } if (m === 's') { const W = innerWidth; for (const o of this.og) if (!o.g) { const v = this.oku(o), u = this.u(o); this.now[o.k] = [W / u - v[0], v[1], v[2]]; } const j = this.og.find(o => o.k === 'jh')!.e.getBoundingClientRect(); this.now.jh = [(W - j.left - j.right) / W * 100, 0, 1]; this.now.hb = [14, 0, 1]; }
    this.yenile(); if (m === 'b') for (const o of this.og) if (!o.g) this.sinirla(o); this.cerceve();
  }
  yenile() { this.uygula(this.now, this.op); const o = this.sec; this.bas.textContent = o ? o.ad : 'Taşımak için bir düğmeyi parmağınla sürükle'; this.boy.disabled = this.sil.disabled = !o; if (o) this.boy.value = String(o.g ? this.oku(o)[2] : this.oku(o)[2] / this.ilk(o)); this.ger.disabled = !this.geri.length; this.cerceve(); this.kenar(); }
  /** panel seçili öğenin üstünü örtmesin */
  kenar() { const s = this.ku.style, o = this.sec; s.left = s.top = ''; if (!o) return; const r = o.e.getBoundingClientRect(), P = this.ku.getBoundingClientRect(), w = P.width, g = P.height, W = innerWidth, H = innerHeight; let en = 1e9, bx = 0, by = 0; for (const [x, y] of [[P.left + w / 2, P.top + g / 2], [w / 2 + 8, H / 2], [W - w / 2 - 8, H / 2], [W / 2, g / 2 + 8], [W / 2, H - g / 2 - 8], [w / 2 + 8, H - g / 2 - 8], [W - w / 2 - 8, g / 2 + 8]]) { const ox = Math.min(r.right, x + w / 2) - Math.max(r.left, x - w / 2), oy = Math.min(r.bottom, y + g / 2) - Math.max(r.top, y - g / 2), k = ox > 0 && oy > 0 ? ox * oy : 0; if (k < en - 1) { en = k; bx = x; by = y; } } s.left = bx + 'px'; s.top = by + 'px'; }
  /** seçili öğenin çerçevesi */
  cerceve() { for (const o of this.og) o.e.classList.toggle('ysc', o === this.sec); }
  /** ekran dışına taşırma */
  sinirla(o: Oge) { const r = o.e.getBoundingClientRect(), P = 4, dx = r.left < P ? P - r.left : r.right > innerWidth - P ? innerWidth - P - r.right : 0, dy = r.top < P ? P - r.top : r.bottom > innerHeight - P ? innerHeight - P - r.bottom : 0; if (dx || dy) this.tasi(o, this.oku(o), dx, dy); }
  tasi(o: Oge, v0: number[], dx: number, dy: number) { const u = o.g ? 0 : this.u(o); this.now[o.k] = o.g ? [v0[0] + dx / innerWidth * 100, v0[1] + dy / innerHeight * 100, v0[2]] : [v0[0] - dx / u, v0[1] - dy / u, v0[2]]; this.uygula(this.now, this.op); }
  surukle() {
    const K = this.kat; let id = -1, o: Oge | null = null, x0 = 0, y0 = 0, v0: number[] = [], m0 = [0, 0], oyna = false;
    const bul = (x: number, y: number) => { let b: Oge | null = null, bd = 1e9; for (const q of this.og) { const r = q.e.getBoundingClientRect(); if (!r.width || x < r.left - 6 || x > r.right + 6 || y < r.top - 6 || y > r.bottom + 6) continue; const d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2) + (q.g ? 40 : 0); if (d < bd) { bd = d; b = q; } } return b; };
    K.addEventListener('pointerdown', e => { if (id >= 0) return; e.preventDefault(); o = bul(e.clientX, e.clientY); this.sec = o; this.yenile(); if (!o) return; id = e.pointerId; K.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; v0 = [...this.oku(o)]; const r = o.e.getBoundingClientRect(); m0 = [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; oyna = false; this.ui.app.au.play('click', .35); });
    K.addEventListener('pointermove', e => {
      if (e.pointerId !== id || !o) return; let dx = e.clientX - x0, dy = e.clientY - y0; if (!oyna) { if (Math.hypot(dx, dy) < 5) return; oyna = true; this.isle(); this.ku.classList.add('sol'); o.e.classList.add('ysr2'); }
      // komşu düğmelerle hizaya yapış
      let gx = -1, gy = -1; if (!o.g) for (const q of this.og) { if (q === o || q.g) continue; const r = q.e.getBoundingClientRect(); if (!r.width) continue; const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; if (gx < 0 && Math.abs(m0[0] + dx - cx) < 5) { dx = cx - m0[0]; gx = cx; } if (gy < 0 && Math.abs(m0[1] + dy - cy) < 5) { dy = cy - m0[1]; gy = cy; } }
      this.cx.style.cssText = gx < 0 ? '' : `display:block;left:${gx}px`; this.cy.style.cssText = gy < 0 ? '' : `display:block;top:${gy}px`; this.tasi(o, v0, dx, dy); this.sinirla(o);
    });
    const bit = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; this.ku.classList.remove('sol'); this.cx.style.cssText = this.cy.style.cssText = ''; o?.e.classList.remove('ysr2'); if (oyna) this.ui.app.au.play('place', .4); this.yenile(); }; K.addEventListener('pointerup', bit); K.addEventListener('pointercancel', bit);
  }
  kapat(kaydet: boolean) {
    if (!this.acik) return; const a = this.ui.app; this.acik = false; if (kaydet) { const z: Duzen = a.set.dz || (a.set.dz = { op: 1 }); if (Object.keys(this.now).length) z[this.yon] = this.now; else delete z[this.yon]; z.op = this.op; saveSet(a.set); a.note('Düğme yerleşimi kaydedildi', 'good'); } this.sec = null; this.cerceve(); this.kat.remove(); this.ku.remove(); document.body.classList.remove('yerd', 'yerm'); document.body.classList.toggle('touch', a.inp.touch); const uc = this.ui.el.t_uc; uc.hidden = uc.dataset.g === '1'; if (a.mode !== 'oyun') YN.set(false); this.ui.el.sk.forEach((q: any) => { if (q.n.dataset.b) { q.n.innerHTML = ''; delete q.n.dataset.b; } }); this.uygula(); if (a.mode === 'oyun') this.ui.focus(); this.son?.();
  }
}
