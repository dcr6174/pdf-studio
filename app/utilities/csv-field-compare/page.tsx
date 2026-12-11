import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {csvFieldCompare,csvFieldGuides} from '@/lib/local-comparisons-info';
import {CsvFieldComparison} from '@/components/local-comparisons';
const base='/utilities/'+csvFieldCompare.slug;
export const metadata=pageMeta(base,csvFieldCompare.title+' — free online',csvFieldCompare.description);
export default function Page(){
 return <SiteFrame><main className="local-compare-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="csv-field-compare"/><h1>{csvFieldCompare.title}</h1><p>{csvFieldCompare.description}</p></header>
  <CsvFieldComparison/>
  <aside className="local-compare-card"><h2>How it works</h2><p>IDs must be unique and nonblank. Matching IDs and shared column headers are exact: spaces, capitalization and leading zeros matter. Compare selected field values as text, not as formulas or numbers. Added and removed IDs count separately; if your IDs repeat, use the CSV record-count tool instead.</p><p>Your input stays on this device.</p></aside>
  <nav className="local-compare-card" aria-labelledby="comparison-guides"><h2 id="comparison-guides">Worked examples</h2><ul>{csvFieldGuides.map(g=><li key={g.slug}><Link href={base+'/guides/'+g.slug}>{g.title}</Link></li>)}</ul></nav>
 </main></SiteFrame>;
}
