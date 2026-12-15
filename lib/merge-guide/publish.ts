import { articles } from '../articles';
import { english } from './en';
import { copy as hi } from './hi';
import { copy as te } from './te';
import { copy as cn } from './zh-cn';
import { copy as tw } from './zh-tw';
import * as englishBook from './lessons/en';
import * as hindiBook from './lessons/hi';
import * as teluguBook from './lessons/te';
import * as simplifiedBook from './lessons/zh-cn';
import * as traditionalBook from './lessons/zh-tw';
import { guides, languages, pathFor, type Locale, type Guide, type LessonId } from './routes';

const books = {
  en: englishBook,
  hi: hindiBook,
  te: teluguBook,
  'zh-cn': simplifiedBook,
  'zh-tw': traditionalBook,
};
const pilot = {
  en: english(articles.find((a) => a.slug === guides.merge.slug)!),
  hi,
  te,
  'zh-cn': cn,
  'zh-tw': tw,
};
type Example = {
  input: string;
  output: string;
  pages: string[];
  files: string[];
  result?: string;
  related: [Guide, Guide];
};
// Keep the same files, formats and destinations in every translation.
const examples: Record<LessonId, Example> = {
  split: {
    input: 'PDF × 4',
    output: 'PDF × 2',
    pages: ['3', '4'],
    files: ['/examples/guide-intent/select-chapter-input.pdf'],
    result: '/examples/guide-intent/select-chapter-result.pdf',
    related: ['remove', 'merge'],
  },
  compress: {
    input: 'PDF',
    output: 'PDF ↓',
    pages: ['KB'],
    files: ['/examples/verified-tools/compress-input.pdf'],
    result: '/examples/verified-tools/compress-result.pdf',
    related: ['remove', 'split'],
  },
  word: {
    input: 'PDF',
    output: 'DOCX',
    pages: ['Aa', '123'],
    files: ['/examples/verified-tools/word-input.pdf'],
    result: '/examples/verified-tools/word-result.docx',
    related: ['docx', 'edit'],
  },
  docx: {
    input: 'DOCX',
    output: 'PDF',
    pages: ['Aa', '¶'],
    files: ['/test-fixtures/source.docx'],
    related: ['word', 'sign'],
  },
  images: {
    input: 'JPG × 2',
    output: 'PDF',
    pages: ['01', '02'],
    files: ['/blog/editions/receipt-01.jpg', '/blog/editions/receipt-02.jpg'],
    related: ['jpg', 'compress'],
  },
  jpg: {
    input: 'PDF',
    output: 'ZIP',
    pages: ['JPG', 'JPG', 'JPG'],
    files: ['/test-fixtures/jpg.pdf'],
    related: ['images', 'split'],
  },
  edit: {
    input: 'PDF',
    output: 'PDF',
    pages: ['7890', '→', '7891'],
    files: ['/test-fixtures/native-text.pdf'],
    related: ['word', 'sign'],
  },
  sign: {
    input: 'PDF',
    output: 'PDF ✓',
    pages: ['A.B.', '✓'],
    files: ['/test-fixtures/sign.pdf'],
    related: ['edit', 'compress'],
  },
  remove: {
    input: 'PDF × 6',
    output: 'PDF × 5',
    pages: ['1', '2', '4', '5', '6'],
    files: ['/examples/verified-tools/organize-input.pdf'],
    result: '/blog/editions/organize-five.pdf',
    related: ['split', 'merge'],
  },
};

export function edition(locale: Locale, id: Guide) {
  const { slug, tool, revised } = guides[id];
  const article = articles.find((a) => a.slug === slug);
  if (!article) throw new Error('Missing English article for ' + slug);
  const common = { id, locale, tool, revised, published: article.published };
  if (id === 'merge') {
    const copy = pilot[locale];
    return {
      ...common,
      copy,
      lesson: null,
      links: [
        'arrange-pdf-files-and-pages-before-merging',
        'fix-pdf-merge-order-forms-and-missing-pages',
      ].map((slug, i) => ({ href: '/blog/' + slug, title: copy.related[i], lang: 'en' as const })),
    };
  }
  const { labels, lessons } = books[locale];
  const lesson = lessons[id],
    demo = examples[id];
  const links = demo.related.map((key) => ({
    href: pathFor(locale, key),
    title: key === 'merge' ? pilot[locale].headline : lessons[key].headline,
    lang: locale,
  }));
  const diagram = {
    ...labels.player,
    inputA: demo.input,
    inputB: demo.output,
    output: lesson.topic,
    description: lesson.headline,
    caption: demo.input + ' → ' + demo.output,
  };
  const copy = {
    ...labels,
    ...lesson,
    title: lesson.headline,
    date: new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : languages[locale].tag, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(revised)),
    diagram,
    tags: [lesson.topic, ...lesson.tags],
    instructions: labels.header.outline[0],
  };
  return { ...common, copy, links, lesson: { ...lesson, ...demo, labels } };
}
export type Edition = ReturnType<typeof edition>;
