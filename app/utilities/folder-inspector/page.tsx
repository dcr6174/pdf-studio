import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {FolderInspector} from '@/components/folder-inspector';
import {pageMeta} from '@/lib/page-meta';
import {folderExamples,folderInspector} from '@/lib/folder-inspector';
import './folder.css';

const route='/utilities/folder-inspector';
export const metadata=pageMeta(route,'Folder Inspector — free online',folderInspector.description);
export default function FolderInspectorPage(){
 return <SiteFrame><main className="folder-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="folder-inspector"/><h1>{folderInspector.title}</h1><p>{folderInspector.description} No files are uploaded or changed.</p></header>
  <FolderInspector/>
  <nav className="folder-panel" aria-labelledby="folder-guides">
   <h2 id="folder-guides">Worked examples</h2><ul>{folderExamples.map(g=><li key={g.slug}><UtilityExample guide={g}/></li>)}</ul>
  </nav>
 </main></SiteFrame>;
}
