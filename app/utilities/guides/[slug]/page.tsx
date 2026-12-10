import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {designCalendarGuides} from '@/lib/design-calendar-guides';
import {csvPseudonymizerGuides} from '@/lib/csv-pseudonymizer-guides';
import {getEverydayTool} from '@/lib/everyday-tools';
import {pageMeta} from '@/lib/page-meta';
import {notFound} from 'next/navigation';
import '@/components/design-calendar-guide.css';

const base='/utilities/guides/';
const utilityWorkedGuides=[...designCalendarGuides,...csvPseudonymizerGuides];
function getGuide(slug:string){return utilityWorkedGuides.find(guide=>guide.slug===slug);}
export function generateStaticParams(){return utilityWorkedGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const g=getGuide((await params).slug);
 return g?pageMeta(base+g.slug,g.title,g.interpretation):{};
}
export default async function EverydayGuide({params}:{params:Promise<{slug:string}>}){
 const g=getGuide((await params).slug),tool=g&&getEverydayTool(g.tool);
 if(!g||!tool)notFound();
 const related=utilityWorkedGuides.find(next=>next.tool===g.tool&&next.slug!==g.slug);
 return <SiteFrame><main className="design-guide-page"><article className="utility-guide">
  <p className="design-guide-kicker">Worked example</p><h1>{g.title}</h1>
  <p>{tool.description}</p>
  <p><Link className="design-guide-link" href={'/utilities/'+tool.slug}>Open {tool.title}</Link></p>
  <h2>Enter these values</h2><pre>{g.input}</pre>
  <h2>Check the result</h2><pre>{g.expected}</pre><p>{g.interpretation}</p>
  {related&&<p><Link className="design-guide-link" href={base+related.slug}>{related.title}</Link></p>}
 </article></main></SiteFrame>;
}
