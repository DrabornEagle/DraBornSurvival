import { hash3 } from '../../client/src/core/noise'; const s = (t: number) => t * t * (3 - 2 * t), l = (a: number, b: number, t: number) => a + (b - a) * t;
export const vnoise3 = (x: number, y: number, z: number) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = s(x - a), v = s(y - b), w = s(z - c), h = (i: number, j: number, k: number) => hash3(a + i, b + j, c + k, 77); return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w); };
const zit = (v: number) => Math.max(0, Math.min(.9999, (v - .5) * 1.75 + .5));
/** yontulardaki hücre gürültüsünün yumuşak karşılığı: yama ve yırtık kenarlar kare kare değil, eğri çıkar */
export const vn3 = (x: number, y: number, z: number, s = 0) => zit(vnoise3(x * .42 + s * 7.3, y * .42 + s * 3.1, z * .42 - s * 5.7)), vn2 = (x: number, z: number, s = 0) => zit(vnoise3(x * .55 + s * 7.3, s * 3.1 + .5, z * .55 - s * 5.7));
