import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {filenameAudit,filenameGuides} from '@/lib/filename-collision-audit';
import {notFound} from 'next/navigation';
import '../../filename.css';
const base='/utilities/'+filenameAudit.slug;
export function generateStaticParams(){return filenameGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=filenameGuides.find(item=>item.slug===slug);
 return g?pageMeta(base+'/guides/'+g.slug,g.title,g.expect):{};
}
export default async function FilenameGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=filenameGuides.find(item=>item.slug===slug);
 if(!g)notFound();
 return <SiteFrame><main className="filename-page"><article className="filename-panel">
  <Link href={base}>Open Filename Collision Audit</Link><h1>{g.title}</h1>
  <h2>Paste these example names</h2><pre>{g.source}</pre>
  <h2>Read the result</h2><p>{g.expect}</p>
  <h2>What to do next</h2><p>{g.advice}</p>
  {filenameGuides.filter(next=>next.slug!==g.slug).map(next=><p key={next.slug}><Link href={base+'/guides/'+next.slug}>{next.title}</Link></p>)}
 </article></main></SiteFrame>;
}
