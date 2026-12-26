'use client';
import {CollectionContext} from './collection-context';
import {WorkspaceStar} from './workspace-star';
import {useContext,useEffect,useRef,useState} from 'react';
import {Search,Coffee} from 'lucide-react';
import Link from '@/components/browser-link';
import Image from '@/components/browser-image';
import {ToolsMenu} from '@/components/tools-menu';
import {LanguageMenu} from './language-menu';
import {AccentPicker} from '@/components/accent-picker';
import {ThemeToggle} from '@/components/theme-toggle';
import {InstallApp} from '@/components/install-app';

import {COFFEE_URL} from '@/lib/coffee-nudge';
import './studio-header.css';
import {ToolsDrawer,type NavigationHistory} from '@/components/tools-drawer';
import {MobileBar} from '@/components/mobile-bar';
import {FestiveGreeting,FestiveHat,FestiveSnow,useFestiveMode} from '@/components/festive';
export function StudioHeader({onNavigate,disabled=false,owner=false,onFindTool,history}:{onNavigate?:(id:string)=>void;disabled?:boolean;shelf?:boolean;owner?:boolean;onFindTool?:()=>void;history?:NavigationHistory}){
 const collection=useContext(CollectionContext);
 const directoryTrigger=useRef<HTMLButtonElement>(null);
 const [path,setPath]=useState('');
 useEffect(()=>{const sync=()=>setPath(location.pathname);sync();window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync);},[]);
 const [authenticatedOwner,setAuthenticatedOwner]=useState(owner);
 useEffect(()=>{const controller=new AbortController();fetch('/api/analytics/access',{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(r=>r.ok?r.json():{owner:false}).then(data=>setAuthenticatedOwner(typeof data==='object'&&data!==null&&'owner' in data&&data.owner===true)).catch(()=>{});return()=>controller.abort();},[]);
 // On a tool page the logo is a real link home: the address has to change with the page, so the
 // browser follows it and the beforeunload guard asks before the tab's files go. The page that
 // closed them left a record, and the notice on the page that opens says what closed. Only on the
 // home page itself does the logo just switch the view back.
 const home=(e:React.MouseEvent<HTMLAnchorElement>)=>{if(!onNavigate||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;if(path&&path!=='/')return;e.preventDefault();onNavigate('home');};
 const festive=useFestiveMode();
 const wordmark=<span className="brand-tile"><Image unoptimized className="brand-mark-only" src="/brand/pdf-studio-mark-v11.svg" alt="" aria-hidden="true" width="32" height="32"/><Image unoptimized className="wordmark-lockup lockup-light" src="/brand/pdf-studio-lockup-light-v9.svg" alt="PDF Studio" width="160" height="40"/><Image unoptimized className="wordmark-lockup lockup-dark" src="/brand/pdf-studio-lockup-v9.svg" alt="" aria-hidden="true" width="160" height="40"/><FestiveHat show={festive==='christmas'}/></span>;
 return <><header className="studio-header studio-shared">
   <div className="studio-brand-row">
     <div className={festive?'studio-wordmark has-festive-hat':'studio-wordmark'}><Link aria-label="PDF Studio home" aria-current={onFindTool?'page':undefined} href="/" onClick={home}>{wordmark}</Link></div>
     <span className="studio-directory-control"><ToolsDrawer triggerRef={directoryTrigger} onSelect={onNavigate} disabled={disabled} {...history}/></span>
     <div className="header-end">
       {authenticatedOwner&&<Link className="owner-header-link" href="/analytics">Owner</Link>}
       <InstallApp header/>
       <button type="button" className="home-find-tool" aria-label="Search tools" title="Search tools (Ctrl / ⌘ K)" disabled={disabled} onClick={onFindTool??(()=>directoryTrigger.current?.click())}><Search size={20} aria-hidden="true"/><span className="find-tool-label">Search</span></button>
       {collection?.tool&&<WorkspaceStar tool={collection.tool}/>}
       <LanguageMenu/>
       <AccentPicker/><ThemeToggle/>
       <a className="studio-coffee" href={COFFEE_URL} target="_blank" rel="noopener noreferrer"
          aria-label="Buy me a coffee" title="Buy me a coffee">
         <Coffee size={20} aria-hidden="true"/>
       </a>
     </div>
   </div>
   <nav id="studio-main-navigation" aria-label="Main navigation">
     <ToolsMenu onSelect={onNavigate} disabled={disabled}/>
     <Link aria-current={path==='/lab/image-studio'?'page':path.startsWith('/lab/image-')?'location':undefined} href="/lab/image-studio">Image tools</Link>
     <Link aria-current={path==='/utilities'?'page':path.startsWith('/utilities')?'location':undefined} href="/utilities">Utilities</Link>
     <Link aria-current={path==='/guides'?'page':path.startsWith('/guides')?'location':undefined} href="/guides">Guides</Link>
   </nav>
 </header><MobileBar/><FestiveGreeting mode={festive}/><FestiveSnow/></>;
}
