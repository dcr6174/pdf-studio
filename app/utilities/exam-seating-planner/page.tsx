import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {ExamSeatingWorkspace} from '@/components/exam-seating-workspace';
import {pageMeta} from '@/lib/page-meta';
import {seatingTool,seatingGuides} from '@/lib/exam-seating-info';
import './seating.css';

export const metadata=pageMeta('/utilities/exam-seating-planner',seatingTool.title+' — free online',seatingTool.description);
export default function ExamSeatingPage(){
 return <SiteFrame><main className="exam-seating">
  <header className="seat-header"><Link href="/utilities">All utilities</Link><UtilityMark slug="exam-seating-planner"/><h1>{seatingTool.title}</h1>
    <p>Make a desk chart from short student IDs, then print it or save a CSV. The plan is built in your browser.</p>
  </header>
  <ExamSeatingWorkspace/>
  <nav className="seat-panel seat-guides" aria-labelledby="seat-guides-title">
    <h2 id="seat-guides-title">Worked seating plans</h2>
    {seatingGuides.map(guide=><UtilityExample key={guide.slug} guide={guide}/>)}
  </nav>
 </main></SiteFrame>;
}
