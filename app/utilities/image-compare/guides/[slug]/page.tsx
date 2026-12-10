import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {imageCompareGuides,imageCompareSampleRoot,imageCompareTool} from '@/lib/image-compare-info';
import {notFound} from 'next/navigation';
import '../../image-compare.css';

const base='/utilities/'+imageCompareTool.slug;
export function generateStaticParams(){return imageCompareGuides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=imageCompareGuides.find(item=>item.slug===slug);
 return g?pageMeta(base+'/guides/'+g.slug,g.title,g.task):{};
}
export default async function CompareImageGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,g=imageCompareGuides.find(item=>item.slug===slug);
 if(!g)notFound();
 return <SiteFrame><main className="ic-page"><article className="ic-card">
  <Link href={base}>Open Compare Images</Link><h1>{g.title}</h1><p>{g.task}</p>
  <h2>Load the matching images</h2><p>Use Try {g.label.toLowerCase()} example, or save and choose the <a href={imageCompareSampleRoot+g.before} download>before PNG</a> and <a href={imageCompareSampleRoot+g.after} download>after PNG</a> in the named inputs. Both should show {g.sizes} px.</p>
  <h2>Check the difference</h2><p>Move Reveal before image to each end to inspect the full images. Select Make pixel map and expect {g.changes} changed. {g.result}</p>
  <h2>Save the pixel map</h2><p>Download the PNG to keep the differences as a layer at the same dimensions. {g.next}</p>
  {imageCompareGuides.filter(next=>next.slug!==g.slug).map(next=><p key={next.slug}><Link href={base+'/guides/'+next.slug}>{next.title}</Link></p>)}
 </article></main></SiteFrame>;
}
