'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {Globe,Check} from 'lucide-react';
import {languages,toolFor,toolLocales,toolPath,type ToolLocale} from '@/lib/merge-guide/routes';
import './language-menu.css';

const PREFIXED:ToolLocale[]=['hi','te'];

/** Split a localised path into its locale and the English path it mirrors. */
function split(path:string){
 for(const locale of PREFIXED){
  if(path===`/${locale}`)return {locale,rest:'/'};
  if(path.startsWith(`/${locale}/`))return {locale,rest:path.slice(locale.length+1)};
 }
 return {locale:'en' as ToolLocale,rest:path};
}

const SHORT:Record<ToolLocale,string>={en:'EN',hi:'हि',te:'ते'};

/**
 * One language control for the whole site, in the shared header. It only offers a
 * translation that exists: on a page with no Hindi or Telugu version the entry is
 * disabled and says so, rather than sending the reader to an English page in
 * silence.
 */
export function LanguageMenu(){
 const pathname=usePathname()||'/';
 const [open,setOpen]=useState(false);
 const wrap=useRef<HTMLDivElement>(null);
 const {locale:current,rest}=split(pathname);
 const key=toolFor(rest);
 const options=toolLocales.map((locale)=>{
  const href=locale===current?pathname:key?toolPath(locale,key):null;
  return {locale,href,label:languages[locale].label,english:languages[locale].english};
 });
 useEffect(()=>{
  if(!open)return;
  const close=(event:MouseEvent)=>{if(!wrap.current?.contains(event.target as Node))setOpen(false);};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false);};
  document.addEventListener('mousedown',close);
  document.addEventListener('keydown',escape);
  return ()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',escape);};
 },[open]);
 return <div className="language-menu" ref={wrap}>
  <button type="button" className="language-trigger" aria-haspopup="menu" aria-expanded={open} aria-label={`Language: ${languages[current].label}`} title="Language" onClick={()=>setOpen(!open)}>
   <Globe size={20} aria-hidden="true"/>
   <span className="language-code">{SHORT[current]}</span>
  </button>
  {open&&<div className="language-sheet" role="menu" aria-label="Language">
   <p className="language-heading">Read this page in</p>
   {options.map((option)=>{
    const active=option.locale===current;
    const body=<><span className="language-name">{option.label}</span>{option.english&&<span className="language-english">{option.english}</span>}{active&&<Check size={16} aria-hidden="true"/>}</>;
    if(active)return <span key={option.locale} className="language-option is-current" role="menuitem" aria-current="true">{body}</span>;
    if(!option.href)return <span key={option.locale} className="language-option is-missing" role="menuitem" aria-disabled="true">
      {body}
      <small>No {option.english} version of this page yet</small>
    </span>;
    return <a key={option.locale} className="language-option" role="menuitem" href={option.href} hrefLang={languages[option.locale].tag} lang={languages[option.locale].tag}>{body}</a>;
   })}
   <p className="language-note">Translated pages: the tool pages listed, and their guides. Everything else stays in English.</p>
  </div>}
 </div>;
}
