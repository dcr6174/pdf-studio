'use client';
import {DocumentFormatPair, type DocumentFormatName} from './document-format';
import type {HomeTool} from '@/lib/home-catalog';
import {useState, type MouseEvent} from 'react';
import {ArrowRight, ArrowUpRight, AudioLines, Braces, Calculator, FileStack, FileText, ImageIcon, Palette} from 'lucide-react';
import {collections, homeTools, pdfEntries} from '@/lib/home-catalog';
import Link from '@/components/browser-link';
import {ToolThumb} from './tool-thumb';
import {toolIcons} from '@/lib/tool-icons';
import {canonicalPublicPath} from '@/lib/canonical-routes';

const pdf = (id: string) => pdfEntries.find(item => item.pdfId === id)!.href;
const conversions = {
  PDF: [['Word document', 'DOCX', pdf('word'), 'Turn a PDF into an editable document.'], ['Excel workbook', 'XLSX', pdf('xlsx'), 'Pull tables into a spreadsheet.'],
    ['PowerPoint slides', 'PPTX', pdf('pptx'), 'Rebuild pages as slides.'], ['JPEG images', 'JPG', pdf('jpg'), 'Save each page as an image.']],
  Word: [['Word text to PDF', 'PDF', pdf('docx'), 'Convert document text into a clean PDF.']],
  Excel: [['Spreadsheet to PDF', 'PDF', pdf('sheet'), 'Turn a sheet into a printable PDF.']],
  PowerPoint: [['Slide text to PDF', 'PDF', '/utilities/pptx-text-to-pdf', 'Convert slide text into a PDF.'],
    ['Export with slide layout', 'Guide', '/guides/powerpoint-to-pdf', 'Keep your slide layout when exporting.']],
};
const sources = {PDF: 'PDF', Word: 'DOCX', Excel: 'XLSX', PowerPoint: 'PPTX'} as const;
type Format = keyof typeof conversions;
export function DocumentConverters() {
  const [format, setFormat] = useState<Format>('PDF');
  return <section className="desk-converters" aria-labelledby="converters-heading">
    <div className="conversion-head">
      <div className="conversion-intro"><FileText size={26} aria-hidden="true"/>
        <div><h2 id="converters-heading">Document converters</h2><p>Choose your starting format, then pick an output.</p></div>
      </div>
      <div className="format-picks" role="group" aria-label="Starting format">
        {(Object.keys(conversions) as Format[]).map(key =>
          <button key={key} aria-pressed={format === key} onClick={() => setFormat(key)}>{key}</button>)}
      </div>
    </div>
    <div className="conversion-links">{conversions[format].map(([label, type, href, note]) =>
      <a key={href} href={href}>
        <DocumentFormatPair source={sources[format]} target={type as DocumentFormatName}/>
        <span className="conversion-copy"><b>{label}</b><small>{note}</small></span>
        <ArrowRight size={18} aria-hidden="true"/>
      </a>)}</div>
  </section>;
}

const popularHrefs = ['/tools/sign-pdf', '/tools/split-pdf', '/tools/edit-pdf-text', '/tools/add-watermark',
  '/tools/images-to-pdf', '/tools/redact-pdf', '/lab/image-compressor', '/lab/image-crop',
  '/media/video-frame-capture', '/utilities/word-counter', '/utilities/sip-calculator', '/lab/giant-poster'];
const collectionIcons = {pdf: FileStack, image: ImageIcon, utilities: Braces, media: AudioLines, planning: Calculator, creative: Palette, archives: FileStack, business: FileText};
/* A curated set shown under the FAQ, so the page ends on useful tools instead of empty space. */
export function HomeMoreTools() {
  const picks = popularHrefs.flatMap(href => homeTools.find(tool => tool.href === href) ?? []);
  return <div className="tool-desk single-navigation more-tools-wrap"><section className="desk-more-tools" aria-labelledby="more-tools-heading">
    <div className="desk-section-head"><h2 id="more-tools-heading">More tools people use</h2>
      <Link href="/tools">Browse all tools <ArrowUpRight size={15} aria-hidden="true"/></Link></div>
    <div className="desk-cards">{picks.map(item => {
      const Icon = (item.pdfId ? toolIcons[item.pdfId] : undefined) ?? collectionIcons[item.collection];
      return <article key={item.href} className="desk-card" data-collection={item.collection}>
        <a href={item.href}><ToolThumb Icon={Icon} size={20}/>
          <span className="desk-card-meta">{collections[item.collection].label}</span>
          <h3>{item.title}</h3><p>{item.description}</p></a>
      </article>;
    })}</div>
  </section></div>;
}

const groups = [
  ['pdf', FileStack, [['Merge PDFs', pdf('merge')], ['Compress PDF', pdf('compress')], ['Split PDF', pdf('split')]]],
  ['image', ImageIcon, [['Resize an image', '/lab/image-resizer'], ['Crop an image', '/lab/image-crop'], ['Compress images', '/lab/image-compressor']]],
  ['media', AudioLines, [['Trim WAV audio', '/media/wav-trim'], ['Turn video into a GIF', '/media/video-to-gif'], ['Extract a video frame', '/media/video-frame-capture']]],
  ['utilities', Braces, [['Count words', '/utilities/word-counter'], ['Format JSON', '/utilities/json-formatter'], ['Check color contrast', '/utilities/color-contrast']]],
  ['planning', Calculator, [['Scientific calculator', '/utilities/premium-scientific-calculator'], ['Estimate SIP growth', '/utilities/sip-calculator'], ['Calculate a weighted grade', '/planning/weighted-grade']]],
  ['creative', Palette, [['Make a printable poster', '/lab/giant-poster'], ['Make flashcards', '/lab/printable-flashcards'], ['Make a coloring page', '/lab/photo-coloring-page']]],
] as const;

export function CollectionDirectory() {
  return <section className="desk-collections" aria-labelledby="collections-heading">
    <h2 id="collections-heading">Browse by collection</h2>
    <div className="collection-grid">{groups.map(([id, Icon, links]) =>
      <div className="collection-block" key={id} data-collection={id}>
        <h3><a href={collections[id].href}><Icon size={19} aria-hidden="true"/>
          {collections[id].label}<ArrowUpRight size={14} aria-hidden="true"/></a></h3>
        {links.map(([name, href]) => <a key={name} href={canonicalPublicPath(href)}>{name}</a>)}
      </div>)}</div>
  </section>;
}

export function ConversionShortcuts({onOpen}: {onOpen: (event: MouseEvent<HTMLAnchorElement>, tool: HomeTool) => void}) {
  return <section className="conversion-shortcuts" aria-label="Convert a PDF">
    <h2>Convert a PDF</h2>
    {conversions.PDF.map(([label, format, href]) => {
      const tool = pdfEntries.find(entry => entry.href === href)!;
      return <a href={href} key={href} onClick={event => onOpen(event, tool)}>
        <DocumentFormatPair source="PDF" target={format as DocumentFormatName}/>
        <strong>{label}</strong><ArrowUpRight size={18}/>
      </a>;
    })}
  </section>;
}
