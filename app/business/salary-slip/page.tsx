import {ArrowLeft} from 'lucide-react';
import {StudioGlyph} from '@/components/studio-glyph';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {SalarySlipWorkspace} from '@/components/salary-slip-workspace';
import {pageMeta} from '@/lib/page-meta';
import {salarySlipTool,salarySlipGuides} from '@/lib/salary-slip-info';
import '../business.css';

export const metadata=pageMeta('/business/salary-slip',salarySlipTool.title+' — free online',salarySlipTool.description);
export default function SalarySlipPage(){
 return <SiteFrame><main className="biz-shell">
  <Link className="biz-back" href="/business"><ArrowLeft size={16} aria-hidden="true"/>Business documents</Link>
  <header className="biz-head"><StudioGlyph id="salary-slip" category="business" size={46}/><h1>{salarySlipTool.title}</h1><p>{salarySlipTool.description}</p></header>
  <SalarySlipWorkspace/>
  <nav className="biz-links" aria-label="Salary slip guides">{salarySlipGuides.map(guide=><Link key={guide.slug} href={'/business/salary-slip/guides/'+guide.slug}>{guide.title}</Link>)}</nav>
 </main></SiteFrame>;
}
