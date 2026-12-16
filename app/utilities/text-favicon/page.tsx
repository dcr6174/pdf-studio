import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {TextFaviconWorkspace} from '@/components/text-favicon-workspace';
import {pageMeta} from '@/lib/page-meta';
import {textFaviconGuides,textFaviconTool} from '@/lib/text-favicon-guides';
import './text-favicon.css';

const base='/utilities/'+textFaviconTool.slug;
export const metadata=pageMeta(base,'Letter & Emoji Favicon — make a tab icon locally',textFaviconTool.description);
export default function TextFaviconPage(){
 return <SiteFrame><main className="tfav-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="text-favicon"/><h1>{textFaviconTool.title}</h1><p>{textFaviconTool.description}</p></header>
  <TextFaviconWorkspace/>
  <aside className="tfav-card"><h2>What&apos;s included?</h2><p>The ICO contains four square images: 16, 32, 48 and 256 px. Choose a 32 or 256 px PNG if you only need one size. The empty areas outside rounded and circular shapes stay transparent. Text and emoji are drawn with fonts already on your device; nothing is uploaded.</p><p>Already have a logo image? Use the <Link href="/lab/favicon-generator">image-based Favicon Generator</Link> instead.</p></aside>
  <nav className="tfav-card" aria-labelledby="tfav-guides"><h2 id="tfav-guides">Worked examples</h2><ul>{textFaviconGuides.map(g=><li key={g.slug}><UtilityExample guide={g}/></li>)}</ul></nav>
 </main></SiteFrame>;
}
