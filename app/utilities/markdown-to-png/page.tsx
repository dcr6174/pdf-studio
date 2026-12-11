import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {MarkdownPngWorkspace} from '@/components/markdown-png-workspace';
import {pageMeta} from '@/lib/page-meta';
import {markdownPngGuides,markdownPngTool} from '@/lib/markdown-png-guides';
import './markdown-png.css';

const base='/utilities/'+markdownPngTool.slug;
export const metadata=pageMeta(base,'Markdown to PNG — free private screenshot tool',markdownPngTool.description);
export default function MarkdownPngPage(){
 return <SiteFrame><main className="mdpng-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="markdown-to-png"/><h1>{markdownPngTool.title}</h1><p>{markdownPngTool.description} The image is made in this browser.</p></header>
  <MarkdownPngWorkspace/>
  <aside className="mdpng-card"><h2>What gets rendered?</h2><p>Headings, paragraphs, simple lists, quotes and fenced code blocks. Inline markup, links, images and HTML stay literal text. This is not a web page or URL screenshot tool. Fonts come from your device; images aren’t fetched, and nothing you paste is executed.</p></aside>
  <nav className="mdpng-card" aria-labelledby="mdpng-guides"><h2 id="mdpng-guides">Worked examples</h2><ul>{markdownPngGuides.map(g=><li key={g.slug}><Link href={base+'/guides/'+g.slug}>{g.title}</Link></li>)}</ul></nav>
 </main></SiteFrame>;
}
