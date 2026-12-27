"""Sayfa zemini: kesintisiz döşenen üç katman. zemin: yontulmuş obsidyen, kor: çatlaklardan sızan ışık (saydam), kivilcim: yükselen kıvılcımlar (saydam).
Kullanım: python3 tools/zemin.py"""
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates
from scipy.spatial import cKDTree
N = 640; KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client/public/img'); r = np.random.default_rng(11)
def gur(f, ok, s=0):
    """kesintisiz değer gürültüsü"""
    y, x = np.mgrid[0:N, 0:N] / N; t = 0; a = 1; w = 0; q = np.random.default_rng(100 + s)
    for _ in range(ok): m = q.random((f, f)); m = np.pad(m, 2, mode='wrap'); t = t + a * map_coordinates(m, [y * f + 2, x * f + 2], order=3); w += a; a *= .5; f *= 2
    return t / w
def yaz(d, ad, q): Image.fromarray(np.clip(d, 0, 255).astype(np.uint8), 'RGBA' if d.shape[2] == 4 else 'RGB').save(f'{KOK}/{ad}.webp', quality=q, method=6); print(ad, os.path.getsize(f'{KOK}/{ad}.webp') // 1024, 'KB')
# yontma yüzler: bükülmüş Voronoi hücreleri
y, x = np.mgrid[0:N, 0:N].astype(float); wx, wy = (gur(4, 4, 1) - .5) * 120, (gur(4, 4, 2) - .5) * 120; n = 46; P = r.random((n, 2)) * N; T = np.concatenate([P + [a, b] for a in (-N, 0, N) for b in (-N, 0, N)]); ix = np.tile(np.arange(n), 9)
d, k = cKDTree(T).query(np.stack([(x + wx).ravel(), (y + wy).ravel()], 1), k=3); kn = (d[:, 1] - d[:, 0]).reshape(N, N); h = ix[k[:, 0]].reshape(N, N); eg = r.random((n, 2)) - .5; ton = r.random(n)
rel = np.stack([x + wx, y + wy], -1) - T[k[:, 0]].reshape(N, N, 2); yuz = (rel * eg[h]).sum(-1) / 60; pur = gur(16, 5, 3); ince = gur(60, 3, 4)
isik = .52 + .34 * np.clip(yuz, -1, 1) + (ton[h] - .5) * .3 + (pur - .5) * .7 + (ince - .5) * .35; kenar = np.exp(-((kn - 5) / 3.2) ** 2) * .5; oyuk = 1 - np.exp(-(kn / 5) ** 2) * .85
L = np.clip(isik + kenar * (yuz > -.1), .05, 1.6) * oyuk; tas = np.array([25, 34, 43.]) * L[..., None] + np.array([13, 7, 3.]) * (gur(3, 3, 5) ** 2)[..., None] * 2; yaz(tas + 3, 'zemin', 82)
# kor damarları: çatlakların yalnız bir bölümü yanar
g = np.clip((gur(3, 3, 6) - .47) * 5, 0, 1) * (.35 + .9 * gur(12, 3, 7)); c = np.exp(-(kn / 2.1) ** 2); hal = G(c * g, 9, mode='wrap') * 1.9 + G(c * g, 26, mode='wrap') * 2.6; I = np.clip(c * g * 1.5 + hal, 0, 1.4)
ren = np.stack([255 * np.ones_like(I), 70 + 175 * np.clip(I * 1.05 - .15, 0, 1) ** 1.2, 16 + 150 * np.clip(I - .72, 0, 1)], -1); yaz(np.concatenate([ren, (np.clip(I, 0, 1) ** .9 * 255)[..., None]], -1), 'kor', 74)
# kıvılcımlar
M = 512; y, x = np.mgrid[0:M, 0:M]; A = np.zeros((M, M)); B = np.zeros((M, M))
for i in range(46): cx, cy, s, a = r.random() * M, r.random() * M, .8 + r.random() ** 4 * 3.4, .35 + r.random() * .65; dx = (x - cx + M / 2) % M - M / 2; dy = (y - cy + M / 2) % M - M / 2; q = dx ** 2 + (dy / (1.2 + r.random())) ** 2; A += a * np.exp(-q / (2 * s * s)); B += a * .3 * np.exp(-q / (2 * (s * 5) ** 2))
I = np.clip(A + B, 0, 1); ren = np.stack([255 * np.ones_like(I), 96 + 150 * np.clip(A, 0, 1), 26 + 150 * np.clip(A - .35, 0, 1)], -1); yaz(np.concatenate([ren, (I * 255)[..., None]], -1), 'kivilcim', 78)
