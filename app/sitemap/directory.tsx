'use client';
import {useState} from 'react';
import {Search,X} from 'lucide-react';
type Entry={href:string;title:string};
export function MapDirectory({groups}:{groups:{href:string;label:string;tools:Entry[]}[]}){
 const [query,setQuery]=useState('');
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=groups.map(g=>({...g,tools:terms.length?g.tools.filter(t=>terms.every(s=>(t.title+' '+t.href).toLowerCase().includes(s))):g.tools})).filter(g=>g.tools.length);
 return <>
  <label className="map-search"><Search size={20}/><input type="search" aria-label="Search site map" placeholder="Search by tool name or format" value={query} onChange={e=>setQuery(e.target.value)}/>
   {query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={17}/></button>}</label>
  <p role="status">{terms.length?matches.length?matches.reduce((n,g)=>n+g.tools.length,0)+' matching tools':'No matches. Try a file type such as PDF or JPG.':''}</p>
  {matches.map(g=><details key={g.href+(terms.length?'results':'all')} open={!!terms.length}>
    <summary>{g.label}<span>{g.tools.length}</span></summary>
    <a className="map-hub" href={g.href}>Browse {g.label} →</a>
    <div className="map-links">{g.tools.map(t=><a key={t.href} href={t.href}>{t.title}</a>)}</div>
  </details>)}
 </>;
}
