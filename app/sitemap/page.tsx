import {InstallApp} from '@/components/install-app';
import {partnersMailtoLink} from '@/lib/contact';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {collections,homeTools,type Collection} from '@/lib/home-catalog';
import {MapDirectory} from './directory';
import {sitemapUtilityGuides,sitemapLooseUtilities} from '@/lib/sitemap-utility-guides';
import {tailUtilitySlugs} from '@/lib/everyday-tools';
import {isRetiredPath} from '@/lib/retired-catalogue';
import {isPermanentlyRemovedPath} from '@/lib/permanently-removed';
import './map.css';

export const metadata=pageMeta('/sitemap','Site map and complete tool directory','Explore the PDF Studio catalogue by category and find guides, help, privacy and contact information.');
const links=[
 ['Learn',['Guides','/guides'],['Image guides','/lab/guides'],['Blog','/blog'],['Privacy check','/check-it-yourself']],
 ['Get help',['Help centre','/help'],['FAQ','/faq'],['Contact','/contact'],['Sponsorship',partnersMailtoLink()]],
 ['PDF Studio',['About','/about'],['My files','/#shelf'],['Privacy','/privacy'],['Terms','/terms']]
] as const;

/** The XML sitemap is the single source of truth: a page that is not in it is not linked here either. */
const listed=(href:string)=>!isRetiredPath(href)&&!tailUtilitySlugs.has(href.replace('/utilities/',''))&&!isPermanentlyRemovedPath(href);
const listedGuides=sitemapUtilityGuides.filter(g=>listed('/utilities/guides/'+g.slug));
const listedLoose=sitemapLooseUtilities.filter(t=>listed('/utilities/'+t.slug));
export default function SiteMap(){
 const groups=(Object.keys(collections) as Collection[]).map(key=>({key,...collections[key],
   tools:homeTools.filter(t=>t.collection===key&&listed(t.href)).map(({title,href,pdfId})=>({title,href,id:pdfId??href})).sort((a,b)=>a.title.localeCompare(b.title,'en'))}));
 return <SiteFrame><main className="studio-map">
  <nav aria-label="Breadcrumb"><Link href="/">PDF Studio</Link> / Site map</nav>
  <div className="map-intro"><h1>Explore all tools</h1><InstallApp/></div>
  <p>Browse {homeTools.filter(t=>listed(t.href)).length.toLocaleString('en-US')} tools by category or search by name and file type.</p>
  <MapDirectory groups={groups}/>
  <div className="map-support">{links.map(([label,...list])=><section key={label}><h2>{label}</h2>{list.map(([name,href])=><a key={href} href={href}>{name}</a>)}</section>)}</div>
  <details className="map-guide-index">
   <summary>Utility guides ({listedGuides.length})</summary>
   <p>Worked examples for the utility tools, listed here so every one is reachable from the site map.</p>
   <ul>{listedGuides.map(({slug,title})=><li key={slug}><a href={'/utilities/guides/'+slug}>{title}</a></li>)}</ul>
  </details>
  <details className="map-guide-index">
   <summary>More utilities ({listedLoose.length})</summary>
   <p>Live utility tools that no menu reaches, listed here so they stay findable.</p>
   <ul>{listedLoose.map(({slug,title})=><li key={slug}><a href={'/utilities/'+slug}>{title}</a></li>)}</ul>
  </details>
 </main></SiteFrame>;
}
