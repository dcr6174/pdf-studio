'use client';

import {useEffect,useState,type ReactNode} from 'react';
import {workshopTools} from '@/lib/workshop-catalog';
import {getEverydayTool} from '@/lib/everyday-tools';
import {getFileTool} from '@/lib/file-tools';

type Option={slug:string;title:string};

async function loadMode(slug:string) {
  if(workshopTools.some(t=>t.slug===slug)){
    const {Workshop}=await import('./workshop');
    return <Workshop key={slug} slug={slug}/>;
  }
  const file=getFileTool(slug);
  const tool=getEverydayTool(slug)??file;
  if(!tool)throw Error('Unknown mode');
  const {workspace}=await import('./utility-workspace');
  return workspace(slug,!!file,{title:tool.title,description:tool.description});
}

/** The initial workspace is server-rendered. A fragment is an allowlisted
 * selection, never a module path or a second, indexable tool route. */
export function UtilityModes({options,children,navigation}:{options:Option[];children:ReactNode;navigation:ReactNode}){
  const first=options[0].slug;
  const [selection,setSelection]=useState<{slug:string;body:ReactNode}|null>(null);
  // Hydration and workspace replacement can undo the browser's initial reveal.
  useEffect(()=>{
    function reveal(){
      const hash=location.hash;
      if(!hash.startsWith('#example-'))return;
      const target=document.getElementById(hash.slice(1));
      const lesson=target?.closest('details.utility-lesson');
      if(target&&lesson instanceof HTMLDetailsElement&&!lesson.open){
        lesson.open=true;
        target.scrollIntoView({block:'start'});
      }
    }
    const frame=requestAnimationFrame(reveal);
    window.addEventListener('hashchange',reveal);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('hashchange',reveal);};
  },[selection]);
  useEffect(()=>{
    let revision=0;
    function show(){
      const id=++revision;
      const hash=window.location.hash;
      const requested=hash.startsWith('#mode-')?hash.slice(6):
        document.getElementById(hash.slice(1))?.dataset.mode;
      const match=options.find(option=>option.slug===requested);
      if(!match||match.slug===first){setSelection(null);return;}
      const slug=match.slug;
      setSelection({slug,body:<p role="status">Opening {match.title}…</p>});
      loadMode(slug).then(body=>{
        if(id===revision)setSelection({slug,body});
      }).catch(()=>{
        if(id===revision)setSelection({slug,body:<p role="alert">Could not load {match.title}. <button onClick={show}>Try again</button></p>});
      });
    }
    show();
    window.addEventListener('hashchange',show);
    return ()=>{revision++;window.removeEventListener('hashchange',show);};
  },[first,options]);
  return <>
    <label className="utility-mode-picker">Choose a task
      <select value={selection?.slug??first} onChange={e=>{
        window.location.hash=e.target.value===first?'':'mode-'+e.target.value;
      }}>
        {options.map(item=><option key={item.slug} value={item.slug}>{item.title}</option>)}
      </select>
    </label>
    <div data-utility-workspace={selection?.slug??first}>{selection?.body??children}</div>
    {selection&&navigation}
  </>;
}
