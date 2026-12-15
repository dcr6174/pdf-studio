import type {Article} from './articles';

export type WorkedExample={
 id:string;
 tested?:{date:string;environment:string;scope:string};
 inputLabel:string;
 outputLabel:string;
 settings:string;
 expected:string;
 extra?:{href:string;label:string}[];
 screenshots?:{src:string;alt:string;caption:string;width:number;height:number}[];
};
const root='/examples/guide-intent/';
const example=(id:string,inputLabel:string,outputLabel:string,settings:string,expected:string):WorkedExample=>({id,inputLabel,outputLabel,settings,expected});
type Revision=Partial<Pick<Article,'title'|'updated'>>&Pick<Article,'summary'|'steps'|'check'|'limit'|'sections'|'tips'|'faq'|'hero'>&{workedExample:WorkedExample};

// Individually authored revisions, not a generator for the rest of the catalogue.
const rotateEvidence={date:'8 December 2026',environment:'Node 24.22.3, pdf-lib and Poppler',scope:'Fresh synthetic export-engine checks verified saved PDF rotation, selectable page labels and page order. Browser and real-phone runs are not claimed.'};

export const articleRevisions:Record<string,Revision>={
 'fix-sideways-pdf-pages':{
  title:'How to rotate a PDF and save the new view',
  updated:'2026-12-08',
  summary:'Make a sideways scan open upright for the next person. The key is saving a new PDF, not just turning the view in your reader.',
  steps:['Open Rotate PDF and choose rotate-saved-copy-input.pdf. The Cover and Receipt both open sideways.','Choose Rotate all pages 90° once. On a phone, look under More rotation options. Confirm both headings now read left to right.','Choose Save rotated PDF, then Download PDF. Close the workspace and open the downloaded file, not the original.'],
  sections:[
   {heading:'A rotated view is not necessarily a saved file',paragraphs:['A reader’s view rotation can make a scan comfortable to read without changing the document you attach. If the file still opens sideways for the recipient, save a rotated copy and send that copy. Storing the opening orientation in the PDF is different from remembering a view setting in your own app.']},
   {heading:'Check whether the whole stack needs the same turn',paragraphs:['In the two-page sample, both pages need one clockwise quarter turn. Rotate all pages 90° applies that turn to both together. If one page is already upright, do not use the bulk control. Use the individual page button instead.']},
   {heading:'Verify the file you are about to send',paragraphs:['Open the downloaded copy in a different reader if possible. Check that Cover is still first, Receipt is still second, and both labels are upright. In the checked example, the output labels also remained extractable as text. Rotating a scanned image does not add text where none existed.']}
  ],
  check:'The saved file contains Cover, then Receipt, upright in a newly opened reader. The input remains sideways.',
  limit:'Rotation changes page orientation without rearranging pages. It does not straighten a slanted scan, run OCR, or promise that a digital signature remains valid.',
  tips:['Save with a different name so you do not attach the original by mistake.','For a digitally signed source, keep the original and confirm the recipient will accept a separate reading copy.'],
  faq:[{question:'Why does the attachment still open sideways?',answer:'First check that you attached the downloaded copy. A reader’s temporary view rotation does not necessarily change the PDF file.'},{question:'Will this make a photo scan searchable?',answer:'No. Use the separate OCR tool if you need to recognize text.'}],
  hero:{input:'Both pages sideways',output:'Saved upright copy'},
  workedExample:{...example('rotate-saved-copy','Two sideways pages','Saved upright PDF','Rotate all pages 90° once; Save rotated PDF','Cover → Receipt, both upright when reopened.'),tested:rotateEvidence}
 },
 'fix-one-sideways-page-in-an-otherwise-upright-pdf':{
  updated:'2026-12-08',
  summary:'Turn only the sideways receipt in a three-page file. Leave the upright cover and totals page exactly where they are.',
  steps:['Open Rotate PDF and choose rotate-selected-page-input.pdf. Find the sideways Receipt on the card marked Page 2.','Tap Rotate on Page 2 once. Leave Page 1 and Page 3 alone. With several affected pages, use More rotation options and type their physical positions, then choose Rotate these pages 90°.','Choose Save rotated PDF and then Download PDF. Reopen the copy and read Cover, Receipt and Total in that order.'],
  sections:[
   {heading:'Use the number on the card, not a footer',paragraphs:['The workspace counts sheets from the start of the current PDF. A receipt or appendix may print “1” on its own page, but if it sits after the cover it is Page 2 here. Match both the thumbnail content and its position before making the turn.']},
   {heading:'Do not rotate the two pages that are already right',paragraphs:['Use the small Rotate button under the sideways thumbnail, not Rotate all pages 90°. If you turn the wrong page, choose Undo rotation before continuing. Review the thumbnails: you should be able to read the first line of all three.']},
   {heading:'Make a second check after downloading',paragraphs:['The example keeps the same three page labels in the same order. Only the Receipt’s rotation changes. If the receipt is now missing or in a different position, you are looking at a different file or used a page-selection or reorder operation instead.']}
  ],
  check:'Three pages: Cover, Receipt, Total. Only Receipt changes orientation; none are dropped or moved.',
  limit:'Each press is a clockwise 90° turn. It cannot correct a few degrees of scan skew or detect automatically which pages are upside down.',
  tips:['Use individual page controls for one or two corrections.','For several pages, enter a range like 3-5 only when every page in that range needs the same turn.'],
  faq:[{question:'How do I turn just one page the other way?',answer:'Each press goes clockwise. Three clockwise quarter turns equal one counterclockwise quarter turn. Use the thumbnail to confirm the result.'},{question:'Can I fix a single page without making a separate one-page PDF?',answer:'Yes. Rotating a page leaves the other pages in the same file and position.'}],
  hero:{input:'Page 2 sideways',output:'Only page 2 turned'},
  workedExample:{...example('rotate-selected-page','Three-page mixed-orientation sample','Three-page PDF with receipt corrected','Rotate 90° on the Page 2 card only; Save rotated PDF','Cover → Receipt → Total. Only Receipt changes orientation.'),tested:rotateEvidence}
 },
 'save-only-selected-pages':{
  summary:'Select a chapter by its physical PDF positions, distinguish one-file output from ZIP modes, and avoid confusing printed page numbers with file positions.',
  steps:['Open Split PDF and choose select-chapter-input.pdf from the sample below.','In Pages to extract, enter 3-4 using a normal hyphen. Under Save extracted pages as, choose One PDF.','Choose Extract selected pages and download the result. It must contain Chapter 1 followed by Chapter 2, not the cover or contents.'],
  sections:[
   {heading:'Map the printed chapter to physical positions',paragraphs:['The four-page sample starts with Cover and Contents. Chapter 1 is physical position 3, even if a real report prints “1” in its footer. Chapter 2 is position 4. Selecting 1-2 would send the cover and contents instead of either chapter.']},
   {heading:'Choose a container before exporting',paragraphs:['One PDF puts the selected positions into a single document. Separate pages puts individual PDFs in a ZIP; groups uses semicolons to separate PDFs within a ZIP. For this chapter handoff, use One PDF: a recipient needs one two-page reading copy, not an archive.']},
   {heading:'Keep document selection separate from confidentiality',paragraphs:['This operation omits whole pages. It does not remove an account number printed on a page you keep. Inspect every retained page before sharing, and use Redact if a retained page contains sensitive text. The sample contains only synthetic labels.']}
  ],
  check:'Open the download: two pages, Chapter 1 then Chapter 2. The source remains four pages.',
  limit:'A blank range selects all pages. Page positions refer to the current workspace order, not printed labels. Copying a subset of fillable pages can be blocked until fields are made read-only.',
  tips:['Write down the first and last physical positions before entering a range.','Keep the editable original if you make a form read-only.'],
  faq:[{question:'Does 3-4 include both endpoints?',answer:'Yes. The checked output contains physical pages 3 and 4.'},{question:'Should I type a long dash?',answer:'No. The engine accepts the ordinary hyphen in 3-4; the en dash in 3–4 is rejected.'}],
  hero:{input:'Cover · Contents · Chapter 1 · Chapter 2',output:'Chapter 1 · Chapter 2'},
  workedExample:example('select-chapter','Four-page chapter sample','Two-page chapter PDF','Pages to extract: 3-4; Save extracted pages as: One PDF','Chapter 1 → Chapter 2. Cover and Contents are absent.')
 },
 'extract-selected-invoices-from-a-longer-pdf':{
  summary:'Separate two multi-page invoices from a six-page batch into a ZIP, preserving each receipt with its invoice and omitting the unrelated invoice.',
  steps:['Choose invoice-groups-input.pdf in Split PDF. Locate the cover at position 1 and the three invoices after it.','Under Save extracted pages as, choose Page groups · ZIP. Enter 2-3;5-6 in Pages to extract: the semicolon separates invoice files.','Choose Extract selected pages, download and extract the ZIP. Open both PDFs and compare their page labels with the expected groups below.'],
  sections:[
   {heading:'Inventory the batch before choosing ranges',paragraphs:['Position 1 is Batch cover. Positions 2 and 3 are INV-101 main and INV-101 receipt. Position 4 is INV-102 main, which is not requested. Positions 5 and 6 are INV-103 main and INV-103 receipt. Invoice identifiers are printed labels, not range values.']},
   {heading:'Keep each receipt with its invoice',paragraphs:['Enter 2-3;5-6 in grouped mode. The expected ZIP has two PDFs: [INV-101 main, INV-101 receipt] and [INV-103 main, INV-103 receipt]. One PDF with 2-3,5-6 would bundle both invoices together. Separate pages would detach receipts into individual files. Neither is the requested handoff.']},
   {heading:'Verify the archive before emailing it',paragraphs:['Extract the ZIP before inspecting it. Check two PDFs with two pages each, then read both first-page invoice identifiers and both receipt labels. Do not rely on generated filenames as invoice identifiers. The checked result uses synthetic teaching labels and does not validate real invoice totals or bookkeeping.']}
  ],
  check:'Two PDFs in the ZIP, each two pages. INV-101 and INV-103 keep their receipts. Batch cover and INV-102 are absent.',
  limit:'Groups are explicit ranges, not automatic invoice recognition. If one invoice has an extra page in your source, update its physical range; the tool cannot infer which supporting page belongs to it.',
  tips:['Use a semicolon between documents and a hyphen within each consecutive range.','Rename the verified extracted PDFs for recipients only after reading their labels.'],
  faq:[{question:'Why not use Separate pages?',answer:'That mode creates one PDF per selected page, so a main invoice and its receipt would become separate files.'},{question:'Can I use the invoice number as a range?',answer:'No. INV-101 is a label. This example uses physical positions 2-3 for that invoice.'}],
  hero:{input:'Cover · INV-101 · INV-102 · INV-103',output:'INV-101 + receipt | INV-103 + receipt'},
  workedExample:{...example('invoice-groups','Six-page invoice batch','Checked two-invoice ZIP','Pages to extract: 2-3;5-6; Save extracted pages as: Page groups · ZIP','Group 1: INV-101 main → INV-101 receipt. Group 2: INV-103 main → INV-103 receipt.'),screenshots:[{src:root+'invoice-groups-browser.png',alt:'Actual local Split PDF completion screen with Download ZIP for the invoice-groups sample',caption:'Local desktop Chromium 152.0.7977.64, 30 October 2026: the grouped invoice export reaches Download ZIP. This capture shows completion, not a visual inspection of the pages inside.',width:940,height:428}]}
 },
 'split-pdf-common-problems-and-how-to-fix-them':{
  summary:'Diagnose wrong split order, duplicate selections, rejected dash characters and unexpected ZIP files with a three-page counterexample.',
  steps:['Choose selection-order-input.pdf, whose physical order is A1, A2, A3.','Choose One PDF and enter 3,1,3 in Pages to extract. Choose Extract selected pages and inspect the two-page download.','Compare A3, A1 with the three requested positions. To retain repeated copies, use Duplicate pages or an explicit Organize workflow instead.'],
  sections:[
   {heading:'A repeated position does not create another copy',paragraphs:['The reproducible input 3,1,3 produces A3 then A1. Selection keeps first-encounter order and removes repeated positions. It neither sorts into source order nor outputs A3 twice. This is a useful diagnostic if a result has fewer pages than the number of comma-separated entries.']},
   {heading:'A copied dash can invalidate a range',paragraphs:['The parser rejects 1–3 with an en dash and accepts 1-3 with a normal hyphen. It also rejects descending 3-1 and position 4 in a three-page document. Replace punctuation before investigating the PDF itself. A blank range is valid and means every page, not no pages.']},
   {heading:'A ZIP is a mode choice, not a corrupt PDF',paragraphs:['One PDF creates one document; separate and grouped modes create archives. Open a ZIP with your archive manager, not a PDF reader. If you wanted one reading copy, return to One PDF and repeat the export.']},
   {heading:'Fillable fields need a separate decision',paragraphs:['The subset-copy check uses a two-page synthetic form with a text field. Selecting one page is rejected with a fillable-field warning. Keep the editable source, make a separate read-only copy in Flatten PDF if appropriate, then split that copy. Do not claim that the split output preserves editable field behavior.']}
  ],
  check:'The 3,1,3 output has exactly two pages: A3 then A1. Compare the range, output mode and physical source count before retrying.',
  limit:'These checks cover simple synthetic PDFs and parser behavior, not every damaged, encrypted or signed PDF. Splitting is not a repair service or a redaction operation.',
  tips:['Use the error wording to distinguish range syntax from a form-copy restriction.','Never flatten your only editable original just to bypass a warning.'],
  faq:[{question:'Why did three selections produce two pages?',answer:'Repeated positions are deduplicated. The checked 3,1,3 selection yields A3, A1.'},{question:'Why did an empty range export everything?',answer:'An empty range explicitly selects all current pages. Enter the required positions before exporting.'}],
  hero:{input:'A1 · A2 · A3; selection 3,1,3',output:'A3 · A1, not A3 · A1 · A3'},
  workedExample:example('selection-order','Three-page range diagnostic','Checked deduplicated PDF','Pages to extract: 3,1,3; Save extracted pages as: One PDF','A3 → A1. Two pages, not three.')
 },
 'how-to-reverse-the-order-of-pdf-pages':{
  summary:'Reverse a complete PDF stack and check every position, while distinguishing page order from rotation, mirroring and isolated reordering.',
  steps:['Open Reverse pages and choose reverse-basics-input.pdf. Its order is A1, A2, A3.','Leave Pages to reverse blank and run Reverse pages. This reverses the entire current stack.','Download the result and inspect all three labels: A3, A2, A1. Keep the original if you also need the forward-order copy.'],
  sections:[
   {heading:'What a complete reversal means',paragraphs:['In the three-page sample, the last page becomes first, the first becomes last, and the middle page stays in the middle. Checking only A3 at the start is insufficient: read A2 and A1 too. Reversal changes reading order, not which way text faces.']},
   {heading:'Choose a different tool for a different defect',paragraphs:['A sideways page needs Rotate PDF. A mirrored print layout needs Mirror pages. One misplaced sheet needs Organize pages. Use a blank range when the complete stack is backwards; for a known subset enter a range. Reversal does not inspect printed page numbers to discover the intended order.']},
   {heading:'Apply the operation once',paragraphs:['Reversing the downloaded result again would restore the source order. Give the result a clear filename and compare it with the original before performing another operation. Do not repeatedly reverse in the hope that one isolated pair will become correct.']}
  ],
  check:'Three pages in the result: A3, A2, A1. Text stays upright and no label is missing.',
  limit:'A blank range reverses the entire current sequence. This does not rotate pages, identify fronts and backs, or insert missing sheets.',
  tips:['Inspect first, middle and last pages; for longer documents compare all labels.','Use a copy when the source must remain available in its original order.'],
  faq:[{question:'Will this turn an upside-down page upright?',answer:'No. It changes sequence, not orientation. Use Rotate PDF for orientation.'},{question:'Does it reverse only the pages I mention?',answer:'Yes. Enter current workspace page numbers, such as 2, 4-5. Other pages stay in their positions. Leave blank to reverse all pages.'}],
  hero:{input:'A1 · A2 · A3',output:'A3 · A2 · A1'},
  workedExample:example('reverse-basics','Forward three-page stack','Reversed stack PDF','Reverse pages; no page range','A3 → A2 → A1; still three upright pages.')
 },
 'correct-a-back-page-scan-stored-in-reverse-order':{
  summary:'Correct backs scanned as B3, B2, B1 before alternating them with fronts A1, A2, A3; verify all six page pairings rather than just the first.',
  steps:['Choose reverse-backs-input.pdf in Reverse pages. Confirm its labels are B3, B2, B1. Keep fronts-input.pdf separate.','Run Reverse pages and download the B1, B2, B3 result.','Open Alternate & Mix. Choose fronts-input.pdf first, followed by the corrected backs result. Run the tool and check A1, B1, A2, B2, A3, B3.'],
  sections:[
   {heading:'Diagnose the scanner output before changing it',paragraphs:['This synthetic fixture represents three front/back pairs. Fronts are already A1, A2, A3, but backs were captured B3, B2, B1. Reverse only the back stack. Reversing the already-correct fronts would destroy the pairing you are trying to establish.']},
   {heading:'Use a six-label acceptance check',paragraphs:['After reversing backs, Alternate & Mix with fronts first must yield A1, B1, A2, B2, A3, B3. The engine check exports and independently reads all six labels. Without correcting backs, mixing those two original inputs would pair A1 with B3, which is wrong even though the total page count is six.']},
   {heading:'A missing back is not an order problem',paragraphs:['If a scanner omits a blank back, later fronts and backs can shift even after reversal. Inspect the source stacks and restore the missing position deliberately before mixing. Equal page counts and synthetic labels do not prove a real scan has the right pairings; compare its actual content.']}
  ],
  check:'Corrected backs: B1, B2, B3. Final alternating result: A1, B1, A2, B2, A3, B3.',
  limit:'This recipe assumes one front and one back per sheet, with all backs present and in exactly reversed order. It does not detect blank omissions, rotation or incorrectly identified sheets.',
  tips:['Never combine front and back stacks before fixing the back order.','Inspect all pairings in a short trial before processing a larger real scan.'],
  faq:[{question:'Which file goes first in Alternate & Mix?',answer:'Fronts first, then corrected backs. Otherwise each pair starts with its back.'},{question:'Will reversing fix a missing blank back?',answer:'No. Reversal changes order only. Investigate and restore the missing position before alternating.'}],
  hero:{input:'Backs B3 · B2 · B1',output:'Backs B1 · B2 · B3, then mix with fronts'},
  workedExample:{...example('reverse-backs','Reversed three-page back scan','Corrected backs PDF','Reverse backs alone; then Alternate & Mix, fronts first','Backs: B1 → B2 → B3. Mixed: A1 → B1 → A2 → B2 → A3 → B3.'),extra:[{href:root+'fronts-input.pdf',label:'Download the separate fronts PDF'},{href:root+'reverse-backs-mixed.pdf',label:'Download the checked six-page mixed result'}],screenshots:[{src:root+'reverse-backs-browser.png',alt:'Actual local Reverse pages completion screen with Download PDF for the back-page sample',caption:'Local desktop Chromium 152.0.7977.64, 30 October 2026: the back-stack reversal reaches Download PDF. The six-page alternating result is checked separately by the engine example, not shown in this capture.',width:940,height:428}]}
 },
 'reverse-pages-common-problems-and-how-to-fix-them':{
  summary:'Use a deliberately misplaced-page counterexample to see why full reversal cannot repair a local ordering error, and choose a targeted reorder instead.',
  steps:['Choose reverse-misplaced-input.pdf. Read its labels: A1, A3, A2. Only the last pair is misplaced.','Run Reverse pages and inspect the counterexample result: A2, A3, A1. Reversal has not repaired the intended A1, A2, A3 order.','Return to the original in Organize pages. Move A2 between A1 and A3, then export and compare all labels. This last repair is a manual instruction, not the downloadable reverse result.'],
  sections:[
   {heading:'The first page becomes wrong after reversal',paragraphs:['The checked counterexample begins A1, A3, A2. Full reversal gives A2, A3, A1, not the desired A1, A2, A3. This shows why a correctly implemented reverse operation can still be the wrong fix. Do not present the downloadable result here as a repaired document.']},
   {heading:'Different symptoms need different corrections',paragraphs:['Whole stack backwards: reverse it once. Isolated misplaced page: reorder it in Organize. Sideways content: rotate the affected page. Front/back pairs still wrong: inspect stack identity, which stack comes first and whether a blank back is missing. None of those diagnoses can be made from total page count alone.']},
   {heading:'Retain an acceptance sequence',paragraphs:['Write the desired labels A1, A2, A3 before retrying. Compare the exported file, not just workspace thumbnails. If your real pages lack labels, record a short description of each page or identify section starts before moving anything. A second full reversal only returns to A1, A3, A2.']}
  ],
  check:'The counterexample output is A2, A3, A1 and is intentionally not fixed. Your manual Organize repair should instead be A1, A2, A3.',
  limit:'The download proves the behavior of Reverse on this fixture, not the suggested manual repair. No automatic page-number recognition or missing-page recovery is claimed.',
  tips:['Keep the original counterexample for comparison.','Do not confuse a successful export with a correct reading order.'],
  faq:[{question:'Is the checked download the repaired document?',answer:'No. It deliberately demonstrates the wrong result from using full reversal on a local ordering problem.'},{question:'Should I reverse again to fix the last pair?',answer:'No. That restores the original A1, A3, A2 order. Move the isolated page in Organize instead.'}],
  hero:{input:'Misplaced pair: A1 · A3 · A2',output:'Reverse gives A2 · A3 · A1 — still wrong'},
  workedExample:example('reverse-misplaced','Misplaced-page counterexample','Intentionally unrepaired reverse result','Reverse pages on A1, A3, A2','A2 → A3 → A1. This is a failure demonstration, not a repair.')
 }
};

