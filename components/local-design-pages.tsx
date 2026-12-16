import {UtilityMark} from '@/components/utility-mark';
import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {LocalDesignWorkspace} from '@/components/local-design-workspace';
import {pageMeta} from '@/lib/page-meta';
import {localDesignTools} from '@/lib/local-design-info';
import {isLiveUtilityPath} from '@/lib/utility-link-policy';

type Tool=(typeof localDesignTools)[number];
type Props={params:Promise<{slug:string}>};
const path=(tool:Tool)=>'/utilities/'+tool.slug;
export const localDesignMeta=(tool:Tool)=>pageMeta(path(tool),tool.title+' — free online',tool.description);
export const localDesignParams=(tool:Tool)=>tool.guides.map(({slug})=>({slug}));
export async function localDesignGuideMeta(tool:Tool,{params}:Props){
 const {slug}=await params,guide=tool.guides.find(g=>g.slug===slug);
 return guide?pageMeta(path(tool)+'/guides/'+slug,guide.title,guide.intro):{};
}
export function LocalDesignPage({tool}:{tool:Tool}){
 return <SiteFrame><main className="omr-sheet">
  <header className="omr-header"><Link href="/utilities">All utilities</Link><UtilityMark slug={tool.slug}/><h1>{tool.title}</h1><p>{tool.description}</p></header>
  <LocalDesignWorkspace kind={tool.kind}/>
  <nav className="omr-card omr-guides" aria-label="Worked examples"><h2>Worked examples</h2>
   {tool.guides.filter(g=>isLiveUtilityPath(path(tool)+'/guides/'+g.slug)).map(guide=><Link key={guide.slug} href={path(tool)+'/guides/'+guide.slug}>{guide.title}</Link>)}
  </nav>
 </main></SiteFrame>;
}
export async function LocalDesignGuide({tool,params}:Props&{tool:Tool}){
 const {slug}=await params,guide=tool.guides.find(g=>g.slug===slug);
 if(!guide||!isLiveUtilityPath(path(tool)+'/guides/'+slug))notFound();
 return <SiteFrame><main className="omr-sheet"><article className="omr-card omr-article">
  <Link href={path(tool)}>Open {tool.title}</Link><h1>{guide.title}</h1><p>{guide.intro}</p>
  {'sample' in guide&&<a href={guide.sample} download>{guide.sampleLabel}</a>}
  <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
  <h2>Check your result</h2><p>{guide.check}</p>
  {tool.guides.filter(g=>g.slug!==slug&&isLiveUtilityPath(path(tool)+'/guides/'+g.slug)).map(g=><Link key={g.slug} href={path(tool)+'/guides/'+g.slug}>{g.title}</Link>)}
 </article></main></SiteFrame>;
}
