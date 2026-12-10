import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {omrGuides} from '@/lib/omr-sheet-info';
import '../../omr.css';

export function generateStaticParams(){return omrGuides.map(({slug})=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params,guide=omrGuides.find(item=>item.slug===slug);
  return guide?pageMeta('/utilities/omr-sheet-maker/guides/'+slug,guide.title,guide.intro):{};
}
export default async function OmrGuidePage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params,guide=omrGuides.find(item=>item.slug===slug);
  if(!guide)notFound();
  return <SiteFrame><main className="omr-sheet"><article className="omr-card omr-article">
    <Link href="/utilities/omr-sheet-maker">Open OMR Practice Sheet Maker</Link>
    <h1>{guide.title}</h1><p>{guide.intro}</p>
    <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
    <h2>Check before printing</h2><p>{guide.check}</p>
    {omrGuides.filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={'/utilities/omr-sheet-maker/guides/'+item.slug}>{item.title}</Link>)}
  </article></main></SiteFrame>;
}
