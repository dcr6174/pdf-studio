'use client';
import {isUtilityPage} from '@/lib/utility-groups';
import {workshopTools} from '@/lib/workshop-catalog';
import {isRetiredToolPath} from '@/lib/retired-tool-paths';
import {isPermanentlyRemovedPath} from '@/lib/permanently-removed';
import {UtilityMark} from './utility-mark';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowRight,Layers3,LockKeyhole,Search,X} from 'lucide-react';
import Link from '@/components/browser-link';
import {everydayCategories,getEverydayTool,isConversionCategory,searchEverydayTools,type Utility} from '@/lib/everyday-tools';
import {csvFieldCompare,zipManifestCompare} from '@/lib/local-comparisons-info';
import {csvKeyReconcile} from '@/lib/csv-key-reconcile-info';
import {linearBarcodeTool} from '@/lib/linear-barcode-info';
import {filenameAudit} from '@/lib/filename-collision-audit';
import {markdownPngTool} from "@/lib/markdown-png-guides";
import {textFaviconTool} from "@/lib/text-favicon-guides";
import {imageCompareTool} from "@/lib/image-compare-info";
import {xlsxInventory} from '@/lib/xlsx-inventory-info';
import {retailSheetTool} from '@/lib/retail-label-info';
import {folderInspector} from '@/lib/folder-inspector';
import {searchFileTools} from '@/lib/file-tools';
import {scientificTool,searchScientificTool} from '@/lib/scientific-calculator';
import {localDesignTools} from '@/lib/local-design-info';
import './everyday-tools.css';

import {classroomSheets} from '@/lib/classroom-sheet-info';
import {colorWorkshopTools} from '@/lib/color-workshop-info';
import {imageProofTools} from '@/lib/image-proof-info';
import {qrScanner} from '@/lib/qr-scanner';
import {qrGenerator} from '@/lib/qr-generator-info';
import {qrLabelSheet} from '@/lib/qr-label-sheet-info';
import {seatingTool} from '@/lib/exam-seating-info';
import {omrSheet} from '@/lib/omr-sheet-info';
import {csvChart} from '@/lib/csv-chart-info';

const pageSize=24;
// The converter lives at /convert; it belongs to this family, so the directory lists it and links to the real page.
const converterTool={slug:'convert',title:'Universal Converter',category:'Files',description:'Choose formats or drop files. Convert documents, HEIC photos and spreadsheets. Trim audio, resize videos and export MP3 or MP4 locally.'};
const specialtyTools=[...workshopTools,...classroomSheets, ...colorWorkshopTools, ...imageProofTools, qrScanner, qrGenerator, qrLabelSheet, seatingTool, omrSheet, csvChart];
const metadataTools=[
 [csvFieldCompare,'spreadsheet data comparison changes diff value ID table revision'],
 [zipManifestCompare,'compare ZIP archive directory inventory paths checksum crc audit'],
 [csvKeyReconcile,'csv reconcile reconciliation match id records inventory counts compare stock attendance'],
 [retailSheetTool,'retail barcode label sheet print ean13 upca copies repeat cutting'],
 [xlsxInventory,'excel spreadsheet audit workbook xlsx sheet inventory hidden formula tabs'],
 [folderInspector,'directory file tree size extension'],
 [filenameAudit,'windows portable names duplicate sanitize filenames'],
 [markdownPngTool,"markdown screenshot png image release notes code"],
 [linearBarcodeTool,'linear barcode ean13 upca check digit generate stock label'],
] as const;
const metadataMatches=(query:string)=>metadataTools.filter(([tool,keywords])=>query.trim().toLowerCase().split(/\s+/).every(word=>(tool.title+' '+tool.description+' '+keywords).toLowerCase().includes(word))).map(([tool])=>tool);
const featured=['premium-scientific-calculator','json-formatter','word-counter','gst-inclusive','celsius-to-fahrenheit'];
const groups=['All','Text','Developer','Calculators','Statistics','Design','Dates & time','SEO & websites','Data & spreadsheets','Files','Network','Privacy & security','Unit conversions'];
function ToolCard({tool:t}:{tool:Pick<Utility,'slug'|'title'|'description'|'category'>}){
 return <Link href={t.slug==='convert'?'/convert':'/utilities/'+t.slug} className="everyday-card" data-kind={t.category}>
  <div className="everyday-card-top"><UtilityMark slug={t.slug} title={t.title} category={t.category}/></div>
  <span className="everyday-card-category">{t.category}</span><h3>{t.title}</h3><p>{t.description}</p>
 </Link>;
}

