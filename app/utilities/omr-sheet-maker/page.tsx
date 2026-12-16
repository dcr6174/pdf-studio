import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {OmrSheetWorkspace} from '@/components/omr-sheet-workspace';
import {pageMeta} from '@/lib/page-meta';
import {omrSheet,omrGuides} from '@/lib/omr-sheet-info';
import './omr.css';

export const metadata=pageMeta('/utilities/omr-sheet-maker',omrSheet.title+' — free online',omrSheet.description);
export default function OmrSheetPage(){
  return <SiteFrame><main className="omr-sheet">
    <header className="omr-header"><Link href="/utilities">All utilities</Link><UtilityMark slug="omr-sheet-maker"/><h1>{omrSheet.title}</h1>
      <p>Make blank bubble answer sheets for practice tests. The print file is created on your device.</p>
    </header>
    <OmrSheetWorkspace/>
    <nav className="omr-card omr-guides" aria-labelledby="omr-guides-title">
      <h2 id="omr-guides-title">Worked examples</h2>
      {omrGuides.map(guide=><UtilityExample key={guide.slug} guide={guide}/>)}
    </nav>
  </main></SiteFrame>;
}
