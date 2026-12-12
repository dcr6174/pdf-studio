import {StudioGlyph} from '@/components/studio-glyph';
import {ArrowRight,ArrowLeft,BookOpen} from 'lucide-react';
import '@/components/design-calendar-guide.css';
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
 return <SiteFrame><main className="design-guide-page worked-guide">
  <Link className="guide-trail" href="/planning"><ArrowLeft size={16} aria-hidden="true"/> Planning tools</Link>
  <article className="utility-guide">
   <header className="lesson-head"><StudioGlyph id={g.tool} category="planning" size={46}/>
    <p className="design-guide-kicker">{tool.category} · Worked example</p><h1>{g.title}</h1><p>{g.scenario}</p>
    <Link className="lesson-start" href={'/planning/'+g.tool}>Open {tool.title}<ArrowRight size={17} aria-hidden="true"/></Link>
   </header>
   <section className="lesson-body"><h2>Enter these values</h2><dl>{tool.fields.map(f=><div key={f.id}><dt>{f.label}</dt><dd>{g.inputs[f.id]}</dd></div>)}</dl></section>
   <section className="lesson-body lesson-outcome"><h2>Check the result</h2><strong>{g.expected}</strong><p>{g.interpretation}</p></section>
   {practicalPlanningGuides.filter(next=>next.tool===g.tool&&next.slug!==g.slug).map(next=><Link key={next.slug} className="lesson-next" href={'/planning/guides/'+next.slug}><BookOpen size={19} aria-hidden="true"/><span><small>Another example</small>{next.title}</span><ArrowRight size={17} aria-hidden="true"/></Link>)}
  </article></main></SiteFrame>;
}
