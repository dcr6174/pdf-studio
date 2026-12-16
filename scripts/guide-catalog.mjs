import { checkGuideText } from './guide-editorial.mjs';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import ts from 'typescript';

const root = new URL('../locales/', import.meta.url);
async function json(path) {
  const text = await readFile(new URL(path, root), 'utf8');
  const value = JSON.parse(text);
  // JSON.parse silently discards duplicate properties. Catch them before publication.
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const keys = node.properties.map((p) => p.name.text);
      assert.equal(new Set(keys).size, keys.length, 'Duplicate key in ' + path);
    }
    ts.forEachChild(node, visit);
  }
  visit(ts.parseJsonText(path, text));
  return value;
}

// A shape also checks English, so removing the same field in every language fails.
const string = 'text';
const pair = [string, string],
  triple = [...pair, string];
const fields = (names) => Object.fromEntries(names.split(' ').map((key) => [key, string]));
const common = {
  ...fields(
    'by updated toolLanguage otherLanguage limits tipsTitle faqTitle privacy keep top checkTitle more correct retry sample result',
  ),
  header: { ...fields('saved contents'), outline: triple },
  player: fields('play pause replay'),
};
const base = {
  ...fields('topic headline summary action example explanation check limit'),
  steps: [pair, pair, pair],
};
const lesson = {
  ...base,
  ...fields('question reason'),
  tags: pair,
  story: pair,
  choices: triple,
  tips: triple,
  faq: [pair, pair],
};
const merge = {
  ...base,
  ...fields('title instructions engine samples outputLink trySample story storyBody'),
  tags: triple,
  diagram: fields('inputA inputB output description caption'),
  details: [triple, triple, triple],
  practice: fields('title body up down verify correct retry order'),
  tips: [...triple, string],
  faq: [pair, pair, pair],
  related: pair,
};

const tokens = (text) => (text.match(/\{[\w.-]+\}|%\d*\$?[ds]/g) ?? []).sort();
export function validateCopy(value, shape, english, path) {
  if (typeof shape === 'string') {
    assert.equal(typeof value, 'string', path);
    assert(
      value.trim() === value && (value || /^en\.common\.(?:toolLanguage|otherLanguage)$/.test(path)),
      'Empty or padded text ' + path,
    );
    assert(
      !/[\uFFFD\u200B\u202A-\u202E\u2066-\u2069\uFEFF\p{Cs}]|<\/?[a-z][^>]*>/iu.test(value),
      'Unexpected markup or Unicode control ' + path,
    );
    assert(
      !/\u0c4d[\u200c\u200d]?\u0c4d|[\u0c3e-\u0c4c]\u0c4d|\u0c4d[\u0c3e-\u0c4c]/u.test(value),
      'Unexpected Telugu vowel or virama sequence ' + path,
    );
    checkGuideText(value, path);
    assert.deepEqual(tokens(value), tokens(english), 'Unmatched placeholders ' + path);
    return;
  }
  assert(
    value && typeof value === 'object' && Array.isArray(value) === Array.isArray(shape),
    'Invalid structure ' + path,
  );
  assert.deepEqual(
    Object.keys(value).sort(),
    Object.keys(shape).sort(),
    'Missing or unexpected keys ' + path,
  );
  for (const [key, child] of Object.entries(shape))
    validateCopy(value[key], child, english[key], path + '.' + key);
}

// Quote the actual English controls so readers can match a translated step to its tool.
const controls = {
  merge: ['Choose files', 'Edit pages', 'Merge 2 files', 'Download merged PDF'],
  split: ['Pages to extract', '3-4', 'One PDF', 'Extract selected pages'],
  compress: ['Balanced', 'Optional size limit', 'Keep quality', 'Smaller file'],
  word: ['Editable document', 'Page appearance', 'Convert to Word', 'Automatic'],
  docx: ['Convert Word to PDF'],
  images: ['Create PDF', 'Download PDF'],
  jpg: ['144 DPI', 'Create JPG images'],
  edit: ['Download PDF'],
  sign: ['Create signature', 'Use signature', 'Place signature', 'Sign PDF'],
  remove: ['Select page 3', 'Delete pages & download'],
};

export async function readGuideCatalog({ locales, languages, guideIds, guideLocales }) {
  const glossary = await json('glossary.json');
  assert.deepEqual(
    Object.keys(glossary).sort(),
    locales.map((l) => languages[l].tag).sort(),
    'Glossary locales',
  );
  const result = {};
  for (const locale of ['en', ...locales.filter((l) => l !== 'en')]) {
    const tag = languages[locale].tag;
    const terms = glossary[tag];
    validateCopy(terms, glossary.en, glossary.en, tag + '.terms');
    for (const name of ['learn', 'language', 'theme', 'download', 'reset'])
      assert(terms[name], tag + ' ' + name);
    const labels = await json(tag + '/common.json');
    validateCopy(labels, common, result.en?.common ?? labels, tag + '.common');
    const available = guideIds.filter((id) => guideLocales(id).includes(locale));
    const dir = tag + '/blogs/';
    const names = await readdir(new URL(dir, root));
    assert.deepEqual(
      names.filter((n) => n.endsWith('.json')).sort(),
      available.map((id) => id + '.json').sort(),
      dir,
    );
    const blogs = {};
    for (const id of available) {
      const blog = await json(dir + id + '.json');
      validateCopy(blog, id === 'merge' ? merge : lesson, result.en?.blogs[id] ?? blog, tag + '.' + id);
      const steps = blog.steps.flat().join(' ');
      for (const label of controls[id] ?? [])
        assert(steps.includes(label), tag + '.' + id + ' missing ' + label);
      if (locale !== 'en') {
        for (const key of ['headline', 'summary', 'explanation', 'check', 'limit']) {
          assert.notEqual(blog[key], result.en.blogs[id][key], tag + '.' + id + '.' + key);
        }
      }
      blogs[id] = blog;
    }
    result[locale] = { terms, common: labels, blogs };
  }
  return result;
}

// The English catalogue defines the UI contract. Load only the page's language in React.
export async function readToolCatalog(locale, registry) {
  const english = await json('en/tools.json');
  const value = locale === 'en' ? english : await json(locale + '/tools.json');
  const shape = {
    shared: Object.fromEntries(Object.keys(english.shared).map((key) => [key, string])),
    tools: Object.fromEntries(
      registry.toolKeys.map((id) => [
        id,
        { title: string, description: string, steps: triple, action: string },
      ]),
    ),
  };
  validateCopy(value, shape, english, locale + '.tools');
  if (locale !== 'en')
    for (const id of registry.toolKeys) {
      const { title, description, steps, action } = value.tools[id];
      for (const sentence of [title, description, ...steps, action])
        assert(
          locale === 'hi' ? /\p{Script=Devanagari}/u.test(sentence) : /\p{Script=Telugu}/u.test(sentence),
          locale + '.tools.' + id + ' missing translation',
        );
    }
  return value;
}
