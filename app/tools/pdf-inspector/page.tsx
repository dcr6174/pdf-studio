import {StudioGlyph} from '@/components/studio-glyph';
import Link from '@/components/browser-link';
import {pageMeta} from '@/lib/page-meta';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {PdfInspector} from '@/components/pdf-inspector';

const title='PDF Inspector';
const description='Check one PDF for page labels, initial view, layers, transparency groups, fonts, image sizes, markup geometry, print boxes, output intent, link actions, attachments, form widgets and searchable text, all on your device.';
export const metadata=pageMeta('/tools/pdf-inspector',title,description);
export default function PdfInspectorPage(){
 return <><SiteHeader/><main style={{maxWidth:'74rem',margin:'auto',padding:'1rem'}}>
  <h1><StudioGlyph id="pdf-inspector" size={36}/>{title}</h1>
  <p>{description}</p>
  <p>One upload runs every stored-property check at once and groups the report as Structure, Print, Links, Forms and Text.
   Each check reports what the file declares, never page text, annotation contents or attachment bytes.</p>
  <PdfInspector/>
  <section aria-labelledby="inspector-next">
   <h2 id="inspector-next">What to check next</h2>
   <ul>
    <li><Link href="/tools/pdf-reading-order-review">Review a page’s reading order against its tag tree</Link></li>
    <li><Link href="/utilities/pdf-form-structure-compare">Compare the form structure of two PDFs</Link></li>
    <li><Link href="/guides">Read the PDF guides</Link></li>
   </ul>
   <p>This report does not certify accessibility, print output or safety. Reading order is reviewed on the first 25 pages;
    the dedicated review page covers any page in detail.</p>
  </section>
 </main><SiteFooter tool={title}/></>
}
