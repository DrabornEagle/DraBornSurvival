// Google Play kanalı: içerik başlatıcıdan yenilenir (izin sorulmadan), uygulamanın kendisi için yalnız Google Play'e yönlendirir
import fs from 'node:fs'; import { sh, sl, P, cek, ev, bekle, kopar, HAZIR } from './android-ortak.mjs'; const V = 'deneme-apk/HEAD/dist/version.json', S = JSON.parse(fs.readFileSync('surum.json', 'utf8'));
try {
  const izin = sh(`adb shell dumpsys package ${P}`); if (/REQUEST_INSTALL_PACKAGES/.test(izin)) throw new Error('Play derlemesinde APK kurma izni var'); console.log('✓ APK kurma izni yok, kod', (/versionCode=(\d+)/.exec(izin) || [])[1]);
  await bekle(`/yapı karisiksurum/.test(document.body.innerText)`, 120, 'içerik başlatıcıdan güncellendi'); await bekle(HAZIR, 60, 'başlatıcı hazır'); console.log('kanal:', await ev('Yerel.kanal()'), await ev('Yerel.surum()')); if (await ev(`/Yeni uygulama sürümü/.test(document.body.innerText)`)) throw new Error('gereksiz uygulama güncellemesi istendi'); cek('7-play');
  const v = JSON.parse(fs.readFileSync(V, 'utf8')); v.build = 'playkabuk'; v.kabuk.play = { kod: S.play + 1, surum: v.version }; fs.writeFileSync(V, JSON.stringify(v)); sh(`adb shell am force-stop ${P}`); sh(`adb shell am start -W -n ${P}/.Oyun`); kopar();
  await bekle(`/Google Play.den gelir/.test(document.body.innerText)`, 120, 'zorunlu güncelleme Google Play\'e yönlendirir'); await sl(500); cek('8-play-zorunlu'); process.exit(0);
} catch (e) { cek('kaldi'); console.log('HATA', e.message); process.exit(1); }
