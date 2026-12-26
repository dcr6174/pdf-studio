/** Text case: the same words, written the way the job needs them. Splitting is
 * kept here so every case agrees on where a word begins and ends. */

export type CaseName = 'sentence' | 'lower' | 'upper' | 'title' | 'camel' | 'pascal' | 'snake' | 'kebab';

/** Words in order, with the punctuation that separated them removed. Letters and
 * digits stay, including non-Latin scripts; an apostrophe stays inside a word. */
export function words(text: string): string[] {
  const found: string[] = [];
  let current = '';
  for (const character of text) {
    if (/[\p{L}\p{N}]/u.test(character)) current += character;
    else if (character === "'" && current) current += character;
    else if (current) {
      found.push(current);
      current = '';
    }
  }
  if (current) found.push(current);
  return found;
}

const lower = (word: string) => word.toLocaleLowerCase();
const upperFirst = (word: string) => (word ? word[0].toLocaleUpperCase() + word.slice(1).toLocaleLowerCase() : word);

export function convert(text: string, mode: CaseName): string {
  if (!text.trim()) return '';
  if (mode === 'lower') return text.toLocaleLowerCase();
  if (mode === 'upper') return text.toLocaleUpperCase();
  const list = words(text);
  if (!list.length) return '';
  switch (mode) {
    case 'sentence': {
      const body = list.map(lower).join(' ');
      return upperFirst(body);
    }
    case 'title':
      return list.map(upperFirst).join(' ');
    case 'camel':
      return list.map((word, index) => (index === 0 ? lower(word) : upperFirst(word))).join('');
    case 'pascal':
      return list.map(upperFirst).join('');
    case 'snake':
      return list.map(lower).join('_');
    case 'kebab':
      return list.map(lower).join('-');
    default:
      return text;
  }
}

export type Counts = {words: number; characters: number; charactersNoSpaces: number; lines: number};

export function count(text: string): Counts {
  const list = text.split(/\s+/).filter(Boolean);
  return {
    words: list.length,
    characters: text.length,
    charactersNoSpaces: text.replace(/\s/g, '').length,
    lines: text ? text.split('\n').length : 0
  };
}