export function EverydayDirectory(){
 const [query,setQuery]=useState(''),[group,setGroup]=useState('All'),[unit,setUnit]=useState('All'),[page,setPage]=useState(0);
 const search=useRef<HTMLInputElement>(null),results=useRef<HTMLHeadingElement>(null),focusResults=useRef(false);
 const shown=useMemo(()=>[...searchScientificTool(query,group==='Unit conversions'?'Unit conversions':group),...searchEverydayTools(query,group==='Unit conversions'?unit:group),...specialtyTools.filter(tool=>(group==='All'||tool.category===group)&&query.trim().toLowerCase().split(/\s+/).every(word=>(tool.title+' '+tool.description).toLowerCase().includes(word))),...(['All','Design'].includes(group)?localDesignTools.filter(tool=>query.trim().toLowerCase().split(/\s+/).every(word=>(tool.title+' '+tool.description+' '+tool.keywords).toLowerCase().includes(word))):[]),...(group==='All'||group==='Files'?[...searchFileTools(query),...metadataMatches(query)]:[]),...(['All','Design'].includes(group)&&query.trim().toLowerCase().split(/\s+/).every(word=>(textFaviconTool.title+' initials monogram browser tab png ico '+textFaviconTool.description).toLowerCase().includes(word))?[textFaviconTool]:[]),...(['All','Design'].includes(group)&&query.trim().toLowerCase().split(/\s+/).every(word=>(imageCompareTool.title+' screenshot photo compare pixel difference slider diff').toLowerCase().includes(word))?[imageCompareTool]:[]),...((group==='All'||group==='Files')&&query.trim().toLowerCase().split(/\s+/).every(word=>(converterTool.title+' '+converterTool.description).toLowerCase().includes(word))?[converterTool]:[])]
  .filter(tool=>!isRetiredToolPath('/utilities/'+tool.slug)&&!isPermanentlyRemovedPath('/utilities/'+tool.slug))
  .filter(tool=>query.trim()||unit!=='All'||tool.slug==='convert'||isUtilityPage(tool.slug))
  .filter(tool=>group!=='Unit conversions'||isConversionCategory(tool.category))
  .sort((a,b)=>group==='All'&&!query.trim()?Number(isConversionCategory(a.category))-Number(isConversionCategory(b.category)):0),[query,group,unit]);
 const lastPage=Math.max(0,Math.ceil(shown.length/pageSize)-1),current=Math.min(page,lastPage);
 const visible=shown.slice(current*pageSize,(current+1)*pageSize),home=!query.trim()&&group==='All';
 const select=(next:string)=>{setGroup(next);setUnit('All');setPage(0);};
 useEffect(()=>{if(focusResults.current){focusResults.current=false;results.current?.focus();}},[page]);
 return <section className="everyday-directory" aria-labelledby="utility-title">
  <header className="everyday-hero">
   <div className="everyday-hero-content">
    <p className="everyday-eyebrow"><span className="everyday-live"/> PDF Studio / Utilities</p>
    <h1 id="utility-title">Everyday <em>utilities</em></h1>
    <p>Format text, calculate values and convert units in your browser.</p>
    <div className="everyday-search">
     <Search size={22} aria-hidden="true"/>
     <input ref={search} aria-label="Search utilities" type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Try JSON, GST or kilograms"/>
     {query?<button aria-label="Clear search" type="button" onClick={()=>{setQuery('');setPage(0);search.current?.focus();}}><X size={18}/></button>:null}
    </div>
    <p className="everyday-hero-note"><LockKeyhole size={15} aria-hidden="true"/> No uploads or sign-ups <span aria-hidden="true">·</span> Runs on this device</p>
   </div>
   <div className="everyday-orbit" aria-hidden="true"><span/><span/><span/><b><Layers3/></b></div>
  </header>
  <section>
   <div className="everyday-section-head"><div><h2 id="utility-results" tabIndex={-1} ref={results}>{query.trim()?'Search results':'Find a tool'}</h2></div><p className="everyday-result-count" role="status">{shown.length} {shown.length===1?'result':'results'}{shown.length>pageSize?' · '+(current*pageSize+1)+'–'+Math.min((current+1)*pageSize,shown.length):''}</p></div>
   <div className="everyday-filters" role="group" aria-label="Utility categories">{groups.map(c=><button type="button" key={c} aria-pressed={c===group} onClick={()=>select(c)}>{c}</button>)}</div>
   {group==='Unit conversions'&&<label className="everyday-unit-filter">Measurement type <select value={unit} onChange={e=>{setUnit(e.target.value);setPage(0);}}><option value="All">All measurements</option>{everydayCategories.filter(isConversionCategory).map(c=><option key={c}>{c}</option>)}</select></label>}
   <div className="everyday-grid">{visible.map(t=><ToolCard key={t.slug} tool={t}/>)}</div>
   {!shown.length&&<div className="everyday-empty"><Search size={30} aria-hidden="true"/><h3>No matching tools</h3><p>Try another term or search across all categories.</p><button type="button" className="everyday-button" onClick={()=>{setQuery('');select('All');search.current?.focus();}}>Reset filters</button></div>}
   {shown.length>pageSize&&<nav className="everyday-pagination" aria-label="Utility results pages"><button className="everyday-button" type="button" disabled={current===0} onClick={()=>{focusResults.current=true;setPage(current-1);}}>Previous</button><span>Page {current+1} of {lastPage+1}</span><button className="everyday-button" type="button" disabled={current===lastPage} onClick={()=>{focusResults.current=true;setPage(current+1);}}>Next <ArrowRight size={16} aria-hidden="true"/></button></nav>}
  </section>
  {home&&!query.trim()&&<section className="everyday-featured" aria-labelledby="utility-featured">
   <div className="everyday-section-head"><div><p className="everyday-kicker">Quick starts</p><h2 id="utility-featured">Popular tasks</h2></div><a className="everyday-jump" href="#utility-results">Browse all <ArrowDown size={16} aria-hidden="true"/></a></div>
   <div className="everyday-grid">{featured.map(slug=>{const t=slug===scientificTool.slug?scientificTool:getEverydayTool(slug);return t?<ToolCard key={slug} tool={t}/>:null;})}</div>
  </section>}
  <p className="everyday-privacy">Search for a specific task to open the matching preset.</p>
 </section>;
}
