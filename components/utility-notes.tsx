import Link from '@/components/browser-link';
import {PDF_TOOL_COUNT} from '@/lib/tools';
import {seoTools} from '@/lib/seo-tools';
import {everydayTools,runEverydayTool,type Utility} from '@/lib/everyday-tools';

const spread=(s:string)=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h;};
/** PDF tools that pair naturally with a utility category. Unknown slugs are dropped, never linked blind. */
const pdfByCategory:Record<string,string[]>={Text:['pdf-word-counter','extract-text'],Developer:['pdf-to-json','pdf-to-markdown'],Dev:['pdf-to-json','pdf-to-markdown']};
const pdfDefault=['merge-pdf','compress-pdf','split-pdf'];
const clip=(s:string,n:number)=>s.length>n?s.slice(0,n).trimEnd()+'...':s;

/** Text under a utility: what it does, a worked example computed by the tool itself, and links to neighbours and PDF tools. */
export async function UtilityNotes({tool}:{tool:Utility}){
 let output='';
 try{output=String(await runEverydayTool(tool.slug,tool.sample)).trim();}catch{output='';}
 const siblings=everydayTools.filter(t=>t.category===tool.category&&t.slug!==tool.slug)
  .map(t=>({t,k:spread(tool.slug+t.slug)})).sort((a,b)=>a.k-b.k).slice(0,6).map(x=>x.t);
 const wanted=pdfByCategory[tool.category]||pdfDefault;
 const pdf=wanted.map(s=>seoTools.find(t=>t.slug===s)).filter((t):t is NonNullable<typeof t>=>!!t);
 return <section className="utility-notes" aria-labelledby="utility-notes-h">
  <h2 id="utility-notes-h">About {tool.title}</h2>
  <p>{tool.description.replace(/\.$/,'')}. Type or paste your input, press the button and read the result straight away. It runs in your browser, so nothing you enter is uploaded, and there is no sign-up.</p>
  {output&&<><h3>Worked example</h3>
   <p><strong>{tool.label}:</strong> <code>{clip(tool.sample,300)}</code></p>
   <p><strong>Result:</strong></p><pre>{clip(output,500)}</pre>
   <p>Use the sample button to load this example, then replace it with your own values. Check the result against a value you already trust before you rely on it.</p></>}
  {siblings.length>0&&<><h3>More {tool.category.toLowerCase()} utilities</h3>
   <ul className="guide-related">{siblings.map(t=><li key={t.slug}><Link href={'/utilities/'+t.slug}>{t.title}</Link>: {t.description}</li>)}</ul></>}
  <h3>Working with PDFs too?</h3>
  <ul className="guide-related">{pdf.map(t=><li key={t.slug}><Link href={'/tools/'+t.slug}>{t.title}</Link>: {t.heading}</li>)}</ul>
  <p><Link href="/tools">Browse all {PDF_TOOL_COUNT} PDF tools →</Link> · <Link href="/utilities">All utilities</Link> · <Link href="/lab">Lab</Link></p>
 </section>;
}
