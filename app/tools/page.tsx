import {pageMeta} from '@/lib/page-meta';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import Link from '@/components/browser-link';
import {utilityGroups} from '@/lib/utility-groups';
import {ToolsDirectory} from '@/components/tools-directory';
export const metadata=pageMeta('/tools','All free PDF tools — edit, sign, organize and convert','Search PDF Studio tools by task or category. Open a tool directly to edit, sign, merge, compress or convert your document.');
export default function ToolsPage(){return <div className="site-frame"><SiteHeader/><main className="tool-instructions tools-directory-page"><header className="pdf-directory-intro"><h1>PDF tools</h1><p>Edit, organise, convert and protect PDFs in your browser.</p></header><ToolsDirectory/><div className="pdf-directory-more"><p><Link href="/utilities">Explore {Object.keys(utilityGroups).length} everyday utilities</Link></p><p><Link href="/tools/pdf-inspector">Inspect PDF structure and metadata</Link></p><p><Link href="/tools/pdf-reading-order-review">Review PDF reading order</Link></p><p><Link href="/test-files">Download a test file for any tool</Link></p></div></main><SiteFooter/></div>;}
