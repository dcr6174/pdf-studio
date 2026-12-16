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
