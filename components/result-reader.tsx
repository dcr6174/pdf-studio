'use client';

import {useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowUp,Maximize2,WrapText,X} from 'lucide-react';

export function ResultReader({text,title}:{text:string;title:string}){
 const box=useRef<HTMLDialogElement>(null),viewer=useRef<HTMLTextAreaElement>(null);
 const [search,setSearch]=useState(''),[wrap,setWrap]=useState(true),[index,setIndex]=useState(0);
 const matches=useMemo(()=>{
  if(!search)return [];
  const found:number[]=[];
  let start=0;
  while((start=text.indexOf(search,start))!==-1){
   found.push(start);start+=search.length;
   if(found.length===10000)break;
  }
  return found;
 },[text,search]);
 function find(next:number){
  const area=viewer.current;
  if(!area||!matches.length)return;
  const i=(next+matches.length)%matches.length;
  setIndex(i);
  const start=matches[i];
  area.focus();area.setSelectionRange(start,start+search.length);
  // Use the browser's own wrapping and caret positioning for long reports.
  area.blur();area.focus();
 }
 if(!text)return null;
 return <>
  <button type="button" className="everyday-button ws-inspect" aria-label="Expand and search result" title="Expand and search result" onClick={()=>{setSearch('');setIndex(0);box.current?.showModal();}}><Maximize2 size={16}/></button>
  <dialog ref={box} className="ws-reader" aria-label="Result viewer">
   <header><strong>{title}</strong><button type="button" aria-label="Close result viewer" onClick={()=>box.current?.close()}><X size={18}/></button></header>
   <div className="reader-search">
    <input type="search" placeholder="Find exact text" aria-label="Find exact text" value={search} onChange={e=>{setSearch(e.target.value);setIndex(-1);}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();find(e.shiftKey?(index<0?-1:index-1):index+1);}}}/>
    <span role="status">{search?(index<0?matches.length+' matches':(index+1)+' / '+matches.length)+(matches.length===10000?'+':''):''}</span>
    <button type="button" aria-label="Previous match" disabled={!matches.length} onClick={()=>find(index<0?-1:index-1)}><ArrowUp size={16}/></button>
    <button type="button" aria-label="Next match" disabled={!matches.length} onClick={()=>find(index+1)}><ArrowDown size={16}/></button>
    <button type="button" aria-label="Wrap long lines" aria-pressed={wrap} onClick={()=>setWrap(!wrap)}><WrapText size={16}/></button>
   </div>
   <textarea ref={viewer} readOnly aria-label="Expanded result" spellCheck={false} wrap={wrap?'soft':'off'} value={text} style={{whiteSpace:wrap?'pre-wrap':'pre'}}/>
   <small>{text.length.toLocaleString()} characters · {text.split('\n').length.toLocaleString()} lines</small>
  </dialog>
 </>;
}
