import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {audioTools,getAudioTool} from '@/lib/audio-tools';
import {AudioWorkspace} from '@/components/audio-workspace';
import {notFound} from 'next/navigation';
export function generateStaticParams(){return audioTools.map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getAudioTool(slug);return t?pageMeta('/media/'+slug,t.title+' — free online',t.description):{};}
export default async function MediaTool({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!getAudioTool(slug))notFound();return <SiteFrame><AudioWorkspace slug={slug} key={slug}/></SiteFrame>;}
