// Code 128 per ISO/IEC 15417. The pattern table was transcribed from the published
// table (Wikipedia's Code 128 article, 16 Dec 2026) and every pattern is checked
// against that table's run-length column in checks/verify-code128.mjs.
export const CODE128_PATTERNS: readonly string[] = [
  '11011001100', // 0
  '11001101100', // 1
  '11001100110', // 2
  '10010011000', // 3
  '10010001100', // 4
  '10001001100', // 5
  '10011001000', // 6
  '10011000100', // 7
  '10001100100', // 8
  '11001001000', // 9
  '11001000100', // 10
  '11000100100', // 11
  '10110011100', // 12
  '10011011100', // 13
  '10011001110', // 14
  '10111001100', // 15
  '10011101100', // 16
  '10011100110', // 17
  '11001110010', // 18
  '11001011100', // 19
  '11001001110', // 20
  '11011100100', // 21
  '11001110100', // 22
  '11101101110', // 23
  '11101001100', // 24
  '11100101100', // 25
  '11100100110', // 26
  '11101100100', // 27
  '11100110100', // 28
  '11100110010', // 29
  '11011011000', // 30
  '11011000110', // 31
  '11000110110', // 32
  '10100011000', // 33
  '10001011000', // 34
  '10001000110', // 35
  '10110001000', // 36
  '10001101000', // 37
  '10001100010', // 38
  '11010001000', // 39
  '11000101000', // 40
  '11000100010', // 41
  '10110111000', // 42
  '10110001110', // 43
  '10001101110', // 44
  '10111011000', // 45
  '10111000110', // 46
  '10001110110', // 47
  '11101110110', // 48
  '11010001110', // 49
  '11000101110', // 50
  '11011101000', // 51
  '11011100010', // 52
  '11011101110', // 53
  '11101011000', // 54
  '11101000110', // 55
  '11100010110', // 56
  '11101101000', // 57
  '11101100010', // 58
  '11100011010', // 59
  '11101111010', // 60
  '11001000010', // 61
  '11110001010', // 62
  '10100110000', // 63
  '10100001100', // 64
  '10010110000', // 65
  '10010000110', // 66
  '10000101100', // 67
  '10000100110', // 68
  '10110010000', // 69
  '10110000100', // 70
  '10011010000', // 71
  '10011000010', // 72
  '10000110100', // 73
  '10000110010', // 74
  '11000010010', // 75
  '11001010000', // 76
  '11110111010', // 77
  '11000010100', // 78
  '10001111010', // 79
  '10100111100', // 80
  '10010111100', // 81
  '10010011110', // 82
  '10111100100', // 83
  '10011110100', // 84
  '10011110010', // 85
  '11110100100', // 86
  '11110010100', // 87
  '11110010010', // 88
  '11011011110', // 89
  '11011110110', // 90
  '11110110110', // 91
  '10101111000', // 92
  '10100011110', // 93
  '10001011110', // 94
  '10111101000', // 95
  '10111100010', // 96
  '11110101000', // 97
  '11110100010', // 98
  '10111011110', // 99
  '10111101110', // 100
  '11101011110', // 101
  '11110101110', // 102
  '11010000100', // 103
  '11010010000', // 104
  '11010011100', // 105
  '11000111010', // 106
];

const START_B = 104, START_C = 105, STOP = 106;
const QUIET = 10;
export type Code128Mode = 'B' | 'C';
export type Code128Code = {modules: string; values: number[]; text: string; mode: Code128Mode; check: number};

/** Code set C carries two digits per symbol; it is worth it for four or more. */
export function code128Mode(text: string): Code128Mode {
  return /^\d{4,}$/.test(text) && text.length % 2 === 0 ? 'C' : 'B';
}

export function code128Encode(text: string): Code128Code {
  if (!text) throw new Error('Enter the text to encode.');
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 32 || code > 126) throw new Error('Code 128 here covers printable ASCII only: no accents, emoji or line breaks.');
  }
  const mode = code128Mode(text);
  const values: number[] = [mode === 'C' ? START_C : START_B];
  if (mode === 'C') for (let i = 0; i < text.length; i += 2) values.push(Number(text.slice(i, i + 2)));
  else for (const character of text) values.push((character.codePointAt(0) ?? 0) - 32);
  let sum = values[0];
  for (let i = 1; i < values.length; i++) sum += values[i] * i;
  const check = sum % 103;
  values.push(check, STOP);
  const modules = values.map(value => CODE128_PATTERNS[value]).join('') + '11';
  return {modules, values, text, mode, check};
}

/** Reads the bars back to the text. Deliberately separate from the encoder above. */
export function code128Decode(modules: string) {
  if (!/^[01]+$/.test(modules)) return {ok: false as const, reason: 'The pattern is not made of bars and spaces.'};
  const runs: number[] = [];
  let current = modules[0], length = 0;
  for (const bit of modules) {
    if (bit === current) length++;
    else { runs.push(length); current = bit; length = 1; }
  }
  runs.push(length);
  if (runs.length < 13 || (runs.length - 7) % 6 !== 0) return {ok: false as const, reason: 'Unexpected number of runs (' + runs.length + ').'};
  const widths = new Map<string, number>();
  CODE128_PATTERNS.forEach((pattern, value) => {
    const key: number[] = [];
    let previous = pattern[0], count = 0;
    for (const bit of pattern) {
      if (bit === previous) count++;
      else { key.push(count); previous = bit; count = 1; }
    }
    key.push(count);
    widths.set(key.join(''), value);
  });
  if (runs.slice(-7).join('') !== '2331112') return {ok: false as const, reason: 'The stop pattern is missing or damaged.'};
  const values: number[] = [];
  const symbols = (runs.length - 7) / 6;
  for (let i = 0; i < symbols; i++) {
    const key = runs.slice(i * 6, i * 6 + 6).join('');
    const value = widths.get(key);
    if (value === undefined) return {ok: false as const, reason: 'Unknown symbol at position ' + i + '.'};
    values.push(value);
  }
  if (values[0] !== START_B && values[0] !== START_C) return {ok: false as const, reason: 'The barcode does not start with a Code 128 start symbol.'};
  const check = values[values.length - 1];
  let sum = values[0];
  for (let i = 1; i < values.length - 1; i++) sum += values[i] * i;
  if (sum % 103 !== check) return {ok: false as const, reason: 'The checksum does not match, so the bars have been altered.'};
  const mode: Code128Mode = values[0] === START_C ? 'C' : 'B';
  const body = values.slice(1, -1);
  const text = mode === 'C' ? body.map(value => String(value).padStart(2, '0')).join('') : body.map(value => String.fromCharCode(value + 32)).join('');
  return {ok: true as const, text, mode, check};
}

export function code128Modules(text: string) {
  return '0'.repeat(QUIET) + code128Encode(text).modules + '0'.repeat(QUIET);
}
