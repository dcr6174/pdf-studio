import type {CSSProperties} from 'react';
import {
  Archive, AudioLines, BadgePercent, Barcode, Braces, CalendarDays, Calculator, ChartColumn, Clock, Code2,
  Crop, FileText, Film, Fingerprint, GraduationCap, Image, Link, LockKeyhole, Maximize2, Minimize2, Music,
  CaseUpper,CaseLower,CaseSensitive,Heading,LetterText, ListOrdered,AlignLeft,ArrowDownAZ,ArrowUpDown,TextCursorInput,WrapText,RemoveFormatting,CopyMinus,
  Network, Palette, PenLine, Play, QrCode, ReceiptText, Ruler, ScanText, Scissors, Search, Signature, Table2,
  Thermometer, Type, Video, WandSparkles, Waves,
} from 'lucide-react';
import {toolIcons} from '@/lib/tool-icons';
import './studio-glyph.css';

const symbols: [RegExp, typeof Type][] = [
  [/qr-/, QrCode], [/barcode/, Barcode], [/temperature|celsius|fahrenheit|kelvin/, Thermometer],
  [/json|yaml/, Braces], [/csv|excel|xlsx|spreadsheet/, Table2], [/hash|sha-|fingerprint/, Fingerprint],
  [/url|link/, Link], [/tempo|music/, Music], [/wave|peak|stereo/, Waves], [/audio|wav/, AudioLines],
  [/video-to-gif/, Play], [/video-frame/, Film], [/video/, Video], [/crop/, Crop], [/resize/, Maximize2],
  [/compress/, Minimize2], [/image|png|jpeg|gif|webp|photo/, Image], [/color|colour|palette|contrast|design/, Palette],
  [/hour|minute|time|duration/, Clock], [/date|calendar|weekday/, CalendarDays],
  [/encrypt|password|privacy|security/, LockKeyhole], [/network|ipv[46]|subnet/, Network],
  [/text|word|font|case/, Type], [/length|meter|inch|feet|conversion/, Ruler],
  [/statistic|chart|median|mean/, ChartColumn], [/developer|code|html/, Code2],
  [/percent|gst|discount/, BadgePercent], [/grade|exam|student/, GraduationCap],
  [/invoice|salary|receipt|expense/, ReceiptText], [/zip|archive/, Archive],
  [/calculator|tax|interest|price|planning/, Calculator], [/search|seo/, Search], [/ocr|scan/, ScanText],
  [/creative|poster|flashcard/, WandSparkles],
];
const presets:Record<string,[number,typeof Type, string?]>={
  uppercase:[194,CaseUpper],lowercase:[331,CaseLower],'title-case':[225,Heading],'sentence-case':[173,CaseSensitive],
  'line-counter':[319,ListOrdered],'word-counter':[198,LetterText],'character-counter':[262,TextCursorInput],
  'sort-lines':[219,ArrowDownAZ],'remove-duplicate-lines':[338,CopyMinus],'remove-empty-lines':[353,RemoveFormatting],
  'reverse-lines':[187,ArrowUpDown],'trim-lines':[142,AlignLeft],'join-lines':[271,WrapText],
  merge:[259, FileText], split:[24,Scissors], compress:[160,Minimize2], word:[218,FileText,'W'],
  docx:[218,FileText,'W'], xlsx:[151,Table2,'X'], sheet:[151,Table2,'X'], pptx:[12,FileText,'P'],
  edit:[277,PenLine], 'native-text':[258,Type], sign:[331,Signature], images:[358,Image],
  jpg:[35,Image], png:[188,Image], 'image-resizer':[192,Maximize2], 'video-to-gif':[347, Play],
  'json-formatter':[232,Braces], 'weighted-grade':[276,GraduationCap], 'image-compressor':[158,Minimize2],
};
const hues=[215,260,173,327,24,282,148,193,355,228];

/** Identical document artwork in the explorer, directories and workspaces. */
export function StudioGlyph({id, category='', size=48}:{id:string; category?:string; size?:number}) {
  const hash=Array.from(id).reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0);
  const [hue,Icon,letter]=presets[id] ?? [hues[hash%hues.length],toolIcons[id] ??
    symbols.find(([re])=>re.test(id+' '+category.toLowerCase()))?.[1] ?? FileText];
  return <span className="studio-glyph" aria-hidden="true" data-art={id}
    style={{'--hue':hue,'--glyph-size':size+'px'} as CSSProperties}>
    <span className="art-sheet"/>
    <span className="art-face">
      {id==='merge'?<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="m7 8 5-5 5 5M12 3v7c0 5-7 5-7 11m7-11c0 5 7 5 7 11"/></svg> :
        letter ? <strong>{letter}</strong> : <Icon size={25} strokeWidth={2.15}/>}
    </span>
  </span>;
}
