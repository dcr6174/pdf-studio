'use client';
import {useSyncExternalStore} from 'react';
import {LayoutGrid, List} from 'lucide-react';
import {FILE_VIEW_KEY, type FileView} from '@/lib/file-view-policy';
import './file-view-switch.css';

const listeners=new Set<()=>void>();
function savedView(): FileView {
  return document.documentElement.dataset.fileView==='list'?'list':'cards';
}
function subscribe(listener:()=>void){
  listeners.add(listener);
  const sync=(event:StorageEvent)=>{
    if(event.key!==FILE_VIEW_KEY&&event.key!==null)return;
    document.documentElement.dataset.fileView=event.newValue==='list'?'list':'cards';
    listener();
  };
  window.addEventListener('storage',sync);
  return ()=>{listeners.delete(listener);window.removeEventListener('storage',sync);};
}
function changeView(view:FileView){
  document.documentElement.dataset.fileView=view;
  try{localStorage.setItem(FILE_VIEW_KEY,view);}catch{}
  listeners.forEach(listener=>listener());
}
const serverView=():FileView=>'cards';

export function FileViewSwitch({label='Files'}:{label?:string}){
  const view=useSyncExternalStore(subscribe,savedView,serverView);
  return <div className="file-view-switch" role="group" aria-label={`${label} layout`}>
    <button type="button" aria-pressed={view==='cards'} aria-label="Card view" title="Card view" onClick={()=>changeView('cards')}><LayoutGrid size={16} aria-hidden="true"/></button>
    <button type="button" aria-pressed={view==='list'} aria-label="List view" title="List view" onClick={()=>changeView('list')}><List size={16} aria-hidden="true"/></button>
  </div>;
}
