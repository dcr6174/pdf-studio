import {canonicalToolRoutes} from './canonical-routes';
import { tools } from './tools';

const curatedTools = [
  {
    "slug": "add-text-and-images",
    "id": "edit",
    "title": "Add text and images to a PDF",
    "heading": "Place new elements on a page",
    "intro": "Add text, images, highlights, shapes and links on top of the page, then move and resize them before you export.",
    "detail": "Everything here is an overlay: whiteout and shapes cover content without removing it. Use Edit existing text to change words, and Redact to remove them."
  },
  {
    "slug": "spreadsheet-to-pdf",
    "id": "sheet",
    "title": "Spreadsheet to PDF",
    "heading": "Print a spreadsheet as a PDF",
    "intro": "Open an .xlsx, .xls or .csv file, choose the sheets to print, and export a PDF laid out on print sheets.",
    "detail": "Wide tables continue on the next page. A formula with no stored result cannot show a value and is reported instead of being recalculated."
  },
  {
    "slug": "epub-to-pdf",
    "id": "ebook",
    "title": "EPUB to PDF",
    "heading": "Turn an EPUB into a PDF",
    "intro": "Read the chapters of an EPUB and lay the text out as a flowing PDF you can print or open anywhere.",
    "detail": "The PDF is rebuilt from the text, so images and styling are lost. An EPUB without a package manifest is refused."
  },
  {
    "slug": "resave-pdf",
    "id": "repair",
    "title": "Resave a damaged PDF",
    "heading": "Rebuild a PDF that opens badly",
    "intro": "Rebuild the page structure of a PDF that reports a broken page count or opens with missing pages.",
    "detail": "This repairs the structure the tool can read. A file that opens can still be missing content, so check the page count and the last page."
  },
  {
    "slug": "privacy-scanner",
    "id": "privacy",
    "title": "Privacy scanner",
    "heading": "See what a PDF says about you",
    "intro": "Read the document properties and scan the selectable text for contact details, card numbers and other patterns, as a JSON report.",
    "detail": "The report is a starting point: pattern matching misses things and cannot see inside images or scans. It removes nothing; use Remove metadata and Redact for that."
  },  {
    "slug": "file-fingerprint",
    "id": "hash",
    "title": "File fingerprint (SHA-256)",
    "heading": "Record a SHA-256 digest of a PDF",
    "intro": "Calculate the SHA-256 digest of a PDF and download it with the file name, ready to compare with a published checksum.",
    "detail": "The digest identifies the exact bytes, so saving the file in another app changes it. It shows the file is unchanged, not who made it."
  },
  {
    "slug": "bundle-pdfs",
    "id": "zip",
    "title": "Bundle PDFs into a ZIP",
    "heading": "Put several PDFs in one archive",
    "intro": "Collect the PDFs in your workspace into one ZIP that keeps their names, with a number added when two names clash.",
    "detail": "This packs files and does not compress PDFs, so the archive stays about the size of its contents. Compress each PDF first when size matters."
  },
  {
    "slug": "grayscale-pdf",
    "id": "grayscale",
    "title": "Grayscale PDF",
    "heading": "Turn colour pages into grey",
    "intro": "Render every page as a 150 DPI image and convert it to grey for a mono printer or a consistent set of documents.",
    "detail": "Pages become images, so selectable text, links and editable forms are removed and the file can grow. Compress afterwards when size matters."
  },
  {
    "slug": "invert-colours",
    "id": "invert",
    "title": "Invert PDF colours",
    "heading": "Flip every colour on the page",
    "intro": "Render each page as a 150 DPI image and invert every pixel, giving a negative copy of the document.",
    "detail": "Photographs become negatives and text turns white on black. Pages become images, so text stops being selectable and the file can grow."
  },
  {
    "slug": "read-aloud",
    "id": "audio",
    "title": "Read aloud",
    "heading": "Listen to a PDF with your browser voices",
    "intro": "Have the text of a PDF read out loud with the voices installed on your device, with pause and resume.",
    "detail": "The reading is not saved as an audio file, and the voices available depend on your browser and device. Scans need OCR before there is anything to read."
  },
  {
    "slug": "reader-layout",
    "id": "viewer",
    "title": "PDF reading layout",
    "heading": "Set one page or two pages when the PDF opens",
    "intro": "Choose a reading layout, one page at a time or two pages side by side, and save it into the PDF as a viewer preference.",
    "detail": "This changes a preference, not the pages. Desktop readers usually follow it; browsers and phone viewers often set their own layout."
  },
  {
    "slug": "extract-text",
    "id": "text",
    "title": "Extract PDF text",
    "heading": "Save the words of a PDF as plain text",
    "intro": "Read the text layer of every page and download it as one plain text file, in reading order.",
    "detail": "Only text the PDF already carries is exported, so a scan needs OCR first. Layout, images, links and table structure are not preserved."
  },
  {
    "slug": "pdf-to-html",
    "id": "html",
    "title": "PDF to HTML",
    "heading": "Turn PDF text into a web page",
    "intro": "Convert the text of a PDF into one self-contained HTML file, with each page as a section and line breaks kept.",
    "detail": "The file holds escaped text only: no images, links, fonts or table structure. It opens in any browser and can be edited in any editor."
  },
  {
    "slug": "pdf-to-epub",
    "id": "epub",
    "title": "PDF to EPUB",
    "heading": "Read a PDF on an e-reader",
    "intro": "Reflow the text of a PDF into an EPUB file you can read on a phone or an e-reader at the size you like.",
    "detail": "The EPUB holds the text layer with a single contents entry, so PDF bookmarks do not become chapters. Images and the original layout are not carried over."
  },
  {
    "slug": "pdf-to-powerpoint",
    "id": "pptx",
    "title": "PDF to PowerPoint",
    "heading": "Turn each PDF page into a slide",
    "intro": "Render every page as an image and place it on its own 16:9 slide in a PowerPoint file.",
    "detail": "The slides hold pictures of the pages, so their text cannot be edited or searched. Add text boxes on top when you need to annotate a slide."
  },
  {
    "slug": "pdf-to-spreadsheet",
    "id": "xlsx",
    "title": "PDF to spreadsheet",
    "heading": "Get text rows into a spreadsheet",
    "intro": "Extract text lines from a PDF into an Excel file and read the report that says how many rows came from how many pages.",
    "detail": "Rows are split on wide gaps and tabs, which is heuristic: merged cells, wrapped lines and multi-column pages need repair by hand before the numbers can be trusted."
  },
  {
    "slug": "pdf-to-csv",
    "id": "csv",
    "title": "PDF to CSV",
    "heading": "Save PDF text rows as CSV",
    "intro": "Extract text rows from a PDF as a plain comma-separated file that any spreadsheet opens.",
    "detail": "The rows come from the same heuristic split as the spreadsheet export, so check dates, leading zeros and totals against the PDF."
  },
  {
    "slug": "create-pdf",
    "id": "create",
    "title": "Text to PDF",
    "heading": "Turn typed or pasted text into a PDF",
    "intro": "Type or paste text, or open a UTF-8 text file, choose A4 or US Letter and a font size, then create the PDF.",
    "detail": "Text wraps across pages in the bundled Noto Sans font. Bold, headings, tables and images from a source document are not reconstructed."
  },
  {
    "slug": "markdown-to-pdf",
    "id": "markdown",
    "title": "Markdown to PDF",
    "heading": "Turn Markdown into a readable PDF",
    "intro": "Paste Markdown or open a .md file and get a PDF with larger headings, bullets for list dashes and flowing paragraphs.",
    "detail": "This is a plain rendering: bold and italic markers are dropped rather than styled, and tables, code fences, links and images are not rendered."
  },
  {
    "slug": "resize-pages",
    "id": "resize",
    "title": "Resize PDF pages",
    "heading": "Put every page on A4, Letter or a size you choose",
    "intro": "Set a paper size and orientation, choose whether the page fits inside the sheet or fills it, and export a copy at the new size.",
    "detail": "Fit keeps the whole page and leaves a margin where the shapes differ. Fill covers the sheet and crops the visible edges. Pages you leave out of the range are copied unchanged."
  },
  {
    "slug": "pages-per-sheet",
    "id": "nup",
    "title": "Pages per sheet",
    "heading": "Print 2, 4, 6, 9 or 16 pages on one sheet",
    "intro": "Arrange several PDF pages on each printed sheet, set the orientation and the margin, and export the new layout.",
    "detail": "Each page is scaled down to fit its cell, so 16 per sheet leaves very small text. The rebuilt sheets lose bookmarks, links and editable fields."
  },
  {
    "slug": "mirror-pages",
    "id": "flip",
    "title": "Mirror PDF pages",
    "heading": "Flip pages left to right or top to bottom",
    "intro": "Reverse every page like a mirror, sideways or upside down, and download the flipped copy.",
    "detail": "Text reads backwards after a horizontal mirror, so this is for artwork and for correcting a scan made through the back of a sheet. Rebuilt pages lose bookmarks, links and fields."
  },
  {
    "slug": "reverse-pages",
    "id": "reverse",
    "title": "Reverse PDF pages",
    "heading": "Put the last page first",
    "intro": "Reverse the whole document or only the pages you list, and export the new order.",
    "detail": "Only the order changes, so numbers printed on the pages travel with them. Reversing part of a file leaves the pages outside that range where they were."
  },
  {
    "slug": "duplicate-pages",
    "id": "duplicate",
    "title": "Duplicate PDF pages",
    "heading": "Repeat pages in place",
    "intro": "Copy every page once, or only the pages you list, and download the longer document.",
    "detail": "Each copy sits directly after the page it copies, and the page count and file size grow with it. The original file is not changed."
  },
  {
    "slug": "alternate-and-mix",
    "id": "interleave",
    "title": "Alternate and mix PDF pages",
    "heading": "Weave pages from several PDFs into one document",
    "intro": "Add the files in the order you want their pages woven and get one document that takes a page from each file in turn.",
    "detail": "This is alternation, not merging: a shorter file drops out and the rest of the longer one follows in order. Use Merge PDFs for one document after another."
  },
  {
    "slug": "split-every-page",
    "id": "split-all",
    "title": "Split every PDF page",
    "heading": "One PDF for every page, in a single ZIP",
    "intro": "Turn each page of a PDF into its own single-page PDF and download them together in one ZIP.",
    "detail": "Files are named by page, so they sort in document order. A PDF with fillable fields is refused until the fields are made read-only in Flatten PDF."
  },
  {
    "slug": "bates-numbering",
    "id": "bates",
    "title": "Bates numbering",
    "heading": "Stamp every page with a unique reference",
    "intro": "Add a prefix, a starting number, a digit count and an optional suffix to each page, and export the stamped copy.",
    "detail": "The reference is drawn on the page as text, so every reader shows it. Numbers are fixed at export: a page added later does not renumber the set."
  },
  {
    "slug": "pdf-to-word",
    "id": "word",
    "title": "PDF to Word",
    "heading": "Turn a PDF into an editable Word document",
    "intro": "Convert a PDF with selectable text into a .docx file you can edit, and read the report before you start typing.",
    "detail": "Pages with real text become editable paragraphs with their page size, font sizes, basic styles and links. Scanned pages are kept as images, and text inside those images cannot be edited."
  },
  {
    "slug": "word-to-pdf",
    "id": "docx",
    "title": "Word to PDF",
    "heading": "Turn a Word document into a PDF",
    "intro": "Open a .docx file and export a PDF built from its text, in your browser.",
    "detail": "This is a text conversion: images, tables and the original page layout are not carried into the PDF. Use Save as PDF inside Word when the look of the document matters."
  },  {
    "slug": "pdf-to-png",
    "id": "png",
    "title": "PDF to PNG",
    "heading": "Save every PDF page as a PNG image",
    "intro": "Render each page as a lossless PNG at 72, 144 or 300 DPI and download the set in one ZIP.",
    "detail": "PNG keeps sharp edges and flat colour, which suits screenshots, diagrams and line art. Files are larger than JPG and the text is still not selectable."
  },
  {
    "slug": "compare-pdfs",
    "id": "compare",
    "title": "Compare PDFs",
    "heading": "Put two versions of a PDF side by side",
    "intro": "Open the original and the revised file and get one landscape PDF with both versions on facing pages, labelled Original and Revised.",
    "detail": "This is a visual comparison, not a text diff: you read the pages side by side. A page that only one file has is marked as having no corresponding page."
  },
  {
    "slug": "edit-metadata",
    "id": "metadata",
    "title": "Edit PDF metadata",
    "heading": "Set the title, author and subject inside a PDF",
    "intro": "Write the document title, author and subject into the PDF's own information fields and download the updated file.",
    "detail": "These are the standard properties a reader shows under document information. Clearing them is a different job: use Remove metadata when the fields should be empty."
  },
  {
    "slug": "crop-margins",
    "id": "crop",
    "title": "Crop PDF margins",
    "heading": "Trim the white edges of every page",
    "intro": "Drag a frame around the part of the page you want to keep, then export a copy with the edges trimmed. One set of edge amounts is applied to every page.",
    "detail": "Cropping narrows the visible page area, so check pages that were scanned with different margins before you send the file. The trimmed area stays inside the PDF and can still be reached; use Redact when content has to be gone."
  },
  {
    "slug": "add-watermark",
    "id": "watermark",
    "title": "Add a watermark",
    "heading": "Put your text across the pages of a PDF",
    "intro": "Type a word or a short line, set its opacity, angle and position, and export a copy with the watermark drawn on the pages you choose.",
    "detail": "The watermark is text drawn over the page, so every reader shows it, but it is not a security control. Check the preview on a page you marked and on a page you left out."
  },
  {
    "slug": "headers-and-footers",
    "id": "headers",
    "title": "Headers and footers",
    "heading": "Label every page with a title, page number or date",
    "intro": "Fill the left, centre and right slots of the header and footer, use {page}, {total} and {date} where a value should change, and export the labelled copy.",
    "detail": "Labels are drawn onto the pages you select. Check a landscape page and any page that already carries a header, because a long line can run past the edge."
  },
  {
    "slug": "flatten-pdf",
    "id": "flatten",
    "title": "Flatten PDF",
    "heading": "Fix form fields or turn pages into images",
    "intro": "Make filled form fields read-only and keep the text, or rebuild every page as an image so nothing on it can be edited or copied.",
    "detail": "Read-only mode keeps selectable text, links and page size. Image mode renders each page at 150 DPI, removes text, links and form fields, and can make the file larger."
  },
  {
    "slug": "merge-pdf",
    "id": "merge",
    "title": "Merge PDF files",
    "heading": "Combine multiple PDFs into one document",
    "intro": "Choose your PDFs, arrange their pages, then export one combined PDF.",
    "detail": "Drag pages into order or use the keyboard and page movement buttons. Review the result before downloading."
  },
  {
    "slug": "split-pdf",
    "id": "split",
    "title": "Split PDF files",
    "heading": "Extract the PDF pages you need",
    "intro": "Open a PDF and enter the pages or ranges you want to extract, such as 1, 3–5.",
    "detail": "Export a new PDF with your chosen pages. Your original file stays on your device."
  },
  {
    "slug": "compress-pdf",
    "id": "compress",
    "title": "Compress PDF files",
    "heading": "Reduce PDF size with clear quality choices",
    "intro": "Choose compact mode to preserve text and links, or use image-based quality choices for a smaller result.",
    "detail": "Compression depends on the source document. Compare the output size and inspect its quality before downloading. Image-based modes can remove selectable text and links."
  },
  {
    "slug": "organize-pdf",
    "id": "organize",
    "title": "Organize PDF pages",
    "heading": "Reorder, rotate, duplicate and delete pages",
    "intro": "Open a PDF to preview its pages, change their order and remove pages you do not need.",
    "detail": "Use drag and drop or accessible page movement buttons, then inspect and download the exported document."
  },
  {
    "slug": "sign-pdf",
    "id": "sign",
    "title": "Sign PDF documents",
    "heading": "Add a drawn, typed or uploaded signature",
    "intro": "Draw your signature, type your name or upload a signature image, then place it on the PDF.",
    "detail": "Adjust placement and size before exporting. This adds a visual signature; it is not certificate-based digital signing. It is drawn in the signature style you choose, and a thicker style reads better over dense text."
  },
  {
    "slug": "images-to-pdf",
    "id": "images",
    "title": "Images to PDF",
    "heading": "Turn JPG, PNG and WebP images into a PDF",
    "intro": "Choose supported images, arrange their order and export them together as a PDF document.",
    "detail": "Preview and organize the resulting pages in the shared workspace before downloading."
  },
  {
    "slug": "edit-pdf-text",
    "id": "native-text",
    "title": "Edit existing PDF text",
    "heading": "Change the original text in a PDF",
    "intro": "Scroll through your PDF and click a line to edit it in place. Your document stays on this device.",
    "detail": "Click a word and type directly on the page. Longer lines wrap automatically where space allows. Choose Write for a simpler text view. Tap another line or download the PDF to keep your edit. Original fonts are retained when possible; supported fallback fonts and uploaded TTF/OTF fonts are embedded. Search all pages, review replacements and recover edits on this device. Scans require explicit OCR reconstruction; some clipping, transparency and font formats remain unsupported."
  },
  {
    "slug": "fill-pdf-forms",
    "id": "form",
    "title": "Fill PDF forms",
    "heading": "Complete text fields, checkboxes and dropdowns",
    "intro": "Open a PDF containing fillable fields, complete its supported fields and export the result.",
    "detail": "Use the original PDF for form filling. Unsupported form types are identified. You can keep fields editable or flatten the completed form."
  },
  {
    "slug": "create-fillable-pdf",
    "id": "create-form",
    "title": "Create a fillable PDF",
    "heading": "Build a form from a list of labels",
    "intro": "Enter one English label per line, add checkboxes where you need them, and get a new fillable PDF on A4 pages.",
    "detail": "Up to 60 labels of 80 characters. This makes a new form rather than adding fields to an existing PDF, and the field types are text and checkbox."
  },
  {
    "slug": "rotate-pdf",
    "id": "rotate",
    "title": "Rotate PDF pages",
    "heading": "Fix sideways PDF pages",
    "intro": "Choose a rotation and export the PDF. You can also rotate selected pages in the workspace.",
    "detail": "Original page content remains in PDF form; rotation changes its display orientation."
  },
  {
    "slug": "pdf-to-jpg",
    "id": "jpg",
    "title": "PDF to JPG",
    "heading": "Save every PDF page as a JPG image",
    "intro": "Render each page as a JPG at 72, 144 or 300 DPI and download the whole set in one ZIP.",
    "detail": "Pages become pictures, so text can no longer be selected and links are lost. Choose 300 DPI when the images will be printed or read closely."
  },  {
    "slug": "ocr-pdf",
    "id": "ocr",
    "title": "Make a PDF searchable",
    "heading": "Recognize text in scanned pages",
    "intro": "Choose a supported language and add an invisible searchable text layer to scanned PDF pages.",
    "detail": "The first run downloads a recognition model. Accuracy varies; review names, numbers and important text. Choose English, French, German, Spanish, Italian or Portuguese. Unsupported searchable characters are reported in the export result."
  },
  {
    "slug": "protect-pdf",
    "id": "encrypt",
    "title": "Password protect a PDF",
    "heading": "Add an opening password to a PDF",
    "intro": "Choose a password of at least eight characters and export an AES-256 protected PDF.",
    "detail": "Keep the password safe. Recipients need it to open the document. Processing runs in your browser."
  },
  {
    "slug": "unlock-pdf",
    "id": "decrypt",
    "title": "Remove a PDF password",
    "heading": "Unlock a document you are authorized to use",
    "intro": "Enter the existing password, remove protection and download an unlocked copy.",
    "detail": "A correct password is required. This tool does not bypass passwords or access permissions."
  },
  {
    "slug": "redact-pdf",
    "id": "redact",
    "title": "Redact PDF regions",
    "heading": "Remove sensitive regions from the exported document",
    "intro": "Mark areas to redact, export, then inspect the resulting PDF before sharing.",
    "detail": "All exported pages are rebuilt as images with the marked regions removed. Original text, links, forms and metadata are discarded; other visible content remains in the output."
  },
  {
    "slug": "add-pdf-bookmarks",
    "id": "bookmarks",
    "title": "Add PDF bookmarks",
    "heading": "Build a clickable contents list",
    "intro": "Type one bookmark per line as a page position and a title, then append to the existing outline or replace it.",
    "detail": "Bookmarks are navigation, not a printed contents page. Page positions in the file can differ from the numbers printed on the pages."
  },
  {
    "slug": "split-pdf-in-half",
    "id": "halve",
    "title": "Split PDF pages in half",
    "heading": "Turn each page into a left and a right page",
    "intro": "Split every page down the middle so each half becomes its own page, in left then right order, for side-by-side scans and two-up handouts.",
    "detail": "The page count doubles. Content that crossed the middle is cut, and anything outside the visible half is hidden rather than deleted."
  },
  {
    "slug": "remove-pdf-annotations",
    "id": "remove-annotations",
    "title": "Remove PDF annotations",
    "heading": "Strip comments, highlights, stamps and links",
    "intro": "Open the original single PDF and export a copy without comments, highlights, stamps and clickable links.",
    "detail": "The report counts what was removed. Fillable fields are kept on purpose, and text drawn into the page cannot be removed this way; use Redact for content that has to be gone."
  },
  {
    "slug": "add-page-numbers",
    "id": "numbers",
    "title": "Add PDF page numbers",
    "heading": "Number PDF pages in sequence",
    "intro": "Choose the starting number and export a copy with page numbers.",
    "detail": "Inspect the output to confirm the numbers do not overlap existing page content."
  },
  {
    "slug": "remove-pdf-metadata",
    "id": "clean",
    "title": "Remove PDF metadata",
    "heading": "Clear the title, author, dates and XMP block",
    "intro": "Export a copy with the standard document properties, the creation and modification dates and the XMP metadata block removed.",
    "detail": "The visible page does not change. Annotations, attachments and anything printed on a page stay, so use Remove annotations, Remove embedded files and Redact for those."
  }
  ,{
    "slug": "add-blank-pages",
    "id": "add-blank-pages",
    "title": "Add blank pages to a PDF",
    "heading": "Insert blank pages anywhere in a PDF",
    "intro": "Add one or more empty pages at the start, at the end, after pages you list, or after every N pages.",
    "detail": "Blank pages copy the size of the page next to them, so a mixed-size PDF stays tidy. The rest of the document, including links, bookmarks and form fields, is left as it was."
}
  ,{
    "slug": "split-pdf-by-page-count",
    "id": "split-by-page-count",
    "title": "Split PDF by page count",
    "heading": "Split a long PDF into equal parts",
    "intro": "Cut a long PDF into files with the same number of pages, or into a chosen number of equal files, and download them in one ZIP.",
    "detail": "Files are named with their part number and page range, such as part-2-pages-11-20. The last file holds whatever pages remain."
}
  ,{
    "slug": "extract-odd-even-pages",
    "id": "odd-even-pages",
    "title": "Extract odd or even pages from a PDF",
    "heading": "Keep only odd or even pages",
    "intro": "Pull out pages 1, 3, 5 and so on, or pages 2, 4, 6 and so on, or get both sets as two separate PDFs.",
    "detail": "The reverse option flips the order of the extracted pages. That is what you need to print the second side of a double-sided job on a printer without duplex."
}
  ,{
    "slug": "add-border-to-pdf",
    "id": "add-page-border",
    "title": "Add a border to PDF pages",
    "heading": "Frame your PDF pages with a border",
    "intro": "Draw a solid, dashed or double border around every page or only the pages you choose, in any colour and thickness.",
    "detail": "You set the line width and the distance from the page edge, and you can round the corners. The border sits on top of the page and does not change the original content."
}
  ,{
    "slug": "add-margins-to-pdf",
    "id": "add-pdf-margins",
    "title": "Add margins to a PDF",
    "heading": "Add white space around your PDF pages",
    "intro": "Give pages more room on any side, either by making each page larger or by shrinking the content so the page size stays the same.",
    "detail": "Enlarging pages leaves the original content untouched, including links and form fields. Shrinking the content to fit redraws the page, which keeps the layout but drops links and form fields on the pages you chose."
}
  ,{
    "slug": "extract-pdf-attachments",
    "id": "extract-pdf-attachments",
    "title": "Extract attachments from a PDF",
    "heading": "Save the files hidden inside a PDF",
    "intro": "Some PDFs carry other files inside them, such as spreadsheets, images or invoices in XML. This tool finds them and puts them in a ZIP.",
    "detail": "It reads the document attachment list and file-attachment comments. Files are saved exactly as embedded and are never opened or run in your browser."
}
  ,{
    "slug": "insert-pdf-pages",
    "id": "insert-pdf-pages",
    "title": "Insert pages from one PDF into another",
    "heading": "Insert pages from another PDF into your document",
    "intro": "Pick a second PDF, choose the position, and its pages land inside your document.",
    "detail": "You can take every page or only a range such as 2-4. Page sizes are kept as they are, so a Letter page stays Letter inside an A4 file."
}
  ,{
    "slug": "overlay-pdf",
    "id": "overlay-pdf",
    "title": "Overlay one PDF on top of another",
    "heading": "Lay one PDF over another",
    "intro": "Place the pages of a second PDF over your document, with opacity you control.",
    "detail": "Use the first overlay page on every page, match pages one to one, or repeat the overlay pages in turn. Sizes are fitted automatically."
}
  ,{
    "slug": "add-pdf-background",
    "id": "add-pdf-background",
    "title": "Add a letterhead or background to a PDF",
    "heading": "Put a letterhead behind your PDF pages",
    "intro": "Add a second PDF as a background layer under each page.",
    "detail": "The background goes behind the page content instead of over it. This suits letterheads, watermarked paper and printed templates."
}
  ,{
    "slug": "stamp-pdf",
    "id": "stamp-pdf",
    "title": "Stamp a PDF with Draft, Approved or Confidential",
    "heading": "Add a status stamp to your PDF",
    "intro": "Mark pages as Draft, Approved, Confidential, Paid or any text you type.",
    "detail": "The stamp is drawn as clean text with a border, placed where you choose, and can be rotated and made see-through."
}
  ,{
    "slug": "add-logo-to-pdf",
    "id": "add-logo-to-pdf",
    "title": "Add a logo or image to a PDF",
    "heading": "Place a logo on your PDF pages",
    "intro": "Add a PNG or JPG logo to every page or a list of pages.",
    "detail": "Pick a corner or the centre, set the width and opacity, and the image is drawn on each page. Rotated pages are handled."
}
  ,{
    "slug": "highlight-text-in-pdf",
    "id": "highlight-text-in-pdf",
    "title": "Highlight words in a PDF automatically",
    "heading": "Find and highlight text in your PDF",
    "intro": "Type a word or phrase and every match on every page gets a highlight.",
    "detail": "Matches are found in the text layer and marked with a see-through highlight, so the text underneath stays readable."
}
  ,{
    "slug": "verify-pdf-signature",
    "id": "verify-signature",
    "title": "Verify a signed PDF",
    "heading": "Check whether a signed PDF was changed",
    "intro": "Open a signed PDF and see whether it still matches its signature, and the name listed on its certificate.",
    "detail": "The signature, the certificate and the bytes it covers are read in your browser. This proves the file has not changed since it was signed; it does not prove the certificate belongs to the person named in it, because that needs a trusted certificate authority list a web page cannot read."
}
  ,{
    "slug": "flatten-pdf-form-fields",
    "id": "flatten-form-fields",
    "title": "Flatten a fillable PDF form",
    "heading": "Flatten the form fields in your PDF",
    "intro": "Bake the answers into the page so the form cannot be changed.",
    "detail": "Text boxes, checkboxes, dropdowns and radio buttons become part of the page. The file looks the same but is no longer fillable."
}
  ,{
    "slug": "lock-pdf-form-fields",
    "id": "lock-form-fields",
    "title": "Lock the fields of a PDF form",
    "heading": "Make PDF form fields read-only",
    "intro": "Set every fillable field to read-only so values stay as they are.",
    "detail": "Unlike flattening, the fields remain in the file and can still be read by software, but readers will not let people type in them."
}
  ,{
    "slug": "export-pdf-form-data",
    "id": "export-pdf-form-data",
    "title": "Export PDF form data to JSON or CSV",
    "heading": "Pull the answers out of a PDF form",
    "intro": "Read every form field and download the names and values as JSON or CSV.",
    "detail": "Text boxes, checkboxes, dropdowns, radio groups and lists are all read. The file keeps field names as they appear in the PDF."
}
  ,{
    "slug": "extract-pdf-links",
    "id": "extract-pdf-links",
    "title": "Extract all links from a PDF",
    "heading": "List every link in your PDF",
    "intro": "Get every clickable web address in a PDF as a plain list or a CSV with page numbers.",
    "detail": "The tool reads the link annotations on each page, so it finds links behind words and buttons as well as printed URLs. Internal page jumps are skipped."
}
  ,{
    "slug": "extract-pdf-bookmarks",
    "id": "extract-pdf-bookmarks",
    "title": "Export the bookmarks of a PDF",
    "heading": "Get the table of contents out of your PDF",
    "intro": "Save the bookmark outline as an indented text list or as JSON.",
    "detail": "Nested bookmarks stay nested. This is the same outline you see in the side panel of a PDF reader."
}
  ,{
    "slug": "pdf-word-counter",
    "id": "pdf-word-counter",
    "title": "Count the words in a PDF",
    "heading": "Count words and reading time in a PDF",
    "intro": "Get word, character and sentence counts, average per page, reading time and the most used words.",
    "detail": "The count covers text you can select. It also lists words per page and the ten most used words, with common filler words left out."
}
  ,{
    "slug": "pdf-document-info",
    "id": "pdf-document-info",
    "title": "View PDF properties and document info",
    "heading": "See everything about a PDF at a glance",
    "intro": "Get a text report of title, author, dates, version, page count, page sizes and form fields.",
    "detail": "This is a read-only report. It lists each distinct page size with a count, so a mixed-size document is easy to spot."
}
  ,{
    "slug": "pdf-to-markdown",
    "id": "pdf-to-markdown",
    "title": "Convert a PDF to Markdown",
    "heading": "Turn PDF text into Markdown",
    "intro": "Get headings, paragraphs and lists as a clean Markdown file.",
    "detail": "Larger text becomes headings, bullet and numbered lines become lists, and wrapped lines are joined into paragraphs. Pages are separated by rules."
}
  ,{
    "slug": "pdf-to-json",
    "id": "pdf-to-json",
    "title": "Convert a PDF to JSON",
    "heading": "Export PDF text as JSON",
    "intro": "Get the file name, page count and the text of every page as JSON.",
    "detail": "Choose one text block per page or a list of lines. The shape is simple so scripts can read it without extra code."
}
  ,{
    "slug": "remove-blank-pages",
    "id": "remove-blank-pages",
    "title": "Remove blank pages from a PDF",
    "heading": "Delete blank pages from your PDF",
    "intro": "Each page is rendered and checked for ink. Empty pages are removed and the rest stay in order.",
    "detail": "Three levels cover clean exports and noisy scans. The report names the removed pages so you can check them."
}
  ,{
    "slug": "crop-pdf-to-content",
    "id": "crop-pdf-to-content",
    "title": "Crop a PDF to its content automatically",
    "heading": "Trim the white margins off your PDF",
    "intro": "Find the visible content on each page and crop to it, with a little space left around it.",
    "detail": "Choose the space to keep in millimetres. Use one crop for every page when you want the same page size throughout."
}
  ,{
    "slug": "add-pdf-attachment",
    "id": "add-pdf-attachment",
    "title": "Attach files to a PDF",
    "heading": "Embed files inside your PDF",
    "intro": "Add spreadsheets, images or any file as attachments that travel with the PDF.",
    "detail": "Attached files are stored inside the PDF and open from the attachments panel of a reader. The page content is not changed."
}
  ,{
    "slug": "extract-pdf-images",
    "id": "extract-pdf-images",
    "title": "Extract images from a PDF",
    "heading": "Save the images inside your PDF",
    "intro": "Every embedded picture is saved as a PNG and packed into one ZIP.",
    "detail": "Tiny icons and decorations can be skipped with a size filter. Each file name includes the page it came from."
}
  ,{
    "slug": "pdf-booklet",
    "id": "pdf-booklet",
    "title": "Make a printable booklet from a PDF",
    "heading": "Arrange your PDF as a folded booklet",
    "intro": "Pages are placed two to a sheet in saddle-stitch order, ready to print and fold.",
    "detail": "The order is worked out for you, with blank pages added to fill the last sheet. Choose A4, Letter or a sheet sized to your pages."
}
  ,{
    "slug": "extract-pages-by-keyword",
    "id": "extract-pages-by-keyword",
    "title": "Extract PDF pages that contain a keyword",
    "heading": "Keep only pages that mention a word",
    "intro": "Search a PDF and save a new file with just the pages where the text appears.",
    "detail": "Match upper and lower case or ignore it. The report lists which pages were kept."
}
  ,{
    "slug": "delete-pages-by-keyword",
    "id": "delete-pages-by-keyword",
    "title": "Delete PDF pages that contain a keyword",
    "heading": "Remove pages that mention a word",
    "intro": "Every page with the text is removed and the rest stay in order.",
    "detail": "Use it to drop pages marked Draft or Confidential. The report lists the deleted pages."
}
  ,{
    "slug": "extract-emails-phones",
    "id": "extract-emails-phones",
    "title": "Extract emails and phone numbers from a PDF",
    "heading": "Get every email and phone number from your PDF",
    "intro": "List the email addresses and phone numbers in a PDF as a plain list or a CSV with page numbers.",
    "detail": "The tool reads the selectable text on every page, finds email addresses and phone-like numbers, removes duplicates and tells you the page of the first mention. Scanned pages need OCR first."
}
  ,{
    "slug": "pdf-page-sizes",
    "id": "pdf-page-sizes",
    "title": "Check the page sizes in a PDF",
    "heading": "Report the size of every PDF page",
    "intro": "Get a per-page list of width, height, paper size name, orientation and rotation.",
    "detail": "The tool reads the visible page box of each page, applies rotation, and names common sizes such as A4, Letter or Legal. A summary groups pages that share a size so mixed sizes stand out."
}
  ,{
    "slug": "pdf-text-by-page",
    "id": "pdf-text-by-page",
    "title": "Export PDF text page by page",
    "heading": "Save the text of every PDF page separately",
    "intro": "Export the selectable text of a PDF as one text file per page in a ZIP, or as one file with page markers.",
    "detail": "The tool reads each page in reading order and writes it to its own file, so you can search, diff or feed single pages elsewhere. Pages with no selectable text are counted in the report."
}
  ,{
    "slug": "set-pdf-open-view",
    "id": "set-pdf-open-view",
    "title": "Set how a PDF opens: page, zoom and layout",
    "heading": "Control how your PDF opens",
    "intro": "Pick the page it opens on, the zoom, the page layout, the side panel and full screen.",
    "detail": "The settings are stored in the PDF itself as its open action, page layout, page mode and viewer preferences. Most readers follow them. Some browsers and phone viewers ignore parts of them."
}
] as const;

