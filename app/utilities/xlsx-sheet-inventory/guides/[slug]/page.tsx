import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {xlsxInventory,workbookGuides} from '@/lib/xlsx-inventory-info';
import {notFound} from 'next/navigation';
import '../../inventory.css';
const base='/utilities/'+xlsxInventory.slug;
export function generateStaticParams(){return workbookGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=workbookGuides.find(item=>item.slug===slug);
 return g?pageMeta(base+'/guides/'+g.slug,g.title,g.intro):{};
}
export default async function XlsxInventoryGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=workbookGuides.find(item=>item.slug===slug);
 if(!g)notFound();
 return <SiteFrame><main className="inventory-page"><article className="inventory-panel">
  <Link href={base}>Open XLSX Sheet Inventory</Link><h1>{g.title}</h1>
  <p>{g.intro}</p><p>Download the workbook and open it in the tool, or run this guide’s example right in the workspace.</p>
  <a href={'/samples/'+g.file} download>Download the example workbook</a>
  <h2>Check the result</h2><p>{g.expected}</p>
  <h2>What to do next</h2><p>{g.next}</p>
  {workbookGuides.filter(next=>next.slug!==slug).map(next=><p key={next.slug}><Link href={base+'/guides/'+next.slug}>{next.title}</Link></p>)}
 </article></main></SiteFrame>;
}
