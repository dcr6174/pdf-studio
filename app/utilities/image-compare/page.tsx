import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {ImageCompareWorkspace} from '@/components/image-compare-workspace';
import {pageMeta} from '@/lib/page-meta';
import {imageCompareGuides,imageCompareTool} from '@/lib/image-compare-info';
import './image-compare.css';

const base='/utilities/'+imageCompareTool.slug;
export const metadata=pageMeta(base,'Compare Images — private slider and pixel map',imageCompareTool.description);
export default function ImageComparePage(){
 return <SiteFrame><main className="ic-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="image-compare"/><h1>{imageCompareTool.title}</h1><p>{imageCompareTool.description}</p></header>
  <ImageCompareWorkspace/>
  <aside className="ic-card"><h2>How it compares</h2><p>Choose a still JPG or PNG up to 8 MiB, 4,096 pixels per side and 4 million pixels. The slider shows both images at the same scale and centers them. Same-size images also support a difference map at the original pixel dimensions.</p><p>The map compares the colors and opacity drawn by your browser, not raw bytes or metadata. Compression, color profiles and rendering differences may show apparent changes. The map is not a forensic authenticity test.</p></aside>
  <nav className="ic-card" aria-labelledby="ic-guides"><h2 id="ic-guides">Worked examples</h2><ul>{imageCompareGuides.map(g=><li key={g.slug}><UtilityExample guide={g}/></li>)}</ul></nav>
 </main></SiteFrame>;
}
