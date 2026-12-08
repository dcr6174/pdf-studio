import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {getPlanningTool,planningTools} from '@/lib/planning-tools';
import {PlanningWorkspace} from '@/components/planning-workspace';
import {notFound} from 'next/navigation';
export function generateStaticParams(){return planningTools.map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getPlanningTool(slug);return t?pageMeta('/planning/'+slug,t.title+' — free online',t.description):{};}
export default async function PlanningToolPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!getPlanningTool(slug))notFound();return <SiteFrame><PlanningWorkspace slug={slug} key={slug}/></SiteFrame>;}
