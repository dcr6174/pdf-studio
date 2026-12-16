import {GuideSample} from '@/components/guide-sample';
import {StudioGlyph} from '@/components/studio-glyph';
import {ArrowRight,BookOpen,ArrowLeft} from 'lucide-react';
import {imageProofTools} from '@/lib/image-proof-info';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {colorWorkshopTools} from '@/lib/color-workshop-info';
import {utilityWorkedGuides} from '@/lib/utility-worked-guides';
import {getFileTool} from '@/lib/file-tools';
import {getEverydayTool} from '@/lib/everyday-tools';
import {isRetiredToolPath} from '@/lib/retired-tool-paths';
import {isLiveUtilityPath} from '@/lib/utility-link-policy';
import {catalogueCutEnabled,retiredRedirects} from '@/lib/retired-cut';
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
 const setupTitle='setupTitle' in g&&typeof g.setupTitle==='string'?g.setupTitle:null;
 const related=utilityWorkedGuides.find(next=>next.tool===g.tool&&next.slug!==g.slug&&isLiveUtilityPath(base+next.slug));
 // A retired check that still has a reader: keep the worked example and point it at the page that now runs it.
 const retiredTarget=catalogueCutEnabled?retiredRedirects['/utilities/'+tool.slug]:undefined;
 const survivorSlug=retiredTarget?.split('/').pop();
 const survivor=survivorSlug?(getEverydayTool(survivorSlug)??getFileTool(survivorSlug)):undefined;
 const survivorLabel=survivor?survivor.title:(survivorSlug?survivorSlug.split('-').map(word=>word==='pdf'?'PDF':word[0].toUpperCase()+word.slice(1)).join(' '):'the page that replaced it');
 return <SiteFrame><main className="design-guide-page worked-guide">
  <Link className="guide-trail" href="/utilities"><ArrowLeft size={16} aria-hidden="true"/> All utilities</Link>
  <article className="utility-guide">
  <header className="lesson-head"><StudioGlyph id={tool.slug} category="utilities" size={46}/>
  <p className="design-guide-kicker">Worked example</p><h1>{g.title}</h1>
  <p>{tool.description}</p>
  {retiredTarget?<Link className="lesson-start" href={retiredTarget}>This check now runs inside {survivorLabel}. Open it <ArrowRight aria-hidden="true" size={17}/></Link>:!isLiveUtilityPath('/utilities/'+tool.slug)?<p className="lesson-start">This tool has been retired.</p>:<Link className="lesson-start" href={'/utilities/'+tool.slug}>Open {tool.title} <ArrowRight aria-hidden="true" size={17}/></Link>}</header>
  <section className="lesson-body">
  <h2>{setupTitle??('input2' in g?'Save the first CSV file':('minimum' in g||'offset' in g)?'Save this sample as an SRT file':'sampleAsset' in g?'Get the sample file':'Enter these values')}</h2>{setupTitle?<p>{g.input}</p>:<GuideSample label="Sample input" text={g.input}/>}
  {'sampleAsset' in g&&typeof g.sampleAsset==='string'&&<p><a className="design-guide-link" href={g.sampleAsset} download>{'sampleLabel' in g&&typeof g.sampleLabel==='string'?g.sampleLabel:'Download sample'}</a></p>}
  {'sampleAsset2' in g&&typeof g.sampleAsset2==='string'&&<p><a className="design-guide-link" href={g.sampleAsset2} download>{'sampleLabel2' in g&&typeof g.sampleLabel2==='string'?g.sampleLabel2:'Download second sample'}</a></p>}
  {'sampleAsset3' in g&&typeof g.sampleAsset3==='string'&&<p><a className="design-guide-link" href={g.sampleAsset3} download>{'sampleLabel3' in g&&typeof g.sampleLabel3==='string'?g.sampleLabel3:'Download third sample'}</a></p>}
  {'secondSampleAsset' in g&&typeof g.secondSampleAsset==='string'&&<p><a className="design-guide-link" href={g.secondSampleAsset} download>{'secondSampleLabel' in g&&typeof g.secondSampleLabel==='string'?g.secondSampleLabel:'Download second sample'}</a></p>}
  {'input2' in g&&typeof g.input2==='string'&&<><h2>Save the second CSV file</h2><GuideSample label="Second input" text={g.input2}/></>}
  {'minimum' in g&&typeof g.minimum==='string'&&<p>Minimum duration after trimming: {g.minimum} ms.</p>}
  {'offset' in g&&typeof g.offset==='string'&&<p>Offset: {g.offset} ms.</p>}
  {'steps' in g&&Array.isArray(g.steps)&&<><h2>Use the sample</h2><ol>{g.steps.map(step=><li key={step}>{step}</li>)}</ol></>}
  </section><section className="lesson-body lesson-outcome"><h2>Check the result</h2><GuideSample label="Expected output" text={g.expected}/><p>{g.interpretation}</p></section>
  {related&&<Link className="lesson-next" href={base+related.slug}><BookOpen size={19} aria-hidden="true"/><span><small>Another example</small>{related.title}</span><ArrowRight size={17} aria-hidden="true"/></Link>}
 </article></main></SiteFrame>;
}
