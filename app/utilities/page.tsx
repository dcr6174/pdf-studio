import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {EverydayDirectory} from '@/components/everyday-directory';
import Link from '@/components/browser-link';
import {utilityTools} from '@/lib/utility-catalog';
import {everydayCategories} from '@/lib/everyday-tools';
import {isUtilityPage} from '@/lib/utility-groups';
import {isRetiredToolPath} from '@/lib/retired-tool-paths';
import {isPermanentlyRemovedPath} from '@/lib/permanently-removed';
export const metadata=pageMeta('/utilities','Free everyday utilities','Local text, developer, calculator and conversion tools. No account required.');
export default function Utilities(){return <SiteFrame><main className="everyday-page"><EverydayDirectory/><p className="planning-directory-link"><Link href="/archives">Create and unpack ZIPs or rename files in batches →</Link></p><p className="planning-directory-link"><Link href="/planning">Explore interactive study, work and business planning calculators →</Link></p><p className="planning-directory-link"><Link href="/business">Make invoices, receipts, quotes and packing slips →</Link></p><nav className="everyday-index" aria-labelledby="utility-index-title">
 <h2 id="utility-index-title">Browse all utilities by category</h2>
 <p>Choose a tool, or search above for a specific conversion or preset.</p>
 {[...everydayCategories,'Files'].map(category=>{
  const items=utilityTools.filter(tool=>tool.category===category&&isUtilityPage(tool.slug)&&!isRetiredToolPath('/utilities/'+tool.slug)&&!isPermanentlyRemovedPath('/utilities/'+tool.slug));
  if(!items.length)return null;
  return <details key={category}><summary>{category} <span>{items.length}</span></summary>
   <ul>{items.map(tool=><li key={tool.slug}><Link href={'/utilities/'+tool.slug}>{tool.title}</Link></li>)}</ul>
  </details>;
 })}
 </nav></main></SiteFrame>;}
