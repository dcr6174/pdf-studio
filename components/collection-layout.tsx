'use client';
import {type ReactNode,useEffect,useMemo,useSyncExternalStore} from 'react';
import {usePathname} from 'next/navigation';
import {seoPages} from '@/lib/seo-tools';
import {CollectionContext} from './collection-context';
import {utilityOwner} from '@/lib/utility-groups';
import './collection-layout.css';

function subscribe(update:()=>void){
  window.addEventListener('hashchange',update);
  return ()=>window.removeEventListener('hashchange',update);
}

// Keep only registered task identifiers. Never store arbitrary hashes or queries.
function selectedTask(){
  const {hash,pathname}=location;
  const slug=hash.startsWith('#mode-')?hash.slice(6):
    hash.startsWith('#example-')?document.getElementById(hash.slice(1))?.dataset.mode:undefined;
  if(!slug)return '';
  const owner=utilityOwner(slug);
  return owner&&pathname==='/utilities/'+owner?'/utilities/'+slug:'';
}

const directories=new Set(['image-studio','creative-studio','guides','qr-guides']);
function toolKey(path:string){
  const [,section,slug,subpath]=path.split('/');
  if(!slug||subpath||section==='guides'||directories.has(slug))return '';
  if(section==='tools')return seoPages.find(page=>page.slug===slug)?.id??path;
  return path;
}

export default function CollectionLayout({children}:{children:ReactNode}){
  const path=usePathname()??'';
  const task=useSyncExternalStore(subscribe,selectedTask,()=>'');
  const value=useMemo(()=>({path,tool:task||toolKey(path)}),[path,task]);
  useEffect(()=>{
    if(!value.tool||task!==selectedTask())return;
    try {
      const key='pdf-studio-visited-tools';
      const raw:unknown=JSON.parse(localStorage.getItem(key)??'[]');
      const previous=Array.isArray(raw)?raw.filter(x=>typeof x==='string'&&x!==value.tool):[];
      localStorage.setItem(key,JSON.stringify([value.tool,...previous].slice(0,6)));
    } catch { /* Storage is optional. Never include queries, input or filenames. */ }
  },[value,task]);
  if(path==='/')return <CollectionContext.Provider value={null}>{children}</CollectionContext.Provider>;
  return <CollectionContext.Provider value={value}>
    <div className="collection-layout" data-section={path.split('/')[1]} data-workspace={!!value.tool}>
      {children}
    </div>
  </CollectionContext.Provider>;
}
