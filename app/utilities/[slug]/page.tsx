import {isUtilityPage,utilityGroups} from '@/lib/utility-groups';
import {UtilityModes} from '@/components/utility-modes';
import {UtilityExamples} from '@/components/utility-examples';
import {workspace} from '@/components/utility-workspace';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {workshopTools} from '@/lib/workshop-catalog';
import {everydayTools,getEverydayTool} from '@/lib/everyday-tools';
import {fileTools,getFileTool} from '@/lib/file-tools';
import {toolCheckPages,checkWorkspaceProps} from '@/lib/tool-check-pages';
import {UtilityNotes} from '@/components/utility-notes';
import {notFound} from 'next/navigation';
/** Adds the missing noun, so "Celsius to Fahrenheit" reads as a converter and "Uppercase" as a tool. */
function utilityNoun(title:string){
 const t=title.toLowerCase();
 if(/\b(calculator|counter|converter|generator|picker|formatter|checker|validator|estimator|tool)\b/.test(t))return t;
 return /\bto\b|→/.test(t)?t+' converter':t+' tool';
}
/** Meta description: the task, the promise and the privacy point, kept under 160 characters. */
function utilityDescription(title:string,description:string){
 const base=description.replace(/\.$/,'')+'. Free online '+utilityNoun(title)+' that runs in your browser, with no upload or sign-up.';
 return base.length<=160?base:description.replace(/\.$/,'')+'. Free, runs in your browser, no upload.';
}
// Only the retained pages need static output. Other presets remain available through search.
export function generateStaticParams(){return [...everydayTools,...fileTools,...workshopTools].filter(t=>isUtilityPage(t.slug)).map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getEverydayTool(slug)??getFileTool(slug)??workshopTools.find(t=>t.slug===slug);return t?pageMeta('/utilities/'+slug,t.title+' — free online',utilityDescription(t.title,t.description)):{};}
export default async function UtilityPage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const checkCopy=toolCheckPages[slug];
  if (checkCopy) {
    const {ToolCheckPage}=await import('@/components/tool-check-page');
    const {ToolCheckWorkspace}=await import('@/components/tool-check-workspace');
    return <ToolCheckPage copy={checkCopy}><ToolCheckWorkspace slug={slug} {...checkWorkspaceProps[slug]}/></ToolCheckPage>;
  }
  const workshop=workshopTools.find(t=>t.slug===slug);
  const fileTool=getFileTool(slug);
  const tool=getEverydayTool(slug)??fileTool;
  if (!tool && !workshop) notFound();
  const options=[slug,...(utilityGroups[slug]??[])].map(value=>{
    const item=getEverydayTool(value)??getFileTool(value)??workshopTools.find(t=>t.slug===value);
    if(!item)throw Error('Unknown utility preset '+value);
    return {slug:value,title:item.title};
  });
  const children=tool
    ? <>{await workspace(slug,Boolean(fileTool),{title:tool.title,description:tool.description})}<UtilityNotes tool={tool}/></>
    : await workshopPage(slug);
  return <SiteFrame>
    <main className="everyday-page">
      {options.length>1 ? <UtilityModes options={options} navigation={tool?<UtilityNotes tool={tool} navigationOnly/>:null}>{children}</UtilityModes> : children}
      <UtilityExamples page={'/utilities/'+slug}/>
    </main>
  </SiteFrame>;
}

async function workshopPage(slug:string){
  const {Workshop}=await import('@/components/workshop');
  return <Workshop key={slug} slug={slug}/>;
}
