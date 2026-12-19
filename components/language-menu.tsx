'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {Globe,Check} from 'lucide-react';
import {
  findGuide,
  guideLocales,
  languages,
  pathFor,
  toolFor,
  toolLocales,
  toolPath,
  type Locale,
} from '@/lib/merge-guide/routes';
import './language-menu.css';

const PREFIXED:Locale[]=['zh-cn','zh-tw','hi','te'];

/** Split a localised path into its locale and the English path it mirrors. */
function split(path:string){
  for(const locale of PREFIXED){
    if(path===`/${locale}`)return {locale,rest:'/'};
    if(path.startsWith(`/${locale}/`))return {locale,rest:path.slice(locale.length+1)};
  }
  return {locale:'en' as Locale,rest:path};
}

const SHORT:Record<Locale,string>={en:'EN','zh-cn':'简','zh-tw':'繁',hi:'हि',te:'ते'};

type Option={locale:Locale;href:string};

/**
 * One language control for the whole site, in the shared header.
 *
 * It offers only the languages that exist for the page you are on, worked out
 * from the route map rather than from a prefix guess: tool pages have English,
 * Hindi and Telugu; the original ten blog guides also have Simplified and
 * Traditional Chinese; every other page is English only.
 */
export function LanguageMenu(){
  const pathname=usePathname()||'/';
  const [open,setOpen]=useState(false);
  const wrap=useRef<HTMLDivElement>(null);
  const {locale:current,rest}=split(pathname);
  const tool=toolFor(rest);
  const guide=findGuide(/^\/blog\/([^/]+)$/.exec(rest)?.[1]??'');

  const options:Option[]=tool
    ?toolLocales.map((locale)=>({locale,href:toolPath(locale,tool)}))
    :guide
      ?guideLocales(guide).map((locale)=>({locale,href:pathFor(locale,guide)}))
      :[{locale:'en',href:'/'}];

  // The page we are on always has itself in the list, even if the route map
  // does not know it yet.
  if(!options.some((option)=>option.locale===current))options.unshift({locale:current,href:pathname});

  useEffect(()=>{
    if(!open)return;
    const close=(event:MouseEvent)=>{if(!wrap.current?.contains(event.target as Node))setOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false);};
    document.addEventListener('mousedown',close);
    document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',escape);};
  },[open]);

  const name=(locale:Locale)=>languages[locale].label;
  const englishOnly=options.length===1;

  return <div className="language-menu" ref={wrap}>
    <button type="button" className="language-trigger" aria-haspopup="true" aria-expanded={open} aria-controls="language-sheet" aria-label={`Language: ${name(current)}`} title="Language" onClick={()=>setOpen(!open)}>
      <Globe size={20} aria-hidden="true"/>
      <span className="language-code">{SHORT[current]}</span>
    </button>
    {/* Always in the HTML, opened by the button: the links stay crawlable and the
        language contract checks read them straight out of the server response. */}
    <div id="language-sheet" className="language-sheet" hidden={!open}>
      <p className="language-heading">Read this page in</p>
      <nav className="lt-locales" aria-label="Language">
        {options.map((option)=>{
          const active=option.locale===current;
          return <a key={option.locale} className={'language-option'+(active?' is-current':'')} href={option.href} hrefLang={languages[option.locale].tag} lang={languages[option.locale].tag} aria-current={active?'page':undefined}>
            <span className="language-name">{name(option.locale)}</span>
            {languages[option.locale].english&&<span className="language-english">{languages[option.locale].english}</span>}
            {active&&<Check size={16} aria-hidden="true"/>}
          </a>;
        })}
      </nav>
      {englishOnly&&<p className="language-note">This page is English only.</p>}
    </div>
  </div>;
}
