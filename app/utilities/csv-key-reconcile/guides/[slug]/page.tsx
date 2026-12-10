import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {csvKeyReconcile,csvKeyGuides} from '@/lib/csv-key-reconcile-info';
import '@/components/design-calendar-guide.css';
const base='/utilities/'+csvKeyReconcile.slug;
const guide=(slug:string)=>csvKeyGuides.find(g=>g.slug===slug);
export const generateStaticParams=()=>csvKeyGuides.map(g=>({slug:g.slug}));
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const g=guide((await params).slug);return g?pageMeta(base+'/guides/'+g.slug,g.title,g.note):{};
}
export default async function CsvKeyGuide({params}:{params:Promise<{slug:string}>}){
 const g=guide((await params).slug);if(!g)notFound();
 return <SiteFrame><main className="design-guide-page"><article className="utility-guide">
  <p className="design-guide-kicker">Worked example</p><h1>{g.title}</h1><Link className="design-guide-link" href={base}>Open {csvKeyReconcile.title}</Link>
  <h2>Save as expected.csv</h2><pre>{g.reference}</pre><p>Expected key: {g.referenceKey}</p>
  <h2>Save as observed.csv</h2><pre>{g.observed}</pre><p>Observed key: {g.observedKey}</p>
  <h2>Check the result</h2><pre>{g.expected}</pre><p>{g.note}</p>
 </article></main></SiteFrame>;
}
