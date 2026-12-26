// Yalnız denemede: dist/app.js içindeki yapı numarasını eskitir. Uygulama açılınca GitHub'daki güncel
// sürümü bulup yalnız değişen dosyayı indirmeli ve kendini yeniden açmalı.
import fs from 'node:fs'; import { createHash } from 'node:crypto';
const v = JSON.parse(fs.readFileSync('dist/version.json', 'utf8')); const a = fs.readFileSync('dist/app.js', 'utf8'), b = a.replaceAll(v.build, 'eskisurum'); if (a === b) throw new Error('yapı numarası app.js içinde yok');
fs.writeFileSync('dist/app.js', b); v.files['app.js'] = { h: createHash('sha256').update(b).digest('hex'), s: Buffer.byteLength(b) }; v.build = 'eskisurum'; fs.writeFileSync('dist/version.json', JSON.stringify(v, null, 1)); console.log('eskitildi');
