import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {xlsxInventory,workbookGuides} from '@/lib/xlsx-inventory-info';
import {XlsxInventoryWorkspace} from '@/components/xlsx-inventory-workspace';
import './inventory.css';
const base='/utilities/'+xlsxInventory.slug;
export const metadata=pageMeta(base,xlsxInventory.title+' — free online',xlsxInventory.description);
export default function XlsxInventoryPage(){
 return <SiteFrame><main className="inventory-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="xlsx-sheet-inventory"/><h1>{xlsxInventory.title}</h1><p>{xlsxInventory.description} Your workbook stays in this browser.</p></header>
  <XlsxInventoryWorkspace/>
  <aside className="inventory-panel"><h2>What the report means</h2><p>Bounds are the furthest stored row and column, not counts of nonempty values. A formatted blank cell can count; unstored cells do not. Formula cells count stored formula elements, including shared-formula references. Formulas are never evaluated, external links are not followed and spilled result cells are not counted as formulas unless they have their own stored formula.</p><p>This is a structural check, not a privacy clearance. It reads standard XLSX ZIP packages with UTF-8 XML and limits selected worksheet XML to 4 MiB per tab and 20 MiB total.</p></aside>
  <nav className="inventory-panel" aria-labelledby="xlsx-examples"><h2 id="xlsx-examples">Worked examples</h2><ul>{workbookGuides.map(guide=><li key={guide.slug}><UtilityExample guide={guide}/></li>)}</ul></nav>
 </main></SiteFrame>;
}
