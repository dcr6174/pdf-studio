import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {markdownPngGuides,markdownPngTool} from '@/lib/markdown-png-guides';
import {notFound} from 'next/navigation';
import '../../markdown-png.css';

const base='/utilities/'+markdownPngTool.slug;
export function generateStaticParams(){return markdownPngGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=markdownPngGuides.find(item=>item.slug===slug);
 return g?pageMeta(base+'/guides/'+g.slug,g.title,g.advice):{};
}
export default async function MarkdownPngGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=markdownPngGuides.find(item=>item.slug===slug);
 if(!g)notFound();
 return <SiteFrame><main className="mdpng-page"><article className="mdpng-card">
  <Link href={base}>Open Markdown to PNG</Link><h1>{g.title}</h1>
  <h2>Paste this Markdown</h2><pre>{g.source}</pre>
  <h2>Set the appearance and preview</h2><p>Choose {g.width} px, the {g.theme} theme and the {g.font} font. Select Make PNG.</p><p>{g.expect}</p>
  <h2>Download and share</h2><p>Choose Download PNG and open the saved file to check it. {g.advice}</p>
  {markdownPngGuides.filter(next=>next.slug!==g.slug).map(next=><p key={next.slug}><Link href={base+'/guides/'+next.slug}>{next.title}</Link></p>)}
 </article></main></SiteFrame>;
}
