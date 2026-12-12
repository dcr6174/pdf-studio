import {ArrowLeft} from 'lucide-react';
import {StudioGlyph} from '@/components/studio-glyph';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {ExpenseReportWorkspace} from '@/components/expense-report-workspace';
import {pageMeta} from '@/lib/page-meta';
import {expenseReportTool,expenseReportGuides} from '@/lib/expense-report-info';
import '../business.css';

export const metadata=pageMeta('/business/expense-report',expenseReportTool.title+' — free online',expenseReportTool.description);
export default function ExpenseReportPage(){
 return <SiteFrame><main className="biz-shell">
  <Link className="biz-back" href="/business"><ArrowLeft size={16} aria-hidden="true"/>Business documents</Link>
  <header className="biz-head"><StudioGlyph id="expense-report" category="business" size={46}/><h1>{expenseReportTool.title}</h1><p>{expenseReportTool.description}</p></header>
  <ExpenseReportWorkspace/>
  <nav className="biz-links" aria-label="Expense report guides">{expenseReportGuides.map(guide=><Link key={guide.slug} href={'/business/expense-report/guides/'+guide.slug}>{guide.title}</Link>)}</nav>
 </main></SiteFrame>;
}