const curatedById = new Map<string, (typeof curatedTools)[number]>(curatedTools.map(tool => [tool.id, tool]));

/**
 * Keep the hand-written pages above, but never let a catalogue tool become an
 * orphan with no crawlable, shareable guide URL. New catalogue entries get an
 * honest baseline guide until their copy is expanded.
 */
export const seoTools = tools.map(tool => {
  const curated = curatedById.get(tool.id);
  if (curated) return { ...curated, group: tool.group };
  const stableSlugs:Record<string,string>={workflow:"pdf-workflows","sketch-pdf":"sketch-over-pdf","cut-collect":"pdf-cut-and-collect","fold-lab":"pdf-fold-lab","attachment-map":"pdf-attachment-map",create:"create-pdf",reader:"pdf-reader",viewer:"reader-layout",interleave:"alternate-and-mix",hash:"file-fingerprint",repair:"resave-pdf"};
  const slug = stableSlugs[tool.id] ?? tool.name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return {
    slug,
    id: tool.id,
    title: tool.name,
    heading: tool.description.replace(/\.$/, ''),
    intro: `${tool.description} Configure the available options, inspect the result and download it from your browser.`,
    detail: tool.note ?? `This tool performs ${tool.name.toLowerCase()} in the shared PDF Studio workspace. Inspect the exported result before using it.`,
    group: tool.group,
  };
});

