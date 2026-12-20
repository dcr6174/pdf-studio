'use client';
import {CollectionContext} from './collection-context';
import {clearRecent,getRecent} from '@/lib/recent-tools';
import {useContext,useState} from 'react';
import {StudioGlyph} from './studio-glyph';
import {Star} from 'lucide-react';
import {homeTools, findHomeTools, findSavedTool, savedToolKey, type HomeTool} from '@/lib/home-catalog';
import {getFavourites,toggleFavourite} from '@/lib/favourite-tools';

export function StudioLibrary({query,onSelect,disabled,close}:{query:string;onSelect?:(id:string)=>void;disabled:boolean;close:()=>void}){
  const collection=useContext(CollectionContext);
  const [recent,setRecent]=useState<string[]>(()=>{
    if(!collection)return [];
    try{
      const visited:unknown=JSON.parse(localStorage.getItem('pdf-studio-visited-tools')??'[]');
      return [...new Set([...(Array.isArray(visited)?visited:[]),...getRecent()])].slice(0,6);
    }catch{return getRecent();}
  });
  const [saved,setSaved]=useState(getFavourites);
  const key=savedToolKey;
  const items=query.trim()?findHomeTools(query).slice(0,40):saved.flatMap(id=>findSavedTool(id)??[]);
  const current=collection?.tool.startsWith('/utilities/')?findSavedTool(collection.tool):homeTools.find(t=>t.href===window.location.pathname);
  const row=(t:HomeTool)=><div className="library-tool" key={t.href}>
    <a href={t.href} aria-disabled={disabled||undefined} onClick={e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
      if(disabled){e.preventDefault();return;}
      if(t.pdfId&&onSelect){e.preventDefault();onSelect(t.pdfId);}
      close();
    }}><StudioGlyph id={t.pdfId??t.href.split('/').at(-1)!} category={t.collection} size={30}/>{t.title}</a>
    <button type="button" aria-label={'Favourite '+t.title} aria-pressed={saved.includes(key(t))} onClick={()=>setSaved(toggleFavourite(key(t)))}><Star size={17}/></button>
  </div>;
  return <section className="drawer-library"><h2>{query.trim()?'Matching tools':'Favourites'}</h2>
    {items.map(row)}
    {!items.length&&<p>{query.trim()?'No matching tools.':'Star a tool here to keep it on this device.'}</p>}
    {!query.trim()&&current&&!saved.includes(key(current))&&row(current)}
    {collection&&!query.trim()&&<details className="drawer-history">
      <summary>Recently used tools</summary>
      {recent.flatMap(id=>findSavedTool(id)??[]).map(row)}
      {recent.length?<button type="button" onClick={()=>{
        try{localStorage.removeItem('pdf-studio-visited-tools');}catch{/* optional */}
        clearRecent();setRecent([]);
      }}>Clear tool history</button>:<p>No tools used yet.</p>}
    </details>}
  </section>;
}
