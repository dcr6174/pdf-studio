'use client';
import {useState} from 'react';
import {StudioGlyph} from './studio-glyph';
import {Star} from 'lucide-react';
import {homeTools, findHomeTools, type HomeTool} from '@/lib/home-catalog';
import {getFavourites,toggleFavourite} from '@/lib/favourite-tools';

export function StudioLibrary({query,onSelect,disabled,close}:{query:string;onSelect?:(id:string)=>void;disabled:boolean;close:()=>void}){
  const [saved,setSaved]=useState(getFavourites);
  const key=(t:HomeTool)=>t.pdfId??t.href;
  const items=query.trim()?findHomeTools(query).slice(0,40):saved.flatMap(id=>homeTools.find(t=>key(t)===id)??[]);
  const current=homeTools.find(t=>t.href===window.location.pathname);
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
  </section>;
}
