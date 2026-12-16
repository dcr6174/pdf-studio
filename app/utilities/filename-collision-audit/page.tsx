import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {FilenameAuditWorkspace} from '@/components/filename-audit-workspace';
import {pageMeta} from '@/lib/page-meta';
import {filenameAudit,filenameGuides} from '@/lib/filename-collision-audit';
import './filename.css';
const base='/utilities/'+filenameAudit.slug;
export const metadata=pageMeta(base,filenameAudit.title+' — free online',filenameAudit.description);
export default function FilenameAuditPage(){
 return <SiteFrame><main className="filename-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="filename-collision-audit"/><h1>{filenameAudit.title}</h1><p>{filenameAudit.description} Runs in this browser without uploads.</p></header>
  <FilenameAuditWorkspace/>
  <aside className="filename-panel"><h2>What does the comparison cover?</h2><p>This is a conservative preview, not a file-system simulator. It replaces common Windows-restricted characters with underscores, removes trailing spaces and dots, then normalizes Unicode and compares lowercase names. It flags Windows device names and long names separately. It does not compare file contents, evaluate full paths or predict every storage provider’s rules.</p><p><a href="https://learn.microsoft.com/en-us/windows/desktop/FileIO/naming-a-file">Read the Windows naming rules</a></p></aside>
  <nav className="filename-panel" aria-labelledby="filename-guides"><h2 id="filename-guides">Worked examples</h2><ul>{filenameGuides.map(g=><li key={g.slug}><UtilityExample guide={g}/></li>)}</ul></nav>
 </main></SiteFrame>;
}
