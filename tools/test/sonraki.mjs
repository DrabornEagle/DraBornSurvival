// Yalnız denemede: surum.json'daki sürümün bir sonrası (kod + 1, son hane + 1); yükseltme denemesi bunu "yeni sürüm" sayar
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const s = JSON.parse(fs.readFileSync('surum.json', 'utf8')), p = s.version.split('.').map(Number);
export const kod = s.code + 1, surum = [p[0], p[1], p[2] + 1].join('.');
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(process.argv[2] === 'kod' ? kod : surum);
