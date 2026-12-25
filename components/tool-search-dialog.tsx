'use client';
import '@/app/tool-search.css';
import {useRef,useState} from 'react';
import {Search,FileText,X} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {searchToolsDetailed,toolKeywords} from '@/lib/tool-search';
import {pdfHref as toolHref,pdfEntries} from '@/lib/home-catalog';
import {categoryCards} from '@/lib/home-categories';
import {utilityHref} from '@/lib/utility-groups';
import {utilityTools} from '@/lib/utility-catalog';
import {isRetiredToolPath} from '@/lib/retired-tool-paths';
import {isPermanentlyRemovedPath} from '@/lib/permanently-removed';
import {seoPages} from '@/lib/seo-tools';
import {articles} from '@/lib/articles';

/* One box over everything the site publishes. Tool matching keeps the typo tolerance
   from lib/tool-search; the other kinds use the same prefix-and-one-letter rule. */
type Kind='Tool'|'Category'|'Guide'|'Blog'|'Format';
type Hit={key:string;title:string;note:string;href:string;kind:Kind;id?:string;score:number};
type Entry={title:string;note:string;href:string};

const text=(value:unknown)=>(typeof value==='string'?value:'');
const pdfHref=(id:string)=>pdfEntries.find(entry=>entry.pdfId===id)?.href??'/convert';
const formats:Entry[]=[
 {title:'PDF to Word',note:'Editable DOCX from a PDF',href:pdfHref('word')},
 {title:'PDF to Excel',note:'Tables into a spreadsheet',href:pdfHref('xlsx')},
 {title:'PDF to PowerPoint',note:'Pages rebuilt as slides',href:pdfHref('pptx')},
 {title:'PDF to JPG',note:'One image per page',href:pdfHref('jpg')},
 {title:'PDF to PNG',note:'Lossless page images',href:pdfHref('png')},
 {title:'PDF to text',note:'Selectable plain text',href:pdfHref('text')},
 {title:'PDF to EPUB',note:'Read it on an e-reader',href:pdfHref('epub')},
 {title:'PDF to Markdown',note:'Structured text export',href:pdfHref('pdf-to-markdown')},
 {title:'Images to PDF',note:'Photos into one document',href:pdfHref('images')},
];
const categories:Entry[]=categoryCards.map(card=>({title:card.label,note:card.count.toLocaleString('en-US')+' tools in this family',href:card.href}));
const guides:Entry[]=(seoPages as unknown as Record<string,unknown>[]).map(page=>{
 const slug=text(page.slug);
 return {title:text(page.title)||text(page.heading)||slug,note:text(page.intro),href:'/'+slug};
}).filter(entry=>entry.title&&entry.href!=='/');
const posts:Entry[]=articles.map(article=>({title:article.title,note:article.summary??'',href:'/blog/'+article.slug}));
const utilities:Entry[]=utilityTools
 .filter(tool=>!isRetiredToolPath('/utilities/'+tool.slug)&&!isPermanentlyRemovedPath('/utilities/'+tool.slug))
 .map(tool=>({title:tool.title,note:tool.description,href:utilityHref('/utilities/'+tool.slug)}));
const extras:[Kind,Entry[]][]=[['Category',categories],['Guide',guides],['Blog',posts],['Format',formats],['Tool',utilities]];

function normalize(value:string){return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]+/g,' ');}
function near(a:string,b:string){
 if(a===b)return true;
 if(Math.abs(a.length-b.length)>1)return false;
 let i=0,j=0,edits=0;
 while(i<a.length&&j<b.length){
  if(a[i]===b[j]){i++;j++;continue;}
  if(++edits>1)return false;
  if(a.length>b.length)i++;else if(a.length<b.length)j++;else{i++;j++;}
 }
 return true;
}
function scoreText(title:string,note:string,query:string){
 const tokens=query.split(' ').filter(Boolean);
 const words=normalize(title+' '+note).split(' ').filter(Boolean);
 let total=normalize(title).includes(query)?14:0,matched=0;
 for(const token of tokens){
  let best=0;
  for(const word of words){
   if(word===token){best=12;break;}
   if(token.length>=2&&word.startsWith(token))best=Math.max(best,7);
   else if(token.length>=4&&near(token,word))best=Math.max(best,4);
  }
  if(best){matched++;total+=best;}
 }
 return {total,matched};
}

