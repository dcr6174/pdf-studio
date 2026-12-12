import {ArrowLeft} from 'lucide-react';
import {StudioGlyph} from '@/components/studio-glyph';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {RentReceiptWorkspace} from '@/components/rent-receipt-workspace';
import {pageMeta} from '@/lib/page-meta';
import {rentReceiptTool,rentReceiptGuides} from '@/lib/rent-receipt-info';
import '../business.css';

export const metadata=pageMeta('/business/rent-receipt',rentReceiptTool.title+' — free online',rentReceiptTool.description);
export default function RentReceiptPage(){
 return <SiteFrame><main className="biz-shell">
  <Link className="biz-back" href="/business"><ArrowLeft size={16} aria-hidden="true"/>Business documents</Link>
  <header className="biz-head"><StudioGlyph id="rent-receipt" category="business" size={46}/><h1>{rentReceiptTool.title}</h1><p>{rentReceiptTool.description}</p></header>
  <RentReceiptWorkspace/>
  <nav className="biz-links" aria-label="Rent receipt guides">{rentReceiptGuides.map(guide=><Link key={guide.slug} href={'/business/rent-receipt/guides/'+guide.slug}>{guide.title}</Link>)}</nav>
 </main></SiteFrame>;
}
