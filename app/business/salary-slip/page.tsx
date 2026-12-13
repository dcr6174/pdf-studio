import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {BusinessDocWorkspace} from '@/components/business-doc-workspace';
import {pageMeta} from '@/lib/page-meta';
import {salarySlipTool,salarySlipGuides} from '@/lib/salary-slip-info';
import '../business.css';

export const metadata=pageMeta('/business/salary-slip',salarySlipTool.title+' — free online',salarySlipTool.description);
export default function Page(){
 return <SiteFrame>
  <BusinessDocWorkspace slug="salary-slip"/>
  <div className="biz-shell"><nav className="biz-links" aria-label="Salary slip guides">{salarySlipGuides.map(guide=><Link key={guide.slug} href={'/business/salary-slip/guides/'+guide.slug}>{guide.title}</Link>)}</nav></div>
 </SiteFrame>;
}
