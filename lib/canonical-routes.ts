import {legacyMetadataPaths} from './legacy-metadata-paths';
import {catalogueCutEnabled,retiredRedirects} from './retired-cut.ts';

const recoverableMetadataPaths = new Set<string>(legacyMetadataPaths);

/** Redirect only duplicate tasks; retain different output modes and guides. Format and size-target pages are real pages with their own worry-first copy, not aliases. */
export const canonicalToolRoutes:Record<string,string>={
 'resize-to-a4':'resize-pages',
 'pdf-editor':'add-text-and-images',
 'edit-pdf':'add-text-and-images',
 'edit-cv-pdf':'edit-pdf-text',
 'pdf-to-excel':'pdf-to-spreadsheet',
 'text-to-pdf':'create-pdf',
 'txt-to-pdf':'create-pdf'
};

/** Retired blog articles (16 December 2026 prune): one permanent hop to the tool page each one names. */
export const blogRedirects:Record<string,string>={
 '/blog/add-a-clear-chapter-outline-to-a-report': '/tools/add-pdf-bookmarks',
 '/blog/add-a-document-label-and-page-aware-footer': '/tools/headers-and-footers',
 '/blog/add-a-review-note-and-image-to-a-pdf': '/tools/add-text-and-images',
 '/blog/add-bookmarks-common-problems-and-how-to-fix-them': '/tools/add-pdf-bookmarks',
 '/blog/add-text-images-common-problems-and-how-to-fix-them': '/tools/add-text-and-images',
 '/blog/add-watermark-common-problems-and-how-to-fix-them': '/tools/add-watermark',
 '/blog/arrange-pdf-files-and-pages-before-merging': '/tools/merge-pdf',
 '/blog/bates-numbering-common-problems-and-how-to-fix-them': '/tools/bates-numbering',
 '/blog/build-a-clean-application-pack-by-editing-page-order': '/tools/organize-pdf',
 '/blog/bundle-pdfs-common-problems-and-how-to-fix-them': '/tools/bundle-pdfs',
 '/blog/bundle-related-pdfs-without-merging-their-pages': '/tools/bundle-pdfs',
 '/blog/calculate-sha-256-common-problems-and-how-to-fix-them': '/tools/file-fingerprint',
 '/blog/check-a-file-with-sha256': '/tools/file-fingerprint',
 '/blog/clear-stale-document-properties-from-a-sharing-copy': '/tools/remove-pdf-metadata',
 '/blog/compare-pdfs-common-problems-and-how-to-fix-them': '/tools/compare-pdfs',
 '/blog/compress-pdf-common-problems-and-how-to-fix-them': '/tools/compress-pdf',
 '/blog/correct-document-properties-before-distribution': '/tools/edit-metadata',
 '/blog/create-a-mirrored-pdf-for-a-deliberate-print-workflow': '/tools/mirror-pages',
 '/blog/create-a-monochrome-pdf-reading-copy': '/tools/grayscale-pdf',
 '/blog/create-a-reading-copy-without-review-comments': '/tools/remove-pdf-annotations',
 '/blog/create-a-reflowing-ebook-from-a-text-pdf': '/tools/pdf-to-epub',
 '/blog/create-a-simple-formatted-pdf-from-markdown-notes': '/tools/markdown-to-pdf',
 '/blog/create-an-inverted-pdf-copy-for-a-specific-reading-preference': '/tools/invert-colours',
 '/blog/create-compact-pdf-page-images-for-a-website': '/tools/pdf-to-webp',
 '/blog/create-consecutive-copies-of-each-pdf-page': '/tools/duplicate-pages',
 '/blog/create-fillable-form-common-problems-and-how-to-fix-them': '/tools/create-fillable-pdf',
 '/blog/create-stable-review-ids-for-a-document-pack': '/tools/bates-numbering',
 '/blog/crop-margins-common-problems-and-how-to-fix-them': '/tools/crop-margins',
 '/blog/crop-white-borders': '/tools/crop-margins',
 '/blog/duplicate-pages-common-problems-and-how-to-fix-them': '/tools/duplicate-pages',
 '/blog/edit-existing-text-common-problems-and-how-to-fix-them': '/tools/edit-pdf-text',
 '/blog/edit-metadata-common-problems-and-how-to-fix-them': '/tools/edit-metadata',
 '/blog/epub-to-pdf-common-problems-and-how-to-fix-them': '/tools/epub-to-pdf',
 '/blog/export-a-crisp-pdf-page-image-for-a-diagram': '/tools/pdf-to-png',
 '/blog/export-pdf-text-rows-for-a-csv-import': '/tools/pdf-to-csv',
 '/blog/extract-selectable-pdf-text-into-a-plain-text-file': '/tools/extract-text',
 '/blog/extract-selected-invoices-from-a-longer-pdf': '/tools/split-pdf',
 '/blog/extract-text-common-problems-and-how-to-fix-them': '/tools/extract-text',
 '/blog/fill-pdf-forms-common-problems-and-how-to-fix-them': '/tools/fill-pdf-forms',
 '/blog/find-possible-blank-pages-common-problems-and-how-to-fix-them': '/tools/find-possible-blank-pages',
 '/blog/fit-a-document-to-a4': '/tools/resize-pages',
 '/blog/fix-a-phone-number-in-a-pdf': '/tools/edit-pdf-text',
 '/blog/fix-pdf-clipping-quality-and-selection': '/tools/pdf-cut-and-collect',
 '/blog/fix-pdf-map-links-and-main-page-references': '/tools/pdf-attachment-map',
 '/blog/fix-pdf-merge-order-forms-and-missing-pages': '/tools/merge-pdf',
 '/blog/fix-pdf-sketch-scroll-and-export': '/tools/sketch-over-pdf',
 '/blog/fix-sideways-pdf-pages': '/tools/rotate-pdf',
 '/blog/fix-the-pages-you-already-have-before-writing-new-ones': '/tools/compress-pdf-to-100kb',
 '/blog/flatten-pdf-common-problems-and-how-to-fix-them': '/tools/flatten-pdf',
 '/blog/grayscale-pdf-common-problems-and-how-to-fix-them': '/tools/grayscale-pdf',
 '/blog/headers-footers-common-problems-and-how-to-fix-them': '/tools/headers-and-footers',
 '/blog/how-to-add-bookmarks-to-a-pdf': '/tools/add-pdf-bookmarks',
 '/blog/how-to-add-pdf-headers-and-footers': '/tools/headers-and-footers',
 '/blog/how-to-add-text-images-and-drawings-to-a-pdf': '/tools/add-text-and-images',
 '/blog/how-to-check-a-pdf-for-blank-pages': '/tools/find-possible-blank-pages',
 '/blog/how-to-collect-pdf-clippings-with-source-references': '/tools/pdf-cut-and-collect',
 '/blog/how-to-compare-two-pdf-documents': '/tools/compare-pdfs',
 '/blog/how-to-convert-epub-text-into-a-pdf': '/tools/epub-to-pdf',
 '/blog/how-to-convert-spreadsheet-text-into-a-pdf': '/tools/spreadsheet-to-pdf',
 '/blog/how-to-convert-word-document-text-into-a-pdf': '/tools/word-to-pdf',
 '/blog/how-to-create-a-clickable-pdf-attachment-map': '/tools/pdf-attachment-map',
 '/blog/how-to-create-a-pdf-from-markdown-notes': '/tools/markdown-to-pdf',
 '/blog/how-to-create-a-pdf-from-plain-text': '/tools/create-pdf',
 '/blog/how-to-create-a-simple-fillable-pdf-form': '/tools/create-fillable-pdf',
 '/blog/how-to-duplicate-pdf-pages': '/tools/duplicate-pages',
 '/blog/how-to-edit-pdf-document-properties': '/tools/edit-metadata',
 '/blog/how-to-export-pdf-pages-as-jpg-images': '/tools/pdf-to-jpg',
 '/blog/how-to-export-pdf-pages-as-png-images': '/tools/pdf-to-png',
 '/blog/how-to-export-pdf-pages-as-webp-images': '/tools/pdf-to-webp',
 '/blog/how-to-export-pdf-pages-to-powerpoint-slides': '/tools/pdf-to-powerpoint',
 '/blog/how-to-extract-pdf-text-into-a-word-document': '/tools/pdf-to-word',
 '/blog/how-to-extract-pdf-text-into-html': '/tools/pdf-to-html',
 '/blog/how-to-extract-pdf-text-rows-into-csv': '/tools/pdf-to-csv',
 '/blog/how-to-extract-selectable-text-from-a-pdf': '/tools/extract-text',
 '/blog/how-to-fill-pdf-form-fields': '/tools/fill-pdf-forms',
 '/blog/how-to-flatten-completed-pdf-form-fields': '/tools/flatten-pdf',
 '/blog/how-to-invert-pdf-page-colors': '/tools/invert-colours',
 '/blog/how-to-make-a-folded-pdf-booklet': '/tools/pdf-fold-lab',
 '/blog/how-to-mirror-pdf-pages': '/tools/mirror-pages',
 '/blog/how-to-read-and-navigate-a-pdf-in-your-browser': '/tools/pdf-reader',
 '/blog/how-to-remove-clickable-links-from-a-pdf': '/tools/remove-pdf-links',
 '/blog/how-to-remove-pdf-bookmarks': '/tools/remove-bookmarks',
 '/blog/how-to-remove-pdf-comments-and-annotations': '/tools/remove-pdf-annotations',
 '/blog/how-to-resave-a-readable-pdf-with-a-rebuilt-structure': '/tools/resave-pdf',
 '/blog/how-to-reverse-the-order-of-pdf-pages': '/tools/reverse-pages',
 '/blog/how-to-save-every-pdf-page-as-a-separate-file': '/tools/split-every-page',
 '/blog/how-to-set-the-preferred-reading-layout-of-a-pdf': '/tools/reader-layout',
 '/blog/how-to-sketch-directly-on-pdf-pages': '/tools/sketch-over-pdf',
 '/blog/how-to-split-a-pdf-at-chapter-bookmarks': '/tools/split-by-chapters',
 '/blog/images-to-pdf-common-problems-and-how-to-fix-them': '/tools/images-to-pdf',
 '/blog/invert-colours-common-problems-and-how-to-fix-them': '/tools/invert-colours',
 '/blog/label-a-review-pdf-as-a-draft': '/tools/add-watermark',
 '/blog/listen-to-a-text-pdf-using-device-voices': '/tools/read-aloud',
 '/blog/make-a-pdf-reading-copy-from-a-simple-word-draft': '/tools/word-to-pdf',
 '/blog/make-a-scanned-letter-searchable-and-check-recognition-errors': '/tools/ocr-pdf',
 '/blog/make-an-editable-text-draft-from-a-pdf': '/tools/pdf-to-word',
 '/blog/make-four-pdf-revision-cards-per-sheet': '/tools/pdf-fold-lab',
 '/blog/mark-up-a-pdf-for-a-review': '/tools/sketch-over-pdf',
 '/blog/markdown-to-pdf-common-problems-and-how-to-fix-them': '/tools/markdown-to-pdf',
 '/blog/mirror-pages-common-problems-and-how-to-fix-them': '/tools/mirror-pages',
 '/blog/number-a-document': '/tools/add-page-numbers',
 '/blog/organize-pages-common-problems-and-how-to-fix-them': '/tools/organize-pdf',
 '/blog/page-numbers-common-problems-and-how-to-fix-them': '/tools/add-page-numbers',
 '/blog/pages-per-sheet-common-problems-and-how-to-fix-them': '/tools/pages-per-sheet',
 '/blog/pdf-reader-common-problems-and-how-to-fix-them': '/tools/pdf-reader',
 '/blog/pdf-to-csv-common-problems-and-how-to-fix-them': '/tools/pdf-to-csv',
 '/blog/pdf-to-epub-common-problems-and-how-to-fix-them': '/tools/pdf-to-epub',
 '/blog/pdf-to-handwriting-common-problems-and-how-to-fix-them': '/tools/pdf-to-handwriting',
 '/blog/pdf-to-html-common-problems-and-how-to-fix-them': '/tools/pdf-to-html',
 '/blog/pdf-to-jpg-common-problems-and-how-to-fix-them': '/tools/pdf-to-jpg',
 '/blog/pdf-to-png-common-problems-and-how-to-fix-them': '/tools/pdf-to-png',
 '/blog/pdf-to-powerpoint-common-problems-and-how-to-fix-them': '/tools/pdf-to-powerpoint',
 '/blog/pdf-to-spreadsheet-common-problems-and-how-to-fix-them': '/tools/pdf-to-spreadsheet',
 '/blog/pdf-to-webp-common-problems-and-how-to-fix-them': '/tools/pdf-to-webp',
 '/blog/pdf-to-word-common-problems-and-how-to-fix-them': '/tools/pdf-to-word',
 '/blog/pdf-too-large-for-a-job-portal': '/tools/compress-pdf-to-100kb',
 '/blog/pdf-workflows-common-problems-and-how-to-fix-them': '/tools/pdf-workflows',
 '/blog/photograph-paper-pages-into-a-readable-pdf': '/tools/scan-to-pdf',
 '/blog/place-pdf-pages-on-presentation-slides': '/tools/pdf-to-powerpoint',
 '/blog/prepare-a-repeatable-pdf-review-pack': '/tools/pdf-workflows',
 '/blog/print-a-lecture-handout-with-four-pages-per-sheet': '/tools/pages-per-sheet',
 '/blog/privacy-scanner-common-problems-and-how-to-fix-them': '/tools/privacy-scanner',
 '/blog/protect-a-pdf-with-an-opening-password': '/tools/protect-pdf',
 '/blog/protect-pdf-common-problems-and-how-to-fix-them': '/tools/protect-pdf',
 '/blog/read-a-long-pdf-with-search-and-continuous-scrolling': '/tools/pdf-reader',
 '/blog/read-aloud-common-problems-and-how-to-fix-them': '/tools/read-aloud',
 '/blog/reading-layout-preference-common-problems-and-how-to-fix-them': '/tools/reader-layout',
 '/blog/redact-pdf-common-problems-and-how-to-fix-them': '/tools/redact-pdf',
 '/blog/remove-a-known-opening-password-from-your-own-pdf-copy': '/tools/unlock-pdf',
 '/blog/remove-an-outdated-reader-outline-from-a-report': '/tools/remove-bookmarks',
 '/blog/remove-annotations-common-problems-and-how-to-fix-them': '/tools/remove-pdf-annotations',
 '/blog/remove-bookmarks-common-problems-and-how-to-fix-them': '/tools/remove-bookmarks',
 '/blog/remove-clickable-pdf-links-while-keeping-readable-text': '/tools/remove-pdf-links',
 '/blog/remove-embedded-files-common-problems-and-how-to-fix-them': '/tools/remove-embedded-files',
 '/blog/remove-metadata-common-problems-and-how-to-fix-them': '/tools/remove-pdf-metadata',
 '/blog/remove-password-common-problems-and-how-to-fix-them': '/tools/unlock-pdf',
 '/blog/remove-pdf-links-common-problems-and-how-to-fix-them': '/tools/remove-pdf-links',
 '/blog/remove-sensitive-information': '/tools/redact-pdf',
 '/blog/remove-unwanted-pdf-pages': '/tools/delete-pdf-pages',
 '/blog/repair-readable-pdf-common-problems-and-how-to-fix-them': '/tools/resave-pdf',
 '/blog/resize-to-a4-common-problems-and-how-to-fix-them': '/tools/resize-pages',
 '/blog/reverse-pages-common-problems-and-how-to-fix-them': '/tools/reverse-pages',
 '/blog/review-privacy-warnings-before-sharing-a-pdf': '/tools/privacy-scanner',
 '/blog/rotate-pdf-common-problems-and-how-to-fix-them': '/tools/rotate-pdf',
 '/blog/save-only-selected-pages': '/tools/split-pdf',
 '/blog/scan-to-pdf-common-problems-and-how-to-fix-them': '/tools/scan-to-pdf',
 '/blog/searchable-pdf-ocr-common-problems-and-how-to-fix-them': '/tools/ocr-pdf',
 '/blog/separate-a-bookmarked-manual-into-chapter-pdfs': '/tools/split-by-chapters',
 '/blog/separate-a-side-by-side-book-scan-into-reading-pages': '/tools/split-pdf-in-half',
 '/blog/set-a-preferred-two-column-pdf-reading-layout': '/tools/reader-layout',
 '/blog/share-a-report-without-its-embedded-companion-files': '/tools/remove-embedded-files',
 '/blog/sign-a-pdf-without-printing': '/tools/sign-pdf',
 '/blog/sign-pdf-common-problems-and-how-to-fix-them': '/tools/sign-pdf',
 '/blog/split-by-chapters-common-problems-and-how-to-fix-them': '/tools/split-by-chapters',
 '/blog/split-every-page-common-problems-and-how-to-fix-them': '/tools/split-every-page',
 '/blog/split-pages-in-half-common-problems-and-how-to-fix-them': '/tools/split-pdf-in-half',
 '/blog/split-pdf-common-problems-and-how-to-fix-them': '/tools/split-pdf',
 '/blog/spreadsheet-to-pdf-common-problems-and-how-to-fix-them': '/tools/spreadsheet-to-pdf',
 '/blog/text-to-pdf-common-problems-and-how-to-fix-them': '/tools/create-pdf',
 '/blog/the-weekly-pdf-workflow-i-stopped-doing-by-hand': '/tools/pdf-workflows',
 '/blog/trim-white-scanner-borders-without-cutting-the-text': '/tools/crop-margins',
 '/blog/turn-a-plain-text-letter-into-a-readable-pdf': '/tools/create-pdf',
 '/blog/turn-pdf-text-into-a-readable-html-draft': '/tools/pdf-to-html',
 '/blog/turn-receipt-photos-into-a-pdf': '/tools/images-to-pdf',
 '/blog/turn-typed-revision-notes-into-handwritten-style-pages': '/tools/pdf-to-handwriting',
 '/blog/why-a-pdf-spreadsheet-needs-review': '/tools/pdf-to-spreadsheet',
 '/blog/why-pdf-studio-never-uploads-your-files': '/tools/privacy-scanner',
 '/blog/word-to-pdf-common-problems-and-how-to-fix-them': '/tools/word-to-pdf',
};

