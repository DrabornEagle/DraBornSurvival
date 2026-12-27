"""Sayfa zemininin dokusu: ejder pulu kabartması. Durağan, döşenen küçük bir resimdir (client/public/img/zemin.webp); çizim yükü yoktur."""
import numpy as np, os
from PIL import Image
P, SAT = 48, 24                      # pul genişliği, satır aralığı
W, H, K = P * 4, SAT * 8, 4          # döşeme ve üst örnekleme
y, x = np.mgrid[0:H * K, 0:W * K].astype(float) / K; r = P * .56; isik = np.zeros_like(x); golge = np.zeros_like(x)
rg = np.random.default_rng(4); ton = rg.uniform(-1, 1, (8, 4))
for s in range(8 + 3, -4, -1):       # alt satırdan üste: her pul bir alttakinin üstüne biner
    cy = s * SAT
    for i in range(-1, 6):
        cx = i * P + (P / 2 if s % 2 else 0); dx, dy = x - cx, y - cy; d = np.hypot(dx, dy * (.92)); ic = d < r
        k = np.clip(d / r, 0, 1); kenar = np.exp(-((k - .93) / .05) ** 2); omurga = np.exp(-(dx / 1.3) ** 2) * (dy > -4) * (k < .8); t = ton[s % 8, i % 4]
        a = np.where(dy > 0, kenar * .95, kenar * .1) + omurga * .3 + np.clip(t, 0, 1) * .22 + .16 * np.clip(dy / r, 0, 1); g = np.clip(-dy / r + .35, 0, 1) * .9 + np.clip(-t, 0, 1) * .25
        isik[ic] = a[ic]; golge[ic] = g[ic]
al = np.clip(isik * .085, 0, 1); ag = np.clip(golge * .26, 0, 1); A = 1 - (1 - al) * (1 - ag); C = np.where(A > 0, al / np.maximum(A, 1e-6), 0)
rgba = np.stack([C * 255, C * 236, C * 205, A * 255], -1); im = Image.fromarray(rgba.astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)
yol = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'public', 'img', 'zemin.webp'); im.save(yol, quality=82, method=6); print(im.size, os.path.getsize(yol))
