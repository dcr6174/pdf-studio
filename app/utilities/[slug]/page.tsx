import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {everydayTools,getEverydayTool} from '@/lib/everyday-tools';
import {EverydayWorkspace} from '@/components/everyday-workspace';
import {UtilityNotes} from '@/components/utility-notes';
import {notFound} from 'next/navigation';
/** Meta description: the task, the promise and the privacy point, kept under 160 characters. */
function utilityDescription(title:string,description:string){
 const base=description.replace(/\.$/,'')+'. Free online '+title.toLowerCase()+' that runs in your browser, with no upload or sign-up.';
 return base.length<=160?base:description.replace(/\.$/,'')+'. Free, runs in your browser, no upload.';
}
export function generateStaticParams(){return everydayTools.map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getEverydayTool(slug);return t?pageMeta('/utilities/'+slug,t.title+' — free online',utilityDescription(t.title,t.description)):{};}
export default async function UtilityPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const tool=getEverydayTool(slug);if(!tool)notFound();return <SiteFrame><main className="everyday-page"><EverydayWorkspace key={slug} slug={slug}/><UtilityNotes tool={tool}/></main></SiteFrame>;}
