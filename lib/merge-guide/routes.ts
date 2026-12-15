// Only this article has translated routes. All other URLs retain their existing behavior.
export const guidePath = '/blog/how-to-merge-pdf-files';
export const languages = {
  en: { label: 'English', english: '', tag: 'en', og: 'en_IN' },
  'zh-cn': { label: '简体中文', english: 'Simplified Chinese', tag: 'zh-CN', og: 'zh_CN' },
  'zh-tw': { label: '繁體中文', english: 'Traditional Chinese', tag: 'zh-TW', og: 'zh_TW' },
  hi: { label: 'हिन्दी', english: 'Hindi', tag: 'hi', og: 'hi_IN' },
  te: { label: 'తెలుగు', english: 'Telugu', tag: 'te', og: 'te_IN' },
} as const;
export type Locale = keyof typeof languages;
export const locales = Object.keys(languages) as Locale[];
export function pathFor(locale: Locale) {
  return locale === 'en' ? guidePath : '/' + locale + guidePath;
}
export const sections = ['steps', 'proof', 'practice', 'check', 'tips', 'questions'] as const;
