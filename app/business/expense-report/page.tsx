import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {BusinessDocWorkspace} from '@/components/business-doc-workspace';
import {pageMeta} from '@/lib/page-meta';
import {expenseReportTool,expenseReportGuides} from '@/lib/expense-report-info';
import '../business.css';

export const metadata=pageMeta('/business/expense-report',expenseReportTool.title+' — free online',expenseReportTool.description);
export default function Page(){
 return <SiteFrame>
  <BusinessDocWorkspace slug="expense-report"/>
  <div className="biz-shell"><nav className="biz-links" aria-label="Expense report guides">{expenseReportGuides.map(guide=><Link key={guide.slug} href={'/business/expense-report/guides/'+guide.slug}>{guide.title}</Link>)}</nav></div>
 </SiteFrame>;
}
