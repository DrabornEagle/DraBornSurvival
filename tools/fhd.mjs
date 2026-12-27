// Full HD katmanı: client/src/X istendiğinde client/fhd/X varsa onu verir. HD ve Full HD aynı oyun kodunu paylaşır, yalnızca çizim dosyaları değişir.
import fs from 'fs'; import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), S = path.join(root, 'client/src'), F = path.join(root, 'client/fhd');
export const fhd = { name: 'fhd', setup(b) {
  b.onResolve({ filter: /^\.\.?\// }, a => { const p = path.resolve(a.resolveDir, a.path); if (!p.startsWith(S + path.sep)) return; const r = path.relative(S, p); for (const u of ['', '.ts']) if (fs.existsSync(path.join(F, r + u)) && fs.statSync(path.join(F, r + u)).isFile()) return { path: path.join(S, r + u) }; });
  b.onLoad({ filter: /client[\\/]src[\\/]/ }, a => { const f = path.join(F, path.relative(S, a.path)); if (fs.existsSync(f)) return { contents: fs.readFileSync(f, 'utf8'), loader: f.endsWith('.json') ? 'json' : 'ts', resolveDir: path.dirname(a.path) }; });
} };
/** derleme seçenekleri: v = 'fhd' ya da '' */
export const surum = v => ({ define: { FHD: v === 'fhd' ? 'true' : 'false' }, plugins: v === 'fhd' ? [fhd] : [] });
