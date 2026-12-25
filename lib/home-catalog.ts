import {exportTools} from './export-tools';
import {isUtilityPage,utilityHref} from './utility-groups';
import {workshopTools} from './workshop-catalog';
import {localDesignTools} from './local-design-info';
import {imageProofTools} from './image-proof-info';
import {tools, type Tool} from './tools';
import {seoTools} from './seo-tools';
import {canonicalPublicPath} from './canonical-routes';
import {isRetiredToolPath} from './retired-tool-paths.ts';
import {isPermanentlyRemovedPath} from './permanently-removed';
import {searchToolsDetailed} from './tool-search';
import {filenameAudit} from './filename-collision-audit';
import {folderInspector} from './folder-inspector';
import {xlsxInventory} from './xlsx-inventory-info';
import {everydayTools, fileTools, searchEverydayTools, searchFileTools} from './tool-catalog';
import {qrGenerator} from './qr-generator-info';
import {csvChart} from './csv-chart-info';
import {markdownPngTool} from './markdown-png-guides';
import {textFaviconTool} from './text-favicon-guides';
import {colorWorkshopTools} from './color-workshop-info';
import {imageCompareTool} from './image-compare-info';
import {csvFieldCompare,zipManifestCompare} from './local-comparisons-info';
import {csvKeyReconcile} from './csv-key-reconcile-info';
import {qrLabelSheet} from './qr-label-sheet-info';
import {linearBarcodeTool} from './linear-barcode-info';
import {retailSheetTool} from './retail-label-info';
import {qrScanner} from './qr-scanner';
import {seatingTool} from './exam-seating-info';
import {classroomSheets} from './classroom-sheet-info';
import {omrSheet} from './omr-sheet-info';
import {findLabEntries, labEntries} from './lab-studios';
import {audioTools} from './audio-tools';
import {videoTools} from './video-tools';
import {scientificTool, searchScientificTool} from './scientific-calculator';
import {planningTools} from './planning-tools';
import {archiveTools} from './archive-tools';
import {rentReceiptTool} from './rent-receipt-info';
import {expenseReportTool} from './expense-report-info';
import {salarySlipTool} from './salary-slip-info';
import {businessDocuments} from './business-documents';

export const collections = {
  pdf: {label: 'PDF tools', href: '/tools'},
  image: {label: 'Image tools', href: '/lab/image-studio'},
  utilities: {label: 'Everyday utilities', href: '/utilities'},
  planning: {label: 'Planning tools', href: '/planning'},
  media: {label: 'Audio & video', href: '/media'},
  creative: {label: 'Creative tools', href: '/lab/creative-studio'},
  archives: {label: 'ZIP & archive tools', href: '/archives'},
  business: {label: 'Business documents', href: '/business'},
} as const;
export type Collection = keyof typeof collections;
type NamedTool = {slug: string; title: string; description: string};
export type HomeTool = {href: string; title: string; description: string; collection: Collection; pdfId?: string};

