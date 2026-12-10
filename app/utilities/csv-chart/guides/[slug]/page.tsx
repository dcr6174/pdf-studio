import {notFound} from 'next/navigation';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {csvChartGuides} from '@/lib/csv-chart-info';
import '../../chart.css';

export function generateStaticParams(){return csvChartGuides.map(({slug})=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const guide=csvChartGuides.find(item=>item.slug===slug);
  return guide?pageMeta('/utilities/csv-chart/guides/'+slug,guide.title,guide.intro):{};
}
export default async function ChartGuidePage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const guide=csvChartGuides.find(item=>item.slug===slug);
  if(!guide)notFound();
  return <SiteFrame><main className="csv-chart">
    <article className="csv-chart-card csv-chart-guide">
      <Link href="/utilities/csv-chart">Open CSV Charts</Link>
      <h1>{guide.title}</h1>
      <p>{guide.intro}</p>
      <h2>Worked CSV</h2><pre>{guide.sample}</pre>
      <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
      {csvChartGuides.filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={'/utilities/csv-chart/guides/'+item.slug}>{item.title}</Link>)}
    </article>
  </main></SiteFrame>;
}
