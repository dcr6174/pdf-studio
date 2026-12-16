import { notFound } from 'next/navigation';
import { findGuide, guides, guideIds, guideLocales, type Locale } from '@/lib/merge-guide/routes';
import { edition } from '@/lib/merge-guide/publish';
import { guideMeta } from '@/lib/merge-guide/meta';
import { PublishedGuide } from './article';

type Props = { params: Promise<{ slug: string }> };
export const guideParams = (locale: Locale) => () =>
  guideIds.filter((id) => guideLocales(id).includes(locale)).map((id) => ({ slug: guides[id].slug }));
export const localizedMetadata =
  (locale: Locale) =>
  async ({ params }: Props) => {
    const guide = findGuide((await params).slug);
    return guide && guideLocales(guide).includes(locale) ? guideMeta(edition(locale, guide)) : {};
  };
export const localizedPage = (locale: Locale) =>
  async function LocalizedGuide({ params }: Props) {
    const guide = findGuide((await params).slug);
    if (!guide || !guideLocales(guide).includes(locale)) notFound();
    return <PublishedGuide {...edition(locale, guide)} />;
  };
