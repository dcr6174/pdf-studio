'use client';
import '@/app/tool-search.css';
import {useRef,useState} from 'react';
import {Search,FileText} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {searchToolsDetailed} from '@/lib/tool-search';
import {pdfHref,pdfEntries} from '@/lib/home-catalog';
import {categoryCards} from '@/lib/home-categories';
import {everydayTools} from '@/lib/everyday-tools';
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
const utilities:Entry[]=everydayTools.map(utility=>({title:utility.title,note:utility.description??'',href:'/utilities/'+utility.slug}));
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
function nearTwo(a:string,b:string){
 if(near(a,b))return true;
 if(Math.abs(a.length-b.length)>2)return false;
 let edits=0;
 const rows=b.length+1;
 let prev=Array.from({length:rows},(_,i)=>i),cur=new Array<number>(rows);
 for(let i=1;i<=a.length;i++){
  cur[0]=i;
  for(let j=1;j<=b.length;j++){
   cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
  }
  const swap=prev;prev=cur;cur=swap;
 }
 edits=prev[b.length];
 return edits<=2;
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
   else if(token.length>=7&&nearTwo(token,word))best=Math.max(best,2);
  }
  if(best){matched++;total+=best;}
 }
 return {total,matched};
}

function search(query:string):Hit[]{
 const q=normalize(query).trim();
 if(!q)return [];
 const tokens=q.split(' ').filter(Boolean);
 const hits:Hit[]=[];
 for(const tool of searchToolsDetailed(query).tools.slice(0,30)){
  hits.push({key:'tool-'+tool.id,title:tool.name,note:tool.description,href:pdfHref(tool),kind:'Tool',id:tool.id,score:40});
 }
 for(const [kind,list] of extras){
  for(const entry of list){
   const {total,matched}=scoreText(entry.title,entry.note,q);
   if(matched===tokens.length&&total>0)hits.push({key:kind+'-'+entry.href+'-'+entry.title,title:entry.title,note:entry.note,href:entry.href,kind,score:total*2});
  }
 }
 return hits.sort((a,b)=>b.score-a.score);
}

const suggestions=['merge','sign a form','compress to 100kb','jpg to pdf','invoice','word counter'];

export function ToolSearchDialog({open,onOpenChange,onSelect}:{open:boolean;onOpenChange:(open:boolean)=>void;onSelect:(id:string)=>void}){
 const [query,setQuery]=useState(''),[active,setActive]=useState(0);
 const previousFocus=useRef<HTMLElement|null>(null);
 const input=useRef<HTMLInputElement>(null),rows=useRef<(HTMLButtonElement|null)[]>([]);
 const results=search(query);
 const searching=query.trim().length>0;
 const counts=['Tool','Category','Guide','Blog','Format'].map(kind=>({kind,count:results.filter(hit=>hit.kind===kind).length})).filter(entry=>entry.count>0);
 const choose=(hit:Hit)=>{if(hit.kind==='Tool'&&hit.id){onSelect(hit.id);onOpenChange(false);return;}onOpenChange(false);window.location.href=hit.href;};
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent viewportPositioned className="tool-search-panel" style={{position:'fixed',top:'max(12px, 8dvh)',left:0,right:0,bottom:'auto',marginInline:'auto',transform:'none',translate:'none',width:'min(660px, calc(100vw - 24px))',maxWidth:'660px',maxHeight:'min(720px, 84dvh)'}} onCloseAutoFocus={e=>{e.preventDefault();if(previousFocus.current?.isConnected)previousFocus.current.focus();}} onOpenAutoFocus={e=>{e.preventDefault();previousFocus.current=document.activeElement as HTMLElement;setQuery('');setActive(0);input.current?.focus();}}>
 <DialogTitle className="sr-only">Search the whole site</DialogTitle><DialogDescription className="sr-only">Tools, categories, formats, guides and articles in one list. Arrow keys select; Enter opens.</DialogDescription>
 <div className="tool-search-input"><Search size={23} aria-hidden="true"/><input ref={input} value={query} placeholder="Search tools, categories, formats, guides and articles…" aria-label="Search the whole site" role="combobox" aria-autocomplete="list" aria-expanded={true} aria-controls="tool-search-results" aria-activedescendant={results[active]?results[active].key:undefined} autoComplete="off" spellCheck={false} onChange={e=>{setQuery(e.target.value);setActive(0);}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(['ArrowDown','ArrowUp'].includes(e.key)&&results.length){e.preventDefault();const next=(active+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;setActive(next);rows.current[next]?.scrollIntoView({block:'nearest'});}if(e.key==='Enter'&&results[active]){e.preventDefault();choose(results[active]);}}}/><kbd className="tool-search-esc">Esc</kbd></div>
 <p className="tool-search-meta" role="status">{searching?(counts.length?counts.map(entry=>entry.count+' '+entry.kind.toLowerCase()+(entry.count===1?'':'s')).join(' · ')+' · '+results.length+(results.length===1?' match':' matches'):'No matches'):'Tools, categories, formats, guides and articles'}</p>
 <div id="tool-search-results" className="tool-search-results" role="listbox" aria-label="Site results">{results.map((hit,i)=><button key={hit.key} ref={el=>{rows.current[i]=el;}} id={hit.key} role="option" aria-selected={active===i} tabIndex={-1} className={'tool-search-row'+(active===i?' is-active':'')} onPointerMove={()=>setActive(i)} onClick={()=>choose(hit)}><span className="tool-search-icon"><FileText size={20}/></span><span><b>{hit.title}</b><small>{hit.note}</small></span><span className="tool-search-chip" data-kind={hit.kind}>{hit.kind}</span></button>)}{!results.length&&searching&&<div className="tool-search-empty"><b>No matches for “{query.trim()}”</b><p>Every word has to match. Try a shorter phrase or one of these:</p><div className="tool-search-suggests">{suggestions.map(suggestion=><button key={suggestion} type="button" onClick={()=>{setQuery(suggestion);setActive(0);input.current?.focus();}}>{suggestion}</button>)}</div></div>}</div>
 <div className="tool-search-footer"><span className="tool-search-keys"><kbd>↑</kbd><kbd>↓</kbd> navigate <kbd>↵</kbd> open <kbd>esc</kbd> close</span><span>{searching?results.length+(results.length===1?' match':' matches'):'Search everything on the site'}</span></div>
 </DialogContent></Dialog>;
}
