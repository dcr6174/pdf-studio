import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {textFaviconGuides,textFaviconTool} from '@/lib/text-favicon-guides';
import {notFound} from 'next/navigation';
import '../../text-favicon.css';

const base='/utilities/'+textFaviconTool.slug;
export function generateStaticParams(){return textFaviconGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=textFaviconGuides.find(item=>item.slug===slug);
 return g?pageMeta(base+'/guides/'+g.slug,g.title,g.expect):{};
}
export default async function TextFaviconGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=textFaviconGuides.find(item=>item.slug===slug);
 if(!g)notFound();
 return <SiteFrame><main className="tfav-page"><article className="tfav-card">
  <Link href={base}>Open Letter &amp; Emoji Favicon</Link><h1>{g.title}</h1>
  <h2>Set up the artwork</h2><p>Enter {g.glyph}, choose a {g.back} background and {g.ink} lettering, and select {g.shape==='square'?'Square':'Rounded square'}. Or use Try {g.glyph} example to load the exact setup.</p>
  <h2>Check the real tab sizes</h2><p>{g.expect} Compare the 16 and 32 px previews to see if the artwork stays legible.</p>
  <h2>Save and install</h2><p>{g.advice}</p>
  {textFaviconGuides.filter(next=>next.slug!==g.slug).map(next=><p key={next.slug}><Link href={base+'/guides/'+next.slug}>{next.title}</Link></p>)}
 </article></main></SiteFrame>;
}
