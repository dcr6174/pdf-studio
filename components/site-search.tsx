'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {ToolSearchDialog} from '@/components/tool-search-dialog';

/* The palette is reachable on every page with Ctrl/Cmd K. The homepage keeps its own
   instance, because there the search box lives in the page instead of a dialog. */
export function SiteSearch(){
 const [open,setOpen]=useState(false);
 const pathname=usePathname()||'/';
 const home=pathname==='/';
 useEffect(()=>{
  if(home)return;
  const onKey=(event:KeyboardEvent)=>{
   if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setOpen(true);}
  };
  window.addEventListener('keydown',onKey);
  return()=>window.removeEventListener('keydown',onKey);
 },[home]);
 if(home)return null;
 return <ToolSearchDialog open={open} onOpenChange={setOpen} onSelect={id=>{window.location.href='/tools/'+id;}}/>;
}
