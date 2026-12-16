import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {csvKeyReconcile,csvKeyGuides} from '@/lib/csv-key-reconcile-info';
import {CsvKeyWorkspace} from '@/components/csv-key-workspace';
import './key-reconcile.css';
const base='/utilities/'+csvKeyReconcile.slug;
export const metadata=pageMeta(base,csvKeyReconcile.title+' — free online',csvKeyReconcile.description);
export default function CsvKeyPage(){
 return <SiteFrame><main className="key-reconcile">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="csv-key-reconcile"/><h1>{csvKeyReconcile.title}</h1><p>{csvKeyReconcile.description}</p></header>
  <CsvKeyWorkspace/>
  <aside className="key-card"><h2>How matching works</h2><p>Each data row counts once. Keys are matched exactly, including capitalization, spaces and zeros at the start. Duplicate keys count as repeated records. This does not compare other columns or add up quantities. Only the selected key values and counts go into the report, so check it before sharing.</p></aside>
  <nav className="key-card" aria-labelledby="csv-key-guides"><h2 id="csv-key-guides">Worked examples</h2><ul>{csvKeyGuides.map(g=><li key={g.slug}><UtilityExample guide={g}/></li>)}</ul></nav>
 </main></SiteFrame>;
}
