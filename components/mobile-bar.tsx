'use client';

import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {FolderOpen,Home,Star,X} from 'lucide-react';
import Link from './browser-link';
import {getFavourites,toggleFavourite} from '@/lib/favourite-tools';
import {seoTools} from '@/lib/seo-tools';
import {toolCheckPages} from '@/lib/tool-check-pages';
import './mobile-bar.css';

/** The phone's bottom bar. The header keeps the logo, search and the menu, and
 * everything that used to crowd it lives here or in the drawer. */
export function MobileBar(){
  const pathname=usePathname()??'';
  const slug=pathname.startsWith('/tools/')?pathname.slice(7).replace(/\/+$/,''):'';
  const [open,setOpen]=useState(false);
  const [saved,setSaved]=useState<string[]>([]);
  useEffect(()=>{
    const sync=()=>setSaved(getFavourites());
    sync();
    window.addEventListener('studio-favourites',sync);
    window.addEventListener('storage',sync);
    return()=>{window.removeEventListener('studio-favourites',sync);window.removeEventListener('storage',sync);};
  },[]);
  useEffect(()=>{
    if(!open)return;
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false);};
    window.addEventListener('keydown',close);
    return()=>window.removeEventListener('keydown',close);
  },[open]);
  const named=(id:string):{id:string;slug:string;title:string}|undefined=>{
    const seo=seoTools.find((tool)=>tool.id===id)??seoTools.find((tool)=>tool.slug===id);
    if(seo)return {id:seo.id,slug:seo.slug,title:seo.title};
    const page=toolCheckPages[id];
    return page?{id,slug:id,title:page.title}:undefined;
  };
  const starred=saved.map(named).filter((tool):tool is {id:string;slug:string;title:string}=>Boolean(tool));
  const here=slug?named(slug):undefined;
  return <>
    {open&&<div className="mobile-bar-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-bar-favourites">
      <div className="mobile-bar-sheet-head">
        <h2 id="mobile-bar-favourites">Favourites</h2>
        <button type="button" className="mobile-bar-close" aria-label="Close favourites" onClick={()=>setOpen(false)}><X size={20}/></button>
      </div>
      {here&&<button type="button" className="mobile-bar-here" aria-pressed={saved.includes(here.id)} onClick={()=>setSaved(toggleFavourite(here.id))}>
        <Star size={18} fill={saved.includes(here.id)?'currentColor':'none'} aria-hidden="true"/>
        {saved.includes(here.id)?'Saved to favourites':'Save this tool to favourites'}
      </button>}
      {starred.length?<ul className="mobile-bar-list">
        {starred.map((tool)=><li key={tool.id}><Link href={'/tools/'+tool.slug} onClick={()=>setOpen(false)}>{tool.title}</Link>
          <button type="button" aria-label={'Remove '+tool.title+' from favourites'} onClick={()=>setSaved(toggleFavourite(tool.id))}><X size={16}/></button></li>)}
      </ul>:<p className="mobile-bar-empty">No favourites yet. Open a tool and tap Save this tool.</p>}
    </div>}
    <nav className="mobile-bar" aria-label="Phone navigation">
      <Link href="/"><Home size={22} aria-hidden="true"/><span>Home</span></Link>
      <button type="button" aria-expanded={open} onClick={()=>setOpen((value)=>!value)}><Star size={22} aria-hidden="true"/><span>Favourites</span></button>
      <Link href="/#shelf"><FolderOpen size={22} aria-hidden="true"/><span>My files</span></Link>
    </nav>
  </>;
}
