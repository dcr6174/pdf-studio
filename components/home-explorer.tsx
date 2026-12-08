'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {Search,UploadCloud,X,ArrowRight,ChevronDown,Star,Clock3,ShieldCheck,LockKeyhole,BadgeCheck,Zap,FileText,Grid2X2,PenLine,Repeat2,Coffee,ArrowUpRight,Calculator,Code2,ImageIcon,Layers3,Type,Users,Flag,Mail} from 'lucide-react';
import {tools,PDF_TOOL_COUNT,type Tool} from '@/lib/tools';
import {searchScientificTool} from '@/lib/scientific-calculator';
import {fileTools,searchFileTools} from '@/lib/file-tools';
import {everydayTools,getEverydayTool,searchEverydayTools} from '@/lib/everyday-tools';
import {seoTools} from '@/lib/seo-tools';
import {toolIcons} from '@/lib/tool-icons';
import {searchToolsDetailed} from '@/lib/tool-search';
import {getRecent} from '@/lib/recent-tools';
import {getFavourites,toggleFavourite} from '@/lib/favourite-tools';
import {activateHandoff,HANDOFF_READY,handoffForPath,notifyHandoffReady,putHandoff,takeHandoff} from '@/lib/file-handoff';
import {filesFromClipboard,isEditableTarget} from '@/lib/paste';
import './home-explorer.css';
import {SponsorSlots} from './sponsor-slots';

const popularIds=['merge','compress','split','edit','sign','word'];
const dropActions=['compress','split','merge','rotate','sign','edit','word','jpg','organize','numbers','encrypt','ocr'];
const quickIds=['merge','compress','sign'];
const quickUtilities=[
 ['json-formatter','Format JSON',Code2],['word-counter','Count words',Type],
 ['gst-inclusive','Add GST',Calculator],['celsius-to-fahrenheit','Convert units',Repeat2],
] as const;
const categoryMeta:Record<string,{icon:typeof Grid2X2;blurb:string}>={
 'Pages':{icon:Grid2X2,blurb:'Merge, split, organize and repair'},
 'Edit & sign':{icon:PenLine,blurb:'Edit text, fill forms and sign'},
 'Convert':{icon:Repeat2,blurb:'PDF to Word, images, ebooks and back'},
 'Privacy':{icon:LockKeyhole,blurb:'Protect, unlock and inspect'},
};
const groupOrder=['Pages','Edit & sign','Convert','Privacy'];
const howSteps:[string,string][]=[
 ['Choose a tool','Search or pick a task. Your file opens right there.'],
 ['Do the work','Everything runs on your device. Nothing uploads.'],
 ['Download','Save the result, or continue in the next tool.'],
];
const whyPoints:[typeof ShieldCheck,string,string][]=[
 [ShieldCheck,'Files stay on your device','Processing happens in your browser, not on a server.'],
 [Zap,'Free core tools','Every PDF tool is free, with no added watermark.'],
 [LockKeyhole,'No sign-up','Open a tool and start. No account, no email.'],
 [BadgeCheck,'Made to be clear','One job per tool, in plain language.'],
];

function href(t:Tool){return '/tools/'+(seoTools.find(p=>p.id===t.id)?.slug??t.id);}

