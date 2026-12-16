import { articles } from '../articles';
import { guides, languages, guideLocales, pathFor, type Locale, type Guide, type LessonId } from './routes';
import { guideBook } from './books';

type Example = {
  answer: 0 | 1 | 2;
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
    answer: 1,
    input: 'PDF × 4',
    output: 'PDF × 2',
    pages: ['3', '4'],
    files: ['/examples/guide-intent/select-chapter-input.pdf'],
    result: '/examples/guide-intent/select-chapter-result.pdf',
    related: ['remove', 'merge'],
  },
  compress: {
    answer: 2,
    input: 'PDF',
    output: 'PDF ↓',
    pages: ['KB'],
    files: ['/examples/verified-tools/compress-input.pdf'],
    result: '/examples/verified-tools/compress-result.pdf',
    related: ['remove', 'split'],
  },
  word: {
    answer: 0,
    input: 'PDF',
    output: 'DOCX',
    pages: ['Aa', '123'],
    files: ['/examples/verified-tools/word-input.pdf'],
    result: '/examples/verified-tools/word-result.docx',
    related: ['docx', 'edit'],
  },
  docx: {
    answer: 1,
    input: 'DOCX',
    output: 'PDF',
    pages: ['Aa', '¶'],
    files: ['/test-fixtures/source.docx'],
    related: ['word', 'sign'],
  },
  images: {
    answer: 2,
    input: 'JPG × 2',
    output: 'PDF',
    pages: ['01', '02'],
    files: ['/blog/editions/receipt-01.jpg', '/blog/editions/receipt-02.jpg'],
    related: ['jpg', 'compress'],
  },
  jpg: {
    answer: 0,
    input: 'PDF',
    output: 'ZIP',
    pages: ['JPG', 'JPG', 'JPG'],
    files: ['/test-fixtures/jpg.pdf'],
    related: ['images', 'split'],
  },
  edit: {
    answer: 1,
    input: 'PDF',
    output: 'PDF',
    pages: ['7890', '→', '7891'],
    files: ['/test-fixtures/native-text.pdf'],
    related: ['word', 'sign'],
  },
  sign: {
    answer: 2,
    input: 'PDF',
    output: 'PDF ✓',
    pages: ['A.B.', '✓'],
    files: ['/test-fixtures/sign.pdf'],
    related: ['edit', 'compress'],
  },
  remove: {
    answer: 0,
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
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : languages[locale].tag, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .format(new Date(revised))
    .replace(/, (?=\d{4}$)/, ' ');
  const { labels, lessons, merge } = guideBook(locale);
  if (id === 'merge') {
    const copy = { ...merge, date };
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
  const lesson = lessons[id],
    demo = examples[id];
  const links = demo.related
    .filter((key) => guideLocales(key).includes(locale))
    .map((key) => ({
      href: pathFor(locale, key),
      title: key === 'merge' ? merge.headline : lessons[key].headline,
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
    date,
    diagram,
    tags: [lesson.topic, ...lesson.tags],
    instructions: labels.header.outline[0],
  };
  return { ...common, copy, links, lesson: { ...lesson, ...demo, labels } };
}
export type Edition = ReturnType<typeof edition>;
