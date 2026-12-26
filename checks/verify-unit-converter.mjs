import assert from 'node:assert/strict';
import {build} from 'vite';
await build({configFile:false,logLevel:'error',build:{ssr:'lib/unit-converter.ts',outDir:'.unit-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'u.mjs'}}}});
const {CATEGORIES, convert, parseAmount, formatAmount} = await import('../.unit-check/u.mjs');

const unit = (cat, id) => CATEGORIES.find(c => c.id === cat).units.find(u => u.id === id);
const near = (actual, expected, tolerance, message) => assert.ok(Math.abs(actual - expected) <= tolerance, message + ' (got ' + actual + ', expected ' + expected + ')');

// Length: the definitions are exact, so these are exact.
near(convert(1, unit('length','km'), unit('length','m')), 1000, 1e-9, 'a kilometre is a thousand metres');
near(convert(1, unit('length','mi'), unit('length','m')), 1609.344, 1e-9, 'a mile is 1609.344 metres');
near(convert(1, unit('length','in'), unit('length','cm')), 2.54, 1e-9, 'an inch is 2.54 centimetres');
near(convert(1, unit('length','nmi'), unit('length','m')), 1852, 1e-9, 'a nautical mile is 1852 metres');
// Weight.
near(convert(1, unit('mass','kg'), unit('mass','lb')), 2.2046226218, 1e-9, 'a kilogram is 2.2046 pounds');
near(convert(1, unit('mass','st'), unit('mass','lb')), 14, 1e-9, 'a stone is fourteen pounds');
// Temperature is affine, which is where a factor-only converter goes wrong.
near(convert(0, unit('temperature','c'), unit('temperature','f')), 32, 1e-9, 'zero Celsius is 32 Fahrenheit');
near(convert(100, unit('temperature','c'), unit('temperature','f')), 212, 1e-9, 'a hundred Celsius is 212 Fahrenheit');
near(convert(0, unit('temperature','c'), unit('temperature','k')), 273.15, 1e-9, 'zero Celsius is 273.15 Kelvin');
near(convert(-40, unit('temperature','f'), unit('temperature','c')), -40, 1e-9, 'minus forty is the same in both');
// Volume and data.
near(convert(1, unit('volume','gal'), unit('volume','l')), 3.785411784, 1e-9, 'a US gallon is 3.7854 litres');
near(convert(1, unit('data','gb'), unit('data','mb')), 1024, 1e-9, 'a gigabyte is 1024 megabytes');
near(convert(1, unit('data','mb'), unit('data','b')), 1048576, 1e-9, 'a megabyte is 1048576 bytes');
// Speed and time.
near(convert(100, unit('speed','kph'), unit('speed','mph')), 62.1371192237, 1e-6, 'a hundred kph is 62.14 mph');
near(convert(1, unit('time','d'), unit('time','h')), 24, 1e-9, 'a day is twenty four hours');
// Round trip: every unit returns to where it started.
for (const category of CATEGORIES) {
  const [first, second] = category.units;
  near(convert(convert(7.5, first, second), second, first), 7.5, 1e-9, category.name + ' round trips');
}
// Typed amounts: separators are fine, junk is refused.
assert.equal(parseAmount('1,234.5'), 1234.5, 'a thousands separator is accepted');
assert.equal(parseAmount(' 12 '), 12, 'spaces are ignored');
assert.equal(parseAmount('-3.25'), -3.25, 'a negative amount is accepted');
assert.throws(() => parseAmount(''), /Enter a number/, 'an empty box is refused');
assert.throws(() => parseAmount('12 kg'), /not a number/, 'a unit typed into the box is refused');
assert.throws(() => parseAmount('1.2.3'), /not a number/, 'a broken number is refused');
// Formatting: readable, no trailing zeros, no exponent for ordinary amounts.
assert.equal(formatAmount(1000), '1000', 'a whole number keeps its digits');
assert.equal(formatAmount(2.5), '2.5', 'a fraction stays a fraction');
assert.equal(formatAmount(0), '0', 'zero is a single digit');
assert.equal(formatAmount(1 / 3), '0.3333333333', 'a third is shown to ten digits');
assert.equal(formatAmount(1234.5678901), '1234.56789', 'six decimals after the point for large amounts');
assert.equal(formatAmount(1e-12), '1.0000e-12', 'an amount too small to read in digits uses an exponent');
// Every category opens on a pair it actually has, and the pair converts.
for (const category of CATEGORIES) {
  const from = category.units.find(u => u.id === category.defaultFrom);
  const to = category.units.find(u => u.id === category.defaultTo);
  assert.ok(from, category.name + ' opens on a unit it has');
  assert.ok(to, category.name + ' opens on a target it has');
  assert.ok(Number.isFinite(convert(1, from, to)), category.name + ' converts its opening pair');
}
assert.deepEqual([CATEGORIES.find(c=>c.id==='temperature').defaultFrom, CATEGORIES.find(c=>c.id==='temperature').defaultTo], ['c','f'], 'temperature opens on Celsius to Fahrenheit');
console.log('PASS: exact definitions, affine temperature, a round trip through every unit, separators accepted, junk refused, and readable formatting.');