export function reviseArticle(input:Article):Article{
 const article=applySeo(input);
 const revision=articleRevisions[article.slug];
 if(!revision)return article;
 // Historical generic evidence does not establish this new scenario.
 return {...article,...revision,evidence:undefined,updated:revision.updated??'2026-10-30'};
}

/**
 * Search-facing copy for existing blog articles. The summary is the page intro and the meta description,
 * so it names the task, the outcome and the privacy angle. Tool counts and tool names for linking never go here:
 * the "Related tools" block on each article is built from the live catalogue.
 */
type Seo={title?:string;summary?:string};
const seo:Record<string,Seo>={
 'how-to-merge-pdf-files':{title:'How to Merge PDF Files Into One Document (Free, No Upload)',summary:'Combine PDFs in the order you choose, check the page count and download one file. It runs in your browser, so your documents are never uploaded.'},
 'arrange-pdf-files-and-pages-before-merging':{title:'Reorder PDF Files and Pages Before You Merge Them',summary:'Set the file order, fix pages inside each document and avoid accidental alphabetical sorting, so the merged PDF comes out right the first time.'},
 'pdf-too-large-for-a-job-portal':{title:'PDF Too Large for a Job Portal? Get It Under 100 KB',summary:'Job portals reject big files. Pick the right way to shrink your CV or certificate, keep it readable and check the exact size before you upload.'},
 'combine-job-application-documents':{title:'Combine Your CV and Certificates Into One PDF',summary:'Put your CV, certificates and cover letter in the order the employer asks for, in one PDF, and keep your originals untouched.'},
 'sign-a-pdf-without-printing':{title:'How to Sign a PDF Without Printing or Scanning',summary:'Draw or type a signature, place it on the page and save a signed copy. No printer, no scanner and no account needed.'},
 'remove-sensitive-information':{title:'How to Permanently Remove Sensitive Info From a PDF',summary:'A white box is not redaction. Use real redaction to remove account numbers, names and addresses from the page before you share a PDF.'},
 'make-a-scanned-pdf-searchable':{title:'Make a Scanned PDF Searchable With OCR',summary:'Add a text layer to a scanned PDF so you can search and copy from it, then check the recognition errors that OCR always leaves behind.'},
 'remove-unwanted-pdf-pages':{title:'Delete Pages From a PDF: Remove the Ones You Do Not Need',summary:'Preview every page, delete the ones you do not want and download a clean copy. At least one page must stay in the file.'},
 'save-only-selected-pages':{title:'Extract Selected Pages From a Long PDF',summary:'Pull a chapter or a few pages out of a long PDF into one file or a ZIP, using the physical page positions rather than printed page numbers.'},
 'turn-receipt-photos-into-a-pdf':{title:'Turn Receipt Photos Into One PDF',summary:'Combine receipt photos into one neat PDF for an expense claim or tax folder. Reorder the pages, then send a single attachment.'},
 'number-a-document':{title:'How to Add Page Numbers to a PDF',summary:'Choose where the numbers go, the format and the starting number. Useful for reports, theses and any document that lost its numbering.'},
 'bates-numbering-for-a-review-pack':{title:'Bates Numbering a PDF Review Pack',summary:'Stamp every page with a prefix and a padded running number, such as CASE-000101, so reviewers can cite an exact page.'},
 'crop-white-borders':{title:'Crop White Borders Off PDF Pages',summary:'Trim the white edges around scanned or exported pages and preview the kept area first. Set each margin by hand for a consistent result.'},
 'fit-a-document-to-a4':{title:'Resize a PDF to A4: Fit or Fill Mixed Page Sizes',summary:'Bring Letter, legal and odd-sized pages onto A4 sheets. Choose fit or fill on purpose and check the printed result.'},
 'print-more-pages-per-sheet':{title:'Print 2, 4, 6, 9 or 16 PDF Pages Per Sheet',summary:'Make compact handouts and save paper. Pick how many pages go on each sheet and see the output page count before you print.'},
 'why-a-pdf-spreadsheet-needs-review':{title:'PDF to Spreadsheet: Why You Must Check the Rows',summary:'Extracting a PDF table gives text lines, not a perfect table. Learn what to check in the columns before you trust the numbers.'},
 'protect-a-pdf-with-a-password':{title:'How to Password-Protect a PDF Before Sharing',summary:'Add an opening password to a PDF in your browser. Choose a strong passphrase, confirm it and store it safely, because it cannot be recovered.'},
 'remove-a-known-pdf-password':{title:'Remove a PDF Password You Already Know',summary:'Make an unlocked copy of a PDF you can open, so you can edit, merge or print it. You need the current password.'},
 'check-a-file-with-sha256':{title:'Check a File With SHA-256: Do Two Files Match?',summary:'Calculate a SHA-256 fingerprint of a file and compare it with the value the sender gave you. Your file stays on your device.'},
 'automate-a-repeat-pdf-task':{title:'Automate a Repeat PDF Task With a Workflow',summary:'Chain steps such as rotate, watermark and compress, save the recipe and run it again on the next batch. Document contents are not stored.'},
 'turn-typed-revision-notes-into-handwritten-style-pages':{title:'Turn Typed Notes Into Handwritten-Style Pages',summary:'Convert two pages of typed revision notes into a notebook-style PDF you can print or read on a tablet.'},
 'prepare-a-repeatable-pdf-review-pack':{title:'Build a Repeatable PDF Review Pack Workflow',summary:'If you rotate and watermark the same kind of file every week, set it up once as a workflow and rerun it in a minute.'},
 'separate-a-bookmarked-manual-into-chapter-pdfs':{title:'Split a Bookmarked Manual Into Chapter PDFs',summary:'Cut a manual into one PDF per chapter using its bookmarks, then check where each chapter starts and ends.'},
 'review-empty-scan-sheets-without-losing-faint-content':{title:'Find Blank Scan Pages Without Losing Faint Content',summary:'Review candidate blank pages one by one. A faint pencil note or a pale stamp can look empty, so nothing is deleted automatically.'},
 'read-a-long-pdf-with-search-and-continuous-scrolling':{title:'Read a Long PDF With Search and Continuous Scroll',summary:'Open a long manual in the browser reader, search for a word and jump straight to it, without editing or uploading the file.'},
 'create-compact-pdf-page-images-for-a-website':{title:'Export PDF Pages as Small WebP Images for a Website',summary:'Turn the pages of a PDF handout into light WebP images for a web page, delivered in one ZIP.'},
 'remove-an-outdated-reader-outline-from-a-report':{title:'Remove Old Bookmarks From a Revised PDF Report',summary:'A revised report can still open with obsolete chapter names in the side panel. Remove the outline and keep the pages and links.'},
 'share-a-report-without-its-embedded-companion-files':{title:'Remove Embedded Files From a PDF Before Sharing',summary:'A PDF can carry a hidden source spreadsheet. Remove embedded attachments so the reading copy travels alone.'},
 'remove-clickable-pdf-links-while-keeping-readable-text':{title:'Remove Clickable Links From a PDF, Keep the Text',summary:'Strip link annotations so a handout shows web addresses as plain text and nothing in it opens a browser.'},
 'add-a-clear-chapter-outline-to-a-report':{title:'Add Bookmarks to a PDF Report: A Clear Chapter Outline',summary:'Give a long report a clickable outline. List one page number and title per line, and readers can jump to any chapter.'},
 'separate-a-side-by-side-book-scan-into-reading-pages':{title:'Split a Two-Page Book Scan Into Single Pages',summary:'A landscape scan holds a left and a right page. Cut each sheet down the middle so every page reads on its own.'},
 'set-a-preferred-two-column-pdf-reading-layout':{title:'Set a PDF to Open in Two-Page Layout',summary:'Choose single page or side-by-side viewing as the layout a reader starts with. Some viewers ignore the setting, so test it in yours.'},
 'create-a-reading-copy-without-review-comments':{title:'Remove Comments and Highlights From a PDF for a Clean Copy',summary:'Strip review notes, highlights and stamps from a draft so you can share a clean reading copy. Form fields are kept.'},
 'create-a-small-fillable-questionnaire-from-labels':{title:'Create a Fillable PDF Form From a List of Labels',summary:'Type one label per line, such as Full name, Email and Notes, and get a fillable PDF with real fields. No form software needed.'},
 'build-a-clean-application-pack-by-editing-page-order':{title:'Reorder PDF Pages and Delete Duplicates in One Pass',summary:'Fix a cover, certificates and a duplicate page in one go: move, rotate and remove pages, then download a clean application pack.'},
 'extract-selected-invoices-from-a-longer-pdf':{title:'Pull Selected Invoices Out of a Long PDF',summary:'Split a batch PDF into separate invoices, keeping each receipt with its invoice and leaving out the rest.'},
 'how-to-save-every-pdf-page-as-a-separate-file':{title:'Split a PDF Into Single Pages: One File Per Page',summary:'Save every page of a PDF as its own file in one ZIP. Handy for batches of invoices, tickets or scanned forms.'},
 'send-each-page-of-a-batch-as-a-separate-pdf':{title:'Send Each Page of a Scanned Batch as Its Own PDF',summary:'A six-page scan can become six one-page PDFs in a ZIP, ready to send to six different people.'},
 'prepare-a-readable-pdf-for-an-upload-size-limit':{title:'Compress a PDF to Fit an Upload Limit and Stay Readable',summary:'A portal that accepts only 500 KB is a common wall. Shrink the file step by step and check that the text is still sharp.'},
 'how-to-reverse-the-order-of-pdf-pages':{title:'How to Reverse the Page Order of a PDF',summary:'Flip a PDF so the last page comes first. Fixes backwards scans and documents saved in reverse order.'},
 'correct-a-back-page-scan-stored-in-reverse-order':{title:'Fix Back Pages Scanned in Reverse Order',summary:'When a scanner returns the backs as B3, B2, B1, reverse them first, then interleave them with the fronts.'},
 'create-consecutive-copies-of-each-pdf-page':{title:'Duplicate Every PDF Page: Make Two Copies of Each',summary:'Put each page in the file twice, one after the other. Teachers use it for worksheets that need a spare copy.'},
 'print-a-lecture-handout-with-four-pages-per-sheet':{title:'Print a Lecture Handout With 4 Slides Per Page',summary:'Turn an eight-page lecture into two four-up sheets that are small enough to carry and still readable.'},
 'trim-white-scanner-borders-without-cutting-the-text':{title:'Trim Scanner Borders Without Cutting Off Text',summary:'Crop the white edges of a scanned handout and keep every word. Preview the page first, then set each margin.'},
 'fit-a-mixed-size-document-onto-a4-pages':{title:'Make a Mixed-Size PDF Print on A4',summary:'Convert a pack of Letter and smaller pages so it prints on A4, and check that nothing is cut off at the edges.'},
 'create-a-mirrored-pdf-for-a-deliberate-print-workflow':{title:'Mirror a PDF for Iron-On and Transfer Printing',summary:'Flip pages left to right or top to bottom for transfer printing and other jobs that need a mirror image.'},
 'correct-a-contact-line-in-a-pdf-cv':{title:'Change a Phone Number in a PDF CV Without Retyping It',summary:'Fix an outdated phone number or email in a CV exported from Word, then check the layout before you send it.'},
 'add-a-review-note-and-image-to-a-pdf':{title:'Add Text and an Image to a PDF',summary:'Place an Approved note or a small reference image on a PDF page without touching the original wording.'},
 'place-a-signature-name-and-date-without-printing':{title:'Add a Signature, Name and Date to a PDF',summary:'Place a visual signature, your initials and today\u2019s date on a form. Everything stays on your device.'},
 'remove-a-private-identifier-before-sharing-a-pdf':{title:'Black Out a Private ID in a PDF Before Sharing',summary:'Redact an ID, case number or address in a header so it is removed from the page, then check the result before you send it.'},
 'how-to-add-a-watermark-to-a-pdf':{title:'How to Add a Watermark to a PDF',summary:'Put your own text, such as DRAFT or CONFIDENTIAL, across every page. Check the result before you download.'},
 'label-a-review-pdf-as-a-draft':{title:'Mark a PDF as DRAFT With a Watermark',summary:'Make it obvious that a report is for review and not final, so an unfinished copy is not mistaken for the real one.'},
 'number-a-report-after-assembling-its-pages':{title:'Add Page Numbers After You Assemble a PDF Report',summary:'Covers and appendices break printed numbering. Number the finished file in one pass so every page matches its position.'},
 'create-stable-review-ids-for-a-document-pack':{title:'Create Stable Page IDs Like CASE-000101',summary:'Give each page in a document pack a fixed ID, so reviewers can refer to the same page every time.'},
 'how-to-add-pdf-headers-and-footers':{title:'How to Add Headers and Footers to a PDF',summary:'Put a label or a Page 1 of 10 style footer on every page of a PDF, then check the first and last pages.'},
 'add-a-document-label-and-page-aware-footer':{title:'Add a Project Name Header and Page X of Y Footer',summary:'Put the project name above each page and a Page 3 of 12 style footer below it, in one pass.'},
 'make-completed-form-values-static-without-choosing-unnecessary-image-loss':{title:'Flatten a Filled PDF Form So It Cannot Be Edited',summary:'Turn completed form fields into fixed text for a reading copy, and avoid image conversion you do not need.'},
 'complete-an-interactive-application-form-and-keep-a-revisable-copy':{title:'Fill In a PDF Application Form and Keep an Editable Copy',summary:'Type into text fields, tick a box and pick from a dropdown, then save a filled copy and keep the form you can still change.'},
 'correct-document-properties-before-distribution':{title:'Edit PDF Title and Author Properties Before Sending',summary:'Fix an old author name or a wrong title in a PDF\u2019s properties before it goes to a client or a portal.'},
 'combine-receipt-photos-into-a-single-pdf':{title:'Combine Receipt Photos Into a Single PDF',summary:'Three receipt photos, one attachment. Put JPG, PNG or WebP images in order and download a single PDF.'},
 'export-pdf-pages-as-jpg-images-for-sharing':{title:'Convert PDF Pages to JPG Images for Sharing',summary:'Send pictures instead of a PDF when the recipient cannot open one, then check that the text is still sharp.'},
 'export-a-crisp-pdf-page-image-for-a-diagram':{title:'Export a PDF Page as a Sharp PNG for a Diagram',summary:'Save a diagram with small labels as a crisp PNG for slides or documents. PNG keeps lines clean where JPG can blur them.'},
 'extract-selectable-pdf-text-into-a-plain-text-file':{title:'Extract Text From a PDF Into a TXT File',summary:'Copy the selectable words of a report into a plain text file for quotes and notes. Scans need OCR first.'},
 'how-to-extract-pdf-text-into-a-word-document':{title:'Convert a PDF to Word: Extract Text Into a DOCX',summary:'Export the words of a PDF to a Word file you can edit. It brings the text over, not the exact layout, so plan to tidy it up.'},
 'make-an-editable-text-draft-from-a-pdf':{title:'Turn a PDF Report Into an Editable Word Draft',summary:'Get the wording of a finished PDF back into Word to rework it. Expect to restyle headings, tables and images.'},
 'turn-pdf-text-into-a-readable-html-draft':{title:'Turn PDF Text Into a Simple HTML Page',summary:'Convert the text of an internal PDF into a light web page that reads on any phone.'},
 'how-to-create-an-epub-reading-copy-from-pdf-text':{title:'Convert a PDF to EPUB for Your E-Reader',summary:'Reflow the text of a PDF so you can change the type size on an e-reader. Works best on text-heavy documents.'},
 'create-a-reflowing-ebook-from-a-text-pdf':{title:'Make an EPUB Ebook From a Text-Heavy PDF',summary:'Turn a long text PDF into an ebook with adjustable type, and know when images and columns will not survive.'},
 'how-to-export-pdf-pages-to-powerpoint-slides':{title:'Convert PDF Pages to PowerPoint Slides',summary:'Put each page of a PDF on its own slide. You get the page on a slide, not editable shapes.'},
 'place-pdf-pages-on-presentation-slides':{title:'Show a PDF Handout as PowerPoint Slides',summary:'Project a PDF handout in a training session by turning each page into a slide.'},
 'review-extracted-pdf-rows-before-using-them-in-excel':{title:'PDF to Excel: Check the Rows Before You Use Them',summary:'Turn a PDF with Item and Quantity columns into spreadsheet rows, then check alignment and numbers before they go anywhere.'},
 'how-to-extract-pdf-text-rows-into-csv':{title:'Convert PDF Table Text to a CSV File',summary:'Export rows of text from a PDF as CSV for a spreadsheet or an import. Review the columns, because a PDF has no real table.'},
 'export-pdf-text-rows-for-a-csv-import':{title:'Export PDF Rows to CSV for an Import',summary:'Get a small text table out of a PDF as a CSV draft, and check it before any import runs.'},
 'turn-a-plain-text-letter-into-a-readable-pdf':{title:'Turn a Plain-Text Letter Into a PDF',summary:'Paste typed notes or open a UTF-8 text file and get a clean PDF with the page size and font size you pick.'},
 'create-a-simple-formatted-pdf-from-markdown-notes':{title:'Convert Markdown Notes to a Formatted PDF',summary:'Turn headings, bold text and short lists in Markdown into a tidy PDF. No install, no account.'},
 'how-to-convert-word-document-text-into-a-pdf':{title:'Convert a Word Document to PDF in Your Browser',summary:'Turn a DOCX into a PDF without uploading it. Best for simple text documents with headings and paragraphs.'},
 'make-a-pdf-reading-copy-from-a-simple-word-draft':{title:'Make a PDF From a Simple Word Draft',summary:'Create a PDF reading copy of a DOCX with short headings and paragraphs, and know what layout it will not keep.'},
 'create-a-pdf-reading-copy-of-a-small-first-sheet-table':{title:'Convert a Small Excel Sheet to PDF',summary:'Turn the first sheet of a workbook, such as an Item and Quantity list, into a readable PDF.'},
 'make-a-pdf-reading-copy-of-a-text-epub':{title:'Convert an EPUB to PDF for Printing',summary:'Make a printable PDF from an ebook with plain chapter text. Images and complex layouts are not guaranteed.'},
 'how-to-make-a-grayscale-pdf-reading-copy':{title:'Convert a PDF to Black and White (Grayscale)',summary:'Turn a colour PDF into a grayscale copy to save ink or to see how it prints in black and white.'},
 'create-a-monochrome-pdf-reading-copy':{title:'Print a Colour PDF in Black and White',summary:'Check a colour handout in monochrome before you print, so red text and light highlights do not disappear.'},
 'create-an-inverted-pdf-copy-for-a-specific-reading-preference':{title:'Invert PDF Colours for a Dark Reading Copy',summary:'Swap black and white to get a dark-looking copy of a black-on-white document, and see where it works poorly.'},
 'make-a-scanned-letter-searchable-and-check-recognition-errors':{title:'OCR a Scanned Letter and Check for Errors',summary:'Make a scanned letter searchable, then compare the recognised words against the page, because OCR still gets names and dates wrong.'},
 'listen-to-a-text-pdf-using-device-voices':{title:'Listen to a PDF Read Aloud With Your Device Voice',summary:'Have a text PDF read out loud while you follow the page. It uses the voices already on your device.'},
 'compare-a-revised-report-with-its-earlier-version':{title:'Compare Two Versions of a PDF Report',summary:'Open an original and its revision together and find what changed before you sign off on it.'},
 'protect-a-pdf-with-an-opening-password':{title:'Protect a PDF With an Opening Password: An Example',summary:'See a full example of locking a document before you email it, and what the recipient needs to open it.'},
 'remove-a-known-opening-password-from-your-own-pdf-copy':{title:'Unlock Your Own Password-Protected PDF Copy',summary:'Remove a known opening password from a PDF you own, so you can edit it on your device.'},
 'review-privacy-warnings-before-sharing-a-pdf':{title:'Scan a PDF for Private Info Before You Share It',summary:'Check a report for emails, phone numbers and ID-like numbers. The scan runs in your browser and flags what to review.'},
 'clear-stale-document-properties-from-a-sharing-copy':{title:'Remove an Old Author Name From PDF Properties',summary:'Clear the standard Author and Title fields so a sharing copy does not carry a former name.'},
 'check-whether-two-pdf-copies-have-identical-bytes':{title:'Check If Two PDFs Are Identical With SHA-256',summary:'Compare a sender\u2019s SHA-256 value with your copy to know the file was not changed in transit.'},
 'how-to-bundle-separate-pdfs-in-a-zip':{title:'Put Several PDFs in One ZIP Without Merging',summary:'Bundle separate PDF files in one ZIP, so each document stays as it is and you send a single download.'},
 'bundle-related-pdfs-without-merging-their-pages':{title:'Send Three PDFs in One Download Without Merging',summary:'When a recipient needs the original files, zip them together instead of combining their pages.'},
 'resave-a-readable-pdf-into-a-fresh-structure':{title:'Fix a PDF a Portal Rejects by Resaving It',summary:'When a PDF opens in your reader but an upload service rejects it, rebuild its structure and try again.'},
 'make-four-pdf-revision-cards-per-sheet':{title:'Make Cut-Out Revision Cards From a PDF',summary:'Reuse pages as four cut-out cards per A4 sheet, for revision, handouts and compact reference sheets.'},
 'how-to-sketch-directly-on-pdf-pages':{title:'Draw and Highlight Directly on PDF Pages',summary:'Sketch, highlight and export an annotated copy of a PDF in a canvas-first workspace in your browser.'},
 'mark-up-a-pdf-for-a-review':{title:'Mark Up a PDF for Review With Colour and Pen Strokes',summary:'Use readable strokes and colour to explain feedback, and save the annotated copy as a separate file.'},
};
function applySeo(a:Article):Article{
 const s=seo[a.slug];
 return s?{...a,title:s.title??a.title,summary:s.summary??a.summary,updated:'2026-12-08'}:a;
}
