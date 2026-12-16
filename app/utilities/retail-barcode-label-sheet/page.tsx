import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {RetailLabelWorkspace} from '@/components/retail-label-workspace';
import {pageMeta} from '@/lib/page-meta';
import {retailSheetTool,retailSheetGuides} from '@/lib/retail-label-info';
import './retail.css';
const route='/utilities/'+retailSheetTool.slug;
export const metadata=pageMeta(route,retailSheetTool.title+' — free online',retailSheetTool.description);
export default function RetailLabelPage(){
 return <SiteFrame><main className="retail-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="retail-barcode-label-sheet"/><h1>{retailSheetTool.title}</h1><p>{retailSheetTool.description} The PDF is built in your browser without uploads.</p></header>
  <RetailLabelWorkspace/>
  <aside className="retail-panel"><h2>Before you print</h2><p>Each page fits up to 21 labels in a 3 × 7 grid, with space around the bars and light cutting guides. Use plain stock and cut to size; existing peel-off templates may not align. Keep the PDF at 100% scale, on a white background, and test the result with your scanner.</p><p>Only use barcode numbers already assigned to your items. A correct check digit does not register a number, certify a print, or guarantee retailer acceptance.</p></aside>
  <nav className="retail-panel" aria-labelledby="retail-guides"><h2 id="retail-guides">Worked examples</h2><ul>{retailSheetGuides.map(g=><li key={g.slug}><UtilityExample guide={g}/></li>)}</ul></nav>
 </main></SiteFrame>;
}
