import assert from 'node:assert/strict';
import { readGuideCatalog, readToolCatalog, validateCopy } from '../scripts/guide-catalog.mjs';
import * as registry from '../lib/merge-guide/routes.ts';

const catalog = await readGuideCatalog(registry);
for (const lang of registry.toolLocales) await readToolCatalog(lang, registry);
assert.equal(Object.keys(catalog).length, registry.locales.length);

const english = { button: 'Download {name} ({count})', steps: ['Open', 'Save'] };
const translated = { button: '{count} ఫైళ్లను డౌన్‌లోడ్‌ చేయండి {name}', steps: ['తెరవండి', 'సేవ్‌ చేయండి'] };
const check = (value) => validateCopy(value, english, english, 'te.test');
check(translated);
for (const [mutation, reason] of [
  [{ button: '{name} {count}' }, /Missing or unexpected keys/],
  [{ ...translated, extra: 'extra' }, /Missing or unexpected keys/],
  [{ ...translated, steps: ['ఒకటి'] }, /Missing or unexpected keys/],
  [{ ...translated, steps: ['', 'రెండు'] }, /Empty or padded/],
  [{ ...translated, button: '{name} {name}' }, /Unmatched placeholders/],
  [{ ...translated, button: '{name} {count}<br>' }, /Unexpected markup/],
  [{ ...translated, steps: ['\uFFFD', 'రెండు'] }, /Unicode control/],
  [{ ...translated, steps: ['క్్', 'రెండు'] }, /virama sequence/],
  [{ ...translated, steps: ['క్రమం', 'రెండు'] }, /word list/],
])
  assert.throws(() => check(mutation), reason);

for (const [tag, good, bad] of [
  [
    'te',
    'ఫైల్‌లో ఫైల్‌ను PDFను PDF Aను JPGను పేజీని కాపీని డాక్యుమెంట్‌ను ఫారమ్‌ల ఫీల్డ్‌లు',
    [
      'చెరో పేజీ',
      'ఫైల్లో',
      'ఫైలలో',
      'ఫైల్\u200cని',
      'ఫోన్\u200c\u200cలో',
      'పేజీను',
      'కాపీను',
      'PDFని',
      'JPGని',
      'PDF Aని',
      'వెబ్సైట్‌లో',
      'బ్రౌజర్లో',
      'ఫారమ్ల',
      'డౌన్లోడ్',
      'పే\u200cజీ',
    ],
  ],
  [
    'hi',
    'असली कॉपी चुनें। कागज़ का आकार जाँचें। हर पेज का नंबर देखें।',
    ['फ़ाइल का आकार', 'प्रतियाँ', 'असली प्रति।', 'पन्ने', 'सैंपल दस्तावेज़', 'नमूना', 'सत्यापित करें', 'ज़ाँचें'],
  ],
  ['zh-CN', '保存原文件', ['儲存檔案', '解析度']],
  ['zh-TW', '儲存檔案', ['点击下载', '分辨率']],
  ['en', 'Before you download', ['Prior to download', 'in order to']],
]) {
  const lint = (text) => validateCopy(text, 'text', 'text', tag + '.test');
  lint(good);
  for (const text of bad) assert.throws(() => lint(text), /word list|join control|ZWNJ|object suffix/);
}

for (const tag of ['zh-CN', 'zh-TW']) {
  const locale = tag.toLowerCase();
  assert.equal(registry.languages[locale].tag, tag);
  for (const id of registry.guideIds.filter((key) => registry.guideLocales(key).includes(locale))) {
    assert.equal(registry.pathFor(locale, id), '/' + locale + '/blog/' + registry.guides[id].slug);
    assert(catalog[locale].blogs[id].headline);
  }
}

console.log(
  'Verified all blog catalogs and rejected invalid keys, placeholders, markup, Unicode and terminology.',
);
