'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useState} from 'react';
import {Search} from 'lucide-react';
import Link from './browser-link';
import {audioTools} from '@/lib/audio-tools';
import {videoTools} from '@/lib/video-tools';
import {isRetiredToolPath} from '@/lib/retired-tool-paths';

const live=<T extends {slug:string}>(tools:readonly T[])=>tools.filter(tool=>!isRetiredToolPath('/media/'+tool.slug));
const sections=[{name:'Video & GIF',tools:live(videoTools)},{name:'Audio',tools:live(audioTools)}];
export function MediaDirectory(){
  const [query,setQuery]=useState('');
  const [group,setGroup]=useState('All');
  const terms=query.toLowerCase().trim().split(/\s+/);
  const results=sections.filter(s=>group==='All'||s.name===group).map(s=>({...s,tools:s.tools.filter(t=>terms.every(term=>(t.title+' '+t.description).toLowerCase().includes(term)))}));
  const count=results.reduce((total,s)=>total+s.tools.length,0);
  return <>
    <label className="studio-directory-search"><Search size={19}/><input type="search" aria-label="Search media tools" placeholder="Search audio, video and GIF tools" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <div className="everyday-filters studio-media-filters" role="group" aria-label="Media type">{['All',...sections.map(s=>s.name)].map(name=><button key={name} aria-pressed={name===group} onClick={()=>setGroup(name)}>{name}</button>)}</div>
    <p role="status">{count} {count===1?'tool':'tools'}</p>
    {results.map(({name,tools})=>tools.length>0&&<section key={name}><h2 className="media-section-title">{name}</h2><div className="audio-directory">{tools.map(t=><Link className="audio-card" href={'/media/'+t.slug} key={t.slug}><StudioGlyph id={t.slug} category="media" size={44}/><h3>{t.title}</h3><p>{t.description}</p></Link>)}</div></section>)}
    {!count&&<button onClick={()=>{setQuery('');setGroup('All');}}>Clear filters</button>}
  </>;
}
