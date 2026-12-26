/** Unit converter: each unit knows how to reach its category's base unit and
 * back, so every pair in a category is one round trip rather than a table of
 * pairs. Temperature is affine, which is why it converts with functions. */

export type Unit = {id: string; name: string; toBase: (value: number) => number; fromBase: (value: number) => number};
export type Category = {id: string; name: string; units: Unit[]; defaultFrom: string; defaultTo: string};

const scaled = (id: string, name: string, factor: number): Unit => ({
  id, name,
  toBase: (value) => value * factor,
  fromBase: (value) => value / factor
});

export const CATEGORIES: Category[] = [
  {
    id: 'length', name: 'Length', defaultFrom: 'm', defaultTo: 'ft',
    units: [
      scaled('mm', 'Millimetres', 0.001), scaled('cm', 'Centimetres', 0.01), scaled('m', 'Metres', 1),
      scaled('km', 'Kilometres', 1000), scaled('in', 'Inches', 0.0254), scaled('ft', 'Feet', 0.3048),
      scaled('yd', 'Yards', 0.9144), scaled('mi', 'Miles', 1609.344), scaled('nmi', 'Nautical miles', 1852)
    ]
  },
  {
    id: 'mass', name: 'Weight', defaultFrom: 'kg', defaultTo: 'lb',
    units: [
      scaled('mg', 'Milligrams', 0.000001), scaled('g', 'Grams', 0.001), scaled('kg', 'Kilograms', 1),
      scaled('t', 'Tonnes', 1000), scaled('oz', 'Ounces', 0.028349523125), scaled('lb', 'Pounds', 0.45359237),
      scaled('st', 'Stone', 6.35029318)
    ]
  },
  {
    id: 'temperature', name: 'Temperature', defaultFrom: 'c', defaultTo: 'f',
    units: [
      {id: 'c', name: 'Celsius', toBase: (v) => v, fromBase: (v) => v},
      {id: 'f', name: 'Fahrenheit', toBase: (v) => (v - 32) / 1.8, fromBase: (v) => v * 1.8 + 32},
      {id: 'k', name: 'Kelvin', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15}
    ]
  },
  {
    id: 'volume', name: 'Volume', defaultFrom: 'l', defaultTo: 'ml',
    units: [
      scaled('ml', 'Millilitres', 0.001), scaled('l', 'Litres', 1), scaled('m3', 'Cubic metres', 1000),
      scaled('tsp', 'Teaspoons (US)', 0.00492892159375), scaled('tbsp', 'Tablespoons (US)', 0.01478676478125),
      scaled('cup', 'Cups (US)', 0.2365882365), scaled('floz', 'Fluid ounces (US)', 0.0295735295625),
      scaled('gal', 'Gallons (US)', 3.785411784)
    ]
  },
  {
    id: 'data', name: 'Data', defaultFrom: 'gb', defaultTo: 'mb',
    units: [
      scaled('b', 'Bytes', 1), scaled('kb', 'Kilobytes (1024)', 1024), scaled('mb', 'Megabytes (1024)', 1024 ** 2),
      scaled('gb', 'Gigabytes (1024)', 1024 ** 3), scaled('tb', 'Terabytes (1024)', 1024 ** 4),
      scaled('kbit', 'Kilobits', 125), scaled('mbit', 'Megabits', 125000)
    ]
  },
  {
    id: 'time', name: 'Time', defaultFrom: 'h', defaultTo: 'min',
    units: [
      scaled('ms', 'Milliseconds', 0.001), scaled('s', 'Seconds', 1), scaled('min', 'Minutes', 60),
      scaled('h', 'Hours', 3600), scaled('d', 'Days', 86400), scaled('wk', 'Weeks', 604800),
      scaled('yr', 'Years (365 days)', 31536000)
    ]
  },
  {
    id: 'speed', name: 'Speed', defaultFrom: 'kph', defaultTo: 'mph',
    units: [
      scaled('mps', 'Metres per second', 1), scaled('kph', 'Kilometres per hour', 1 / 3.6),
      scaled('mph', 'Miles per hour', 0.44704), scaled('kn', 'Knots', 0.514444444)
    ]
  }
];

/** Convert between any two units of the same category. */
export function convert(value: number, from: Unit, to: Unit): number {
  if (!Number.isFinite(value)) throw new Error('Enter a number.');
  return to.fromBase(from.toBase(value));
}

/** A typed amount: thousands separators and spaces are allowed, a minus sign is
 * allowed, and anything else is refused rather than silently dropped. */
export function parseAmount(text: string): number {
  const cleaned = text.trim().replace(/[\s,_]/g, '');
  if (!cleaned) throw new Error('Enter a number to convert.');
  if (!/^-?\d*\.?\d+(?:[eE][-+]?\d+)?$/.test(cleaned)) throw new Error('That is not a number.');
  const value = Number(cleaned);
  if (!Number.isFinite(value)) throw new Error('That number is too large.');
  return value;
}

/** A result a person can read: six significant decimals, no trailing zeros, and
 * plain digits for ordinary amounts instead of an exponent. */
export function formatAmount(value: number): string {
  if (!Number.isFinite(value)) return '';
  if (value === 0) return '0';
  const magnitude = Math.abs(value);
  if (magnitude >= 1e15 || magnitude < 1e-9) return value.toExponential(4);
  const rounded = Number(value.toPrecision(10));
  return String(Number(rounded.toFixed(magnitude < 1 ? 10 : 6)));
}
