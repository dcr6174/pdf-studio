import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {imageProofTools,imageProofGuides} from '@/lib/image-proof-info';
import {ImageProof} from './image-proof';
import {isLiveUtilityPath} from '@/lib/utility-link-policy';
import './image-proof.css';

export function ImageProofPage({vision}:{vision:boolean}){
 const tool=imageProofTools[vision?0:1];
 return <SiteFrame><main className="ip-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug={tool.slug}/><h1>{tool.title}</h1><p>{tool.description}</p></header>
  <ImageProof vision={vision}/>
  <aside className="ip-panel"><h2>About your result</h2>
   <p>Open still JPG or PNG files up to 8 MiB, 4,096 pixels per side and four million pixels. Browser color conversion applies. Your image is never uploaded.</p>
   {vision?<p>The two panels show the image before and after a full-strength <a href="https://doi.org/10.1109/TVCG.2009.113">Machado, Oliveira and Fernandes</a> model. Export preserves transparency and reduces larger images to at most 800 pixels on the longest side. This is an approximation for design review, not a diagnosis, contrast check or accessibility certification.</p>:<p>Characters represent sampled image brightness. The tool estimates a 2:1 character cell ratio and caps output at 120 rows, which may compress very tall images. Keep a fixed-width font and preserve spaces in the downloaded plain text.</p>}
  </aside>
  <nav className="ip-panel" aria-labelledby="ip-guides"><h2 id="ip-guides">Worked examples</h2><ul>{imageProofGuides.filter(g=>g.tool===tool.slug&&isLiveUtilityPath('/utilities/guides/'+g.slug)).map(g=><li key={g.slug}><Link href={'/utilities/guides/'+g.slug}>{g.title}</Link></li>)}</ul></nav>
 </main></SiteFrame>;
}
