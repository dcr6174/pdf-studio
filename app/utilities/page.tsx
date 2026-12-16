import {localDesignTools} from '@/lib/local-design-info';
import {imageProofTools} from '@/lib/image-proof-info';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {EverydayDirectory} from '@/components/everyday-directory';
import Link from '@/components/browser-link';
import {scientificTool} from '@/lib/scientific-calculator';
import {filenameAudit} from '@/lib/filename-collision-audit';
import {markdownPngTool} from "@/lib/markdown-png-guides";
import {textFaviconTool} from "@/lib/text-favicon-guides";
import {colorWorkshopTools} from '@/lib/color-workshop-info';
import {imageCompareTool} from "@/lib/image-compare-info";
import {xlsxInventory} from '@/lib/xlsx-inventory-info';
import {retailSheetTool} from '@/lib/retail-label-info';
import {folderInspector} from '@/lib/folder-inspector';
import {fileTools} from '@/lib/file-tools';
import {csvChart} from '@/lib/csv-chart-info';
import {csvFieldCompare,zipManifestCompare} from '@/lib/local-comparisons-info';
import {csvKeyReconcile} from '@/lib/csv-key-reconcile-info';
import {qrGenerator} from '@/lib/qr-generator-info';
import {qrLabelSheet} from '@/lib/qr-label-sheet-info';
import {linearBarcodeTool} from '@/lib/linear-barcode-info';
import {qrScanner} from '@/lib/qr-scanner';
import {seatingTool} from '@/lib/exam-seating-info';
import {classroomSheets} from '@/lib/classroom-sheet-info';
import {omrSheet} from '@/lib/omr-sheet-info';
import {workshopTools} from '@/lib/workshop-catalog';
import {everydayCategories,everydayTools} from '@/lib/everyday-tools';
import {isUtilityPage} from '@/lib/utility-groups';
import {isRetiredToolPath} from '@/lib/retired-tool-paths';
import {isPermanentlyRemovedPath} from '@/lib/permanently-removed';
export const metadata=pageMeta('/utilities','Free everyday utilities','Local text, developer, calculator and conversion tools. No account required.');
export default function Utilities(){return <SiteFrame><main className="everyday-page"><EverydayDirectory/><p className="planning-directory-link"><Link href="/archives">Create and unpack ZIPs or rename files in batches →</Link></p><p className="planning-directory-link"><Link href="/planning">Explore interactive study, work and business planning calculators →</Link></p><p className="planning-directory-link"><Link href="/business">Make invoices, receipts, quotes and packing slips →</Link></p><nav className="everyday-index" aria-labelledby="utility-index-title">
 <h2 id="utility-index-title">Browse all utilities by category</h2>
 <p>Choose a tool, or search above for a specific conversion or preset.</p>
 {[...everydayCategories,'Files'].map(category=>{
  const items=[scientificTool,...everydayTools,...fileTools,...workshopTools,linearBarcodeTool,retailSheetTool,folderInspector,xlsxInventory,filenameAudit,markdownPngTool,textFaviconTool,imageCompareTool,...colorWorkshopTools,...imageProofTools,seatingTool,omrSheet,...classroomSheets,...localDesignTools,qrScanner,qrGenerator,qrLabelSheet,csvChart,csvKeyReconcile,csvFieldCompare,zipManifestCompare].filter(tool=>tool.category===category&&isUtilityPage(tool.slug)&&!isRetiredToolPath('/utilities/'+tool.slug)&&!isPermanentlyRemovedPath('/utilities/'+tool.slug));
  if(!items.length)return null;
  return <details key={category}><summary>{category} <span>{items.length}</span></summary>
   <ul>{items.map(tool=><li key={tool.slug}><Link href={'/utilities/'+tool.slug}>{tool.title}</Link></li>)}</ul>
  </details>;
 })}
 </nav></main></SiteFrame>;}
