import test from 'node:test'; import assert from 'node:assert/strict'; import { siradaki } from './onay.mjs';
const d = (t, b, x = '') => `<node index="0" text="${t}" resource-id="" class="android.widget.TextView" package="p" content-desc="" checkable="${x ? 'true' : 'false'}" checked="${x === 'a' ? 'true' : 'false'}" clickable="true" bounds="${b}" />`;
test('kurulum onayı: uyarı → ayar anahtarı → geri → kur', () => {
  const u = d('For your security, your phone currently isn’t allowed to install unknown apps from this source. You can change this in Settings.', '[260,240][940,300]');
  assert.deepEqual(siradaki(u + d('Cancel', '[780,310][850,360]') + d('Settings', '[860,310][950,360]')).yer, [905, 335]);
  const a = d('Install unknown apps', '[0,0][540,80]') + d('Allow from this source', '[20,300][400,360]');
  assert.deepEqual(siradaki(a + d('', '[440,300][520,360]', 'k')).yer, [480, 330]); assert.equal(siradaki(a + d('', '[440,300][520,360]', 'a')).tus, 4);
  assert.equal(siradaki(d('Install unknown apps', '[0,0][540,80]')).kay, 1);
  assert.deepEqual(siradaki(d('Do you want to update this app?', '[0,0][9,9]') + d('Cancel', '[1,1][3,3]') + d('Update', '[10,20][30,40]')).yer, [20, 30]); assert.equal(siradaki(d('Oyna', '[0,0][9,9]')), null);
});
