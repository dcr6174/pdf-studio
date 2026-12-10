import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {purchaseOrderGuides} from '@/lib/purchase-order-guides';
import '../../business.css';

export function generateStaticParams(){return purchaseOrderGuides.map(({slug})=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params,guide=purchaseOrderGuides.find(item=>item.slug===slug);
  return guide?pageMeta('/business/guides/'+slug,guide.title,guide.intro):{};
}
export default async function PurchaseOrderGuide({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params,guide=purchaseOrderGuides.find(item=>item.slug===slug);
  if(!guide)notFound();
  return <SiteFrame><main className="biz-shell">
    <Link href="/business/purchase-order" className="biz-back">Open Purchase Order Maker</Link>
    <article className="biz-card">
      <h1>{guide.title}</h1><p>{guide.intro}</p>
      <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
      <h2>Check the order</h2><p>{guide.check}</p>
    </article>
    <nav className="biz-links" aria-label="Other purchase order guides">{purchaseOrderGuides.filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={'/business/guides/'+item.slug}>{item.title}</Link>)}</nav>
  </main></SiteFrame>;
}
