import assert from 'node:assert/strict';
import { readGuideCatalog, validateCopy } from '../scripts/guide-catalog.mjs';
import * as registry from '../lib/merge-guide/routes.ts';

const catalog = await readGuideCatalog(registry);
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

console.log(
  'Verified all blog catalogs and rejected invalid keys, placeholders, markup, Unicode and terminology.',
);
