'use client';
import {useMemo,useState} from 'react';
import Link from '@/components/browser-link';
import {everydayCategories,everydayTools,searchEverydayTools} from '@/lib/everyday-tools';
import './everyday-tools.css';

const pageSize=48;
export function EverydayDirectory(){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('All'),[page,setPage]=useState(0);
 const shown=useMemo(()=>searchEverydayTools(query,category),[query,category]);
 const lastPage=Math.max(0,Math.ceil(shown.length/pageSize)-1),current=Math.min(page,lastPage);
 const visible=shown.slice(current*pageSize,(current+1)*pageSize);
 return <section className="everyday-directory">
  <label className="everyday-search">Search utilities<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Try JSON, GST or kilograms"/></label>
  <div className="everyday-categories" aria-label="Utility categories">{['All',...everydayCategories].map(c=><button type="button" key={c} aria-pressed={c===category} onClick={()=>{setCategory(c);setPage(0);}}>{c}</button>)}</div>
  <p role="status">{shown.length} {shown.length===1?'utility':'utilities'} found{shown.length>pageSize?' · '+(current*pageSize+1)+'–'+Math.min((current+1)*pageSize,shown.length):''}</p>
  <div className="everyday-grid">{visible.map(t=><Link key={t.slug} href={'/utilities/'+t.slug} className="everyday-card"><span>{t.category}</span><h2>{t.title}</h2><p>{t.description}</p></Link>)}</div>
  {!shown.length&&<p>No matching tools. Try a different search or category.</p>}
  {shown.length>pageSize&&<nav className="everyday-actions everyday-pagination" aria-label="Utility results pages"><button type="button" disabled={current===0} onClick={()=>setPage(current-1)}>Previous</button><span>Page {current+1} of {lastPage+1}</span><button type="button" disabled={current===lastPage} onClick={()=>setPage(current+1)}>Next</button></nav>}
  <p className="everyday-privacy">{everydayTools.length} available utilities and conversion presets. Each conversion direction uses a shared calculation engine.</p>
 </section>;
}