/* Ranking, in the order he set: exact tool name, name prefix or partial, keyword exact,
   keyword partial, with one letter of slack at each level. Every tool also carries the
   keywords people actually type, so a tool is reachable without knowing its title.
   Guides, articles and formats follow the tools for tool-style queries and only lead for
   question-style ones. */
const questionWord=/^(how|what|why|which|when|where|who|can|should|is|are|do|does|will)\b/;
/* Standalone tool pages that are not workspace tools: they have their own page, no id to open. */
const standalonePages=[{id:'page-image-compressor',href:'/tools/image-compressor',name:'Image Compressor',note:'Compress a batch by quality, with the real output sizes.'},{id:'page-image-resizer',href:'/tools/image-resizer',name:'Image Resizer',note:'Resize by pixels with fit, fill or stretch.'},{id:'page-passport-photo',href:'/tools/passport-photo',name:'Passport Photo Layout',note:'Crop to a millimetre size and print a photo sheet.'},{id:'page-signature-cleaner',href:'/tools/signature-cleaner',name:'Signature Cleaner',note:'Crop blank paper and clean a dark signature scan.'},
 {id:'page-sort-scans',href:'/tools/sort-scanned-documents',name:'Sort Scanned Documents',note:'One PDF per document from a mixed scan.'},
 {id:'page-deskew',href:'/tools/deskew-pdf',name:'Deskew PDF',note:'Straighten tilted pages before OCR.'},
 {id:'page-image-kb',href:'/lab/image-size-reducer',name:'Compress Image to KB',note:'Choose an exact KB target or stay under a form limit.'},
 {id:'page-heic-to-jpg',href:'/heic-to-jpg',name:'HEIC to JPG',note:'Turn iPhone HEIC and HEIF photos into JPG files that open anywhere.'},{id:'page-heic-to-pdf',href:'/heic-to-pdf',name:'HEIC to PDF',note:'iPhone HEIC photos into one PDF, on A4, Letter or their own size.'},{id:'page-pdf-inspector',href:'/tools/pdf-inspector',name:'PDF Inspector',note:'Inspect a PDF structure, fonts, images and metadata.'},{id:'page-thumb-impression-resize',href:'/tools/thumb-impression-resize',name:'Thumb Impression Resize',note:'240 x 240 px at 20 to 50 KB, checked against the IBPS numbers.'},{id:'page-signature-resizer',href:'/tools/signature-resizer',name:'Signature Resizer',note:'IBPS, SBI, SSC and UPSC signature sizes with a live pass or fail.'},{id:'page-image-to-kb',href:'/tools/image-to-20-50-100-kb',name:'Image to 20, 50 or 100 KB',note:'Compress an image until it fits a stated KB ceiling.'},{id:'page-jpg-to-pdf-100kb',href:'/tools/jpg-to-pdf-under-100kb',name:'JPG to PDF Under 100 KB',note:'One photo on an A4 page, kept under 100 KB.'},{id:'page-pdf-to-500kb',href:'/tools/pdf-to-500kb',name:'Compress PDF to 500 KB',note:'Bring a certificate or marksheet under a 500 KB ceiling.'}];
