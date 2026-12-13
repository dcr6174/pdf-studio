import {StudioGlyph} from './studio-glyph';
import {ArrowRight, BookOpen, Braces, Code, FileText, Image, Presentation, Table2} from 'lucide-react';
import './document-format.css';

const formats = {
  PDF: FileText, DOCX: FileText, XLSX: Table2, PPTX: Presentation, JPG: Image, PNG: Image,
  'Images': Image, HTML: Code, EPUB: BookOpen, CSV: Table2, TXT: FileText, MD: Code,
  JSON: Braces, Guide: BookOpen,
};

export type DocumentFormatName = keyof typeof formats;

const pairs: Record<string, readonly [DocumentFormatName, DocumentFormatName]> = {
  'pptx-visual-to-pdf': ['PPTX', 'PDF'], 'docx-structured-to-pdf': ['DOCX', 'PDF'],
  'docx-to-markdown': ['DOCX', 'MD'], 'xlsx-stored-values-to-csv': ['XLSX', 'CSV'],
  scan:['Images','PDF'], word: ['PDF', 'DOCX'], xlsx: ['PDF', 'XLSX'], pptx: ['PDF', 'PPTX'],
  jpg: ['PDF', 'JPG'], png: ['PDF', 'PNG'], images: ['Images', 'PDF'],
  docx: ['DOCX', 'PDF'], sheet: ['XLSX', 'PDF'], 'pptx-text-to-pdf': ['PPTX', 'PDF'],
  html: ['PDF', 'HTML'], epub: ['PDF', 'EPUB'], ebook: ['EPUB', 'PDF'],
  csv: ['PDF', 'CSV'], text: ['PDF', 'TXT'], create: ['TXT', 'PDF'],
  markdown: ['MD', 'PDF'], 'pdf-to-markdown': ['PDF', 'MD'], 'pdf-to-json': ['PDF', 'JSON'],
  'extract-pdf-images': ['PDF', 'PNG'],
};

export function getDocumentFormats(id: string) {
  return Object.hasOwn(pairs, id) ? pairs[id] : undefined;
}

export function DocumentFormat({format}: {format: DocumentFormatName}) {
  const Icon = formats[format];
  const letter = ({DOCX:'W',XLSX:'X',PPTX:'P'} as Partial<Record<DocumentFormatName,string>>)[format];
  return <span className="document-format" data-format={format} aria-hidden="true">
    {letter?<strong>{letter}</strong>:<Icon size={21} strokeWidth={1.8}/>}<span>{format}</span>
  </span>;
}

export function DocumentFormatPair({source, target}: {source: DocumentFormatName; target: DocumentFormatName}) {
  return <span className="document-format-pair" aria-hidden="true">
    <DocumentFormat format={source}/><ArrowRight size={15}/><DocumentFormat format={target}/>
  </span>;
}

export function ToolDocumentFormats({id}: {id: string}) {
  if(id==='create'||id==='markdown')return <StudioGlyph id={id} size={40}/>;
  const pair = getDocumentFormats(id);
  if(pair)return <DocumentFormatPair source={pair[0]} target={pair[1]}/>;
  if(id==='workflow'||id==='create-form')return null;
  return <span className="entry-art" style={{display:"none"}}><StudioGlyph id={id} size={42}/></span>;
}
