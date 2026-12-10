import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {folderExamples} from '@/lib/folder-inspector';
import {notFound} from 'next/navigation';
import '../../folder.css';

const base='/utilities/folder-inspector';
export function generateStaticParams(){return folderExamples.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=folderExamples.find(item=>item.slug===slug);
 return g?pageMeta(base+'/guides/'+g.slug,g.title,g.expected):{};
}
export default async function FolderGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=folderExamples.find(item=>item.slug===slug);
 if(!g)notFound();
 return <SiteFrame><main className="folder-page"><article className="folder-panel">
  <Link href={base}>Open Folder Inspector</Link><h1>{g.title}</h1>
  <p>{g.steps}</p>
  <h2>Example files</h2>
  <ul>{g.entries.map(file=><li key={file.webkitRelativePath}><bdi>{file.webkitRelativePath}</bdi><span>{file.size.toLocaleString('en-IN')} bytes</span></li>)}</ul>
  <h2>Check the report</h2><p>{g.expected}</p>
  {folderExamples.filter(next=>next.slug!==g.slug).map(next=><p key={next.slug}><Link href={base+'/guides/'+next.slug}>{next.title}</Link></p>)}
 </article></main></SiteFrame>;
}