const standaloneKeywords:Record<string,string>={
 'page-image-compressor':'compress image, reduce photo size, shrink jpg, make image smaller, photo compressor',
 'page-image-resizer':'resize image, image dimensions, pixels, scale photo, change image size',
 'page-passport-photo':'passport photo, visa photo, id photo, photo sheet, 35x45',
 'page-signature-cleaner':'clean signature, signature scan, remove paper background from signature, signature image for form',
 'page-thumb-impression-resize':'thumb impression, left thumb impression, ibps thumb, 240x240, thumb impression size, exam form thumb',
 'page-signature-resizer':'signature size, ibps signature, sbi signature, ssc signature, upsc signature, signature 140x60, signature kb',
 'page-image-to-kb':'image to 20 kb, compress image to 50 kb, photo under 100 kb, reduce image size in kb, form photo size',
 'page-jpg-to-pdf-100kb':'jpg to pdf 100kb, photo to pdf under 100 kb, image to pdf small size, upload photo as pdf',
 'page-pdf-to-500kb':'compress pdf to 500kb, pdf under 500 kb, reduce pdf size, marksheet pdf size, certificate pdf upload',
 'page-sort-scans':'sort scanned documents, split mixed scan, separate scanned documents, sort invoices and receipts, scan sorter, one pdf per document, split scan by document type',
 'page-deskew':'straighten pdf, deskew scanned pdf, straighten crooked scans, fix tilted scan',
 'page-image-kb':'compress photo to 100 kb, compress photo to 100kb, photo size reducer, 20kb, 50kb, 200kb, exact image size, signature upload limit',
 'page-heic-to-jpg':'heic to jpg, heic to jpeg, iphone photo to jpg, heif to jpg, convert heic, open heic on windows, heic converter',
 'page-heic-to-pdf':'heic to pdf, iphone photo to pdf, heif to pdf, photos to pdf, scan with iphone to pdf, receipt photo pdf',
 'page-pdf-inspector':'inspect pdf, pdf structure, pdf fonts, pdf internals, what is inside a pdf'
};
function toolTier(tool:{id:string;name:string},q:string,tokens:string[],kw:Record<string,string>=toolKeywords){
 const name=normalize(tool.name),words=name.split(' ').filter(Boolean);
 const phrases=(kw[tool.id]??'').split(',').map(normalize).filter(Boolean);
 const kwWords=phrases.flatMap(phrase=>phrase.split(' ')).filter(Boolean);
 const every=(pool:string[])=>tokens.every(token=>pool.some(word=>word===token||(token.length>=3&&word.startsWith(token))||(token.length>=4&&near(token,word))));
 if(name===q)return 100;
 if(words.some(word=>word===q))return 96;
 if(name.startsWith(q))return 92;
 if(every(words))return 86;
 if(tokens.length===1&&tokens[0].length>=4&&near(tokens[0],name))return 88;
 if(phrases.some(phrase=>phrase===q))return 80;
 if(phrases.some(phrase=>phrase.startsWith(q)))return 76;
 if(phrases.some(phrase=>phrase.split(' ').some(word=>word===q)))return 72;
 if(every(kwWords))return 68;
 return 0;
}
function search(query:string):Hit[]{
 const q=normalize(query).trim();
 if(!q)return [];
 const tokens=q.split(' ').filter(Boolean);
 const question=questionWord.test(q);
 const tools:Hit[]=[],others:Hit[]=[];
 /* A bare format word should still reach the tool that handles it. */
 const aliases:Record<string,string>={heic:'image converter',heif:'image converter',avif:'image converter',webp:'webp converter',svg:'svg'};
 const alias=aliases[q];
 const pool=[...searchToolsDetailed(query).tools];
 if(alias)for(const tool of searchToolsDetailed(alias).tools.slice(0,3))if(!pool.some(item=>item.id===tool.id))pool.push(tool);
 for(const page of standalonePages){
  const tier=toolTier({id:page.id,name:page.name},q,tokens,standaloneKeywords);
  if(tier)tools.push({key:'tool-'+page.id,title:page.name,note:page.note,href:page.href,kind:'Tool',score:tier});
 }
 pool.slice(0,40).forEach((tool,rank)=>{
  const tier=toolTier(tool,q,tokens);
  tools.push({key:'tool-'+tool.id,title:tool.name,note:tool.description,href:toolHref(tool),kind:'Tool',id:tool.id,score:(tier||40)-rank*0.01});
 });
 for(const [kind,list] of extras){
  for(const entry of list){
   const {total,matched}=scoreText(entry.title,entry.note,q);
   if(matched===tokens.length&&total>0)others.push({key:kind+'-'+entry.href+'-'+entry.title,title:entry.title,note:entry.note,href:entry.href,kind,score:total*2});
  }
 }
 tools.sort((a,b)=>b.score-a.score);
 others.sort((a,b)=>b.score-a.score);
 return question?[...others,...tools]:[...tools,...others];
}

const suggestions=['merge','sign a form','compress to 100kb','jpg to pdf','invoice','word counter'];

