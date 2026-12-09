import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {practicalPlanningGuides} from '@/lib/practical-planning-guides';
import {getPlanningTool} from '@/lib/planning-tools';
import {pageMeta} from '@/lib/page-meta';
import {notFound} from 'next/navigation';
import '@/components/planning-studio.css';

export function generateStaticParams(){return practicalPlanningGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=practicalPlanningGuides.find(g=>g.slug===slug);
 return g?pageMeta('/planning/guides/'+slug,g.title,g.scenario):{};
}
export default async function PracticalGuidePage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=practicalPlanningGuides.find(g=>g.slug===slug);
 const tool=g&&getPlanningTool(g.tool);
 if(!g||!tool)notFound();
 return <SiteFrame><main className="planning-page"><Link className="planning-back" href={'/planning/'+g.tool}>Open {tool.title}</Link>
  <article className="planning-panel"><h1>{g.title}</h1><p>{g.scenario}</p>
   <h2>Enter these values</h2><dl>{tool.fields.map(f=><div key={f.id}><dt>{f.label}</dt><dd>{g.inputs[f.id]}</dd></div>)}</dl>
   <h2>Check the result</h2><p><strong>{g.expected}</strong></p><p>{g.interpretation}</p>
   {practicalPlanningGuides.filter(next=>next.tool===g.tool&&next.slug!==g.slug).map(next=><p key={next.slug}><Link className="planning-back" href={'/planning/guides/'+next.slug}>{next.title}</Link></p>)}
  </article></main></SiteFrame>;
}
