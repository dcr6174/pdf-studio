import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {everydayTools,getEverydayTool} from '@/lib/everyday-tools';
import {EverydayWorkspace} from '@/components/everyday-workspace';
import {notFound} from 'next/navigation';
import {IndiaCalculator} from '@/components/india-calculator';
import {isIndiaCalculator} from '@/lib/india-calculator-results';
export function generateStaticParams(){return everydayTools.map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getEverydayTool(slug);return t?pageMeta('/utilities/'+slug,t.title+' — free online',t.description):{};}
export default async function UtilityPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!getEverydayTool(slug))notFound();return <SiteFrame><main className="everyday-page">{isIndiaCalculator(slug)?<IndiaCalculator key={slug} slug={slug}/>:<EverydayWorkspace key={slug} slug={slug}/>}</main></SiteFrame>;}
