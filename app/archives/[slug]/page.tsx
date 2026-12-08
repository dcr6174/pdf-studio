import {notFound} from 'next/navigation';
import {SiteFrame} from '@/components/site-frame';
import {ArchiveWorkspace} from '@/components/archive-workspace';
import {pageMeta} from '@/lib/page-meta';
import {archiveTools} from '@/lib/archive-tools';

export function generateStaticParams(){return archiveTools.map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const t=archiveTools.find(t=>t.slug===slug);
 return t?pageMeta('/archives/'+t.slug,t.title+' — free online',t.description):{};
}
export default async function ArchiveToolPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const t=archiveTools.find(t=>t.slug===slug);if(!t)notFound();
 return <SiteFrame><ArchiveWorkspace key={t.slug} slug={t.slug}/></SiteFrame>;
}
