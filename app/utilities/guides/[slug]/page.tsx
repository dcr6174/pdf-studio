import {imageProofTools} from '@/lib/image-proof-info';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {colorWorkshopTools} from '@/lib/color-workshop-info';
import {utilityWorkedGuides} from '@/lib/utility-worked-guides';
import {getFileTool} from '@/lib/file-tools';
import {getEverydayTool} from '@/lib/everyday-tools';
import {pageMeta} from '@/lib/page-meta';
import {notFound} from 'next/navigation';
import '@/components/design-calendar-guide.css';

const base='/utilities/guides/';
function getGuide(slug:string){return utilityWorkedGuides.find(guide=>guide.slug===slug);}
export function generateStaticParams(){return utilityWorkedGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const g=getGuide((await params).slug);
 return g?pageMeta(base+g.slug,g.title,g.interpretation):{};
}
export default async function EverydayGuide({params}:{params:Promise<{slug:string}>}){
 const g=getGuide((await params).slug),tool=g&&(getEverydayTool(g.tool)??getFileTool(g.tool)??[...colorWorkshopTools,...imageProofTools].find(t=>t.slug===g.tool));
 if(!g||!tool)notFound();
 const related=utilityWorkedGuides.find(next=>next.tool===g.tool&&next.slug!==g.slug);
 return <SiteFrame><main className="design-guide-page"><article className="utility-guide">
  <p className="design-guide-kicker">Worked example</p><h1>{g.title}</h1>
  <p>{tool.description}</p>
  <p><Link className="design-guide-link" href={'/utilities/'+tool.slug}>Open {tool.title}</Link></p>
  <h2>{'input2' in g?'Save the first CSV file':('minimum' in g||'offset' in g)?'Save this sample as an SRT file':'sampleAsset' in g?'Get the sample file':'Enter these values'}</h2><pre>{g.input}</pre>
  {'sampleAsset' in g&&typeof g.sampleAsset==='string'&&<p><a className="design-guide-link" href={g.sampleAsset} download>{'sampleLabel' in g&&typeof g.sampleLabel==='string'?g.sampleLabel:'Download sample'}</a></p>}
  {'sampleAsset2' in g&&typeof g.sampleAsset2==='string'&&<p><a className="design-guide-link" href={g.sampleAsset2} download>{'sampleLabel2' in g&&typeof g.sampleLabel2==='string'?g.sampleLabel2:'Download second sample'}</a></p>}
  {'sampleAsset3' in g&&typeof g.sampleAsset3==='string'&&<p><a className="design-guide-link" href={g.sampleAsset3} download>{'sampleLabel3' in g&&typeof g.sampleLabel3==='string'?g.sampleLabel3:'Download third sample'}</a></p>}
  {'secondSampleAsset' in g&&typeof g.secondSampleAsset==='string'&&<p><a className="design-guide-link" href={g.secondSampleAsset} download>{'secondSampleLabel' in g&&typeof g.secondSampleLabel==='string'?g.secondSampleLabel:'Download second sample'}</a></p>}
  {'input2' in g&&typeof g.input2==='string'&&<><h2>Save the second CSV file</h2><pre>{g.input2}</pre></>}
  {'minimum' in g&&typeof g.minimum==='string'&&<p>Minimum duration after trimming: {g.minimum} ms.</p>}
  {'offset' in g&&typeof g.offset==='string'&&<p>Offset: {g.offset} ms.</p>}
  {'steps' in g&&Array.isArray(g.steps)&&<><h2>Use the sample</h2><ol>{g.steps.map(step=><li key={step}>{step}</li>)}</ol></>}
  <h2>Check the result</h2><pre>{g.expected}</pre><p>{g.interpretation}</p>
  {related&&<p><Link className="design-guide-link" href={base+related.slug}>{related.title}</Link></p>}
 </article></main></SiteFrame>;
}
