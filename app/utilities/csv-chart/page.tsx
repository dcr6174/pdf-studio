import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {CsvChartWorkspace} from '@/components/csv-chart-workspace';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {csvChart, csvChartGuides} from '@/lib/csv-chart-info';
import './chart.css';

export const metadata=pageMeta('/utilities/csv-chart',csvChart.title+' — free online',csvChart.description);
export default function CsvChartPage(){
  return <SiteFrame><main className="csv-chart">
    <header className="csv-chart-header">
      <Link href="/utilities">All utilities</Link>
      <UtilityMark slug="csv-chart"/><h1>{csvChart.title}</h1>
      <p>Turn spreadsheet data into a chart you can inspect, print or share. Your CSV is processed in this browser, not uploaded.</p>
    </header>
    <CsvChartWorkspace/>
    <nav className="csv-chart-card csv-chart-guides" aria-labelledby="csv-chart-guides-title">
      <h2 id="csv-chart-guides-title">Worked chart examples</h2>
      {csvChartGuides.map(guide=><UtilityExample key={guide.slug} guide={guide}/>)}
    </nav>
  </main></SiteFrame>;
}
