import Link from '@/components/browser-link'
import type {Metadata} from 'next'
import {pageMeta} from '@/lib/page-meta'
import {notFound} from 'next/navigation'
import {SiteHeader, SiteFooter} from '@/components/site-header'

const route = '/tools/pdf-reading-order-review'
const guides = {
  'tagged-two-column': {
    title: 'Review the reading order of a tagged two-column PDF',
    description: 'Use the page’s tag tree to check if body text moves through the columns in the intended order.',
    paragraphs: [
      'Choose a tagged document and navigate to a page with two columns. Read the page visually first and note the intended sequence. A natural order might go down the entire left column, then down the right, but titles and callouts can change that.',
      'Compare PDF.js text extraction order with PDF tag-tree order. Match the numbers in the tag list to the extracted text runs. In our synthetic fixture, the extractor returns “Second paragraph,” a running header, then “First paragraph.” The tags link to #3, then #1, so the result reports different orders. The running header is marked as an artifact and is excluded from the comparison.',
      'Where the tag list disagrees with the intended flow, check the original in a PDF authoring or remediation app. Verify manually with a screen reader or accessibility API. If the page has links or form controls, test keyboard tab order separately. An order difference alone does not establish that either order is correct.',
    ],
  },
  'no-tags-or-text': {
    title: 'Check why a PDF has no tags or extractable text',
    description: 'Distinguish a missing tag tree from missing searchable text, and decide what to fix first.',
    paragraphs: [
      'If the extraction list contains text but the tag tree is unavailable, the page has searchable text that PDF.js could extract. That does not demonstrate a usable accessibility structure. For example, our untagged fixture still exposes all three text runs but returns no tag tree. If you have the source, export a tagged PDF and recheck it.',
      'If the extraction list is empty, open that page in a viewer and see whether what looks like text can be selected. A scanned page, drawing or blank page may have no extractable text. Our test page containing only a drawn rectangle returns zero text runs. When the page is a scan, apply OCR to a working copy and verify the resulting words against the image before working on tags.',
      'If some tags have no matching text, inspect them in an authoring or remediation tool. They may refer to non-text content, or their recorded references may not match extractable text. A missing link here is not proof that the tag itself is defective.',
    ],
  },
}
type Guide = keyof typeof guides
const findGuide = (guide: string) => Object.hasOwn(guides, guide) ? guides[guide as Guide] : undefined
export const generateStaticParams = () => Object.keys(guides).map(guide => ({guide}))
export async function generateMetadata({params}: {params: Promise<{guide: string}>}): Promise<Metadata> {
  const {guide} = await params
  const entry = findGuide(guide)
  return entry ? pageMeta(`${route}/guides/${guide}`, entry.title, entry.description) : {}
}
export default async function GuidePage({params}: {params: Promise<{guide: string}>}) {
  const entry = findGuide((await params).guide)
  if (!entry) notFound()
  return <><SiteHeader/><main style={{maxWidth: '48rem', margin: 'auto', padding: '1rem'}}>
    <p><Link href={route}>Open PDF Reading Order Review</Link></p>
    <h1>{entry.title}</h1>
    <p>{entry.description}</p>
    {entry.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    <p>See <a href="https://www.w3.org/WAI/WCAG22/Techniques/pdf/PDF3.html">W3C PDF3 for manual verification</a>.</p>
  </main><SiteFooter tool={entry.title}/></>
}
