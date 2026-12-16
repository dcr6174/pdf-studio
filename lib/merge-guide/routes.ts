export const languages = {
  en: { label: 'English', english: '', tag: 'en', og: 'en_IN' },
  'zh-cn': { label: '简体中文', english: 'Simplified Chinese', tag: 'zh-CN', og: 'zh_CN' },
  'zh-tw': { label: '繁體中文', english: 'Traditional Chinese', tag: 'zh-TW', og: 'zh_TW' },
  hi: { label: 'हिन्दी', english: 'Hindi', tag: 'hi', og: 'hi_IN' },
  te: { label: 'తెలుగు', english: 'Telugu', tag: 'te', og: 'te_IN' },
} as const;
export type Locale = keyof typeof languages;
export const locales = Object.keys(languages) as Locale[];

export const guides = {
  merge: { revised: '2026-12-16', slug: 'how-to-merge-pdf-files', tool: 'merge-pdf' },
  split: { revised: '2026-12-16', slug: 'save-only-selected-pages', tool: 'split-pdf' },
  compress: {
    revised: '2026-12-16',
    slug: 'prepare-a-readable-pdf-for-an-upload-size-limit',
    tool: 'compress-pdf',
  },
  word: { revised: '2026-12-16', slug: 'how-to-extract-pdf-text-into-a-word-document', tool: 'pdf-to-word' },
  docx: { revised: '2026-12-16', slug: 'how-to-convert-word-document-text-into-a-pdf', tool: 'word-to-pdf' },
  images: { revised: '2026-12-16', slug: 'turn-receipt-photos-into-a-pdf', tool: 'jpg-to-pdf' },
  jpg: { revised: '2026-12-16', slug: 'how-to-export-pdf-pages-as-jpg-images', tool: 'pdf-to-jpg' },
  edit: { revised: '2026-12-16', slug: 'fix-a-phone-number-in-a-pdf', tool: 'edit-pdf-text' },
  sign: { revised: '2026-12-16', slug: 'sign-a-pdf-without-printing', tool: 'sign-pdf' },
  remove: { revised: '2026-12-16', slug: 'remove-unwanted-pdf-pages', tool: 'delete-pdf-pages' },
} as const;
export type Guide = keyof typeof guides;
export type LessonId = Exclude<Guide, 'merge'>;
export const guideIds = Object.keys(guides) as Guide[];
export const findGuide = (slug: string) => guideIds.find((id) => guides[id].slug === slug);
export function pathFor(locale: Locale, id: Guide) {
  return (locale === 'en' ? '' : '/' + locale) + '/blog/' + guides[id].slug;
}
export const sections = ['steps', 'proof', 'practice', 'check', 'tips', 'questions'] as const;

// Chinese coverage is limited to the original ten articles. Future tool guides
// default to the three core languages. Never infer availability from a prefix.
const chineseGuides = new Set<Guide>([
  'merge',
  'split',
  'compress',
  'docx',
  'word',
  'images',
  'jpg',
  'edit',
  'sign',
  'remove',
]);
export const toolLocales = ['en', 'hi', 'te'] as const;
export type ToolLocale = (typeof toolLocales)[number];
export type Translation = Exclude<ToolLocale, 'en'>;
export function guideLocales(id: Guide): readonly Locale[] {
  return chineseGuides.has(id) ? locales : toolLocales;
}
export const toolPaths = {
  ...(Object.fromEntries(guideIds.map((id) => [id, '/tools/' + guides[id].tool])) as Record<Guide, string>),
  reader: '/read',
  ocr: '/tools/ocr-pdf',
  protect: '/tools/protect-pdf',
  unlock: '/tools/unlock-pdf',
  rotate: '/tools/rotate-pdf',
};
export type ToolKey = keyof typeof toolPaths;
export const toolKeys = Object.keys(toolPaths) as ToolKey[];
export const toolFor = (path: string) => toolKeys.find((id) => toolPaths[id] === path);
export const toolLanguage = (locale: Locale): ToolLocale =>
  locale === 'hi' || locale === 'te' ? locale : 'en';
export const toolPath = (locale: ToolLocale, id: ToolKey) =>
  (locale === 'en' ? '' : '/' + locale) + toolPaths[id];
export function variants(locales: readonly Locale[], path: (locale: Locale) => string, origin: string) {
  return {
    ...Object.fromEntries(locales.map((lang) => [languages[lang].tag, origin + path(lang)])),
    'x-default': origin + path('en'),
  };
}
export const guideVariants = (id: Guide, origin: string) =>
  variants(guideLocales(id), (lang) => pathFor(lang, id), origin);
export const toolVariants = (id: ToolKey, origin: string) =>
  variants(toolLocales, (lang) => toolPath(toolLanguage(lang), id), origin);
