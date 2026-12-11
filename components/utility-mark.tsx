import {Barcode, Braces, CalendarDays, Calculator, ChartColumn, Clock, Code2, FileText, Fingerprint, Image, Layers3, Link, LockKeyhole, Music, Network, Palette, Ruler, Search, Table2, Thermometer, Type} from 'lucide-react';
import {DocumentFormat, getDocumentFormats} from './document-format';

const symbols: [RegExp, typeof Type][] = [
  [/temperature|celsius|fahrenheit|kelvin/, Thermometer], [/json|yaml/, Braces],
  [/barcode|qr-/, Barcode], [/csv|excel|xlsx|spreadsheet/, Table2],
  [/hash|sha-|fingerprint/, Fingerprint], [/url|link/, Link],
  [/audio|wav|tempo/, Music], [/image|png|jpeg|gif|webp/, Image],
  [/color|colour|palette|contrast|design/, Palette], [/hour|minute|time|duration/, Clock],
  [/date|calendar|weekday/, CalendarDays], [/encrypt|password|privacy|security/, LockKeyhole],
  [/network|ipv[46]|subnet/, Network], [/text|word|font|case/, Type],
  [/length|meter|inch|feet|conversion/, Ruler], [/statistic|chart|median|mean/, ChartColumn],
  [/developer|code|html/, Code2], [/calculator|tax|interest|price/, Calculator],
  [/search|seo/, Search], [/files|pdf|docx/, FileText],
];

export function UtilityMark({slug,title,category}: {slug:string;title:string;category:string}) {
  const pair = getDocumentFormats(slug);
  if (pair) return <DocumentFormat format={pair[0]==='PDF'?pair[1]:pair[0]}/>;
  const Icon = symbols.find(([pattern])=>pattern.test(slug+' '+category.toLowerCase()))?.[1] ?? Layers3;
  const hue = Array.from(slug).reduce((value,char)=>(value*31+char.charCodeAt(0))%360,0);
  return <span className="utility-mark" aria-hidden="true" style={{color:'hsl('+hue+' 60% 26%)', backgroundColor:'hsl('+hue+' 80% 91%)'}}>
    <Icon size={20}/><small>{title.split(/\s+/).slice(0,3).map(word=>word[0]).join('').toUpperCase()}</small>
  </span>;
}
