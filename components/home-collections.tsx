'use client';
import {DocumentFormat, DocumentFormatPair, type DocumentFormatName} from './document-format';
import type {HomeTool} from '@/lib/home-catalog';
import {useState, type MouseEvent} from 'react';
import {FileText} from 'lucide-react';
import {utilityHref} from '@/lib/utility-groups';
import {findFeaturedTool, homeTools, pdfEntries} from '@/lib/home-catalog';
import {isRetiredPath} from '@/lib/retired-catalogue';
import Link from '@/components/browser-link';
import {StudioGlyph} from './studio-glyph';

const pdf = (id: string) => pdfEntries.find(item => item.pdfId === id)!.href;
const conversions = {
  PDF: [['Word document', 'DOCX', pdf('word'), 'Turn a PDF into an editable document.'], ['Excel workbook', 'XLSX', pdf('xlsx'), 'Pull tables into a spreadsheet.'],
    ['PowerPoint slides', 'PPTX', pdf('pptx'), 'Rebuild pages as slides.'], ['JPEG images', 'JPG', pdf('jpg'), 'Save each page as an image.'],
    ['Plain text','TXT',pdf('text'),'Extract selectable text.'],['PNG images','PNG',pdf('png'),'Render pages as lossless images.'],
    ['EPUB book','EPUB',pdf('epub'),'Convert text for an e-reader.'],['Markdown','MD',pdf('pdf-to-markdown'),'Export structured text.']],
  Word: [['Word text to PDF', 'PDF', pdf('docx'), 'Convert document text into a clean PDF.'],
    ['Structured Word to PDF','PDF','/utilities/docx-structured-to-pdf','Keep supported headings and tables.'],['Word to Markdown','MD','/utilities/docx-to-markdown','Export paragraphs, headings and tables.']],
  Excel: [['Spreadsheet to PDF', 'PDF', pdf('sheet'), 'Turn a sheet into a printable PDF.'],['Excel to CSV','CSV','/utilities/xlsx-stored-values-to-csv','Export stored worksheet values.']],
  Images: [['Images to PDF','PDF',pdf('images'),'Combine your photos in page order.'],['Scan to PDF','PDF',pdf('scan'),'Make a document from page photos.'],
    ['Photos to PowerPoint','PPTX','/utilities/photos-to-powerpoint','Put each PNG or JPEG on its own slide.']],
  Markdown: [['Markdown to Word','DOCX','/utilities/markdown-to-docx','Make editable headings, paragraphs and simple lists.'],
    ['Markdown to PDF','PDF',pdf('markdown'),'Turn headings and lists into a clean PDF.']],
  CSV: [['CSV to Markdown table','MD','/utilities/csv-to-markdown-table','Turn rows into a Markdown table.']],
  PowerPoint: [['Slide layout to PDF','PDF','/utilities/pptx-visual-to-pdf','Render supported slides locally.'],['Slide text to PDF', 'PDF', '/utilities/pptx-text-to-pdf', 'Convert slide text into a PDF.'],
    ['Export with slide layout', 'Guide', '/guides/powerpoint-to-pdf', 'Keep your slide layout when exporting.']],
};
const sources = {PDF: 'PDF', Word: 'DOCX', Excel: 'XLSX', PowerPoint: 'PPTX', Images:'Images', Markdown:'MD', CSV:'CSV'} as const;
type Format = keyof typeof conversions;
export function DocumentConverters({onOpen}:{onOpen:(event:MouseEvent<HTMLAnchorElement>,tool:HomeTool)=>void}) {
  const [format, setFormat] = useState<Format>('PDF');
  return <section className="desk-converters" aria-labelledby="converters-heading">
    <div className="conversion-head">
      <div className="conversion-intro"><FileText size={26} aria-hidden="true"/>
        <div><h2 id="converters-heading">Document converters</h2><p>Choose your starting format, then pick an output.</p></div>
      </div>
      <div className="format-picks" role="group" aria-label="Starting format">
        {(Object.keys(conversions) as Format[]).map(key =>
          <button key={key} aria-pressed={format === key} onClick={() => setFormat(key)}><DocumentFormat format={sources[key]}/>{key}</button>)}
      </div>
    </div>
    <div className="conversion-links" role="region" aria-label={format==='PDF'?'Convert a PDF':'Convert from '+format}>{conversions[format].filter(([, , href]) => !isRetiredPath(href)).map(([label, type, href, note]) =>
      <a key={href} href={utilityHref(href)} onClick={event=>{
        const tool=findFeaturedTool(href);
        if(tool) onOpen(event,tool);
      }}>
        <DocumentFormatPair source={sources[format]} target={type as DocumentFormatName}/>
        <span className="conversion-copy"><b>{label}</b><small>{note}</small></span>

      </a>)}</div>
  </section>;
}

const popularHrefs = [pdf('rotate'), pdf('organize'), '/tools/edit-pdf-text', '/tools/add-watermark',
  pdf('ocr'), '/tools/redact-pdf', '/lab/image-compressor', '/lab/image-crop',
  '/media/video-frame-capture', '/utilities/word-counter', '/utilities/sip-calculator', '/lab/giant-poster'];
/* A curated set shown under the FAQ, so the page ends on useful tools instead of empty space. */
export function HomeMoreTools() {
  const picks = popularHrefs.flatMap(href => homeTools.find(tool => tool.href === href) ?? []);
  return <div className="tool-desk single-navigation more-tools-wrap"><section className="desk-more-tools" aria-labelledby="more-tools-heading">
    <div className="desk-section-head"><h2 id="more-tools-heading">More tools people use</h2>
      <Link href="/tools">Browse PDF tools</Link></div>
    <div className="desk-cards">{picks.map(item => {
      const id=item.pdfId??item.href.split('/').at(-1)!;
      return <article key={item.href} className="desk-card" data-collection={item.collection}>
        <a href={item.href}><StudioGlyph id={id} category={item.collection} size={40}/>

          <h3>{item.title}</h3><p>{item.description}</p></a>
      </article>;
    })}</div>
  </section></div>;
}
