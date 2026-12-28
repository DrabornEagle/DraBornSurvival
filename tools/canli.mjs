// yayındaki sürümü denetler: web ve GitHub dosyalarının özetleri, yasal sayfalar, sunucu, sonra sitede dünyaya kadar giriş
// node tools/canli.mjs [--oyunsuz]   ekran görüntüsü: /tmp/dbs/canli.png
import crypto from 'crypto'; import fs from 'fs'; import { execFile } from 'child_process'; import { createRequire } from 'module';
const WEB = 'https://www.draborneagle.com/DraBornSurvival/', HAM = 'https://raw.githubusercontent.com/DrabornEagle/DraBornSurvival/HEAD/dist/', API = 'https://drabornsurvival.draborneagle.workers.dev/';
const al = u => new Promise(ok => execFile('curl', ['-sfL', '--retry', '2', '-m', '60', u], { encoding: 'buffer', maxBuffer: 1 << 27 }, (e, o) => ok(e ? null : o)));
let kaldi = 0; const yaz = (iyi, s) => { if (!iyi) kaldi++; console.log((iyi ? '✓ ' : '✗ ') + s); };
const yapi = await Promise.all([WEB, HAM].map(async K => {
  const v = JSON.parse(await al(K + 'version.json') || '{}'), f = Object.entries({ ...v.files, ...v.paketler?.fhd?.files }), kotu = []; let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < f.length) { const [y, d] = f[i++], b = await al(K + y); if (!b || crypto.createHash('sha256').update(b).digest('hex') !== d.h) kotu.push(y); } }));
  yaz(f.length && !kotu.length, `${K === WEB ? 'web' : 'GitHub'} ${v.version} ${v.build}: ${f.length - kotu.length}/${f.length} dosya doğru ${kotu.slice(0, 5)}`); return v.build;
}));
yaz(yapi[0] && yapi[0] === yapi[1], 'web ve GitHub aynı yapıda');
for (const u of [WEB + 'gizlilik.html', WEB + 'hesap-silme.html', WEB + 'kosullar.html', API + 'api/ping', API + 'yonetim']) yaz(await al(u), u);
if (!process.argv.includes('--oyunsuz')) {
  const { chromium } = createRequire('/')('playwright'), b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 873, height: 393 }, hasTouch: true, isMobile: true }), hata = []; p.on('pageerror', e => hata.push(e.message)); fs.mkdirSync('/tmp/dbs', { recursive: true });
  try {
    await p.goto(WEB, { waitUntil: 'domcontentloaded' });
    for (const t of ['Oyna', 'Misafir', 'Yeni eğlence', 'Dünyayı kur', 'Yarat ve başla']) await (await p.waitForFunction(t => [...document.querySelectorAll('button')].find(x => x.offsetParent && !x.disabled && x.innerText.toLocaleLowerCase('tr').includes(t)), t.toLocaleLowerCase('tr'), { timeout: 60000 })).evaluate(x => x.click());
    await p.waitForFunction(() => document.querySelector('#hb')?.getBoundingClientRect().width > 0, null, { timeout: 60000 }); await p.waitForTimeout(8000); yaz(!hata.length, 'sitede dünyaya girildi ' + hata.slice(0, 3));
  } catch (e) { yaz(false, 'sitede oyun açılmadı: ' + e.message.slice(0, 160)); }
  await p.screenshot({ path: '/tmp/dbs/canli.png' }).catch(() => {}); await b.close();
}
process.exit(kaldi ? 1 : 0);
