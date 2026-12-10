import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {seatingGuides} from '@/lib/exam-seating-info';
import '../../seating.css';

export function generateStaticParams(){return seatingGuides.map(({slug})=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params, guide=seatingGuides.find(item=>item.slug===slug);
 return guide?pageMeta('/utilities/exam-seating-planner/guides/'+slug,guide.title,guide.intro):{};
}
export default async function SeatingGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params, guide=seatingGuides.find(item=>item.slug===slug);
 if(!guide)notFound();
 return <SiteFrame><main className="exam-seating"><article className="seat-panel seat-article">
  <Link href="/utilities/exam-seating-planner">Open Exam Seating Planner</Link>
  <h1>{guide.title}</h1><p>{guide.intro}</p>
  <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
  <h2>Check the plan</h2><p>{guide.check}</p>
  {seatingGuides.filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={'/utilities/exam-seating-planner/guides/'+item.slug}>{item.title}</Link>)}
 </article></main></SiteFrame>;
}