const seoPaths = new Map<string, string>();
for (const page of seoTools) {
  if (!seoPaths.has(page.id)) seoPaths.set(page.id, page.slug);
}
export function pdfHref(tool: Tool) {
  return canonicalPublicPath('/tools/' + (seoPaths.get(tool.id) ?? tool.id));
}
const entry = (tool: NamedTool, collection: Collection, prefix: string): HomeTool => ({
  title: tool.title, description: tool.description, collection, href: prefix + tool.slug,
});
export const pdfEntries: HomeTool[] = tools.map(tool => ({
  title: tool.name, description: tool.description, collection: 'pdf', href: pdfHref(tool), pdfId: tool.id,
}));
const categoryTools = [
  entry({slug:'sort-scanned-documents',title:'Sort Scanned Documents',description:'Split a mixed pile of scans into one PDF per document, typed and named from the pages.'},'pdf','/tools/'),
  entry({slug:'deskew-pdf',title:'Deskew PDF',description:'Straighten crooked scanned pages before OCR. Detect tilt and fine-tune each page.'},'pdf','/tools/'),
  ...workshopTools.map(t=>entry(t,'utilities','/utilities/')),
  entry({slug:'convert',title:'Universal Converter',description:'Choose formats or drop files. Convert documents, HEIC photos and spreadsheets. Trim audio, resize videos and export MP3 or MP4 locally.'}, 'pdf', '/'),
  entry({slug:'read',title:'PDF Studio Reader',description:'Read PDF, EPUB, DOCX, TXT, comics and more with auto-scroll, themes, OCR and notes.'}, 'pdf', '/'),
  entry({
    slug: 'pdf-reading-order-review',
    title: 'PDF Reading Order Review',
    description: 'Compare extracted PDF text order with tag-tree order on your device.',
  }, 'pdf', '/tools/'),
  entry(qrScanner, 'utilities', '/utilities/'),
  entry(linearBarcodeTool, 'utilities', '/utilities/'),
  entry(retailSheetTool, 'utilities', '/utilities/'),
  entry(seatingTool, 'utilities', '/utilities/'),
  entry(filenameAudit, 'utilities', '/utilities/'),
  entry(folderInspector, 'utilities', '/utilities/'),
  entry(xlsxInventory, 'utilities', '/utilities/'),
  entry(omrSheet, 'utilities', '/utilities/'),
  ...classroomSheets.map(tool=>entry(tool, 'utilities', '/utilities/')),
  ...localDesignTools.map(tool=>entry(tool, 'utilities', '/utilities/')),
  entry(csvChart, 'utilities', '/utilities/'),
  entry(csvFieldCompare, 'utilities', '/utilities/'),
  entry(zipManifestCompare, 'utilities', '/utilities/'),
  entry(csvKeyReconcile, 'utilities', '/utilities/'),
  entry(markdownPngTool, 'utilities', '/utilities/'),
  entry(textFaviconTool, 'utilities', '/utilities/'),
  entry(imageCompareTool, 'utilities', '/utilities/'),
  ...imageProofTools.map(tool=>entry(tool,'utilities','/utilities/')),
  ...colorWorkshopTools.map(tool=>entry(tool,'utilities','/utilities/')),
  entry(qrGenerator, 'utilities', '/utilities/'),
  entry(qrLabelSheet, 'utilities', '/utilities/'),
  ...archiveTools.map(t => entry(t, 'archives', '/archives/')),
  entry(salarySlipTool, 'business', '/business/'),
  entry(expenseReportTool, 'business', '/business/'),
  entry(rentReceiptTool, 'business', '/business/'),
  ...businessDocuments.map(t => entry(t, 'business', '/business/')),
  ...planningTools.map(t => entry(t, 'planning', '/planning/')),
  ...[...audioTools, ...videoTools].map(t => entry(t, 'media', '/media/')),
];
const entries: HomeTool[] = [
  ...pdfEntries,
  ...labEntries.filter(t => t.kind === 'tool').map((t): HomeTool => ({
    href: canonicalPublicPath(t.href), title: t.title, description: t.description,
    collection: t.studio === 'images' ? 'image' : 'creative',
  })),
  ...[...everydayTools, ...fileTools, scientificTool].map(t => entry(t, 'utilities', '/utilities/')),
  ...categoryTools,
];
const byHref = new Map<string, HomeTool>();
for (const tool of entries) if (!byHref.has(tool.href)) byHref.set(tool.href, tool);
// Retired pages stay in the catalogue data but never appear in a generated listing.
/** Live pages that are not catalogue cards. The homepage search can find them;
 * every generated listing stays exactly as it is. */
const searchOnlyHome: HomeTool[] = [
 {href:'/export',title:'Export Hub',description:'International trade documents and shipment tools',collection:'business'},
 ...exportTools.map(t=>entry(t,'business','/export/')),
 {href: '/tools/pdf-inspector', title: 'PDF Inspector', description: 'Inspect a PDF structure, fonts, images and metadata.', collection: 'pdf'},
 {href: '/heic-to-jpg', title: 'HEIC to JPG', description: 'Turn iPhone HEIC and HEIF photos into JPG files that open anywhere.', collection: 'image'},
 {href: '/heic-to-pdf', title: 'HEIC to PDF', description: 'iPhone HEIC photos into one PDF, on A4, Letter or their own size.', collection: 'image'},
];
const searchByHref = new Map(byHref);
for (const tool of searchOnlyHome) if (!searchByHref.has(tool.href)) searchByHref.set(tool.href, tool);
export const homeTools = [...byHref.values()].filter(tool => !isRetiredToolPath(tool.href) && !isPermanentlyRemovedPath(tool.href) &&
  (!tool.href.startsWith('/utilities/') || isUtilityPage(tool.href.slice('/utilities/'.length))));
