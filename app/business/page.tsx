import {StudioGlyph} from '@/components/studio-glyph';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {businessDocuments} from '@/lib/business-documents';
import {rentReceiptTool} from '@/lib/rent-receipt-info';
import {expenseReportTool} from '@/lib/expense-report-info';
import {salarySlipTool} from '@/lib/salary-slip-info';
import './business.css';

export const metadata=pageMeta('/business','Business documents — PDF Studio','Create invoices, receipts, quotes, packing slips and rent receipts and salary slips locally and download a PDF.');
export default function BusinessPage(){return <SiteFrame><main className="biz-shell"><Link className="biz-back" href="/utilities">← Browse utilities</Link><header className="biz-head"><p>PDF STUDIO / BUSINESS DOCUMENTS</p><h1>Business documents</h1><p>Choose a document, fill in the details and download a PDF. No uploads or accounts.</p></header><div className="biz-directory">
<Link className="biz-card" href="/export"><StudioGlyph id="packing-slip" category="business" size={44}/><h2>Export Hub</h2><p>Create, check and bundle international shipment documents.</p></Link>
{[...businessDocuments,rentReceiptTool,salarySlipTool,expenseReportTool].map(t=><Link className="biz-card" href={'/business/'+t.slug} key={t.slug}><StudioGlyph id={t.slug} category="business" size={44}/><h2>{t.title}</h2><p>{t.description}</p></Link>)}</div></main></SiteFrame>;}
