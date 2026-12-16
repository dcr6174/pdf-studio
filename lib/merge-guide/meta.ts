import type { Metadata } from 'next';
import type { Edition } from './publish';
import { languages, locales, pathFor, type Locale, type Guide } from './routes';

export const base = 'https://pdf-studio.in';

export const guideUrl = (locale: Locale, id: Guide) => base + pathFor(locale, id);
export const cardUrl = (locale: Locale, id: Guide) =>
  id !== 'merge' || locale === 'hi'
    ? base + '/blog/editions/' + id + '-' + locale + (locale === 'hi' ? '-v2.jpg' : '-v1.jpg')
    : base + '/blog/merge-guide/' + locale + (locale === 'te' ? '-v3.jpg' : '-v1.jpg');

export function guideMeta({ locale, id, copy, published, revised }: Edition): Metadata {
  const url = guideUrl(locale, id);
  const title = copy.title,
    description = copy.summary;
  const image = { url: cardUrl(locale, id), width: 1200, height: 630, alt: copy.headline };
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(locales.map((l) => [languages[l].tag, guideUrl(l, id)])),
        'x-default': guideUrl('en', id),
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: 'PDF Studio',
      type: 'article',
      locale: languages[locale].og,
      alternateLocale: locales.filter((l) => l !== locale).map((l) => languages[l].og),
      publishedTime: published,
      modifiedTime: revised,
      authors: [base + '/about'],
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
