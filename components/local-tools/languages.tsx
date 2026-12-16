import {
  languages,
  toolPath,
  toolLocales,
  toolVariants,
  type ToolLocale,
  type ToolKey,
} from '@/lib/merge-guide/routes';
import './languages.css';

export const origin = 'https://pdf-studio.in';
export function toolAlternates(id: ToolKey, lang: ToolLocale) {
  return { canonical: lang === 'en' ? toolPath(lang, id) : origin + toolPath(lang, id), languages: toolVariants(id, origin) };
}

export function ToolLanguages({ id, lang = 'en' }: { id: ToolKey; lang?: ToolLocale }) {
  return (
    <nav className="lt-locales" aria-label={{ en: 'Language', hi: 'भाषा', te: 'భాష' }[lang]}>
      {toolLocales.map((locale) => (
        <a
          key={locale}
          lang={locale}
          hrefLang={locale}
          href={toolPath(locale, id)}
          aria-current={locale === lang ? 'page' : undefined}
        >
          {languages[locale].label}
          {locale !== 'en' && <small lang="en"> ({languages[locale].english})</small>}
        </a>
      ))}
    </nav>
  );
}