/** Keyword pages reuse real tools; no unsupported conversion is advertised. */
const keywordPages = [
 {slug:'text-to-pdf',id:'create',title:'Text to PDF',heading:'Convert text to a PDF in your browser',intro:'Type or paste text, or open a Unicode text file, choose a page size and font size, then create and inspect your PDF.',detail:'Text wraps onto new pages. Uses bundled Noto fonts with automatic script fallback, including Hindi; unsupported encodings or uncovered characters are reported. Source formatting is not reconstructed.'},
 {slug:'txt-to-pdf',id:'create',title:'TXT to PDF',heading:'Turn a text file into a readable PDF',intro:'Open a UTF-8 text file or a UTF-16 file with a byte-order mark, review the text and export a PDF.',detail:'Review page breaks and characters before downloading. Unsupported encodings or font characters produce a clear error. Files are processed in this browser.'},
 {slug:'jpg-to-pdf',id:'images',title:'JPG to PDF',heading:'Combine JPG photos into a PDF',intro:'Turn JPG photos into one PDF without uploading them: conversion runs in your browser, needs no account and adds no watermark.',detail:'Useful for photographed receipts or notes. The same workspace also accepts PNG and WebP; image conversion does not recognize text.'},
 {slug:'png-to-pdf',id:'images',title:'PNG to PDF',heading:'Create a PDF from PNG images',intro:'Turn PNG screenshots and scans into one PDF in your browser: no upload, no account, no watermark and no extra compression of your images.',detail:'Inspect transparency and margins in the exported page; searchable text requires a separate OCR step.'},
 {slug:'webp-to-pdf',id:'images',title:'WebP to PDF',heading:'Save WebP images as one PDF',intro:'Save WebP images as a PDF that anyone can open, right in your browser: no upload, no account, no watermark.',detail:'Some apps and portals still reject WebP files. The same workspace also accepts JPG and PNG, so mixed sets can go into one PDF; image conversion does not recognize text.'},
 {slug:'pdf-to-excel',id:'xlsx',title:'PDF to Excel',heading:'Extract PDF text rows into an Excel spreadsheet',intro:'Convert selectable PDF text rows to XLSX, then review column alignment in Excel.',detail:'This is heuristic text extraction. Original tables, formulas, images and formatting are not faithfully reconstructed. Scans need OCR first.'},
 {slug:'delete-pdf-pages',id:'organize',title:'Delete PDF pages',heading:'Remove unwanted pages from your PDF',intro:'Preview thumbnails, delete whole pages and export the remaining document.',detail:'Check the final page count and order. Deleting whole pages is different from redacting sensitive regions within a retained page.'},
 {slug:'extract-pdf-pages',id:'split',title:'Extract PDF pages',heading:'Save selected pages as a new PDF',intro:'Choose page positions or ranges and export only the pages you need.',detail:'Use file positions, such as 1, 3–5, rather than printed page labels. Reopen the exported selection before sending it.'},
 {slug:'pdf-editor',id:'edit',title:'Online PDF editor',heading:'Add text, images and annotations online',intro:'Annotate a PDF with new text, images, shapes, highlights and links in your browser.',detail:'This tool adds overlays. To replace supported original text objects, choose Edit existing text. A shape over sensitive text is not genuine redaction.'},
 {slug:'edit-cv-pdf',id:'native-text',title:'Edit CV PDF',heading:'Fix your CV or resume PDF without retyping it',intro:'Replace a supported single-line phone number, date, job title or typo in your CV PDF, inspect the result, and download without a watermark.',detail:'Works on PDFs with real, selectable text (for example exported from Word or Google Docs). Edit text objects, lines and compatible paragraphs without moving nearby content. Scanned CVs require explicit OCR reconstruction and may need replacement fonts.'},
 {slug:'compress-pdf-to-50kb',id:'compress',title:'Compress PDF to 50 KB',heading:'Get a PDF under 50 KB for strict upload forms',intro:'Open the page with the 50 KB target already set: stronger settings are tried in turn until your PDF fits, and the result shows its final size.',detail:'Strict targets usually need page-image mode, which removes selectable text and links. A long or photo-heavy document may not reach 50 KB while staying readable; the smallest tested result is kept and reported.'},
 {slug:'compress-pdf-to-100kb',id:'compress',title:'Compress PDF to 100 KB',heading:'Get a PDF under 100 KB for forms and job portals',intro:'Open the page with the 100 KB target already set: stronger settings are tried in turn until your PDF fits, and the result shows its final size.',detail:'There is no guaranteed target size: text-only PDFs may already be small, while photos and scans need an image quality option. The result shows the new size before you download.'},
 {slug:'compress-pdf-to-200kb',id:'compress',title:'Compress PDF to 200 KB',heading:'Get a PDF under 200 KB for portal uploads',intro:'Open the page with the 200 KB target already set: stronger settings are tried in turn until your PDF fits, and the result shows its final size.',detail:'Smaller targets trade away selectable text and links first. If 200 KB is not reached, remove pages you do not need or split the document, then compress each part.'},
].map(page=>({...page,group:tools.find(tool=>tool.id===page.id)!.group}));
export const seoPages=[...seoTools,...keywordPages].filter(page=>!canonicalToolRoutes[page.slug]);

