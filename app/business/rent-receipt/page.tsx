import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {BusinessDocWorkspace} from '@/components/business-doc-workspace';
import {pageMeta} from '@/lib/page-meta';
import {rentReceiptTool,rentReceiptGuides} from '@/lib/rent-receipt-info';
import '../business.css';

export const metadata=pageMeta('/business/rent-receipt',rentReceiptTool.title+' — free online',rentReceiptTool.description);
export default function Page(){
 return <SiteFrame>
  <BusinessDocWorkspace slug="rent-receipt"/>
  <div className="biz-shell"><nav className="biz-links" aria-label="Rent receipt guides">{rentReceiptGuides.map(guide=><Link key={guide.slug} href={'/business/rent-receipt/guides/'+guide.slug}>{guide.title}</Link>)}</nav></div>
 </SiteFrame>;
}