export function ToolSearchDialog({open,onOpenChange,onSelect}:{open:boolean;onOpenChange:(open:boolean)=>void;onSelect?:(id:string)=>void}){
 const [query,setQuery]=useState(''),[active,setActive]=useState(0);
 const previousFocus=useRef<HTMLElement|null>(null);
 const input=useRef<HTMLInputElement>(null),rows=useRef<(HTMLButtonElement|null)[]>([]);
 const results=search(query);
 const searching=query.trim().length>0;
 const idleHits:Hit[]=standalonePages.slice(0,4).map(page=>({key:page.id,title:page.name,note:page.note,href:page.href,kind:'Tool' as Kind,score:0})).concat(categoryCards.slice(0,4).map((card,index)=>({key:'idle-category-'+index,title:card.label,note:card.count.toLocaleString('en-US')+' tools',href:card.href,kind:'Category' as Kind,score:0})));
 const shown=searching?results:idleHits;
 const counts=['Tool','Category','Guide','Blog','Format'].map(kind=>({kind,count:results.filter(hit=>hit.kind===kind).length})).filter(entry=>entry.count>0);
 const choose=(hit:Hit)=>{onOpenChange(false);if(hit.kind==='Tool'&&hit.id&&onSelect){onSelect(hit.id);return;}location.assign(hit.href);};
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent viewportPositioned aria-label="Search PDF Studio" aria-modal="true" className="tool-search-panel" style={{position:'fixed',top:'max(12px, 8dvh)',left:0,right:0,bottom:'auto',marginInline:'auto',transform:'none',translate:'none',width:'min(660px, calc(100vw - 24px))',maxWidth:'660px',maxHeight:'min(720px, 84dvh)'}} onCloseAutoFocus={e=>{e.preventDefault();if(previousFocus.current?.isConnected)previousFocus.current.focus();}} onOpenAutoFocus={e=>{e.preventDefault();previousFocus.current=document.activeElement as HTMLElement;setQuery('');setActive(0);input.current?.focus();}}>
 <DialogTitle className="sr-only">Search the whole site</DialogTitle><DialogDescription className="sr-only">Tools, categories, formats, guides and articles in one list. Arrow keys select; Enter opens.</DialogDescription>
 <div className="tool-search-input"><Search size={23} aria-hidden="true"/><input ref={input} value={query} placeholder="Search tools, categories, formats, guides and articles…" aria-label="Search the whole site" role="combobox" aria-autocomplete="list" aria-expanded={true} aria-controls="tool-search-results" aria-activedescendant={shown[active]?shown[active].key:undefined} autoComplete="off" spellCheck={false} onChange={e=>{setQuery(e.target.value);setActive(0);}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(['ArrowDown','ArrowUp'].includes(e.key)&&shown.length){e.preventDefault();const next=(active+(e.key==='ArrowDown'?1:-1)+shown.length)%shown.length;setActive(next);rows.current[next]?.scrollIntoView({block:'nearest'});}if(e.key==='Enter'&&shown[active]){e.preventDefault();choose(shown[active]);}}}/><kbd className="tool-search-esc">Esc</kbd><button type="button" className="tool-search-close" aria-label="Close search" onClick={()=>onOpenChange(false)}><X size={20} aria-hidden="true"/></button></div>
 <p className="tool-search-meta" role="status">{searching?(counts.length?counts.map(entry=>entry.count+' '+entry.kind.toLowerCase()+(entry.count===1?'':'s')).join(' · ')+' · '+results.length+(results.length===1?' match':' matches'):'No matches'):'Tools, categories, formats, guides and articles'}</p>
 <div id="tool-search-results" className="tool-search-results" role="listbox" aria-label="Site results">{shown.map((hit,i)=><button key={hit.key} ref={el=>{rows.current[i]=el;}} id={hit.key} role="option" aria-selected={active===i} tabIndex={-1} className={'tool-search-row'+(active===i?' is-active':'')} onPointerMove={()=>setActive(i)} onClick={()=>choose(hit)}><span className="tool-search-icon"><FileText size={20}/></span><span><b>{hit.title}</b><small>{hit.note}</small></span><span className="tool-search-chip" data-kind={hit.kind}>{hit.kind}</span></button>)}{!results.length&&searching&&<div className="tool-search-empty"><b>No matches for “{query.trim()}”</b><p>Every word has to match. Try a shorter phrase or one of these:</p><div className="tool-search-suggests">{suggestions.map(suggestion=><button key={suggestion} type="button" onClick={()=>{setQuery(suggestion);setActive(0);input.current?.focus();}}>{suggestion}</button>)}</div></div>}</div>
 <div className="tool-search-footer"><span className="tool-search-keys"><kbd>↑</kbd><kbd>↓</kbd> navigate <kbd>↵</kbd> open <kbd>esc</kbd> close</span><span>{searching?results.length+(results.length===1?' match':' matches'):'Search everything on the site'}</span></div>
 </DialogContent></Dialog>;
}
