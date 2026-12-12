'use client';
import {useState} from 'react';
import {ArrowUpRight,ChevronDown,ChevronRight,Search} from 'lucide-react';
import {planningTools} from '@/lib/planning-tools';
import {StudioGlyph} from './studio-glyph';
import Link from './browser-link';

type Tool=typeof planningTools[number];
function matches(t:Tool,query:string){
 return query.trim().toLowerCase().split(/\s+/).every(s=>(t.title+' '+t.description+' '+t.category).toLowerCase().includes(s));
}
function Filter({query,change,label}:{query:string;change:(v:string)=>void;label:string}){
 return <label className="plan-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label={label} placeholder={label} value={query} onChange={e=>change(e.target.value)}/></label>;
}

export function PlanningBrowse(){
 const [query,setQuery]=useState(''),[group,setGroup]=useState('All');
 const tools=planningTools.filter(t=>(group==='All'||group===t.category)&&matches(t,query));
 const groups=['All',...new Set(planningTools.map(t=>t.category))];
 return <>
  <div className="plan-toolbar"><Filter query={query} change={setQuery} label="Search calculators"/>
   <div className="plan-modes" role="group" aria-label="Filter calculators">{groups.map(g=><button key={g} aria-pressed={group===g} onClick={()=>setGroup(g)}>{g}</button>)}</div>
  </div>
  <p role="status" className="plan-count">{tools.length} {tools.length===1?'calculator':'calculators'}{!tools.length&&<> · <button onClick={()=>{setGroup('All');setQuery('');}}>Clear filters</button></>}</p>
  {groups.slice(1).map(category=>{
   const list=tools.filter(t=>t.category===category);
   return list.length?<section key={category} aria-labelledby={'planning-'+category}><h2 id={'planning-'+category}>{category}</h2>
    <div className="planning-directory">{list.map(t=><Link className="planning-card" key={t.slug} href={'/planning/'+t.slug}>
     <StudioGlyph id={t.slug} category="planning" size={40}/><ArrowUpRight aria-hidden="true" size={17}/><h3>{t.title}</h3><p>{t.description}</p>
    </Link>)}</div></section>:null;
  })}
 </>;
}
export function RelatedCalculators({tool}:{tool:Tool}){
 const [query,setQuery]=useState('');
 const words=new Set(tool.slug.split('-').filter(w=>w.length>2));
 const score=(t:Tool)=>t.slug.split('-').filter(w=>words.has(w)).length;
 const items=planningTools.filter(t=>t.category===tool.category&&t.slug!==tool.slug).sort((a,b)=>score(b)-score(a));
 if(!items.length)return null;
 const results=items.slice(4).filter(t=>matches(t,query));
 const link=(t:Tool,featured:boolean)=><Link key={t.slug} href={'/planning/'+t.slug}>
  {featured&&<StudioGlyph id={t.slug} category="planning" size={33}/>}
  <span>{t.title}</span><ChevronRight size={16} aria-hidden="true"/>
 </Link>;
 return <nav className="planning-related" aria-label="Related planning tools">
  <div className="plan-heading"><h2>More {tool.category.toLowerCase()} tools</h2><Link href="/planning">View all <ArrowUpRight size={15} aria-hidden="true"/></Link></div>
  <div className="plan-links">{items.slice(0,4).map(t=>link(t,true))}</div>
  {items.length>4&&<details><summary>Explore {items.length-4} more <ChevronDown size={18} aria-hidden="true"/></summary>
   <Filter query={query} change={setQuery} label={'Search more '+tool.category.toLowerCase()+' tools'}/>
   <p role="status" className="plan-count">{results.length?results.length+' available':'No matches. Try a shorter search.'}</p>
   <div className="plan-list">{results.map(t=>link(t,false))}</div>
  </details>}
 </nav>;
}