export function HomeExplorer({onNavigate}:{onNavigate:(id:string)=>void}){
 const [query,setQuery]=useState(''),[pdfResultLimit,setPdfResultLimit]=useState(18);
 const [recent,setRecent]=useState<string[]>([]);
 const [favourites,setFavourites]=useState<string[]>([]);
 const input=useRef<HTMLInputElement>(null),fileInput=useRef<HTMLInputElement>(null);
 const [file,setFile]=useState<File|null>(null),[drag,setDrag]=useState(false),[dropError,setDropError]=useState('');
 const [toolQuery,setToolQuery]=useState('');
 const transferRef=useRef({choice:0});
 const pick=useCallback((list:FileList|File[]|null)=>{const f=list?.[0];if(!f)return;if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){setDropError('That is not a PDF. Choose a .pdf file.');return;}transferRef.current.choice++;setDropError('');setFile(f);},[]);
 useEffect(()=>{
  const paste=(e:ClipboardEvent)=>{
   if(e.defaultPrevented||isEditableTarget(e.target)||(e.target instanceof Element&&e.target.closest('[role=dialog]')))return;
   const pdf=filesFromClipboard(e.clipboardData).find(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf');
   if(!pdf)return;
   e.preventDefault();pick([pdf]);
  };
  document.addEventListener('paste',paste,true);
  return()=>document.removeEventListener('paste',paste,true);
 },[pick]);
 const sendFile=async(t:Tool)=>{
  const transfer=transferRef.current;
  const choice=++transfer.choice;
  try{
   if(file){
    const ticket=await putHandoff(file,href(t));
    if(choice!==transfer.choice)return;
    activateHandoff(ticket);
   }
  }catch{/* the tool will ask for the file */}
  if(choice===transfer.choice){open(t.id);notifyHandoffReady();}
 };
 const sendTo=(e:React.MouseEvent<HTMLAnchorElement>,t:Tool)=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();void sendFile(t);};
 useEffect(()=>{
  const transfer=transferRef.current;
  let active=true;
  const receive=()=>{
   if(window.location.pathname!=='/')return;
   const ticket=handoffForPath('/');
   const choice=transfer.choice;
   if(ticket)void takeHandoff(ticket).then(staged=>{if(active&&choice===transfer.choice&&staged)setFile(staged);}).catch(()=>undefined);
  };
  receive();
  window.addEventListener(HANDOFF_READY,receive);
  return()=>{active=false;transfer.choice++;window.removeEventListener(HANDOFF_READY,receive);};
 },[]);
 useEffect(()=>{let alive=true;queueMicrotask(()=>{if(alive){setRecent(getRecent());setFavourites(getFavourites());}});return()=>{alive=false;};},[]);
 const searching=query.trim()!=='';
 const found=useMemo(()=>searchToolsDetailed(query),[query]);
 const toolResults=useMemo(()=>toolQuery.trim()?searchToolsDetailed(toolQuery).tools.filter(t=>!dropActions.includes(t.id)):[],[toolQuery]);
 const shown=searching?found.tools:tools;
 const utilityMatches=useMemo(()=>searching?[...searchScientificTool(query),...searchEverydayTools(query),...searchFileTools(query)]:[],[searching,query]);
 const searchTerm=query.trim().toLowerCase();
 const exactPdf=searching?shown.find(t=>t.name.toLowerCase()===searchTerm):undefined;
 const exactUtility=utilityMatches.find(t=>t.title.toLowerCase()===searchTerm||t.slug===searchTerm);
 const keyboardUtility=exactPdf?undefined:exactUtility??(!shown.length?utilityMatches[0]:undefined);
 const keyboardPdf=keyboardUtility||!searching?undefined:exactPdf??shown[0];
 const open=(id:string)=>onNavigate(id);
 const follow=(e:React.MouseEvent<HTMLAnchorElement>,t:Tool)=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();open(t.id);};
 const star=(e:React.MouseEvent,id:string)=>{e.preventDefault();e.stopPropagation();setFavourites(toggleFavourite(id));};
 const card=(t:Tool,compact=false)=>{
  const Icon=toolIcons[t.id]??FileText;
  return <div key={t.id} className={compact?'hx-card hx-tool-tile hx-chip':'hx-card hx-tool-tile'}>
   <Link className="hx-card-link" href={href(t)} onClick={e=>follow(e,t)}>
    <span className="hx-card-icon" aria-hidden="true"><Icon size={20}/></span>
    <span className="hx-card-text"><b>{t.name}</b>{!compact&&<span>{t.description}</span>}</span>
   </Link>
   <button type="button" className="hx-star" aria-label={favourites.includes(t.id)?`Remove ${t.name} from favourites`:`Save ${t.name} as a favourite`} aria-pressed={favourites.includes(t.id)} onClick={e=>star(e,t.id)}><Star size={17} fill={favourites.includes(t.id)?'currentColor':'none'}/></button>
  </div>;
 };
 const chipRow=(ids:string[],label:string,Icon:typeof Clock3)=>(
  <section className="hx-row" aria-label={label}>
   <h2><Icon size={17} aria-hidden="true"/>{label}</h2>
   <div className="hx-chips">{ids.map(id=>{const t=tools.find(t=>t.id===id);return t?card(t,true):null;})}</div>
  </section>
 );
 return <div className={searching?'hx-sponsored-layout is-searching':'hx-sponsored-layout'}><div className="hx-home">
  <section className="hx-hero" aria-labelledby="hx-title">
   <div className="hx-hero-copy">
    <span className="hx-pill"><i aria-hidden="true"/> Private, on-device tools</span>
    <h1 id="hx-title">Get it done <em>in your browser.</em></h1>
    <p>Edit PDFs, resize images, format text and code, or run a quick calculation. No sign-up needed.</p>
    <label className="hx-search-title" htmlFor="mobile-home-search">Search tools</label>
    <div className="hx-search">
    <Search size={21} aria-hidden="true"/>
    <input ref={input} id="mobile-home-search" type="search" value={query} placeholder="Try Sign PDF or GST" autoComplete="off"
     onChange={e=>{setQuery(e.target.value);setPdfResultLimit(18);}}
     onKeyDown={e=>{if(e.key==='Enter'&&(keyboardPdf||keyboardUtility)){e.preventDefault();if(keyboardUtility)window.location.assign(new URL('/utilities/'+keyboardUtility.slug,window.location.origin).href);else if(keyboardPdf)open(keyboardPdf.id);}if(e.key==='Escape')setQuery('');}}/>
    {!query&&<kbd className="hx-keyhint" aria-hidden="true">Ctrl / ⌘ K</kbd>}
    {query&&<button type="button" className="hx-clear" onClick={()=>{setQuery('');input.current?.focus();}}>Clear</button>}
   </div>
   <ul className="hx-proof" aria-label="PDF Studio community and next milestone">
    <li><Users size={17} aria-hidden="true"/><span><strong>300K+</strong><span>users and counting</span></span></li>
    <li><Flag size={17} aria-hidden="true"/><span><strong>1,000 tools</strong><span>Next milestone</span></span></li>
   </ul>
   <div className="hx-support-links hx-hero-support" aria-label="Support and contact">
    <a className="hx-coffee" href="https://buymeacoffee.com/dcr6174" target="_blank" rel="noopener noreferrer"><Coffee size={16} aria-hidden="true"/>Buy me a coffee</a>
    <Link className="hx-support-contact" href="/contact"><Mail size={16} aria-hidden="true"/>Contact me</Link>
   </div>
   <p className="sr-only" role="status">{searching?`${shown.length} PDF tools and ${utilityMatches.length} utilities found.${keyboardUtility||keyboardPdf?` Press Enter to open ${keyboardUtility?.title??keyboardPdf?.name}.`:''}`:''}</p>
   </div>
   <div className="hx-hero-upload">
    <div className="hx-jelly-art" aria-hidden="true"><i/><i/><i/></div>
   <div className={'hx-drop'+(drag?' is-drag':'')+(file?' has-file':'')} onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();e.stopPropagation();setDrag(false);pick(e.dataTransfer.files);}}>
    <input ref={fileInput} type="file" accept=".pdf,application/pdf" hidden onChange={e=>{pick(e.target.files);e.target.value='';}}/>
    {!file?<>
     <span className="hx-drop-icon" aria-hidden="true"><UploadCloud size={26}/></span>
     <b>Already have a PDF?</b>
     <span className="hx-drop-sub">Choose, drop, or paste a PDF.</span>
     <button type="button" className="hx-choose-pdf" onClick={()=>fileInput.current?.click()}>Choose PDF</button>
    </>:<>
     <div className="hx-file"><span className="hx-drop-icon" aria-hidden="true"><FileText size={22}/></span><span className="hx-file-name"><b title={file.name}>{file.name}</b><span>{file.size>=1048576?(file.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(file.size/1024))+' KB'}</span></span><button type="button" className="hx-file-x" aria-label="Remove this file" onClick={()=>{transferRef.current.choice++;setFile(null);setToolQuery('');}}><X size={18}/></button></div>
     <span className="hx-drop-sub">What would you like to do?</span>
     <div className="hx-actions">{dropActions.map(id=>{const t=tools.find(t=>t.id===id);if(!t)return null;const Icon=toolIcons[t.id]??FileText;return <Link key={id} href={href(t)} onClick={e=>void sendTo(e,t)}><Icon size={18} aria-hidden="true"/>{t.name}</Link>;})}</div>
     <div className="hx-toolfind"><Search size={16} aria-hidden="true"/><input value={toolQuery} onChange={e=>setToolQuery(e.target.value)} placeholder="Find another tool…" aria-label="Find another tool for this file" onKeyDown={e=>{if(e.key==='Enter'&&toolResults.length){e.preventDefault();void sendFile(toolResults[0]);}}}/></div>
     {toolQuery.trim()!==''&&<div className="hx-toolfind-results">{toolResults.slice(0,6).map(t=>{const Icon=toolIcons[t.id]??FileText;return <Link key={t.id} href={href(t)} onClick={e=>void sendTo(e,t)}><Icon size={16} aria-hidden="true"/>{t.name}</Link>;})}{!toolResults.length&&<span className="hx-toolfind-empty">No tools found.</span>}</div>}
    </>}
    <span className="hx-privacy"><ShieldCheck size={15} aria-hidden="true"/>Files stay on this device.</span>
    {dropError&&<span className="hx-drop-error" role="alert">{dropError}</span>}
   </div>
   </div>
   <div className="hx-hero-shortcuts">
   {!searching&&<div className="hx-popular-actions">{quickIds.map(id=>{const t=tools.find(t=>t.id===id)!;return <Link key={id} href={href(t)} onClick={e=>follow(e,t)}>{t.name}<ArrowRight size={14} aria-hidden="true"/></Link>;})}</div>}
    <div className="hx-hero-index"><Link href="/tools">All PDF tools <ArrowUpRight size={15} aria-hidden="true"/></Link><Link href="/utilities">Browse utilities <ArrowUpRight size={15} aria-hidden="true"/></Link><Link href="/lab/image-studio">Image tools <ArrowUpRight size={15} aria-hidden="true"/></Link></div>
   </div>
  </section>

  {searching?<section className="hx-results" aria-label="Search results">
   <div className="hx-grid">{shown.slice(0,pdfResultLimit).map(t=>card(t))}</div>
   {shown.length>pdfResultLimit&&<button className="hx-show-more" type="button" onClick={()=>setPdfResultLimit(n=>n+18)}>Show more PDF tools</button>}
   {utilityMatches.length>0&&<div className="hx-section"><div className="hx-section-head"><h2>Everyday utilities <span className="hx-count">{utilityMatches.length}</span></h2></div><div className="hx-grid">{utilityMatches.slice(0,12).map(t=><Link className="hx-card" key={t.slug} href={'/utilities/'+t.slug}><span className="hx-card-icon" aria-hidden="true"><Grid2X2 size={20}/></span><span className="hx-card-text"><b>{t.title}</b><span>{t.description}</span></span></Link>)}</div><Link className="hx-directory" href="/utilities">Browse all utilities<ArrowRight size={18} aria-hidden="true"/></Link></div>}
   {!shown.length&&!utilityMatches.length&&<p className="hx-empty">No tools found. Try “merge”, “compress”, “JSON” or “GST”.</p>}
  </section>:<>
   <section className="hx-section" aria-labelledby="hx-popular-title">
    <div className="hx-section-head hx-section-split"><div><span className="hx-kicker">Start here</span><h2 id="hx-popular-title">Popular PDF tools</h2></div><Link className="hx-browse" href="/tools">All {PDF_TOOL_COUNT} PDF tools <ArrowRight size={16} aria-hidden="true"/></Link></div>
    <div className="hx-grid hx-grid-3">{popularIds.map(id=>{const t=tools.find(t=>t.id===id);return t?card(t):null;})}</div>
   </section>

   <div className="hx-sponsor-zone">
    <div className="hx-sponsor-mobile-heading"><h2>Sponsored placements</h2><Link href="/contact#sponsorship">Advertise here</Link></div>
    <SponsorSlots side="left"/><SponsorSlots side="right"/>
   </div>

   <section className="hx-section hx-utilities" aria-labelledby="hx-utilities-title">
    <div className="hx-section-head hx-section-split"><div><span className="hx-kicker">Beyond PDFs</span><h2 id="hx-utilities-title">Everyday utilities</h2><p>{everydayTools.length+fileTools.length+1} tools and conversion presets.</p></div><Link className="hx-browse" href="/utilities">Browse utilities <ArrowRight size={16} aria-hidden="true"/></Link></div>
    <div className="hx-utility-grid">
     {quickUtilities.map(([slug,title,Icon])=>{const utility=getEverydayTool(slug);return utility?<Link key={slug} href={'/utilities/'+slug} className="hx-utility-card"><span className="hx-card-icon"><Icon size={20} aria-hidden="true"/></span><span><b>{title}</b><small>{utility.category}</small></span><ArrowUpRight size={17} aria-hidden="true"/></Link>:null;})}
     <Link href="/lab/image-studio" className="hx-utility-card"><span className="hx-card-icon"><ImageIcon size={20} aria-hidden="true"/></span><span><b>Image Studio</b><small>Images</small></span><ArrowUpRight size={17} aria-hidden="true"/></Link>
     <Link href="/lab" className="hx-utility-card"><span className="hx-card-icon"><Layers3 size={20} aria-hidden="true"/></span><span><b>Open the Lab</b><small>Creative tools</small></span><ArrowUpRight size={17} aria-hidden="true"/></Link>
    </div>
   </section>

   <section className="hx-section" aria-labelledby="hx-categories-title">
    <div className="hx-section-head"><h2 id="hx-categories-title">Browse by category</h2><p>{PDF_TOOL_COUNT} tools, grouped by the job they do.</p></div>
    <div className="hx-categories">
     {groupOrder.map(g=>{
      const items=tools.filter(t=>t.group===g);
      const meta=categoryMeta[g];const Icon=meta.icon;
      return <details key={g} className="hx-category">
       <summary><span className="hx-cat-icon" aria-hidden="true"><Icon size={20}/></span><span className="hx-cat-name">{g}<span>{meta.blurb}</span></span><span className="hx-cat-count">{items.length}</span><ChevronDown size={18} aria-hidden="true"/></summary>
       <div className="hx-grid">{items.map(t=>card(t))}</div>
      </details>;
     })}
    </div>
   </section>

   {recent.length>0&&chipRow(recent.slice(0,4),'Recent activity',Clock3)}
   {favourites.length>0&&chipRow(favourites,'Favorites',Star)}

   <section className="hx-section hx-why" aria-labelledby="hx-why-title">
    <div className="hx-section-head"><h2 id="hx-why-title">Why PDF Studio</h2></div>
    <ul>{whyPoints.map(([Icon,title,text])=><li key={title}><Icon size={20} aria-hidden="true"/><div><b>{title}</b><p>{text}</p></div></li>)}</ul>
   </section>

   <section className="hx-section hx-how" aria-labelledby="hx-how-title">
    <div className="hx-section-head"><h2 id="hx-how-title">How it works</h2></div>
    <ol>{howSteps.map(([title,text],i)=><li key={title}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><b>{title}</b><p>{text}</p></div></li>)}</ol>
   </section>



  </>}
 </div>
 </div>;
}
