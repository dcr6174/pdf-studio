import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {retailSheetTool,retailSheetGuides,retailSheetPapers} from '@/lib/retail-label-info';
import {notFound} from 'next/navigation';
import '../../retail.css';
const base='/utilities/'+retailSheetTool.slug;
export function generateStaticParams(){return retailSheetGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=retailSheetGuides.find(item=>item.slug===slug);
 return g?pageMeta(base+'/guides/'+g.slug,g.title,g.expected):{};
}
export default async function RetailLabelGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=retailSheetGuides.find(item=>item.slug===slug);
 if(!g)notFound();
 return <SiteFrame><main className="retail-page"><article className="retail-panel">
  <Link href={base}>Open Retail Barcode Label Sheet</Link><h1>{g.title}</h1>
  <h2>Choose {retailSheetPapers[g.paper].label} and paste this example</h2><pre>{g.input}</pre>
  <h2>Check the PDF</h2><p>{g.expected}</p>
  <h2>Print a proof</h2><p>{g.advice}</p>
  {retailSheetGuides.filter(next=>next.slug!==slug).map(next=><p key={next.slug}><Link href={base+'/guides/'+next.slug}>{next.title}</Link></p>)}
 </article></main></SiteFrame>;
}
