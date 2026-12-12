'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ChevronDown,ChevronRight} from 'lucide-react';
import {StudioGlyph} from './studio-glyph';
import {Spotlight} from '@/components/spotlight';
import {searchTools} from '@/lib/tool-search';
import {seoTools} from '@/lib/seo-tools';
import {tools,groups,PDF_TOOL_COUNT} from '@/lib/tools';
export function ToolsMenu({onSelect,disabled=false}:{onSelect?:(id:string)=>void;disabled?:boolean}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('');

 const hit=new Set(searchTools(query).map(t=>t.id));
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),search=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(!open)return;const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setOpen(false);trigger.current?.focus();}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};},[open]);
 return <>{open&&typeof document!=='undefined'&&createPortal(<div className="tools-scrim" aria-hidden="true"/>,document.body)}<div className="tools-disclosure" ref={root} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}}><button ref={trigger} className="tools-trigger" aria-expanded={open} aria-controls="all-tools-panel" onClick={()=>setOpen(v=>!v)} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setOpen(true);requestAnimationFrame(()=>search.current?.focus());}}}>PDF tools <ChevronDown size={15}/></button>{open&&<section className="tools-panel" id="all-tools-panel" aria-label="All PDF tools" hidden={!open}><div className="tools-panel-heading"><div><h2>Every tool. One studio.</h2><p>{PDF_TOOL_COUNT} tools · your document stays with you</p></div><label className="tools-panel-search"><span className="sr-only">Find a PDF tool</span><input ref={search} type="search" placeholder="Find a tool…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div><Spotlight className="tools-columns" item="a">{groups.filter(g=>!['All tools','My files'].includes(g)).map((g,i)=><div className={`tools-column category-${i}`} key={g}><h3>{g}</h3>{tools.filter(t=>t.group===g&&hit.has(t.id)).map(t=>{return <a key={t.id} href={'/tools/'+seoTools.find(page=>page.id===t.id)!.slug} aria-disabled={disabled} onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;if(disabled){e.preventDefault();return;}if(onSelect){e.preventDefault();onSelect(t.id);}setOpen(false);setQuery('');}}><span className="menu-tool-icon" aria-hidden="true"><StudioGlyph id={t.id} size={30}/></span><span className="menu-tool-name">{t.name}</span><ChevronRight size={13}/></a>;})}</div>)}</Spotlight>{hit.size===0&&<p role="status">No matching tool. Try another task or format.</p>}</section>}</div></>;
}
