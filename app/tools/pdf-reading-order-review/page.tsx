import {StudioGlyph} from '@/components/studio-glyph';
import Link from '@/components/browser-link'
import {pageMeta} from '@/lib/page-meta'
import {SiteHeader, SiteFooter} from '@/components/site-header'
import {PdfReadingOrderReview} from '@/components/pdf-reading-order-review'

const title = 'PDF Reading Order Review'
const description = 'Compare a PDF page’s extracted text order with its tag-tree order on your device. No upload or accessibility certification.'
export const metadata = pageMeta('/tools/pdf-reading-order-review', title, description)
export default function ReadingOrderPage() {
  return <><SiteHeader/><main style={{maxWidth: '74rem', margin: 'auto', padding: '1rem'}}>
    <h1><StudioGlyph id="pdf-reading-order-review" size={36}/>{title}</h1>
    <p>{description}</p>
    <PdfReadingOrderReview/>
    <section aria-labelledby="reading-review-guides">
      <h2 id="reading-review-guides">What to check next</h2>
      <ul>
        <li><Link href="/tools/pdf-reading-order-review/guides/tagged-two-column">Review the reading order of a tagged two-column PDF</Link></li>
        <li><Link href="/tools/pdf-reading-order-review/guides/no-tags-or-text">Check why a PDF has no tags or extractable text</Link></li>
      </ul>
      <p>This tool does not check tab order, alternative text, screen-reader behavior or compliance.
        For those checks, follow <a href="https://www.w3.org/WAI/WCAG22/Techniques/pdf/PDF3.html">W3C’s PDF reading-order technique</a>.</p>
    </section>
  </main><SiteFooter tool={title}/></>
}
