import {UtilityMark} from '@/components/utility-mark';
import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {ClassroomWorkspace} from '@/components/classroom-workspace';
import {pageMeta} from '@/lib/page-meta';
import {classroomSheets} from '@/lib/classroom-sheet-info';
import {isLiveUtilityPath} from '@/lib/utility-link-policy';

type ClassroomTool=(typeof classroomSheets)[number];
type GuideProps={params:Promise<{slug:string}>};
const base=(tool:ClassroomTool)=>'/utilities/'+tool.slug;
export const classroomMeta=(tool:ClassroomTool)=>pageMeta(base(tool),tool.title+' — free printable PDF',tool.description);
export const classroomParams=(tool:ClassroomTool)=>tool.guides.map(({slug})=>({slug}));
export async function classroomGuideMeta(tool:ClassroomTool,{params}:GuideProps){
  const {slug}=await params, guide=tool.guides.find(g=>g.slug===slug);
  return guide?pageMeta(base(tool)+'/guides/'+guide.slug,guide.title,guide.intro):{};
}
export function ClassroomPage({tool}:{tool:ClassroomTool}){
  return <SiteFrame><main className="omr-sheet">
    <header className="omr-header"><Link href="/utilities">All utilities</Link><UtilityMark slug={tool.slug}/><h1>{tool.title}</h1><p>{tool.description}</p></header>
    <ClassroomWorkspace kind={tool.kind}/>
    <nav className="omr-card omr-guides" aria-labelledby="classroom-guides">
      <h2 id="classroom-guides">Worked examples</h2>
      {tool.guides.filter(g=>isLiveUtilityPath(base(tool)+'/guides/'+g.slug)).map(g=><Link key={g.slug} href={base(tool)+'/guides/'+g.slug}>{g.title}</Link>)}
    </nav>
  </main></SiteFrame>;
}
export async function ClassroomGuide({tool,params}:GuideProps&{tool:ClassroomTool}){
  const {slug}=await params, guide=tool.guides.find(g=>g.slug===slug);
  if(!guide)notFound();
  return <SiteFrame><main className="omr-sheet"><article className="omr-card omr-article">
    <Link href={base(tool)}>Open {tool.title}</Link>
    <h1>{guide.title}</h1><p>{guide.intro}</p>
    <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
    <h2>Check your answer</h2><p>{guide.check}</p>
    {tool.guides.filter(g=>g.slug!==slug).map(g=><Link key={g.slug} href={base(tool)+'/guides/'+g.slug}>{g.title}</Link>)}
  </article></main></SiteFrame>;
}
