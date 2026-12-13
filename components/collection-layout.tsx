'use client';
import {type ReactNode,useEffect,useMemo} from 'react';
import {usePathname} from 'next/navigation';
import {seoPages} from '@/lib/seo-tools';
import {CollectionContext} from './collection-context';
import './collection-layout.css';

const directories=new Set(['image-studio','creative-studio','guides','qr-guides']);
function toolKey(path:string){
  const [,section,slug,subpath]=path.split('/');
  if(!slug||subpath||section==='guides'||directories.has(slug))return '';
  if(section==='tools')return seoPages.find(page=>page.slug===slug)?.id??path;
  return path;
}

export default function CollectionLayout({children}:{children:ReactNode}){
  const path=usePathname()??'';
  const value=useMemo(()=>({path,tool:toolKey(path)}),[path]);
  useEffect(()=>{
    if(!value.tool)return;
    try {
      const key='pdf-studio-visited-tools';
      const raw:unknown=JSON.parse(localStorage.getItem(key)??'[]');
      const previous=Array.isArray(raw)?raw.filter(x=>typeof x==='string'&&x!==value.tool):[];
      localStorage.setItem(key,JSON.stringify([value.tool,...previous].slice(0,6)));
    } catch { /* Storage is optional. Never include queries, input or filenames. */ }
  },[value]);
  if(path==='/')return <CollectionContext.Provider value={null}>{children}</CollectionContext.Provider>;
  return <CollectionContext.Provider value={value}>
    <div className="collection-layout" data-section={path.split('/')[1]} data-workspace={!!value.tool}>
      {children}
    </div>
  </CollectionContext.Provider>;
}
