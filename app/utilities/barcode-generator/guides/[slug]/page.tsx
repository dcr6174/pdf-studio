import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {barcodeGuides} from '@/lib/linear-barcode-info';
import '../../barcode.css';

const root='/utilities/barcode-generator';
export function generateStaticParams(){return barcodeGuides.map(({slug})=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,guide=barcodeGuides.find(item=>item.slug===slug);
 return guide?pageMeta(root+'/guides/'+slug,guide.title,guide.intro):{};
}
export default async function BarcodeGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,guide=barcodeGuides.find(item=>item.slug===slug);
 if(!guide)notFound();
 return <SiteFrame><main className="linbar-shell"><article className="linbar-card linbar-article">
  <Link href={root}>Open Barcode Generator</Link>
  <h1>{guide.title}</h1><p>{guide.intro}</p>
  <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
  <h2>Check the result</h2><p>{guide.check}</p>
  <p><a href="https://ref.gs1.org/standards/genspecs/">GS1 General Specifications</a></p>
  {barcodeGuides.filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={root+'/guides/'+item.slug}>{item.title}</Link>)}
 </article></main></SiteFrame>;
}