/** Resolve legacy public links in one permanent hop, without losing queries. */
export function canonicalPublicPath(path: string): string {
 let clean=path==='/'?path:path.replace(/\/+$/,'');
 // Stage-one catalogue cut: retired pages that still deserve a reader go straight to the page that does the job.
 const cut=catalogueCutEnabled?retiredRedirects[clean]:undefined;
 if(cut)return cut;
 // Accept encoded colons only when they match an explicitly verified address.
 const historical=clean.replace(/%3a/gi,':');
 if(recoverableMetadataPaths.has(historical))clean=historical.slice(0,historical.lastIndexOf(':'));
 const match=clean.match(/^\/(tools|guides)\/([^/]+)$/);
 if(match){
  const [,section,slug]=match;
  if(section==='tools'&&['html-to-pdf','powerpoint-to-pdf'].includes(slug))return '/guides/'+slug;
  return '/'+section+'/'+(canonicalToolRoutes[slug]??slug);
 }
 if(clean==='/prove-it')return '/check-it-yourself';
 const blog=blogRedirects[clean];
 if(blog)return blog;
 if(clean==='/lab/sketch-pdf')return '/tools/sketch-over-pdf';
 if(clean==='/creative/pdf-to-handwriting')return '/tools/pdf-to-handwriting';
 if(/^\/creative\/(text-to-handwriting|notebook-maker|handwriting-practice)$/.test(clean))return clean.replace('/creative/','/lab/');
 return clean;
}

export function canonicalPublicRedirect(request: Request): URL | null {
 if(!['GET','HEAD'].includes(request.method))return null;
 const original=new URL(request.url);
 if(original.pathname==='/api'||original.pathname.startsWith('/api/'))return null;
 const canonical=new URL(original);
 canonical.pathname=canonicalPublicPath(canonical.pathname);
 if(['pdf-studio.in','www.pdf-studio.in'].includes(canonical.hostname)||canonical.hostname.endsWith('.workers.dev')){
  canonical.hostname='pdf-studio.in';
  canonical.protocol='https:';
 }
 return canonical.href===original.href?null:canonical;
}
