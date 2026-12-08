import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {everydayTools,getEverydayTool} from '@/lib/everyday-tools';
import {fileTools,getFileTool} from '@/lib/file-tools';
import {FileUtilityWorkspace} from '@/components/file-utility-workspace';
import {EverydayWorkspace} from '@/components/everyday-workspace';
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
export function generateStaticParams(){return [...everydayTools,...fileTools].map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getEverydayTool(slug)??getFileTool(slug);return t?pageMeta('/utilities/'+slug,t.title+' — free online',utilityDescription(t.title,t.description)):{};}
export default async function UtilityPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const fileTool=getFileTool(slug);const tool=getEverydayTool(slug);if(!tool&&!fileTool)notFound();return <SiteFrame><main className="everyday-page">{fileTool?<FileUtilityWorkspace key={slug} slug={slug}/>:tool?<><EverydayWorkspace key={slug} slug={slug}/><UtilityNotes tool={tool}/></>:null}</main></SiteFrame>;}
