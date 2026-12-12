'use client'
import {useEffect, useState} from 'react'
import {readLocalBytes,chooseAgain} from '@/lib/local-file-read'
import {compareReadingOrder, type ReadingOrderReport} from '@/lib/pdf-reading-order.mjs'
import './pdf-reading-order-review.css'

const MAX_BYTES = 50 * 1024 * 1024
type Pdf = import('pdfjs-dist').PDFDocumentProxy
type Review = {page: number; report: ReadingOrderReport; tagError: boolean}
const indexText = (i: number) => `#${i + 1}`

export function PdfReadingOrderReview() {
  const [selection, setSelection] = useState<{file: File; id: number}>()
  const [fileError, setFileError] = useState('')
  return <div className="reading-review">
    <label htmlFor="reading-pdf">Choose a PDF (up to 50 MiB)</label>
    <input id="reading-pdf" type="file" accept=".pdf,application/pdf" onChange={event => {
      const file = event.currentTarget.files?.[0]
      if (!file) return
      setFileError('')
      if (file.size > MAX_BYTES) { setSelection(undefined); setFileError('This PDF exceeds the 50 MiB limit.'); return }
      event.currentTarget.value=''
      setSelection(previous => ({file, id: (previous?.id ?? 0) + 1}))
    }}/>
    {fileError && <p role="alert">{fileError}</p>}
    {selection && <ReadingDocument key={selection.id} file={selection.file}/>}
  </div>
}

function ReadingDocument({file}: {file: File}) {
  const [doc, setDoc] = useState<Pdf>()
  const [page, setPage] = useState(1)
  const [review, setReview] = useState<Review>()
  const [openError, setOpenError] = useState('')
  const [pageError, setPageError] = useState<{page: number; text: string}>()
  useEffect(() => {
    let stopped = false
    let opened: Pdf | undefined
    void (async () => {
      try {
        const bytes = await readLocalBytes(file)
        if (bytes.length > MAX_BYTES) throw new RangeError()
        if (stopped) return
        // Load PDF.js directly to keep the review independent of the editor engine.
        const pdfjs = await import('pdfjs-dist')
        if (stopped) return
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
        const task = pdfjs.getDocument({
          data: bytes, cMapUrl: '/cmaps/', cMapPacked: true,
          standardFontDataUrl: '/standard_fonts/', isEvalSupported: false,
        })
        try { opened = await task.promise }
        catch (error) { await task.destroy().catch(() => {}); throw error }
        if (stopped) { await opened.destroy().catch(() => {}); return }
        setDoc(opened)
      } catch (error) {
        if (!stopped) setOpenError(error instanceof Error && (error.message===chooseAgain||error.message.startsWith('This file is empty')) ? error.message
          : error instanceof RangeError ? 'This PDF exceeds the 50 MiB limit.'
          : error instanceof Error && error.name === 'PasswordException'
          ? 'Unlock this PDF using its password in your usual PDF app, then open an unlocked copy.'
          : 'Could not open this file as a PDF. Try a different copy.')
      }
    })()
    return () => { stopped = true; if (opened) void opened.destroy().catch(() => {}) }
  }, [file])
  useEffect(() => {
    if (!doc) return
    let stopped = false
    void (async () => {
      try {
        const pdfPage = await doc.getPage(page)
        if (stopped) return
        const [{items}, tags] = await Promise.all([
          pdfPage.getTextContent({includeMarkedContent: true}),
          pdfPage.getStructTree().then(tree => ({tree, failed: false}), () => ({tree: null, failed: true})),
        ])
        if (!stopped) setReview({page, report: compareReadingOrder(items, tags.tree), tagError: tags.failed})
      } catch {
        if (!stopped) setPageError({page, text: 'Could not extract text from this page. Try another page.'})
      }
    })()
    return () => { stopped = true }
  }, [doc, page])
  if (openError) return <p role="alert">{openError}</p>
  if (!doc) return <p role="status">Opening PDF on this device…</p>
  const current = review?.page === page ? review : undefined
  const error = pageError?.page === page ? pageError.text : ''
  function changePage(next: number) {
    setReview(undefined)
    setPageError(undefined)
    setPage(next)
  }
  return <>
    <div className="reading-pagination" aria-label="Review page">
      <button type="button" onClick={() => changePage(page - 1)} disabled={page <= 1}>Previous</button>
      <span>Page {page} of {doc.numPages}</span>
      <button type="button" onClick={() => changePage(page + 1)} disabled={page >= doc.numPages}>Next</button>
    </div>
    {error ? <p role="alert">{error}</p> : current ? <ReviewPanels {...current}/> : <p role="status">Reviewing page {page}…</p>}
  </>
}

function ReviewPanels({report, tagError}: Review) {
  const {extraction, tags, linked, unlinked, inversion, treeAvailable} = report
  const limit = 500
  return <>
    <p role="status">{tagError ? 'Could not read the tag tree for this page.'
      : !treeAvailable ? 'No tags found on this page. You can still review the extracted text below.'
      : linked < 2 ? 'Too little linked text to compare the two orders.'
      : inversion ? 'Some linked text appears in a different order.'
      : 'No difference detected among the linked text.'}
      {treeAvailable && unlinked > 0 ? ` Unlinked text runs: ${unlinked}.` : ''}
    </p>
    {(extraction.length > limit || tags.length > limit) &&
      <p>The comparison uses all returned items; each list displays its first {limit} entries.</p>}
    <div className="reading-panels">
      <section aria-labelledby="reading-extraction">
        <h2 id="reading-extraction">PDF.js text extraction order</h2>
        <p>From the page’s content stream, not visual layout or tab order. The numbers label extracted text runs.</p>
        {extraction.length > 0 ? <ol>{extraction.slice(0, limit).map((item, i) =>
          <li key={i}>{item.text}{item.artifact && <small> (artifact)</small>}</li>
        )}</ol> : <p>No extractable text. This can be a scan, drawing or blank page. OCR does not run here.</p>}
      </section>
      <section aria-labelledby="reading-tags">
        <h2 id="reading-tags">PDF tag-tree order</h2>
        <p>From the page’s structure tags. Numbers refer to the extracted text runs alongside.</p>
        {!treeAvailable ? <p>Tag tree unavailable.</p> : !tags.length ? <p>No comparable entries in this page’s tag tree.</p> :
          <ol>{tags.slice(0, limit).map((tag, i) =>
            <li key={i}><strong>{tag.role || 'Tag'}:</strong>{' '}
              {tag.kind === 'content' ? tag.indexes.map(index =>
                `${indexText(index)} ${extraction[index].text}`).join(' · ')
                : tag.kind === 'ambiguous' ? 'Ambiguous link: duplicate marked-content or tag reference'
                : tag.kind === 'annotation' ? 'Annotation: not compared'
                : tag.kind === 'object' ? 'Object: not compared'
                : tag.kind === 'empty' ? 'No text reference returned'
                : 'No matching extractable text'}
            </li>
          )}</ol>}
      </section>
    </div>
  </>
}
