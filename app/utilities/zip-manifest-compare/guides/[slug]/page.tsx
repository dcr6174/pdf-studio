import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {zipManifestCompare,zipManifestGuides} from '@/lib/local-comparisons-info';
import '@/components/design-calendar-guide.css';
const base='/utilities/'+zipManifestCompare.slug;
const find=(slug:string)=>zipManifestGuides.find(g=>g.slug===slug);
export const generateStaticParams=()=>zipManifestGuides.map(g=>({slug:g.slug}));
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const g=find((await params).slug);return g?pageMeta(base+'/guides/'+g.slug,g.title,g.outcome):{};
}
export default async function Guide({params}:{params:Promise<{slug:string}>}){
 const g=find((await params).slug);if(!g)notFound();
 return <SiteFrame><main className="design-guide-page"><article className="utility-guide">
  <p className="design-guide-kicker">Worked example</p><h1>{g.title}</h1>
  <Link className="design-guide-link" href={base}>Open {zipManifestCompare.title}</Link>
  <p>{g.note}</p>
  <h2>Reference ZIP files</h2><pre>{g.reference.map(([path,value])=>path+': '+value).join('\n')}</pre>
  <h2>Candidate ZIP files</h2><pre>{g.candidate.map(([path,value])=>path+': '+value).join('\n')}</pre>
  <h2>Check the result</h2><pre>{g.expected}</pre><p>{g.outcome}</p>
 <h2>Another worked example</h2>{zipManifestGuides.filter(other=>other.slug!==g.slug).map(other=><p key={other.slug}><Link className="design-guide-link" href={base+'/guides/'+other.slug}>{other.title}</Link></p>)}</article></main></SiteFrame>;
}
