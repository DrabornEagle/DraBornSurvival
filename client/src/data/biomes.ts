export interface Biome { id: number; key: string; name: string; grass: number[]; map: number[]; weather: string; amp: number; music: string; desc: string }
/** Full HD: çiğ yeşili yumuşatır; parlaklığını koruyup doygunluğunu azaltır */
const dogal = (c: number[]) => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11, k = c[1] > c[0] && c[1] > c[2] ? .2 : .08; return c.map((v, i) => Math.round((v + (l - v) * k) * [1.03, .95, .96][i])); };
const b = (id: number, key: string, name: string, grass: number[], map: number[], weather: string, amp: number, music = 'day', desc = ''): Biome => ({ id, key, name, grass: FHD ? dogal(grass) : grass, map, weather, amp, music, desc });
export const BIOMES: Biome[] = [
  b(0, 'meadow', 'Ejder Ovası', [122, 166, 80], [122, 186, 68], 'rain', 0, 'day', 'Ocağın yurdu, yumuşak tepeler'),
  b(1, 'forest', 'Kadim Orman', [82, 134, 70], [52, 124, 56], 'rain', 3, 'day', 'Dev ağaçlar ve sisli açıklıklar'),
  b(2, 'autumn', 'Kehribar Korusu', [196, 154, 70], [214, 132, 48], 'rain', 0, 'day', 'Hiç bitmeyen sonbahar'),
  b(3, 'snow', 'Donuk Taç', [190, 222, 214], [232, 242, 252], 'snow', 9, 'night', 'Göğe değen buz zirveleri'),
  b(4, 'taiga', 'Ayaz Çamlığı', [116, 168, 132], [150, 186, 170], 'snow', 3, 'night', 'Karla örtülü çam denizi'),
  b(5, 'desert', 'Altın Kum Denizi', [214, 190, 92], [240, 204, 128], 'sand', 0, 'desert', 'Kum fırtınalarının ülkesi'),
  b(6, 'redlands', 'Kızıl Kanyon', [206, 150, 74], [208, 104, 62], 'dust', 6, 'desert', 'Masa dağları ve kemerler'),
  b(7, 'jungle', 'Yağmur Ormanı', [58, 140, 80], [30, 140, 72], 'storm', 7, 'day', 'Her öğleden sonra yağmur'),
  b(8, 'shroom', 'Mor Fısıltı Vadisi', [146, 104, 214], [150, 92, 206], 'spore', 2, 'cave', 'Geceleri ışıldayan mantarlar'),
  b(9, 'ash', 'Kül Diyarı', [118, 96, 92], [84, 72, 82], 'ash', 3, 'cave', 'Uyuyan yanardağ ve ejder kemikleri'),
  b(10, 'isles', 'Gökadalar', [108, 184, 140], [112, 204, 160], 'clear', 0, 'day', 'Bulutların üstünde asılı topraklar'),
  b(11, 'ocean', 'Sonsuz Deniz', [116, 164, 88], [42, 118, 176], 'rain', 0, 'day', ''),
];
