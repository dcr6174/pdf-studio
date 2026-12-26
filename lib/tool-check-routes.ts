// Tool pages built from lib/tool-check-pages.ts. Each one has an app/tools/<slug>/page.tsx
// route, so it is a real page: it needs a sitemap entry and a link from the directory.
// Keep this list in step with app/tools; checks/verify-tool-check-routes.mjs enforces it.
export type ToolCheckRoute = {slug: string; group: string; icon: string};
export const toolCheckRoutes: readonly ToolCheckRoute[] = [
  {slug: 'image-compressor', group: 'Convert', icon: 'compress'},
  {slug: 'image-resizer', group: 'Convert', icon: 'crop'},
  {slug: 'image-to-20-50-100-kb', group: 'Convert', icon: 'compress'},
  {slug: 'jpg-to-pdf-under-100kb', group: 'Convert', icon: 'compress'},
  {slug: 'pdf-to-500kb', group: 'Convert', icon: 'compress'},
  {slug: 'passport-photo', group: 'Convert', icon: 'crop'},
  {slug: 'thumb-impression-resize', group: 'Convert', icon: 'crop'},
  {slug: 'signature-cleaner', group: 'Edit & sign', icon: 'edit'},
  {slug: 'signature-resizer', group: 'Edit & sign', icon: 'edit'},
  {slug: 'poster-tiler', group: 'Pages', icon: 'layers'},
  {slug: 'resume-matcher', group: 'Pages', icon: 'text'},
  {slug: 'printable-paper', group: 'Pages', icon: 'grid'},
  {slug: 'signature-generator', group: 'Edit & sign', icon: 'edit'},
  {slug: 'large-print-pdf', group: 'Pages', icon: 'text'},
  {slug: 'pdf-to-audio', group: 'Pages', icon: 'audio'},
  {slug: 'image-to-text', group: 'Convert', icon: 'text'},
  {slug: 'screenshot-beautifier', group: 'Convert', icon: 'image'},
  {slug: 'text-case', group: 'Convert', icon: 'text'},
  {slug: 'hash-generator', group: 'Convert', icon: 'shield'},
  {slug: 'timestamp-converter', group: 'Convert', icon: 'clock'},
  {slug: 'unit-converter', group: 'Convert', icon: 'calculator'},
  {slug: 'photo-booth', group: 'Convert', icon: 'image'},
];
