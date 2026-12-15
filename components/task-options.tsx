'use client';
import {SpreadsheetSheets} from './spreadsheet-sheets';
import {PDFName,PDFDict,PDFArray,PDFString,PDFHexString} from 'pdf-lib';
import {readOutline} from '@/lib/pdf-navigation';
import {splitOutputHint} from '@/lib/tool-expectations';
import {WordConversionOptions} from './word-conversion-options';
import {useEffect,useState} from 'react';
import type {Loaded,Options} from '@/lib/pdf-client';
import {formattedNumber,labelText} from '@/lib/task-labels';
export function TaskOptions({view,options:o,onChange,files,pages,width,height}:{view:string;options:Options;onChange:(o:Options|((prev:Options)=>Options))=>void;files:Loaded[];pages:number;width:number;height:number}){
 const [showPassword,setShowPassword]=useState(false),[cropMode,setCropMode]=useState<'rectangle'|'edges'>('rectangle');
 const metadataDoc=files[0]?.doc;
 useEffect(()=>{if(view!=='metadata'||!metadataDoc)return;let active=true;queueMicrotask(()=>{if(active)onChange(prev=>({...prev,title:metadataDoc.getTitle()??'',author:metadataDoc.getAuthor()??'',subject:metadataDoc.getSubject()??'',keywords:metadataDoc.getKeywords()??'',creator:metadataDoc.getCreator()??'',producer:metadataDoc.getProducer()??''}));});return()=>{active=false;};},[view,metadataDoc,onChange]);

 function set(key:keyof Options,value:string){onChange(prev=>({...prev,[key]:value}));}
 const field=(key:keyof Options,label:string,fallback='',type='text',min?:number,max?:number)=><label className="field" key={key}>{label}<input type={type} min={min} max={max} value={String(o[key]??fallback)} onChange={e=>set(key,e.target.value)}/></label>;
 const positions=['top-left','top-center','top-right','middle-left','middle-center','middle-right','bottom-left','bottom-center','bottom-right'];
 const fontSize=Math.max(6,Math.min(72,Number(o.labelFontSize??11))),margin=Math.max(5,Math.min(200,Number(o.labelMargin??24))),position=o.numberPosition??'bottom-center';
 const n=Number(o.start)||1,text=view==='numbers'?formattedNumber(n,o.numberFormat,pages):view==='bates'?`${o.text??''}${String(n).padStart(Number(o.batesDigits??6),'0')}${o.batesSuffix??''}`:labelText(o.text||'Header',1,pages);
 if(view==='reverse'||view==='duplicate'){
  const reverse=view==='reverse';
  const key=reverse?'reversePageRange':'duplicatePageRange';
  return <>
   <label className="field">
    {reverse?'Pages to reverse':'Pages to duplicate'}
    <input value={o[key]??''} maxLength={10000} placeholder="All pages, or 1, 3-5" onChange={e=>set(key,e.target.value)}/>
    <small>{reverse?'Selected pages swap places in their current slots. Other pages stay put.':'Each selected page gets a copy immediately after it. Other pages are kept once.'} Leave blank for all pages.</small>
   </label>
   <p className="muted">{reverse?'Page numbers refer to the current workspace order. Local bookmarks and internal links follow retained pages.':'Page numbers refer to the current workspace order. Local bookmarks use the first retained copy.'}</p>
  </>;
 }
 if(['remove-bookmarks','remove-links','remove-annotations','remove-attachments','clean','repair','privacy','zip','hash'].includes(view)){
  const doc=files[0]?.doc;const annotations=doc?.getPages().flatMap(p=>p.node.lookupMaybe(PDFName.of('Annots'),PDFArray)?.asArray().map(ref=>doc.context.lookup(ref)).filter((entry):entry is PDFDict=>entry instanceof PDFDict)??[])??[];
  const outlineCount=(rows:ReturnType<typeof readOutline>):number=>rows.reduce((n,row)=>n+1+outlineCount(row.children),0);
  const links=annotations.filter(a=>a.get(PDFName.of('Subtype'))?.toString()==='/Link').length;
  const subtypes=[...new Set(annotations.map(a=>a.get(PDFName.of('Subtype'))?.toString().slice(1)).filter(Boolean))];
  const names=doc?.catalog.lookupMaybe(PDFName.of('Names'),PDFDict)?.lookupMaybe(PDFName.of('EmbeddedFiles'),PDFDict)?.lookupMaybe(PDFName.of('Names'),PDFArray);
  const attachments=names?names.asArray().filter((_,i)=>i%2===0).map(n=>n instanceof PDFString||n instanceof PDFHexString?n.decodeText():n.toString()):[];
  const summary:Record<string,string>={
   'remove-bookmarks':`${doc?outlineCount(readOutline(doc)):0} detected bookmarks. Removes the reader outline only; page links and content remain.`,
   'remove-links':`${links} explicit page links detected. Bookmarks remain. Printed URLs may still be auto-detected by your PDF reader.`,
   'remove-annotations':`Detected annotation types: ${subtypes.join(', ')||'none'}. Removes all non-form annotations, including page links; widgets remain.`,
   'remove-attachments':`${attachments.length} named embedded files${attachments.length?': '+attachments.join(', '):''}. Removes reachable attachment references, not every hidden object.`,
   clean:'Clears standard title, author, subject, keywords, creator and producer. XMP, attachments and visible content are not a complete sanitization target.',
   repair:'Rebuilds a PDF that is still readable. This cannot recover an unreadable or severely damaged document; inspect every page afterwards.',
   privacy:'Checks extracted text for common email, phone, PAN-like and Aadhaar-like patterns, plus standard metadata. Images and every hidden-data channel are not covered; no safe-to-share guarantee.',
   zip:'Keeps original file bytes and filenames. Duplicate names gain a numbered suffix, such as Document (2).pdf.',
   hash:'SHA-256 identifies exact file bytes. It does not prove authorship or verify a digital signature.'
  };return <p role="status" className="muted">{summary[view]}</p>;
 }
 if(view==='sheet')return <SpreadsheetSheets file={files[0]} options={o} onChange={onChange}/>;
 if(view==='docx')return <p className="compression-warning" role="status">Text-only conversion: embedded images, tables and the original page layout are not preserved. For faithful appearance, export PDF from your source Word application.</p>;
 if(view==='ebook')return <p className="compression-warning" role="status">EPUB text is reflowed with paragraph breaks. Images and original styles are not retained.</p>;
 if(view==='word')return <WordConversionOptions options={o} onChange={onChange} pages={pages}/>;
 if(view==='rotate')return <>{field('range','Pages to rotate (blank = all)')}<small>Use page numbers, such as 2 or 1, 3-5. Other pages remain unchanged.</small><div className="rotate-page-selection" role="group" aria-label="Choose pages to rotate">{Array.from({length:pages},(_,i)=>{const n=i+1;const selected=new Set<number>();try{for(const token of (o.range||'').split(',')){const m=/^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(token);if(m)for(let p=Number(m[1]);p<=Math.min(pages,Number(m[2]??m[1]));p++)selected.add(p);}}catch{}const all=!o.range?.trim();return <label key={n}><input type="checkbox" checked={all||selected.has(n)} onChange={e=>{const next=all?new Set(Array.from({length:pages},(_,i)=>i+1)):selected;if(e.target.checked)next.add(n);else next.delete(n);set('range',next.size?[...next].sort((a,b)=>a-b).join(','):'0');}}/>Page {n}</label>;})}</div><button type="button" className="secondary" onClick={()=>set('range','')}>Rotate all pages</button></>;
 if(['numbers','bates','headers'].includes(view))return <><fieldset className="position-picker"><legend>Position</legend><div>{positions.map(p=><button type="button" key={p} aria-label={p.replace('-',' ')} aria-pressed={position===p} className={position===p?'selected':''} onClick={()=>set('numberPosition',p)}><span aria-hidden="true">●</span></button>)}</div></fieldset>{view==='numbers'&&<label className="field">Number format<select value={o.numberFormat??'decimal'} onChange={e=>set('numberFormat',e.target.value)}>{[['decimal','1, 2, 3'],['roman','i, ii, iii'],['alpha','A, B, C'],['page','Page 1'],['total','1 of N']].map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}{['numbers','bates'].includes(view)&&field('start','Starting number','1','number',1,999999)}{view==='bates'&&<>{field('text','Prefix','DOC-')}{field('batesSuffix','Suffix')}{field('batesDigits','Number of digits','6','number',1,12)}</>}{view==='headers'&&<>{field('text','Header text')}{field('headerCenter','Header - center')}{field('headerRight','Header - right')}{field('footer','Footer - left')}{field('footerCenter','Footer - center')}{field('footerRight','Footer - right')}<p>Use {'{page}'}, {'{total}'} and {'{date}'} for dynamic labels.</p></>}{field('labelFontSize','Font size (pt)','11','number',6,72)}{field('labelMargin','Inset margin (pt)','24','number',5,200)}{field('range','Apply to pages (blank = all)')}<div className="label-page-preview" style={{aspectRatio:`${width}/${height}`}} aria-label="Label position preview"><span className="preview-page-label">Page 1 of {pages}</span><span style={{position:'absolute',fontSize:Math.max(8,fontSize*.6),top:position.startsWith('top')?`${margin/height*100}%`:position.startsWith('middle')?'50%':undefined,bottom:position.startsWith('bottom')?`${margin/height*100}%`:undefined,left:position.endsWith('left')?`${margin/width*100}%`:position.endsWith('center')?'50%':undefined,right:position.endsWith('right')?`${margin/width*100}%`:undefined,transform:position.endsWith('center')?'translateX(-50%)':undefined}}>{text}</span>{view==='headers'&&<span className="preview-footer">{labelText(o.footer||'',1,pages)}</span>}</div><small>Position and text preview. Check the actual exported PDF before sharing.</small></>;
 if(view==='crop')return <><div className="workflow-watermark-presets" role="group" aria-label="Crop method"><button type="button" aria-pressed={cropMode==='rectangle'} onClick={()=>setCropMode('rectangle')}>Drag rectangle</button><button type="button" aria-pressed={cropMode==='edges'} onClick={()=>setCropMode('edges')}>Edge controls</button></div>{cropMode==='rectangle'&&<p>Drag the rectangle on the PDF to crop. Use its corners to resize.</p>}{(['Top','Right','Bottom','Left'] as const).map(side=>field(('crop'+side) as keyof Options,side+' margin (pt)',o.margin,'number',0,500))}<p>Applies to all pages. Cropping hides outside content; use Redact for permanent removal.</p></>;
 if(view==='metadata')return <>{(['title','author','subject','keywords','creator','producer'] as const).map(key=><div className="metadata-field" key={key}>{field(key,key[0].toUpperCase()+key.slice(1))}<button type="button" className="link-button" onClick={()=>set(key,'')}>Clear {key}</button></div>)}<p>Current properties are loaded from your PDF. Empty values stay empty. This is not full document sanitization.</p></>;
 if(['encrypt','decrypt'].includes(view))return <>{field('password',view==='encrypt'?'New opening password (8+ characters)':'Current password','',showPassword?'text':'password')}<label className="field"><span><input type="checkbox" checked={showPassword} onChange={e=>setShowPassword(e.target.checked)}/> Show password</span></label>{view==='encrypt'&&<>{field('passwordConfirm','Confirm password','',showPassword?'text':'password')}<p role="status">{o.password.length<8?'Use at least 8 characters.':o.password.length<12?'Consider a longer passphrase.':'Long passphrase entered.'} Lost passwords cannot be recovered.</p>{o.passwordConfirm&&o.passwordConfirm!==o.password&&<p role="status" className="native-error">Passwords do not match.</p>}</>}{view==='decrypt'&&<p>A password you know is required. This tool does not bypass encryption.</p>}</>;
 if(view==='nup')return <><fieldset><legend>Pages per sheet</legend><div className="row">{['2','4','6','9','16'].map(v=><button type="button" key={v} aria-pressed={o.columns===v} className={o.columns===v?'primary':'secondary'} onClick={()=>set('columns',v)}>{v}</button>)}</div></fieldset><label className="field">Orientation<select value={o.resizeOrientation??'landscape'} onChange={e=>set('resizeOrientation',e.target.value)}><option value="landscape">Landscape</option><option value="portrait">Portrait</option></select></label>{field('labelMargin','Sheet margin (pt)','20','number',0,100)}<p>{Math.ceil(pages/(Number(o.columns)||2))} output sheets from {pages} pages · {(Number(o.columns)||2)-((pages-1)%(Number(o.columns)||2)+1)} blank slots on the last sheet. Bookmarks, links and editable forms are not retained.</p></>;
 if(view==='flip')return <><p className="compression-warning" role="status">Mirroring rebuilds the page appearance. Page links, bookmarks and editable forms are removed; keep your original.</p><label className="field">Mirror direction<select value={o.flipAxis??'horizontal'} onChange={e=>set('flipAxis',e.target.value)}><option value="horizontal">Horizontal</option><option value="vertical">Vertical</option></select></label></>;
 if(['images','scan'].includes(view))return <><label className="field">Page size<select value={o.imagePaper??'original'} onChange={e=>set('imagePaper',e.target.value)}><option value="original">Image dimensions</option><option value="a4">A4</option><option value="letter">US Letter</option></select></label><label className="field">Orientation<select value={o.imageOrientation??'portrait'} onChange={e=>set('imageOrientation',e.target.value)}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label><label className="field">Margin (pt)<input type="number" min={0} max={100} disabled={!o.imagePaper||o.imagePaper==='original'} value={o.imageMargin??'20'} onChange={e=>set('imageMargin',e.target.value)}/></label><p>Images fit within the chosen sheet. Image dimensions mode ignores margins. OCR is separate.</p></>;
 if(view==='epub')return <>{field('title','Book title',files[0]?.name.replace(/\.[^.]+$/,'')??'Document')}{field('author','Author')}</>;
 if(view==='viewer')return <p>Sets a viewer preference only. Page content, count and order stay unchanged. Some PDF readers ignore this setting.</p>;
 if(view==='interleave')return <p>Pages alternate in file order. Any unmatched trailing pages are kept at the end.</p>;
 if(view==='sign')return <p>This adds a visual signature, not a certificate-backed digital signature.</p>;
 if(view==='markdown')return <p>Supports headings, lists and bold/italic text. Links, images, tables and HTML remain literal text; review the export.</p>;
 if(view==='split')return <p role="status">{splitOutputHint(o.splitOutput)}</p>;
 if(['jpg','png','webp'].includes(view))return <p>{pages} page images · page 1 approximately {Math.round(width*(Number(o.quality)||2))} × {Math.round(height*(Number(o.quality)||2))} pixels.</p>;
 return null;
}


