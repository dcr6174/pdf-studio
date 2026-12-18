'use client';

import {useContext,useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,ChevronRight,Focus,Link2,ListFilter,Maximize2,Minimize2,X} from 'lucide-react';
import Link from './browser-link';
import {utilityHref} from '@/lib/utility-groups';
import {CollectionContext} from './collection-context';
import './workspace-actions.css';

const destinations:Record<string,[string,string]>={
 utilities:['Utilities','/utilities'],planning:['Planning','/planning'],business:['Business','/business'],
 image:['Image tools','/lab/image-studio'],creative:['Creative','/lab/creative-studio'],
 media:['Media','/media'],archives:['Archives','/archives'],
};
const creative=new Set('mini-zine-maker photo-strip photo-booth-strips custom-bingo giant-poster photo-coloring-page printable-flashcards practice-sheets notebook-maker daily-mood-canvas whiteboard text-to-handwriting handwriting-practice flashcards flipbook word-cloud page-palette poster-collage pdf-to-gif remove-watermark'.split(' '));

type Target={title:string;node:HTMLElement};
function sections(){
 const items:Target[]=[];
 for(const node of document.querySelectorAll<HTMLElement>('main :is(h1,h2,h3,legend,summary,textarea,input,select,canvas,video,audio)')){
  if(!node.getClientRects().length||node.matches(':disabled,[type=hidden],[aria-hidden=true]')||node.closest('[inert],[aria-hidden=true],dialog'))continue;
  const field=node instanceof HTMLInputElement||node instanceof HTMLTextAreaElement||node instanceof HTMLSelectElement;
  const title=(node.getAttribute('aria-label')||(field?node.labels?.[0]?.textContent:node.textContent)||node.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ').slice(0,92);
  if(title&&items.at(-1)?.title!==title)items.push({node,title});
 }
 return items;
}

export function WorkspaceActions(){
 const context=useContext(CollectionContext);
 if(!context?.tool)return null;
 const [,section,slug]=context.path.split('/');
 const family=section==='lab'?creative.has(slug)?'creative':'image':section;
 if(!destinations[family])return null;
 return <ToolBar key={context.path} family={family} path={family==='utilities'?utilityHref(context.tool):context.path}/>;
}
function ToolBar({family,path}:{family:string;path:string}){
 const [name,href]=destinations[family];
 const [focus,setFocus]=useState(false),[copied,setCopied]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),finder=useRef<HTMLInputElement>(null);
 const [items,setItems]=useState<Target[]>([]),[query,setQuery]=useState(''),[manual,setManual]=useState('');
 const clock=useRef<number|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(clock.current),[]);
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(e.defaultPrevented||e.isComposing||document.querySelector('dialog[open]'))return;
   if(e.key==='Escape'&&focus){setFocus(false);return;}
   if(e.shiftKey&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();open();
   }
  }
  document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);
 },[focus]);
 function open(){
  setItems(sections());setQuery('');setManual('');dialog.current?.showModal();
  requestAnimationFrame(()=>finder.current?.focus());
 }
 function go(node:HTMLElement){
  dialog.current?.close();
  if(!node.isConnected)return;
  if(node.tabIndex<0&&!node.hasAttribute('tabindex')){
   node.tabIndex=-1;
   node.addEventListener('blur',()=>node.removeAttribute('tabindex'),{once:true});
  }
  node.focus({preventScroll:true});node.scrollIntoView({block:'center'});
 }
 async function copy(){
  const url=location.origin+path;
  try{
   await navigator.clipboard.writeText(url);setCopied(true);
   clearTimeout(clock.current);clock.current=window.setTimeout(()=>setCopied(false),2400);
  }catch{
   setManual(url);dialog.current?.showModal();
   requestAnimationFrame(()=>dialog.current?.querySelector('input')?.select());
  }
 }
 const matches=items.filter(item=>item.title.toLowerCase().includes(query.trim().toLowerCase()));
 return <div className="ws-bar" data-family={family} data-focus={focus} role="group" aria-label="Workspace controls">
  <Link href={href}><ArrowLeft size={16}/>{name}</Link>
  <button type="button" aria-label="Jump to a section or field" aria-keyshortcuts="Control+Shift+K Meta+Shift+K" title="Jump to a section or field" onClick={open}><ListFilter size={17}/><span>Jump to</span></button>
  <button type="button" aria-pressed={focus} aria-label="Focus mode" title="Focus mode" onClick={()=>setFocus(!focus)}>{focus?<Minimize2 size={17}/>:<Maximize2 size={17}/>}<span>{focus?'Exit focus':'Focus'}</span></button>
  <button type="button" aria-label="Copy tool link" title="Copy link without your inputs" onClick={copy}>{copied?<Check size={17}/>:<Link2 size={17}/>}<span>{copied?'Copied':'Copy link'}</span></button>
  <span aria-live="polite" className="ws-announcement">{copied?'Tool link copied.':''}</span>
  <dialog ref={dialog} onClose={()=>{setItems([]);setManual('');setQuery('');}} aria-label={manual?'Copy tool link':'Jump to a section or field'}>
   <header><Focus size={19}/><strong>{manual?'Copy tool link':'Jump to'}</strong><button type="button" aria-label="Close" onClick={()=>dialog.current?.close()}><X size={18}/></button></header>
   {manual?<input aria-label="Tool link" readOnly value={manual} onFocus={e=>e.target.select()}/>:<>
    <input ref={finder} type="search" aria-label="Filter sections and fields" placeholder="Find a section or field" value={query} onChange={e=>setQuery(e.target.value)}
     onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&matches[0]){e.preventDefault();go(matches[0].node);}}}/>
    <div className="ws-jumps">{matches.map(({title,node},i)=><button type="button" onClick={()=>go(node)} key={i}>{title}<ChevronRight size={16}/></button>)}
     {!matches.length&&<p>No matching section or field.</p>}</div>
   </>}
  </dialog>
 </div>;
}
