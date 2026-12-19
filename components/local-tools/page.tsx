import Link from '@/components/browser-link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  pathFor,
  guideIds,
  toolFor,
  toolKeys,
  toolPaths,
  toolPath,
  languages,
  type ToolKey,
  type Translation,
} from '@/lib/merge-guide/routes';
import { socialCard } from '@/lib/social-card';
import hi from '@/locales/hi/tools.json';
import te from '@/locales/te/tools.json';
import { ArrowUpRight, BookOpen, Settings2, ShieldCheck } from 'lucide-react';
import { origin, ToolLanguages, toolAlternates } from './languages';
import { LanguageMenu } from '@/components/language-menu';
import { Workspace } from './workspace';
import './tools.css';

const copy = { hi, te };
type Props = { params: Promise<{ slug: string }> };
export const toolParams = () =>
  toolKeys.filter((id) => id !== 'reader').map((id) => ({ slug: toolPaths[id].slice('/tools/'.length) }));
export function metadataFor(lang: Translation, id: ToolKey): Metadata {
  const { title, description } = copy[lang].tools[id];
  const alternates = toolAlternates(id, lang);
  const heading = title + ' | PDF Studio';
  const image = socialCard(id === 'reader' ? 'home' : toolPaths[id].split('/').at(-1));
  return {
    title: { absolute: heading },
    description,
    alternates,
    openGraph: {
      type: 'website',
      title: heading,
      description,
      url: alternates.canonical,
      locale: languages[lang].og,
      siteName: 'PDF Studio',
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: heading, description, images: [image] },
  };
}
export const toolMetadata =
  (lang: Translation) =>
  async ({ params }: Props) => {
    const id = toolFor('/tools/' + (await params).slug);
    return id ? metadataFor(lang, id) : {};
  };
export const toolPage = (lang: Translation) =>
  async function LocalizedPage({ params }: Props) {
    const id = toolFor('/tools/' + (await params).slug);
    if (!id) notFound();
    return <LocalTool id={id} lang={lang} />;
  };
export function LocalTool({ id, lang }: { id: ToolKey; lang: Translation }) {
  const { tools, shared: t } = copy[lang],
    data = tools[id],
    url = origin + toolPath(lang, id);
  const guide = guideIds.find((key) => key === id);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: data.title,
    description: data.description,
    url,
    inLanguage: lang,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web browser',
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' },
  };
  return (
    <main className="lt" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <header>
        <Link className="lt-brand" href="/" hrefLang="en">
          PDF <b>Studio</b>
        </Link>
        {id === 'reader' ? (
          <details className="lt-reader-settings">
            <summary><Settings2 size={18} />{t.settings}</summary>
            <div>
              <strong>{t.language}</strong>
              <ToolLanguages id={id} lang={lang} />
            </div>
          </details>
        ) : (
          <LanguageMenu />
        )}
      </header>
      <div className="lt-inner">
        <div className="lt-intro">
          <span>
            <ShieldCheck size={17} />
            {t.local}
          </span>
          <h1>{data.title}</h1>
          <p>{data.description}</p>
        </div>
        <Workspace key={lang + id} id={id} lang={lang} t={t} action={data.action} />
        <section className="lt-help">
          <h2>{t.how}</h2>
          <ol>
            {data.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div>
            {guide && (
              <a href={pathFor(lang, guide)} hrefLang={lang}>
                <BookOpen size={18} />
                {t.guide}
              </a>
            )}
            <a href={toolPaths[id]} hrefLang="en">
              {t.advanced}
              <ArrowUpRight size={16} />
            </a>
          </div>
        </section>
        <section className="lt-more">
          <h2>{t.more}</h2>
          <div>
            {toolKeys
              .filter((key) => key !== id)
              .map((key) => (
                <a href={toolPath(lang, key)} key={key}>
                  {tools[key].title}
                </a>
              ))}
          </div>
        </section>
      </div>
    </main>
  );
}
