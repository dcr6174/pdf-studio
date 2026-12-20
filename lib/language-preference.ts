import {
  findGuide,
  guideLocales,
  languages,
  pathFor,
  toolFor,
  toolLocales,
  toolPath,
  type Locale,
  type ToolLocale,
} from './merge-guide/routes';

/** One remembered language for the whole site, set by the header menu. */
export const LANGUAGE_COOKIE = 'pdf-studio.language';
export const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const PREFIXED: Locale[] = ['zh-cn', 'zh-tw', 'hi', 'te'];

/** Split a localised path into its locale and the English path it mirrors. */
export function splitLocale(pathname: string): { locale: Locale; rest: string } {
  for (const locale of PREFIXED) {
    if (pathname === `/${locale}`) return { locale, rest: '/' };
    if (pathname.startsWith(`/${locale}/`)) return { locale, rest: pathname.slice(locale.length + 1) };
  }
  return { locale: 'en', rest: pathname };
}

/**
 * The address of this page in another language, or null when that translation
 * does not exist. English is the address of every page, so it always resolves.
 */
export function languageTarget(pathname: string, locale: Locale): string | null {
  const { rest } = splitLocale(pathname);
  const tool = toolFor(rest);
  if (tool) {
    return toolLocales.includes(locale as ToolLocale) ? toolPath(locale as ToolLocale, tool) : null;
  }
  const slug = /^\/blog\/([^/]+)$/.exec(rest)?.[1];
  const guide = slug ? findGuide(slug) : undefined;
  if (guide) return guideLocales(guide).includes(locale) ? pathFor(locale, guide) : null;
  return locale === 'en' ? rest : null;
}

export function readLanguageCookie(header: string | null): Locale | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() !== LANGUAGE_COOKIE) continue;
    const value = decodeURIComponent(part.slice(index + 1).trim());
    return Object.hasOwn(languages, value) ? (value as Locale) : null;
  }
  return null;
}

/** Remember the reader's choice in this browser. */
export function saveLanguage(locale: Locale) {
  try {
    document.cookie = `${LANGUAGE_COOKIE}=${locale}; path=/; max-age=${LANGUAGE_COOKIE_MAX_AGE}; samesite=lax`;
  } catch {
    /* The switch still works without it. */
  }
}

export function readLanguagePreference(): Locale | null {
  try {
    return readLanguageCookie(document.cookie);
  } catch {
    return null;
  }
}

/**
 * Send a reader back to the language they picked. Only ever towards a translation
 * that exists, and never back to English, so a shared /hi/ link is not undone.
 */
export function languagePreferenceRedirect(request: Request): Response | null {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  if (!(request.headers.get('accept') ?? '').includes('text/html')) return null;
  const url = new URL(request.url);
  const path = url.pathname;
  if (/^\/(api|_next|assets)\//.test(path) || /\.[a-z0-9]+$/i.test(path)) return null;
  const saved = readLanguageCookie(request.headers.get('cookie'));
  if (!saved || saved === 'en') return null;
  const target = languageTarget(path, saved);
  if (!target || target === path) return null;
  return new Response(null, {
    status: 302,
    headers: {
      location: target + url.search,
      'cache-control': 'private, no-store',
      vary: 'Cookie',
    },
  });
}
