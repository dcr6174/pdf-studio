'use client';
import {useSyncExternalStore} from 'react';
import {Star} from 'lucide-react';
import {isFavourite,toggleFavourite} from '@/lib/favourite-tools';

function subscribe(update:()=>void){
  window.addEventListener('studio-favourites',update);
  window.addEventListener('storage',update);
  return ()=>{
    window.removeEventListener('studio-favourites',update);
    window.removeEventListener('storage',update);
  };
}
export function WorkspaceStar({tool}:{tool:string}){
  const saved=useSyncExternalStore(subscribe,()=>isFavourite(tool),()=>false);
  const label=saved?'Remove from favourites':'Add to favourites';
  return <button type="button" className="workspace-star" title={label} aria-label={label}
    aria-pressed={saved} onClick={()=>toggleFavourite(tool)}>
    <Star size={19} aria-hidden="true" fill={saved?'currentColor':'none'}/>
  </button>;
}
