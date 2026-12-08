'use client';
import {useState} from 'react';
import Link from '@/components/browser-link';
import {everydayCategories,everydayTools} from '@/lib/everyday-tools';
import './everyday-tools.css';

export function EverydayDirectory(){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('All');
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const shown=everydayTools.filter(t=>(category==='All'||category===t.category)&&terms.every(q=>(t.title+' '+t.description+' '+t.category).toLowerCase().includes(q)));
 return <section className="everyday-directory">
  <label className="everyday-search">Search utilities<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try JSON, GST or kilograms"/></label>
  <div className="everyday-categories" aria-label="Utility categories">{['All',...everydayCategories].map(c=><button type="button" key={c} aria-pressed={c===category} onClick={()=>setCategory(c)}>{c}</button>)}</div>
  <p role="status">{shown.length} {shown.length===1?'utility':'utilities'} found</p>
  <div className="everyday-grid">{shown.map(t=><Link key={t.slug} href={'/utilities/'+t.slug} className="everyday-card"><span>{t.category}</span><h2>{t.title}</h2><p>{t.description}</p></Link>)}</div>
  {!shown.length&&<p>No matching tools. Try a different search.</p>}
 </section>;
}
