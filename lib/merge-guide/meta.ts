import type { Metadata } from 'next';
import type { GuideCopy } from './copy';
import { languages, locales, pathFor, type Locale } from './routes';

export const base = 'https://pdf-studio.in';
export const published = '2026-10-08';
export const revised = '2026-12-15';
export const guideUrl = (locale: Locale) => base + pathFor(locale);
export const cardUrl = (locale: Locale) =>
  base + '/blog/merge-guide/' + locale + (locale === 'te' ? '-v2.jpg' : '-v1.jpg');

export function guideMeta(locale: Locale, copy: GuideCopy): Metadata {
  const url = guideUrl(locale);
  const title = copy.title,
    description = copy.summary;
  const image = { url: cardUrl(locale), width: 1200, height: 630, alt: copy.headline };
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(locales.map((l) => [languages[l].tag, guideUrl(l)])),
        'x-default': guideUrl('en'),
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
