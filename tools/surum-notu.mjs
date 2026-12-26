// GitHub Releases sayfasındaki sürüm açıklamasını surum.json'dan üretir
import fs from 'node:fs'; const v = JSON.parse(fs.readFileSync(new URL('../surum.json', import.meta.url), 'utf8'));
console.log(`![DraBornSurvival](https://raw.githubusercontent.com/DrabornEagle/DraBornSurvival/HEAD/docs/afis.webp)

## Sürüm ${v.version}

${v.notes.map(n => '- ' + n).join('\n')}

## Kurulum

1. Aşağıdaki \`DraBornSurvival-v${v.version}.apk\` dosyasını telefonuna indir ve aç.
2. Android sorarsa tarayıcına "bilinmeyen uygulama yükleme" izni ver.

Android 8.0 ve üstü gerekir. Oyun açılışta güncellemeleri kendisi indirir. Kurmadan oynamak için: https://www.draborneagle.com/DraBornSurvival/`);
