import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {salarySlipGuides} from '@/lib/salary-slip-info';
import '../../../business.css';

const root='/business/salary-slip';
export function generateStaticParams(){return salarySlipGuides.map(({slug})=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,guide=salarySlipGuides.find(item=>item.slug===slug);
 return guide?pageMeta(root+'/guides/'+slug,guide.title,guide.intro):{};
}
export default async function SalaryGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,guide=salarySlipGuides.find(item=>item.slug===slug);
 if(!guide)notFound();
 return <SiteFrame><main className="biz-shell"><Link className="biz-back" href={root}>Open Salary Slip Maker</Link>
 <article className="biz-card"><h1>{guide.title}</h1><p>{guide.intro}</p>
 <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol><h2>Check the slip</h2><p>{guide.check}</p></article>
 <nav className="biz-links" aria-label="Other salary slip guides">
 {salarySlipGuides.filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={root+'/guides/'+item.slug}>{item.title}</Link>)}
 </nav></main></SiteFrame>;
}
