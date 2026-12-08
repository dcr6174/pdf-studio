'use client';
import {useState} from 'react';
import {ArrowRight, ArrowUpRight, AudioLines, Braces, Calculator, FileStack, FileText, ImageIcon, Palette} from 'lucide-react';
import {collections, pdfEntries} from '@/lib/home-catalog';
import {canonicalPublicPath} from '@/lib/canonical-routes';

const pdf = (id: string) => pdfEntries.find(item => item.pdfId === id)!.href;
const conversions = {
  PDF: [['Word document', 'DOCX', pdf('word')], ['Excel workbook', 'XLSX', pdf('xlsx')],
    ['PowerPoint slides', 'PPTX', pdf('pptx')], ['JPEG images', 'JPG', pdf('jpg')]],
  Word: [['Word text to PDF', 'PDF', pdf('docx')]],
  Excel: [['Spreadsheet to PDF', 'PDF', pdf('sheet')]],
  PowerPoint: [['Slide text to PDF', 'PDF', '/utilities/pptx-text-to-pdf'],
    ['Export with slide layout', 'Guide', '/guides/powerpoint-to-pdf']],
};
type Format = keyof typeof conversions;
export function DocumentConverters() {
  const [format, setFormat] = useState<Format>('PDF');
  return <section className="desk-converters" aria-labelledby="converters-heading">
    <div className="conversion-intro"><FileText size={22} aria-hidden="true"/>
      <h2 id="converters-heading">Document converters</h2><p>Choose your starting format, then pick an output.</p>
    </div>
    <div className="conversion-body">
      <div className="format-picks" role="group" aria-label="Starting format">
        {(Object.keys(conversions) as Format[]).map(key =>
          <button key={key} aria-pressed={format === key} onClick={() => setFormat(key)}>{key}</button>)}
      </div>
      <div className="conversion-links">{conversions[format].map(([label, type, href]) =>
        <a key={href} href={href}>{label}<small>{type}</small><ArrowRight size={14} aria-hidden="true"/></a>)}</div>
    </div>
  </section>;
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