const featuredHrefs = [
  '/tools/edit-pdf-text', '/tools/merge-pdf', '/tools/compress-pdf', '/convert', '/tools/pdf-to-word', '/read',
  ...pdfEntries.filter(t=>t.pdfId==='edit').map(t=>t.href), '/tools/sign-pdf','/tools/images-to-pdf','/lab/image-resizer',
  '/tools/split-pdf','/utilities/json-formatter', '/media/video-to-gif', '/planning/weighted-grade',
];
// A featured page that leaves the catalogue drops its card; it must not fail the module.
export const featuredTools = featuredHrefs.flatMap(href => { const tool = byHref.get(href); return tool ? [tool] : []; });
export function findFeaturedTool(href: string) {
  if(isPermanentlyRemovedPath(href)||isRetiredToolPath(href))return;
  const tool=byHref.get(href);
  return tool && {...tool,href:utilityHref(tool.href)};
}

// Starred tasks keep their pre-migration identifiers in local storage.
export function savedToolKey(tool:HomeTool){
  const preset=tool.href.match(/^\/utilities\/[a-z0-9-]+#mode-([a-z0-9-]+)$/);
  return tool.pdfId??(preset?'/utilities/'+preset[1]:tool.href);
}
export function findSavedTool(id:string){
  if(id.startsWith('/utilities/')&&!isRetiredToolPath(id))return findFeaturedTool(id);
  return homeTools.find(tool=>savedToolKey(tool)===id);
}

export function findHomeTools(query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  const words = term.split(/\s+/);
  // A form upload query often contains an arbitrary target such as “47kb”.
  const photo = /\b(?:images?|photos?|pictures?|signatures?|jpe?g|png|webp)\b/.test(term);
  const size = /(?:\d\s*|\b)(?:kb|kilobytes?)\b|\b(?:exact|target)\b|\bsize (?:reducer|limit)\b/.test(term);
  const skew = /\b(?:de-?skew|deskewing)\b/.test(term) ||
    (/\b(?:crooked|tilted|straighten|skewed)\b/.test(term) && /\b(?:pdfs?|scans?|scanned)\b/.test(term));
  const preferred = skew ? '/tools/deskew-pdf' : photo && size && !/\bpdf\b/.test(term) ? '/lab/image-size-reducer' : undefined;
  const hrefs = new Set([
    ...(preferred ? [preferred] : []),
    ...searchToolsDetailed(term).tools.map(pdfHref),
    ...searchEverydayTools(term).map(t => '/utilities/' + t.slug),
    ...searchScientificTool(term).map(t => '/utilities/' + t.slug),
    ...searchFileTools(term).map(t => '/utilities/' + t.slug),
    ...findLabEntries(term).filter(t => t.kind === 'tool').map(t => canonicalPublicPath(t.href)),
    ...categoryTools.filter(t => words.every(w => (t.title + ' ' + t.description + ' ' + t.href).toLowerCase().includes(w))).map(t => t.href),
    ...searchOnlyHome.filter(t => words.every(w => (t.title + ' ' + t.description + ' ' + t.href).toLowerCase().includes(w))).map(t => t.href),
  ]);
  const matches = [...hrefs].map(href => searchByHref.get(href)).filter((t): t is HomeTool => !!t && !isPermanentlyRemovedPath(t.href) && !isRetiredToolPath(t.href));
  const rank = (t: HomeTool) => {
    if (t.href === preferred) return -1;
    const title = t.title.toLowerCase();
    const slug = t.href.split('/').pop();
    if (slug === words.join('-')) return 0;
    if (title === term || t.href.endsWith('/' + term)) return 0;
    if (title.startsWith(term)) return 1;
    return title.includes(term) ? 2 : 3;
  };
  return matches.sort((a, b) => rank(a) - rank(b)).map(tool=>({...tool,href:utilityHref(tool.href)}));
}
