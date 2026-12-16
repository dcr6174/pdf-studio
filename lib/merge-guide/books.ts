/// <reference types="vite/client" />
import glossary from '../../locales/glossary.json';
import type { GuideCopy } from './copy';
import type { Book, Labels } from './lessons/types';
import { guideIds, languages, type Locale } from './routes';

// Server only. The build validates every JSON file before Vite bundles these imports.
type Common = Omit<Labels, 'header' | 'download' | 'reset'> & {
  header: Pick<Labels['header'], 'saved' | 'contents'> & { outline: [string, string, string] };
};
type Merge = Omit<GuideCopy, keyof Labels | 'date' | 'diagram' | 'practice'> & {
  diagram: Omit<GuideCopy['diagram'], keyof Labels['player']>;
  practice: Omit<GuideCopy['practice'], 'reset'>;
};
const commonFiles = import.meta.glob<Common>('../../locales/*/common.json', {
  eager: true,
  import: 'default',
});
const blogFiles = import.meta.glob('../../locales/*/blogs/*.json', { eager: true, import: 'default' });

export function guideBook(locale: Locale) {
  const tag = languages[locale].tag;
  const prefix = '../../locales/' + tag + '/';
  const common = commonFiles[prefix + 'common.json'];
  const { learn, language, theme, download, reset } = glossary[tag];
  const labels: Labels = {
    ...common,
    download,
    reset,
    header: {
      ...common.header,
      learn,
      language,
      theme,
      outline: [...common.header.outline, common.checkTitle, common.tipsTitle, common.faqTitle],
    },
  };
  const pilot = blogFiles[prefix + 'blogs/merge.json'] as Merge;
  const merge: Omit<GuideCopy, 'date'> = {
    ...labels,
    ...pilot,
    diagram: { ...common.player, ...pilot.diagram },
    practice: { ...pilot.practice, reset },
    header: {
      ...labels.header,
      outline: [
        labels.header.outline[0],
        labels.header.outline[1],
        pilot.practice.title,
        common.checkTitle,
        common.tipsTitle,
        common.faqTitle,
      ],
    },
  };
  const lessons = Object.fromEntries(
    guideIds.filter((id) => id !== 'merge').map((id) => [id, blogFiles[prefix + 'blogs/' + id + '.json']]),
  ) as Book;
  return { labels, merge, lessons };
}
