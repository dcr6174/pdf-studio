import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {BusinessDocWorkspace} from '@/components/business-doc-workspace';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {businessDocuments,getBusinessDocument} from '@/lib/business-documents';
import {purchaseOrderGuides} from '@/lib/purchase-order-guides';
import '../business.css';

export function generateStaticParams(){return businessDocuments.map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const t=getBusinessDocument((await params).slug);return t?pageMeta('/business/'+t.slug,t.title+' — PDF Studio',t.description):{};}
export default async function BusinessToolPage({params}:{params:Promise<{slug:string}>}){
 const t=getBusinessDocument((await params).slug);
 if(!t)notFound();
 return <SiteFrame>
  <BusinessDocWorkspace slug={t.slug} key={t.slug}/>
  {t.slug==='purchase-order'&&<div className="biz-shell"><nav aria-label="Purchase order guides" className="biz-links">{purchaseOrderGuides.map(guide=><Link key={guide.slug} href={'/business/guides/'+guide.slug}>{guide.title}</Link>)}</nav></div>}
 </SiteFrame>;
}
