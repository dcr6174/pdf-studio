/** Task-specific instructions describe available controls, not promised fidelity. */
export type ToolGuidance = { steps: string[]; useCase: string; checks: string; faq: [string, string][] };
export const toolGuidance: Record<string, ToolGuidance> = {
"cut-collect":{"steps": ["Open one or more PDFs with Add PDFs. Choose a document and page.", "Drag across the preview to select a region, or set Left, Top, Width and Height percentages. Add an optional caption and press Collect selection.", "Repeat on other pages. Move or remove clippings, press Create collection PDF, then Download PDF."], "useCase": "PDF Cut & Collect", "checks": "Clippings are images. They do not retain selectable text, links or the structure of a source table. Collection is not redaction; your originals remain unchanged.", "faq": [["Do files leave my device?", "No. Files are processed in your browser."], ["Is the original changed?", "No. Export a separate result."]]},"fold-lab":{"steps": ["Open one PDF and choose Folded booklet or Four cut-out cards.", "Enter optional source page ranges such as 1, 3-5. For a booklet, review the front/back sheet plan; zero positions are shown as blanks.", "Press Create print PDF and Download PDF. Print a test sheet at 100%; use landscape short-edge duplex for the booklet, then stack and fold."], "useCase": "PDF Fold Lab", "checks": "Print layouts contain page images, so selectable text, links and form fields do not survive. A4 paper and a short-edge duplex test are required for the booklet. No printer setting is controlled automatically.", "faq": [["Do files leave my device?", "No. Files are processed in your browser."], ["Is the original changed?", "No. Export a separate result."]]},"attachment-map":{"steps": ["Add a main PDF first, then supporting PDFs. The first file is the main document.", "For each support, enter a section description and a page position in the main PDF. Use the move controls to arrange the pack.", "Press Create mapped PDF and Download PDF. Click the index document titles and main-section references to check their destinations."], "useCase": "PDF Attachment Map", "checks": "This is a combined reading copy, not embedded file attachments. Fill and flatten forms before using it. Original signatures, outlines and embedded attachments are not preserved; keep all original files.", "faq": [["Do files leave my device?", "No. Files are processed in your browser."], ["Is the original changed?", "No. Export a separate result."]]},"sketch-pdf":{"steps": ["Open one PDF in Sketch over PDF.", "Choose Pen or Highlight, ink colour and thickness. Draw on the page. Use Scroll to navigate without drawing.", "Use Previous or Next for another page. Undo, redo or clear marks on the current page.", "Press Create sketched PDF, then Download PDF on the result screen. Use Download this page PNG when you only need the current view."], "useCase": "Annotate a PDF on a spacious canvas.", "checks": "Sketch adds visible strokes to original page content. If fillable fields could cover your marks, make fields read-only before export. No-change exports return the original bytes. Digital signatures can be invalidated by changes. Work is not automatically saved when the tab closes.", "faq": [["Can I scroll without drawing?", "Choose Scroll in the toolbar."], ["Are my marks saved automatically?", "No. Download before closing the tab."]]},

'pdf-to-handwriting':{steps:['Open a PDF with selectable text.','Review extracted text and choose a handwriting style and paper.','Inspect the generated PDF and download it.'],useCase:'Turn typed PDF notes into handwritten-style pages.',checks:'Text is reflowed; source layout, tables and images are not preserved. Scans require OCR first. Unsupported font characters are reported.',faq:[['Is this OCR?','No. Import requires selectable PDF text.'],['Does this preserve the original PDF?','Your original stays unchanged; download a newly generated document.']]},

create:{steps:['Type or paste text, or choose a Unicode text file.','Review the text, then choose A4 or US Letter and a font size.','Create the PDF, inspect page breaks and characters, then download or continue editing.'],useCase:'Turn notes, letters or plain-text documents into a readable PDF.',checks:'Supports UTF-8 and BOM-marked UTF-16 files. Uses local Noto Sans; unavailable font characters are rejected. Text wraps across pages; source formatting, tables and images are not reconstructed.',faq:[['Can I type instead of opening a file?','Yes. Paste or type directly into the document text field.'],['Can I convert Indian-language text?','Full Indian-script font coverage and shaping are not implemented. Unsupported font characters are rejected.']]},
"remove-attachments": {"steps": ["Open the original single PDF.", "Export a copy without reachable embedded-file attachment entries.", "Check the reader attachment panel and inspect the output before sharing."], "useCase": "Remove embedded companion files from a document.", "checks": "Deletes attachment name trees, associated-file references and attachment annotations. Unreachable objects may remain in the bytes; use a dedicated sanitization workflow for sensitive documents.", "faq": [["Does this upload my document?", "No. Document processing happens in this browser."], ["Will the original change?", "No. Download is a separate file. Keep the original for recovery."]]},
"remove-links": {"steps": ["Open the original single PDF.", "Export a copy without page Link annotations.", "Check that visible text and form fields still appear."], "useCase": "Remove clickable page URLs before sharing.", "checks": "Visible URL text, bookmarks, comments and forms remain. This does not remove scripts or securely sanitize a document.", "faq": [["Does this upload my document?", "No. Document processing happens in this browser."], ["Will the original change?", "No. Download is a separate file. Keep the original for recovery."]]},
"remove-bookmarks": {"steps": ["Open the original single PDF.", "Export a copy without its navigation outline.", "Reopen the PDF and check page content and reader navigation."], "useCase": "Remove an outdated table of contents from the reader sidebar.", "checks": "Removes bookmarks only. Page links and visible content remain; export existing workspace changes first.", "faq": [["Does this upload my document?", "No. Document processing happens in this browser."], ["Will the original change?", "No. Download is a separate file. Keep the original for recovery."]]},
"webp": {"steps": ["Open a PDF and review its pages.", "Choose screen, standard or print resolution.", "Export the ZIP, extract it and check the WebP page images."], "useCase": "Share lightweight rendered page images.", "checks": "Images do not preserve searchable text or forms. Browsers without WebP encoding receive an error and can use PNG or JPG instead.", "faq": [["Does this upload my document?", "No. Document processing happens in this browser."], ["Will the original change?", "No. Download is a separate file. Keep the original for recovery."]]},
  'split-chapters':{steps:['Open a PDF containing top-level bookmarks.','Export a ZIP split at supported bookmark destinations.','Extract and inspect the first and last page of every chapter.'],useCase:'Separate a bookmarked manual into chapter files.',checks:'Bookmarks without local page destinations cannot define boundaries. Nested bookmarks are not chapter boundaries. Page copying can remove editable forms; flatten them explicitly first.',faq:[['Can I split a PDF without bookmarks?','Use Split with explicit page ranges or add bookmarks first.'],['Are nested entries used?','No. Only supported top-level local destinations define chapters.']]},
  'blank-check':{steps:['Open the PDF and run the page check.','Read the reported candidate page numbers.','Inspect candidates in Organize before deleting any page.'],useCase:'Find likely empty sheets in a scan.',checks:'This is a heuristic, not proof a page is empty. Small or faint marks can be missed, and scan noise can hide blank pages. No page is automatically deleted.',faq:[['Will it delete pages?','No. Review and remove candidates yourself in Organize.'],['Does this change the original?','No. An unchanged single PDF keeps its original bytes.']]},
  workflow:{steps:['Choose PDF files for the selected sequence. Merge requires two or more files.','Choose a preset or arrange custom steps before exporting; rotate uses 90 degrees clockwise.','Export once, inspect the result and keep your originals for recovery.'],useCase:'Complete common sequences without downloading and reopening each intermediate result.',checks:'Compact does not guarantee savings. Clear metadata removes standard properties, not all hidden or visible personal information. Unsupported form page copying stops safely; flatten forms first when needed.',faq:[['Can I cancel?','Stop requests are checked between supported processing steps. Some library calls finish before stopping.'],['Will a failed sequence replace my workspace?','No. Only the final result is returned; originals remain in the workspace.']]},
  reader:{steps:['Choose a PDF and read its first page.','Choose single-page, continuous or wide-screen two-page viewing; use search or the outline to navigate.','Download the original when unchanged, or switch to Edit or Sign with the same workspace.'],useCase:'Read a document locally without installing an application.',checks:'View rotation and zoom do not alter document bytes. Extracted text can have an incorrect reading order in untagged documents. The Reader prompts for a password for protected files. Reading retains the encrypted source; use Remove password explicitly before editing.',faq:[['Can I search a scan?','Image-only pages have no searchable text. Run OCR first.'],['Does reading alter my file?','No. A single unchanged PDF is returned byte-for-byte. Workspace edits are exported into the reader copy.']]},
  merge: {
    steps: ['Choose two or more PDF files. Add additional files from the workspace if needed.', 'Review the thumbnails and arrange pages in the order you want. Use movement buttons as an alternative to dragging.', 'Export the combined PDF, check the first and last pages of each source, then download.'],
    useCase: 'Combine application documents, receipts or lecture notes into one file. Merge keeps pages together; use Split when you only need selected pages.',
    checks: 'Check page order and orientation. Combining already compressed files usually increases the total size rather than reducing it. Exporting a signed PDF may invalidate its original cryptographic signatures.',
    faq: [['Can I change the order?', 'Yes. Arrange pages in the shared workspace before exporting.'], ['Does merging compress the files?', 'No. Use Compress after merging if you also need a smaller output.']]
  },
  split: {
    steps: ['Open the source PDF and review its page thumbnails.', 'Enter the required pages in Pages to extract, for example 1, 3-5. Use a normal hyphen and the physical page positions.', 'Choose Extract selected pages, reopen the result and confirm that it contains only the pages you need.'],
    useCase: 'Extract one chapter, an invoice or a section of a longer document. Use Organize for visual reordering and deleting pages.',
    checks: 'Page numbers refer to positions in the file, which may differ from numbers printed on the pages. Extracting pages does not redact sensitive content within a retained page.',
    faq: [['Will the original PDF change?', 'No. Export creates a separate result. Keep your original as a backup.'], ['Can I remove sensitive text this way?', 'Only whole excluded pages are omitted. Use Redact for sensitive regions on pages you retain.']]
  },
  compress: {
    steps: ['Open your PDF and note its original size.', 'Choose compact mode to retain PDF text and links, or an image-based quality option when those features are less important.', 'Process the file, compare the sizes and inspect small text and images before downloading.'],
    useCase: 'Prepare attachments for a portal or email size limit. A PDF that already contains optimized images may not become smaller.',
    checks: 'Image-based modes rebuild pages and can remove selectable text, links and forms. Check readability at normal zoom. Keep the original if the result is larger or the quality is insufficient.',
    faq: [['Is compression lossless?', 'Compact mode retains PDF content. JPEG optimization keeps document structure but reduces supported image quality. Whole-page image modes can lose text, links and forms.'], ['Why is the result not smaller?', 'The source may already be optimized. Reduction depends on its content and the selected mode.']]
  },
  'native-text': {
    steps: ['Open a PDF and click a word. For a scan, choose Recognize text.', 'Type directly on the page. Long lines wrap where there is room. Tap another line to keep your change or use Undo to go back.', 'Keep the edited document in the workspace or export it. Reopen the output and inspect each changed line.'],
    useCase: 'Correct a short label, date or typo in a PDF containing real text objects. Use Add text for a new note; it does not replace underlying text.',
    checks: 'Compatible paragraphs wrap inside their selected area. Font fallback can change appearance; upload a suitable TTF/OTF when needed. Scans use explicit OCR reconstruction, which flattens the edited page background. Review the exported PDF. Text removal is not secure redaction.',
    faq: [['Why can I not select a sentence?', 'It may be a scan, outlined artwork or clipped text. Use recognition to review and reconstruct a scanned region. Some clipping and transparency cannot be edited safely.'], ['Does this edit the original text?', 'Native edits replace supported original PDF text objects. OCR reconstruction uses an image background with editable replacement text and is labelled separately.']]
  },
  sign: {
    steps: ['Open the PDF, enter your name below Organize pages, then choose Create signature. Use Type, Draw or Upload in the popup.', 'Drag the signature, name, initials, date, custom text or uploaded image/stamp onto the PDF. Dates default to DD/MM/YYYY. Move and resize the placed field.', 'Export and reopen the PDF to confirm that the signature is on the intended page and does not cover important text.'],
    useCase: 'Place a visual signature on a document when the recipient accepts this method. Confirm the recipient’s requirements before submitting.',
    checks: 'A signature image is not certificate-based digital signing or identity verification. Use a transparent image when possible and inspect the output before sharing.',
    faq: [['Can I upload my signature?', 'Yes. Choose the image-upload option in the signature controls.'], ['Is this cryptographic signing?', 'No. The tool places a visual signature; it does not issue a certificate or verify identity.']]
  },
  scan: {
    steps: ['Open Scan to PDF on your phone and tap Take a photo. Hold the phone straight above the page, in good light, with the whole page in the frame.', 'Take another photo for each page. Reorder or delete pages in the workspace; use Rotate if a photo came out sideways.', 'Export the PDF, zoom in to check the smallest writing, then download it.'],
    useCase: 'Turn signed forms, receipts, ID copies or handwritten notes into one PDF without installing a scanner app. Photos stay on your device.',
    checks: 'Each photo becomes one page. Review manual crop, straightening or four-corner perspective correction before applying; automatic edge detection is not included. Text is not recognized; run Make a PDF searchable afterwards if you need selectable text. Large camera photos can make the PDF big; use Compress PDF if a portal has a size limit.',
    faq: [['Does Scan to PDF upload my photos?', 'No. Photos are read and assembled into a PDF inside your browser.'], ['Can it straighten or crop the page automatically?', 'Automatic correction is not included. Use Review crop and straighten for manual cropping, rotation or four-corner perspective correction; preview before applying.']]
  },
  images: {
    steps: ['Choose JPG, PNG or WebP images.', 'Review the resulting pages and arrange their order in the workspace.', 'Export the PDF and check orientation, margins and small details before downloading.'],
    useCase: 'Combine photographed notes, receipts or scanned images into one PDF. This creates image pages rather than searchable text.',
    checks: 'Very large images use substantial browser memory. Reduce their dimensions first if necessary. Use OCR afterwards when you need searchable text.',
    faq: [['Can I use PNG as well as JPG?', 'Yes. JPG, PNG and WebP inputs are supported.'], ['Will the PDF text be selectable?', 'Image conversion alone does not recognize text. OCR is a separate operation.']]
  },
  organize: {
    steps: ['Open the PDF and inspect the page thumbnails.', 'Reorder, rotate, duplicate or delete pages. Use the labeled page buttons when dragging is inconvenient.', 'Export and reopen the document to check the final order and page count.'],
    useCase: 'Fix a scan with sideways pages or assemble only the pages you need. Undo and redo apply to supported workspace changes.',
    checks: 'Deleting a whole page differs from securely removing a region within a page. Review all pages before sharing, especially after duplication or deletion.',
    faq: [['Do I have to drag pages?', 'No. Page movement buttons provide an alternative.'], ['Can I continue with another tool?', 'Compatible tools reuse the shared document. Export important work before leaving the site.']]
  },
  ocr: {
    steps: ['Open a scanned PDF with legible text in a supported language.', 'Run recognition. The first use downloads a recognition model, so an internet connection is needed for that download.', 'Export the searchable PDF and check names, dates and numbers by searching or copying text.'],
    useCase: 'Make scanned notes or documents searchable. Recognition adds an invisible text layer to rendered pages.',
    checks: 'Recognition accuracy depends on scan quality. English, French, German, Spanish, Italian and Portuguese are selectable. OCR does not recreate a Word document or make image text directly editable.',
    faq: [['Does OCR upload my PDF?', 'Recognition runs in the browser; model assets are downloaded separately.'], ['Are other languages supported?', 'Choose English, French, German, Spanish, Italian or Portuguese. Indian scripts and arbitrary Unicode embedding are not yet supported. Review the result.']]
  },
  redact: {
    steps: ['Open the PDF and mark each sensitive region carefully.', 'Export the redacted document. Pages are rebuilt as images with the marked regions removed.', 'Inspect every affected page and verify that sensitive content cannot be selected or found in the result before sharing.'],
    useCase: 'Remove visible sensitive regions while discarding the original text, forms, links and metadata in the exported reconstruction.',
    checks: 'An ordinary black shape is not redaction. This operation rasterizes all pages and loses searchable text and interactive features. Review region edges, other pages and visible identifying information.',
    faq: [['Is a black rectangle enough?', 'No. A normal overlay may leave underlying content intact. Use the dedicated Redact export.'], ['Will forms and selectable text remain?', 'No. This implementation rebuilds pages as images and discards those original features.']]
  },
  form: {
    steps: ['Open the original PDF containing fillable fields.', 'Complete supported text fields, checkboxes and dropdowns. Review all fields before export.', 'Choose an editable or flattened output, then reopen it and confirm the saved values.'],
    useCase: 'Complete supported PDF forms without printing. Use Add text when the PDF has no fillable fields.',
    checks: 'Unsupported form types may not work. Flattening makes the completed values static, so keep an editable copy if you will need to revise them.',
    faq: [['Why are there no fields?', 'The PDF may be a scan or a static form without interactive fields.'], ['What does flatten mean?', 'Flattening makes field values part of the page appearance rather than editable form controls.']]
  }
};

// Individually reviewed instructions for the remaining catalogue operations.
const additional: Record<string, [string,string,string,string]> = {
  "bookmarks": [
    "Enter one page number and bookmark title per line, using positions in the file.",
    "Review the before/after outline, choose Append or Replace, then export.",
    "Navigate reports or chapters without scrolling through every page.",
    "New entries append by default; choose Replace existing bookmarks to remove the previous outline. Check bookmark destinations in a reader that displays PDF outlines."
  ],
  "halve": [
    "Open the PDF and inspect whether the content is arranged in left and right halves.",
    "Export two halves per source page and check their reading order.",
    "Separate side-by-side scans for easier reading.",
    "Cropping hides content outside boundaries; it is not secure removal."
  ],
  "viewer": [
    "Choose the available single-page or two-column reader preference.",
    "Export and open the PDF in your preferred reader.",
    "Set a preferred reading layout for a document.",
    "This sets a viewer preference, not a permanent redesign. Readers may ignore it."
  ],
  "remove-annotations": [
    "Use the original single PDF before making other workspace changes.",
    "Export the cleaned copy and inspect comments, stamps, highlights and links.",
    "Prepare a copy without non-form annotations.",
    "Form widgets are preserved. Graphics already flattened into page content cannot be removed as annotations."
  ],
  "create-form": [
    "Enter an English label on each line, up to 60 labels of 80 characters.",
    "Create the A4 form, fill a sample field and inspect the export.",
    "Build a simple questionnaire with new text fields.",
    "Creates a new form. It does not place arbitrary field types on an existing PDF."
  ],
  "split-all": [
    "Review the PDF page count before splitting.",
    "Export the ZIP and open several individual PDFs to check the page sequence.",
    "Send individual pages as separate documents.",
    "The result is an archive of single-page PDFs. Unzip it before opening a PDF in a reader."
  ],
  "reverse": [
    "Confirm that reversing the entire document matches your intended order.",
    "Export and check that the original last page is now first.",
    "Correct scans captured backwards.",
    "The operation reverses every page. Use Organize for a custom order instead."
  ],
  "duplicate": [
    "Check the original page count.",
    "Export and verify the order of repeated pages.",
    "Create repeated page copies for document preparation.",
    "Page duplication increases the page count and file size."
  ],
  "interleave": [
    "Choose the PDFs you want to alternate and check their starting order.",
    "Export and inspect transitions between each source document.",
    "Combine separately scanned fronts and backs of pages.",
    "Check the result when inputs have unequal page counts. Use Merge for consecutive documents rather than alternation."
  ],
  "nup": [
    "Choose two or four pages per sheet.",
    "Export and inspect small text at the intended print size.",
    "Make a compact handout or reduce the number of printed sheets.",
    "Multiple pages on one sheet reduce their visible size. Use Resize for one page on each A4 sheet."
  ],
  "resize": [
    "Inspect the page orientations before fitting them to A4.",
    "Export and check margins and scaling on mixed-size pages.",
    "Prepare a document for standard A4 printing.",
    "Scaling may make small text harder to read. It does not reflow paragraphs."
  ],
  "flip": [
    "Confirm that a horizontal mirror is what you need.",
    "Export and check the orientation of text and artwork.",
    "Mirror artwork or correct a mirrored page image.",
    "Mirrored text reads backwards. This is different from rotating a sideways page."
  ],
  "edit": [
    "Choose text, an image, highlight, shape or link and place it on the page.",
    "Export and inspect each added element at normal zoom.",
    "Annotate a document or add information to a static form.",
    "Adds new elements over page content. Use Edit existing text for supported text-object replacements and Redact for secure removal."
  ],
  "bates": [
    "Enter the prefix and starting number for your identifiers.",
    "Export and check the first and last identifiers.",
    "Give pages sequential reference labels.",
    "These are visual identifiers, not proof of authenticity. Check the labeling requirements of the recipient."
  ],
  "metadata": [
    "Enter the title, author or subject you want in the document properties.",
    "Export and inspect properties in another reader.",
    "Correct standard document information.",
    "Metadata changes do not remove visible personal information. Use Remove metadata when you need those standard fields cleared."
  ],
  "jpg": [
    "Choose a resolution suitable for screen viewing or printing.",
    "Export the ZIP and inspect the JPG images after extracting it.",
    "Share PDF pages in an image format.",
    "JPG is lossy and does not contain selectable text. Higher resolution uses more memory."
  ],
  "png": [
    "Choose 72, 144 or 288 DPI according to your intended use.",
    "Export the ZIP and inspect the extracted PNG images.",
    "Create page images without JPG compression artifacts.",
    "PNG preserves rendered pixels, not editable PDF objects. High resolution may produce large files."
  ],
  "text": [
    "Use a PDF containing selectable text; run OCR first for a scan.",
    "Export the TXT file and check reading order and missing sections.",
    "Copy document text into a plain-text workflow.",
    "Columns and positioned text may come out in an unexpected order. Images and layout are not preserved."
  ],
  "word": [
    "Use a text PDF, or run OCR first when the source is a scan.",
    "Export the DOCX and review paragraphs, numbers and reading order.",
    "Move extracted PDF text into a Word document for further writing.",
    "This is text conversion. Original layout, tables and embedded images are not faithfully reconstructed."
  ],
  "html": [
    "Open a PDF with selectable text.",
    "Export the HTML and review its text in a browser.",
    "Make extracted document text readable as a webpage.",
    "The output is text-based. Original page styling, images and interactive PDF features are not retained."
  ],
  "epub": [
    "Use a PDF with readable text in a sensible reading order.",
    "Export the EPUB and inspect several chapters in an e-reader.",
    "Read extracted PDF text in a reflowable format.",
    "Complex page layouts and illustrations are not preserved. Review columns and headings."
  ],
  "pptx": [
    "Review the page order you want as slides.",
    "Export the PPTX and inspect slide dimensions and readability.",
    "Present PDF pages as slides.",
    "Each page becomes an image. Original text and graphics are not separately editable on the slides."
  ],
  "xlsx": [
    "Use a PDF with selectable text rows; run OCR first for scans.",
    "Export the XLSX and check every column and numeric value.",
    "Move simple text rows into a spreadsheet.",
    "Extraction uses heuristics. It does not guarantee original tables, formulas or column alignment."
  ],
  "csv": [
    "Use selectable PDF text with consistent rows.",
    "Export the CSV and check row and column separation.",
    "Import extracted rows into a spreadsheet or another data tool.",
    "Review amounts, dates and delimiters. Original formulas and cell formatting are not available from PDF text."
  ],
  "create": [
    "Write the text for your new document in the editor.",
    "Create the PDF and inspect line wrapping and page breaks.",
    "Produce a simple PDF from written text.",
    "This creates a text document, not a full desktop publishing layout. Keep a copy of the source text."
  ],
  "markdown": [
    "Enter Markdown text using supported headings and lists.",
    "Export and inspect the rendered headings and page breaks.",
    "Convert simple structured notes to a readable PDF.",
    "Complex tables and embedded images are unsupported. Review the result instead of assuming every Markdown extension works."
  ],
  "docx": [
    "Choose a DOCX file containing the text you want to convert.",
    "Export and inspect paragraph order and page breaks.",
    "Create a PDF from Word document text.",
    "Text is reflowed. Original layout, images and complex styling are not preserved; legacy DOC files are unsupported."
  ],
  "sheet": [
    "Choose an XLSX, XLS or CSV input and check which sheet contains your data.",
    "Export and inspect the printed tables, especially when a wide sheet is split into column groups.",
    "Create a searchable PDF with aligned spreadsheet rows and columns.",
    "Choose sheets in the action panel; all sheets are selected by default. Charts, images, complex styling and original print layout are not preserved."
  ],
  "ebook": [
    "Choose an EPUB containing readable book text.",
    "Export and inspect the reading order and page breaks.",
    "Make a text-based PDF copy of an EPUB.",
    "Illustrations and ebook styling are not preserved. Unsupported or protected EPUB files may fail."
  ],
  "grayscale": [
    "Review whether your content relies on color distinctions.",
    "Export and inspect graphs, highlights and small text.",
    "Create a black-and-white page appearance.",
    "Pages are rebuilt as images; text search, links and forms are lost. Similar colors can become hard to distinguish."
  ],
  "invert": [
    "Review the source pages before changing their colors.",
    "Export and inspect photographs, diagrams and text contrast.",
    "Create an inverted page appearance for a specific document.",
    "This modifies the document, unlike the website dark theme. Rasterization removes text search, links and forms."
  ],
  "audio": [
    "Open a PDF with selectable text and choose an available browser voice.",
    "Start playback and use the available stop controls when needed.",
    "Listen to extracted text while reviewing a document.",
    "There is no audio-file export. Network behavior and offline availability depend on the selected browser voice."
  ],
  "compare": [
    "Choose two PDFs and inspect corresponding pages side by side.",
    "Open Swipe comparison to overlay the pages or choose Difference. Next changed page scans matching page numbers for visual changes.",
    "Compare versions of a document.",
    "Check dates, numbers and inserted pages manually. Small changes can be missed, and inserted pages can shift the remaining page pairs."
  ],
  "encrypt": [
    "Choose an opening password of at least eight characters.",
    "Export the encrypted PDF and reopen it using that password.",
    "Require an opening password for a copy of your document.",
    "Keep the password safely and share it separately. There is no password recovery service."
  ],
  "decrypt": [
    "Choose the protected PDF and enter a password you know.",
    "Export the unlocked copy and confirm it opens without prompting.",
    "Remove an opening password from a document you are authorized to use.",
    "The correct password is required. This does not bypass unknown passwords or access permissions."
  ],
  "privacy": [
    "Open a PDF with readable text and review the metadata and pattern findings.",
    "Inspect each finding against the original document before deciding what to remove.",
    "Check common patterns and standard document properties before sharing.",
    "Pattern matching can miss sensitive information and flag harmless text. It is not a complete security audit."
  ],
  "clean": [
    "Review which standard document properties need clearing.",
    "Export and check title, author, subject and other standard properties.",
    "Remove standard identifying metadata.",
    "This is not complete sanitization of attachments, hidden objects or visible personal details."
  ],
  "hash": [
    "Choose the PDF whose exact bytes you want to identify.",
    "Calculate the SHA-256 value and copy it for comparison.",
    "Check whether two file copies have identical bytes.",
    "Any byte change alters the hash. A matching hash does not identify the author or verify a digital signature."
  ],
  "zip": [
    "Choose the PDF files to include in one archive.",
    "Download the ZIP and check that all intended files are present.",
    "Package several PDFs for a single download.",
    "ZIP packaging does not merge pages into a PDF or necessarily reduce the size of already compressed files."
  ],
  "repair": [
    "Choose a PDF that can still be parsed by the browser engine.",
    "Export the rebuilt copy and check all pages in an independent reader.",
    "Resave a readable PDF structure as a new file.",
    "Severely damaged documents may not be recoverable. Successful parsing is not a guarantee that all original content survives."
  ]
};
for (const [id, [configure, finish, useCase, checks]] of Object.entries(additional)) {
  toolGuidance[id] = {
    steps: [(['create','markdown','create-form'].includes(id) ? 'Enter the content for your new document.' : 'Choose the supported source file or files from your device.'), configure, finish],
    useCase, checks,
    // The use case and the checks already print as their own sections on the tool page and the guide.
    // Repeating them as questions added nothing a reader could not already see.
    faq: []
  };
}

toolGuidance.edit.steps = [
 'Choose your PDF. On a phone, the editing tools are attached below the main header. Tap Text, then tap the page where the text should go; typing starts after placement.',
 'Select an element to change its colour, font or other supported properties in the second row. Use the dustbin to delete it or the green tick to finish. Open the toolbar zoom control for zoom and Fit width; the + button adds PDF files.',
 'Scroll through the pages, then choose Export PDF. The export bar is hidden while on-page text has focus; finish typing to bring it back. Reopen the download and inspect each change.'
];
toolGuidance.edit.faq.push(
 ['Where are zoom and Options on mobile?', 'Both are in the attached editing toolbar. Open the zoom control for Zoom out, Fit width and Zoom in. Options opens the additional tool choices.'],
 ['How do I remove added text or a sketch?', 'Select the added element and use the dustbin beside the green tick. This removes the added element, not underlying PDF content.']
);

toolGuidance.reader.steps=['Choose your PDF. On a phone, pages scroll continuously below the attached reading toolbar.','Use the page-number field to jump, the zoom control to fit the page width, or Search and reading options for text search, the outline and bookmarks. The + button adds PDF files.','Read without exporting. On desktop, the existing reading views and download controls remain available. View rotation does not change the PDF.'];
toolGuidance["add-blank-pages"]={"steps": ["Open your PDF.", "Choose where the blank pages go: the end, the start, after pages you list, or after every N pages.", "Set how many blank pages to add at each spot and whether they match the neighbouring page or use A4 or Letter.", "Add the pages, then check the page count in the result."], "useCase": "Leave room for handwritten notes, separate chapters when printing, or add a blank back page so double-sided printing starts each section on a fresh sheet.", "checks": "Open the result and look at the pages around each insertion. The report lists how many blank pages were added and the new page count.", "faq": [["Can I add a blank page after every page?", "Yes. Choose After every N pages and enter 1. Each original page is followed by a blank one."], ["What size are the blank pages?", "By default each blank page copies the page before it. You can force A4 or US Letter instead."], ["Will bookmarks and links still work?", "Yes. The tool inserts pages without rebuilding the document, so existing bookmarks, links and form fields stay in place."]]};
toolGuidance["split-by-page-count"]={"steps": ["Open your PDF.", "Choose Pages per file or Number of equal files, then enter the value.", "Press Split into files.", "Unzip the download and check the page ranges in the file names."], "useCase": "Break a 200-page scan into 20-page chapters, stay under an email or portal size limit, or hand each reviewer an equal share of a long document.", "checks": "The report states how many files were made and the pages per file. Open the first and last part to confirm the ranges.", "faq": [["What happens when the pages do not divide evenly?", "The last file simply has fewer pages. For 25 pages split every 10, you get files of 10, 10 and 5 pages."], ["Can I split into a set number of files instead?", "Yes. Choose Number of equal files, enter how many you want, and the page count per file is worked out for you."], ["How is this different from Split PDF?", "Split PDF extracts ranges you type. This tool cuts the whole document into even pieces automatically."]]};
toolGuidance["odd-even-pages"]={"steps": ["Open your PDF.", "Choose Odd pages, Even pages or Both as two PDFs.", "Tick Reverse the order if you will print the second side by hand.", "Extract the pages and download the PDF or ZIP."], "useCase": "Print double-sided on a single-sided printer, separate the fronts and backs of a scanned stack, or pull alternate pages from a combined document.", "checks": "The report shows how many pages each file holds. Open the result and confirm the first page number you expect.", "faq": [["How do I print double-sided on a single-sided printer?", "Print the odd pages, flip the stack and feed it back, then print the even pages with Reverse the order ticked so they land on the right backs."], ["What does Both do?", "You get two PDFs in a ZIP, one with the odd pages and one with the even pages."], ["Do odd and even refer to printed page labels?", "No. They refer to the position of the page in the file, starting from 1."]]};
toolGuidance["add-page-border"]={"steps": ["Open your PDF.", "Pick the pages, colour, line width, distance from the edge and style.", "Add the border.", "Open the result and check that the border clears any content near the edge."], "useCase": "Frame certificates, flyers and worksheets, mark printed pages that tend to blur into the paper edge, or give scanned pages a clean outline.", "checks": "Look at the page corners and any text near the edge. If the line touches content, increase the distance from the edge and run it again on the original.", "faq": [["Can I put the border on some pages only?", "Yes. Enter page numbers such as 1, 3-5 or leave the field empty for every page."], ["Will the border cover my content?", "It is a thin line at the distance you set. Use a larger distance if the page has content near its edges."], ["Can I remove the border later?", "Not with this tool. Keep your original file and run the tool on the original again with new settings."]]};
toolGuidance["add-pdf-margins"]={"steps": ["Open your PDF.", "Choose Make each page bigger or Keep the page size, and enter the margin on each side in millimetres.", "Optionally limit the change to some pages.", "Add the margins and check the result in a PDF viewer."], "useCase": "Leave space for binding or hole punches, add room for handwritten notes, or stop a scan that runs to the edge from being clipped by a printer.", "checks": "Check that the content looks centred where you expect and that nothing was clipped. For a bound document, compare the inner and outer margins.", "faq": [["Which option should I use for printing?", "Use Keep the page size when the paper size must stay A4 or Letter. Use Make each page bigger when you only need space on screen or the final size does not matter."], ["Do links and form fields still work?", "When you enlarge pages, yes. When you shrink the content, links and form fields on those pages are not carried over."], ["Can I set different margins per side?", "Yes. Top, right, bottom and left are set separately, in millimetres."]]};
toolGuidance["extract-pdf-attachments"]={"steps": ["Open the PDF that has attachments.", "Press Extract attachments.", "Download the ZIP and unzip it.", "Scan files you do not recognise with your own antivirus before opening them."], "useCase": "Recover the original spreadsheet from a report, pull the XML from an electronic invoice, or check what a PDF is carrying before you share it.", "checks": "The report lists each file name and size. If it says none were found, the PDF has no embedded files this tool can read.", "faq": [["Why does it say no embedded files were found?", "Most PDFs have none. Attachments are separate from the page content, so text and images you see on the pages are not attachments."], ["Is it safe to open the extracted files?", "The tool never opens or runs them. Treat them like any download and scan files from unknown senders before opening."], ["Can I remove attachments instead?", "Yes. Use Remove embedded files to save a copy of the PDF without them."]]};
toolGuidance["insert-pdf-pages"]={"steps": ["Open the PDF that will receive the pages.", "Add the second PDF using the extra file box.", "Set the page to insert after (0 means the very start) and optionally a page range from the second file.", "Insert the pages and open the result to check the order."], "useCase": "Slot a signed cover page into a contract, add an appendix in the middle of a report, or drop a replacement page into an existing file.", "checks": "The report names the file, how many pages were added and the new page count. Open the result and look at the pages around the join.", "faq": [["Can I insert only some pages of the second PDF?", "Yes. Enter a range such as 1, 3-5 and only those pages are inserted."], ["How do I add pages at the very start?", "Set Insert after page to 0. To add at the end, use the last page number of your document."], ["Does this change my original files?", "No. Both files are read in your browser and a new PDF is saved as the result."]]};
toolGuidance["overlay-pdf"]={"steps": ["Open the base PDF.", "Add the PDF to lay on top.", "Choose which overlay page to use, the opacity and the pages to cover.", "Run the overlay and check the result."], "useCase": "Add a printed form grid over a scan, mark up drawings with a transparent layer, or stamp a diagram on every page.", "checks": "Zoom into one page of the result to see both layers. The report says how many pages were covered.", "faq": [["Can the overlay be see-through?", "Yes. Set opacity from 5 to 100 percent."], ["What if the overlay has fewer pages?", "Choose Repeat all its pages in turn, or use the first page on every page."], ["Is the original text still there?", "Yes. The overlay is added on top and the original content is not removed."]]};
toolGuidance["add-pdf-background"]={"steps": ["Open your document.", "Add the letterhead or background PDF.", "Choose the background page to use and which pages get it.", "Apply it and check the result."], "useCase": "Put company stationery behind a plain export, add a branded template to invoices, or place ruled paper behind notes.", "checks": "Look at the top and bottom of the first page. The report lists how many pages received the background.", "faq": [["Does the background cover my text?", "No. It is inserted underneath the page content, so text stays on top."], ["Can each page get a different background?", "Yes. Choose Page by page and page 1 goes behind page 1, page 2 behind page 2."], ["Will form fields and links still work?", "Yes. Only a layer is added behind the page. Fields and links are not touched."]]};
toolGuidance["stamp-pdf"]={"steps": ["Open your PDF.", "Pick a ready stamp or type custom text.", "Set colour, size, position, rotation and the pages to mark.", "Apply the stamp and check each page."], "useCase": "Mark a contract as Draft while it is reviewed, stamp invoices as Paid, or label internal documents Confidential.", "checks": "Open the result and confirm the stamp does not hide text. The report lists the stamped pages.", "faq": [["Can I use my own wording?", "Yes. Choose custom and type your own text."], ["Can I stamp only some pages?", "Yes. List pages such as 1, 3-5 or leave it empty for all."], ["Can the stamp be removed later?", "It is drawn into the page, so it needs a PDF editor to remove. Keep your original file."]]};
toolGuidance["add-logo-to-pdf"]={"steps": ["Open your PDF.", "Add the logo image.", "Choose the position, width, opacity and pages.", "Apply and check the corners of each page."], "useCase": "Brand a proposal with your logo, add a school crest to handouts, or put a small mark on every page of a report.", "checks": "Zoom into the corner you picked on a few pages. The report lists the pages that received the logo.", "faq": [["Which image formats work?", "PNG and JPG. A PNG with a transparent background stays transparent."], ["Can the logo sit in the centre?", "Yes. Pick centre, or any of the four corners, and set a margin."], ["Will it work on landscape or rotated pages?", "Yes. Placement follows how the page looks on screen."]]};
toolGuidance["highlight-text-in-pdf"]={"steps": ["Open your PDF.", "Type the word or phrase to find.", "Pick a colour and whether to match case.", "Highlight and check the matches in the result."], "useCase": "Mark every mention of a name in a contract, flag key terms in a study, or highlight deadlines in a long notice.", "checks": "The report says how many matches were highlighted and on which pages. Scroll the result to see them.", "faq": [["Does it work on scanned PDFs?", "Only if the scan has a text layer. Run OCR first for image-only pages."], ["Is the highlight see-through?", "Yes. It uses multiply blending so the text stays dark and readable."], ["Can I match exact case?", "Yes. Turn on match case to ignore other capitalisation."]]};
toolGuidance["flatten-form-fields"]={"steps": ["Open the filled form.", "Check the field count in the settings.", "Flatten the form.", "Open the result and check every answer is still visible."], "useCase": "Send a completed form that must not be edited, archive a signed application, or make a form print the same everywhere.", "checks": "The report gives the number of flattened fields. Open the result and confirm the fields are no longer clickable.", "faq": [["Will my answers still show?", "Yes. They become part of the page and print as before."], ["Can I undo flattening?", "No. Keep the original fillable file if you may need to edit it."], ["What if my PDF has no form?", "The tool tells you there are no fillable fields and nothing is changed."]]};
toolGuidance["lock-form-fields"]={"steps": ["Open your form.", "Lock the fields.", "Open the result and try to type in a field."], "useCase": "Share a completed form for review, keep prefilled values from being changed by mistake, or hand out a form that only displays data.", "checks": "The report gives the number of locked fields. Try typing into one in a PDF reader.", "faq": [["Is this the same as a password?", "No. Read-only stops normal edits but is not encryption. Use Protect PDF for a password."], ["Can I still copy the values?", "Yes. The values stay readable and copyable."], ["How is it different from flatten?", "Flatten removes the fields. Lock keeps the fields but turns off editing."]]};
toolGuidance["export-pdf-form-data"]={"steps": ["Open a filled PDF form.", "Choose JSON or CSV.", "Export and open the downloaded file."], "useCase": "Move survey answers into a spreadsheet, check what was typed in a long form, or feed form data into another tool.", "checks": "The report gives the number of fields exported. Open the file and compare a few values with the PDF.", "faq": [["Which format should I pick?", "CSV opens in Excel or Sheets. JSON suits developers and scripts."], ["Are checkboxes included?", "Yes. They show as true or false, and radio groups show the selected option."], ["What if there are no fields?", "You get a clear message that the PDF has no fillable form fields."]]};
toolGuidance["extract-pdf-links"]={"steps": ["Open your PDF.", "Pick a plain list or a CSV.", "Extract the links and open the download.", "Check a few links against the pages they came from."], "useCase": "Audit the links in a report before publishing, collect sources from a paper, or find dead links to fix.", "checks": "The report gives the total and the number of unique links. Compare a few entries to the pages named.", "faq": [["Does it find links hidden behind words?", "Yes. It reads the link annotations, so linked words and buttons are included."], ["Are mailto links included?", "Yes, any link with an address is listed, including email links."], ["Why does it say no links were found?", "The PDF may only contain plain text that looks like a URL. Only real clickable links are read."]]};
toolGuidance["extract-pdf-bookmarks"]={"steps": ["Open your PDF.", "Choose text or JSON.", "Export the outline and open the file."], "useCase": "Copy a table of contents into notes, compare outlines between versions, or plan a split by chapter.", "checks": "The report counts the bookmarks. Open the file and check the nesting against the reader side panel.", "faq": [["Is the nesting kept?", "Yes. Text output is indented and JSON output uses nested children."], ["What if there are no bookmarks?", "You get a clear message. Use Add bookmarks to create an outline."], ["Does it give page numbers?", "It lists titles and structure. Page targets are not included."]]};
toolGuidance["pdf-word-counter"]={"steps": ["Open your PDF.", "Run the counter.", "Read the report or download it as a text file."], "useCase": "Check an essay against a word limit, estimate reading time for a report, or see which terms a paper leans on.", "checks": "The report lists totals and a per-page count. A scanned PDF with no text returns a message instead.", "faq": [["Does it count scanned pages?", "Only pages with selectable text. Run Searchable PDF (OCR) first for scans."], ["How is reading time worked out?", "It assumes about 230 words per minute and rounds to whole minutes."], ["Are headers and footers counted?", "Yes, if they are text on the page, they are counted."]]};
toolGuidance["pdf-document-info"]={"steps": ["Open your PDF.", "Run the report.", "Read it on screen or download the text file."], "useCase": "Check who created a file before sharing it, find odd page sizes before printing, or confirm a PDF version for an upload form.", "checks": "The report starts with file size and version. Page sizes are grouped, with a count for each.", "faq": [["Does this change my file?", "No. It only reads the PDF and writes a separate text report."], ["Can it show encrypted file details?", "It reports that the file is encrypted and reads what it can without the password."], ["Does it show hidden metadata?", "It shows the standard info fields: title, author, subject, keywords, creator, producer and dates."]]};
toolGuidance["pdf-to-markdown"]={"steps": ["Open your PDF.", "Convert it.", "Open the .md file and fix any headings that were guessed wrong."], "useCase": "Move a report into a notes app, publish a paper as a web page, or feed clean text to a documentation tool.", "checks": "Skim the first page of the result. The report reminds you that headings come from font size.", "faq": [["How are headings found?", "The tool compares each line to the usual text size. Much larger lines become headings."], ["Are tables and images kept?", "No. Tables come out as text lines and images are skipped."], ["Does it work on scans?", "Only with a text layer. Run OCR first for scanned pages."]]};
toolGuidance["pdf-to-json"]={"steps": ["Open your PDF.", "Choose whether to keep separate lines.", "Export the JSON and open it."], "useCase": "Load page text into a script, build a search index, or prepare a document for another tool.", "checks": "The report gives the page count. Open the file and check a page entry against the PDF.", "faq": [["What does the JSON look like?", "An object with file, pageCount and a pages list. Each page has its number and text."], ["Can I keep line breaks?", "Yes. Turn on separate lines and each page gets a list of lines."], ["Does it include images?", "No. Only text is exported."]]};
toolGuidance["remove-blank-pages"]={"steps": ["Open your PDF.", "Pick how strict the check should be.", "Run it and read which pages were removed.", "Open the result to confirm nothing important was lost."], "useCase": "Clean up a double-sided scan, remove separator sheets, or drop empty pages before printing.", "checks": "The report lists removed page numbers. If nothing is removed or all would go, you get a message.", "faq": [["What counts as blank?", "A page with almost no visible marks. Strict only drops truly empty pages."], ["Will it remove a page with a tiny dot?", "At normal strictness, specks and scan noise are ignored, so yes it may count as blank."], ["Can I preview first?", "Use Find possible blank pages to review, then run this tool."]]};
toolGuidance["crop-pdf-to-content"]={"steps": ["Open your PDF.", "Set the space to keep around the content.", "Choose whether every page shares one crop.", "Crop and check the result."], "useCase": "Remove wide margins from a scan before reading on a phone, trim exported slides, or tighten figures.", "checks": "The report says how many pages were cropped. Scroll the result to check nothing was cut.", "faq": [["Is the cropped area deleted?", "No. The page crop box hides it. Use a flatten tool if you need it gone."], ["Can all pages end up the same size?", "Yes. Turn on one crop for every page."], ["What about pages with no content?", "Blank pages are left as they are."]]};
toolGuidance["add-pdf-attachment"]={"steps": ["Open your PDF.", "Add the files to attach.", "Attach them and download the PDF.", "Open the attachments panel in a reader to check."], "useCase": "Send source data with a report, include a signed scan with a contract, or keep a spreadsheet next to the summary.", "checks": "The report lists each attached file. Use Extract PDF attachments to confirm.", "faq": [["Which files can I attach?", "Any file type, up to 10 files and 20 MB in total."], ["Will the pages change?", "No. Attachments live inside the file, apart from the pages."], ["Can the recipient open them?", "Yes, in the attachments panel of most PDF readers."]]};
toolGuidance["extract-pdf-images"]={"steps": ["Open your PDF.", "Set the smallest image width to keep.", "Extract and open the ZIP.", "Check that the pictures you wanted are there."], "useCase": "Recover photos from a brochure, reuse a chart from a report, or collect scans from a document.", "checks": "The report gives the number of images. File names show the source page.", "faq": [["Which format do I get?", "PNG files, in one ZIP."], ["Why are some pictures missing?", "Pictures smaller than the size filter are skipped. Vector art is not an image."], ["Is quality kept?", "Yes. Images are saved at their stored pixel size."]]};
toolGuidance["pdf-booklet"]={"steps": ["Open your PDF.", "Choose the sheet size and a centre gap.", "Make the booklet.", "Print double-sided on the short edge and fold."], "useCase": "Print a small zine, a wedding programme or a handout as a proper folded booklet.", "checks": "The report gives the sheet count and padding. Check the first two sheets before printing a full run.", "faq": [["How should I print it?", "Double-sided, flipping on the short edge, then fold the stack in half."], ["What if my page count is not a multiple of 4?", "Blank pages are added at the end to fill the last sheet."], ["Can I use A4 or Letter sheets?", "Yes. Each page is scaled to fit its half."]]};
toolGuidance["extract-pages-by-keyword"]={"steps": ["Open your PDF.", "Type the word or phrase.", "Extract and read the kept page numbers."], "useCase": "Pull every page that mentions a client, collect pages about one topic, or find the clauses with a term.", "checks": "The report names the kept pages. Open the result to see the matches.", "faq": [["Is matching case sensitive?", "Only if you turn it on. By default it ignores case."], ["Does it match partial words?", "Yes. It matches any text that contains your phrase."], ["What about scans?", "Run OCR first so there is text to search."]]};
toolGuidance["delete-pages-by-keyword"]={"steps": ["Open your PDF.", "Type the word or phrase.", "Delete and read which pages went."], "useCase": "Strip pages marked Internal, remove cover sheets, or drop pages that mention a retired product.", "checks": "The report lists the removed pages and the pages left.", "faq": [["Can it delete every page?", "No. At least one page must remain."], ["Is it reversible?", "Not in the result file. Keep your original."], ["Does it need exact case?", "Only if you turn on match case."]]};
toolGuidance["extract-emails-phones"]={"steps": ["Open your PDF.", "Choose emails, phone numbers or both.", "Pick a plain list or a CSV and run the tool.", "Skim the list against the document before you use it."], "useCase": "Build a contact list from a directory or brochure, collect the addresses in a signed contract, or check which contact details a document exposes before you share it.", "checks": "The report gives the number of unique values and total mentions. Phone numbers are matched by pattern, so check a few against the page.", "faq": [["Does it work on scanned PDFs?", "Only if the PDF has selectable text. Run Searchable PDF (OCR) first for scans."], ["Why is a number missing?", "Phone numbers vary a lot by country. Only values with 8 to 15 digits are kept, which skips most dates and ids."], ["Are duplicates removed?", "Yes. Each value is listed once with the page of its first mention."]]};
toolGuidance["pdf-page-sizes"]={"steps": ["Open your PDF.", "Choose millimetres, inches or points.", "Pick a plain report or a CSV and run the tool.", "Use the summary to spot pages that do not match."], "useCase": "Find the odd page that prints on the wrong paper, check a file before sending it to a print shop, or confirm a scan came out at the expected size.", "checks": "The summary lists how many pages share each size. A document with one line is uniform.", "faq": [["Does it change my PDF?", "No. It only reads the pages and gives you a report."], ["How are sizes named?", "Pages within 3 points of A3, A4, A5, Letter, Legal or Tabloid get that name. Anything else is Custom."], ["Is rotation included?", "Yes. Sizes are shown as the page looks on screen, and any rotation is listed."]]};
toolGuidance["pdf-text-by-page"]={"steps": ["Open your PDF.", "Choose a ZIP of pages or one file with markers.", "Run the tool and open the download.", "Check that the page count matches your PDF."], "useCase": "Compare two versions of a report page by page, process a long document in pieces, or keep a searchable text copy next to the PDF.", "checks": "The report gives the number of pages exported and how many had no selectable text.", "faq": [["Does it work on scans?", "Only when the PDF has selectable text. Run Searchable PDF (OCR) first for scanned pages."], ["What are the file names?", "page-1.txt, page-2.txt and so on, padded so they sort in order."], ["Is the layout kept?", "Lines are kept in reading order. Columns and tables become plain lines of text."]]};
toolGuidance["set-pdf-open-view"]={"steps": ["Open your PDF.", "Set the start page, zoom and layout.", "Choose a side panel and whether the title shows.", "Save the PDF and open it in a reader to check."], "useCase": "Make a brochure open on the cover at fit-page zoom, a manual open with bookmarks showing, or a deck open in full screen.", "checks": "The report names the start page and zoom you set. Open the saved file in a desktop reader to confirm.", "faq": [["Do all viewers obey these settings?", "Desktop readers such as Acrobat usually do. Browsers and phone apps may ignore some of them."], ["Does it change the pages?", "No. Only the open settings are changed, the pages are untouched."], ["What does the title option do?", "It asks the reader to show the document title in the window bar instead of the file name."]]};
toolGuidance["verify-signature"]={"steps": ["Open the PDF you received.", "Read the integrity result: whether the file still matches its signature, or was changed after signing.", "Read the name the certificate lists and whether it is self-signed. That name is not a verified identity.", "If the file was changed or the signature does not verify, ask the sender for a fresh copy."], "useCase": "Check a signed contract, offer letter, invoice or government form before you rely on it, and catch a file that was edited after it was signed.", "checks": "The result states how much of the file the signature covers, whether the bytes still match, and whether the certificate was valid on the signing date. It also says plainly that the signer identity is not verified against a trusted certificate authority.", "faq": [["Does this prove who signed it?", "No. It proves the file matches its signature and shows the name listed on the certificate. Confirming that name needs a trusted certificate authority chain, which a web page cannot read."], ["What does self-signed mean?", "The certificate signs itself. It still proves the file has not changed since signing, but anyone can create one with any name, so it does not identify the signer."], ["The file says it was changed after signing. Is it unsafe?", "Treat it as unsigned. Ask the sender for the original signed file, or for a new signature on the current version."], ["Why does my file show no signature?", "It may have been printed to PDF or flattened, which removes the signature. Ask for the signed original."]]};

// Guides rewritten in full: a specific first step, the real controls and questions readers ask.
toolGuidance['rotate']={
  steps: [
    'Open one or more PDFs. Every page appears as a thumbnail, in file order, and each one can be turned on its own.',
    'Tap Rotate under a page to turn it 90 degrees clockwise, and tap again for 180. Undo and Redo at the top of the workspace step back if you overshoot.',
    'For a set of pages, open More rotation options and enter positions such as 1, 3-5, or use Rotate all pages 90°. The Rotation menu also sets 0, 90, 180 or 270 degrees for the whole export.',
    'Choose Save rotated PDF, then open the download and check every page you turned, including landscape pages.'
  ],
  useCase: 'Turn a sideways scan upright, fix a page that was photographed the wrong way up, or correct one page inside a document that is otherwise right. Rotation changes the display orientation only, so text, links and page size stay as they were.',
  checks: 'Open the download rather than trusting the workspace preview: a page that needed 180 degrees can look like a 90 degree turn on a square-ish scan. Rotation is stored in the PDF, so readers that respect page rotation show the new orientation; check the file in the reader you send it to.',
  faq: [
    ['Does rotating change the page size?', 'No. The page keeps its width and height and gains a rotation setting that most readers follow. Use Resize when the paper itself has to change.'],
    ['Can I rotate a single page in a long document?', 'Yes. Tap Rotate under that page, or open More rotation options and list its position, such as 12 or 3-5.'],
    ['Is my original file changed?', 'No. The download is a new copy and the file you opened stays as it was.']
  ]
};
toolGuidance['crop']={
  steps: [
    'Open the PDF and choose the page you want to trim. The crop editor shows that page with a frame over the area that will stay.',
    'Drag a corner handle to move that edge, or drag inside the frame to shift the whole area. With a handle focused, the arrow keys move the edge by 1 point and Shift with an arrow moves it by 10.',
    'These edge amounts apply to every page in the file, so look at the page with the smallest margin before you export.',
    'Export, then open the download and check the top, bottom and both sides of the first and last page for text that was cut off.'
  ],
  useCase: 'Remove the wide white border around a scan, trim a printed strip from the bottom of a page, or tighten a slide export so it fills the screen. Cropping sets a smaller visible page area.',
  checks: 'Cropping hides the area outside the new page boundary. The content stays in the file and can still be reached with a reader or a script, so it is not a way to remove something private. Because one set of amounts covers every page, check a page with a narrow margin.',
  faq: [
    ['Does cropping delete the hidden part?', 'No. The page boundary gets smaller, so readers stop showing that area. The content is still in the file; use Redact when it has to be gone.'],
    ['Can different pages be cropped differently?', 'The editor applies one set of edge amounts to every page in the file. Split the PDF first if pages need separate crops, then crop each part.'],
    ['Why is text missing after I cropped?', 'The edge amount was larger than the margin on that page. Reduce the amount, check the page again in the editor, then export.']
  ]
};
toolGuidance['watermark']={
  steps: [
    'Choose one PDF. The tool opens a single file at a time and shows the first page in a live preview.',
    'Type the watermark text, up to 120 characters, or pick DRAFT, CONFIDENTIAL or COPY. Set the opacity, then open Appearance for size, angle, colour and position.',
    'Open Pages to mark every page or list positions such as 1, 3-5. If the PDF has fillable fields, tick Make fields read-only so a field cannot sit on top of the mark.',
    'Check the preview page by page, then choose Download PDF. The text is drawn into the page, so keep the original file if you may need a clean copy.'
  ],
  useCase: 'Mark a draft contract before it goes out for review, stamp a proof as a copy, or put a notice across pages you are circulating. The download is a new file and the original stays unchanged.',
  checks: 'Read the preview on a page you marked and on a page you skipped. Text scales to fit each page, so a long line comes out smaller on a narrow page. A watermark is a visible mark, not protection: anyone with a PDF editor can cover or remove it.',
  faq: [
    ['Can the watermark sit behind the text?', 'No. It is drawn over the page. Lower the opacity when the text underneath has to stay readable.'],
    ['Can I add a logo instead of text?', 'This tool writes text only. Use Add logo to a PDF for a PNG or JPG image.'],
    ['Which pages get the watermark?', 'You choose: all pages, or the positions you list under Pages. The line under the download button says how many pages will be marked.']
  ]
};
toolGuidance['numbers']={
  steps: [
    'Open the PDF. The position grid places the number in a corner, at the middle of an edge or in the centre of the page.',
    'Pick a number format: 1, 2, 3; i, ii, iii; A, B, C; Page 1; or 1 of N. Set the first number when page 1 is not number 1.',
    'Set the text size and the distance from the page edge, then fill Apply to pages if only some pages should be numbered, for example 2-40 to skip a cover.',
    'Export, then check the first page, the last page and any page whose footer already holds text.'
  ],
  useCase: 'Number the pages of a report, add page x of y to a contract, or carry on numbering after a cover page. The numbers are written onto the page, so an existing printed number is not replaced.',
  checks: 'Check that the new number does not land on footer text or a stamp near the edge; move the position or raise the inset. The numbers are fixed text, so a page added later will not renumber the document.',
  faq: [
    ['Can numbering start at a different number?', 'Yes. Set the first number, and leave the cover out under Apply to pages when the count should begin after it.'],
    ['Will it replace numbers already on the page?', 'No. The new number is drawn over the page, so a number printed in the original file stays visible. Remove it in the source document when two numbers would confuse readers.'],
    ['Which pages are numbered?', 'All pages, or the positions you list. Positions in the file can differ from the numbers printed on the page.']
  ]
};
toolGuidance['headers']={
  steps: [
    'Open the PDF. The header row has left, centre and right slots, and the footer row has the same three.',
    'Type into the slots you need. Use {page}, {total} and {date} where the value should change from page to page.',
    'Set the text size, the distance from the page edge and, if only some pages should carry the label, a page range.',
    'Export and check a first page, a last page and a landscape page, where a long line has least room.'
  ],
  useCase: 'Put a document title and page number on every page of a report, add a confidentiality line to the footer, or date a printout. The labels are drawn onto the pages you select.',
  checks: 'Long text can reach the page edge or collide with content already in that corner, so check the narrowest page. Adding a label does not remove a header the original PDF already carries.',
  faq: [
    ['What do {page}, {total} and {date} do?', 'They are replaced with the page number, the total page count and today\'s date when you export.'],
    ['Can the first page have a different header?', 'Not in one pass: the same slots apply to every selected page. Leave the cover out of the range, export it separately with its own label, then combine the two files with Merge PDFs.'],
    ['Does the label print?', 'Yes. It is drawn into the page, so it appears on screen, in print and in every reader.']
  ]
};
toolGuidance['flatten']={
  steps: [
    'Open the PDF and pick a mode. Make form fields read-only keeps text, links and page size; Flatten everything to images rebuilds each page as a picture.',
    'Choose the read-only mode when a filled form should stay fixed but still readable and searchable.',
    'Choose the image mode when a page must not be edited or copied. Pages are rendered at 150 DPI, so text stops being selectable and links and form fields are removed.',
    'Open the download, check a dense page at normal zoom, and in image mode compare small text and the file size with the original.'
  ],
  useCase: 'Send a completed application so nobody can change an answer, archive a signed form as a fixed copy, or make a document print the same everywhere. Read-only mode fixes the fields; image mode fixes the whole page.',
  checks: 'Read-only mode reports how many fields it made read-only and keeps selectable text and page sizes; other annotations stay. Image mode removes selectable text, links and form fields and often makes the file larger, so keep the original when you may need to search or copy from it.',
  faq: [
    ['Which mode should I use?', 'Read-only for a filled form you may still want to read or search. Image mode when the page must not be edited at all.'],
    ['What happens to a signature?', 'A visible signature mark stays on the page in both modes. Flattening changes the file, so a digital signature will no longer match the document; check a signed file with Verify Signed PDF before and after.'],
    ['Will the file get smaller?', 'Not necessarily. Image mode re-renders each page at 150 DPI and often makes the file larger. Use Compress PDF when size is the goal.']
  ]
};

toolGuidance['word']={
  steps: [
    'Open the PDF. Pages with selectable text become editable paragraphs; pages that are only a picture are handled separately.',
    'Run the conversion and read the report: it says how many pages became editable text and how many scans were kept as images.',
    'Download the .docx and open it in Word, LibreOffice or Google Docs. Compare the first page with the original PDF.',
    'Check what a text conversion cannot promise: tables, columns, headers, footnotes and every page that was a scan.'
  ],
  useCase: 'Edit the wording of a contract or report you only have as a PDF, reuse paragraphs in a new document, or hand someone a file they can change. The download is a new .docx and the PDF stays as it was.',
  checks: 'Read the report before you start editing. Fonts the converter cannot match are substituted, and artwork is kept as an image. Text inside a retained page image cannot be edited, so a scanned PDF needs OCR first when you want words.',
  faq: [
    ['Why is my scanned page an image?', 'A scan has no text layer to convert. The page is kept as an image so nothing is lost visually; run Searchable PDF (OCR) first when you need editable words.'],
    ['Are tables converted?', 'Simple tables can come through as tables. Complex or borderless tables and diagrams are kept as region images, so check them in Word.'],
    ['Is the layout identical?', 'No. Page size, page boundaries, font sizes, basic styles and links are kept; exact positions, columns and floating elements are not guaranteed.']
  ]
};
toolGuidance['docx']={
  steps: [
    'Open one .docx file. A .doc file is not accepted, so open it in Word or Google Docs and save a .docx copy first.',
    'Run the conversion and read the warning it returns: the text is rebuilt, images and tables are not carried over.',
    'Download the PDF and compare the first and last page with the Word file, especially any page with a table, image or column.',
    'When the document has to look exactly as it does in Word, use Save as PDF inside Word or Google Docs instead.'
  ],
  useCase: 'Get a readable PDF from a text-heavy Word file when you only need the words: notes, a draft, a plain letter. It is not a way to preserve a designed document.',
  checks: 'The output is a fresh PDF built from the document text. Images are dropped, tables lose their columns and page breaks fall where the text fills a page, so check a page with a table before you send the file.',
  faq: [
    ['Will my images and tables appear?', 'No. This conversion takes the text; images and table structure are not carried into the PDF. Use the PDF export inside Word for a faithful copy.'],
    ['Can I open a .doc file?', 'Only .docx. Open the file in Word or Google Docs and save a .docx copy first.'],
    ['Why did my page count change?', 'The PDF is rebuilt from text, so pages break where the text fills a page rather than where the original document broke them.']
  ]
};
toolGuidance['jpg']={
  steps: [
    'Open the PDF and choose the resolution: 72 DPI for screen, 144 DPI for standard use, 300 DPI for print.',
    'Run the export. Every page is rendered as a JPG at 92 percent quality and packed into one ZIP.',
    'Unzip the download and check the file names, which carry the page number, and the page order.',
    'Zoom in on a page with small text at the resolution you chose before you send the images on.'
  ],
  useCase: 'Post a page in a chat, drop slides into a design tool, or send a preview that cannot be edited as text. Each page becomes its own image.',
  checks: 'Text in a JPG cannot be selected or searched, and links are gone. 72 DPI looks soft when printed, and 300 DPI produces roughly four times the pixels of 144 DPI in a larger ZIP. Check one page at normal viewing size.',
  faq: [
    ['Does the ZIP keep page order?', 'Yes. Files are named by page, so they sort in the order of the document.'],
    ['Which resolution should I choose?', '72 DPI for a quick look on screen, 144 for normal reading, 300 when the image will be printed.'],
    ['Can I get the text back?', 'No. A JPG holds pixels. Keep the PDF, or run OCR on it when you need searchable text.']
  ]
};
toolGuidance['png']={
  steps: [
    'Open the PDF and choose the resolution: 72, 144 or 300 DPI.',
    'Run the export. Each page is rendered to a PNG and added to a ZIP.',
    'Unzip and check a page with fine lines or small type at the size you will use it.',
    'Choose JPG instead when you need smaller files and the page is mostly photographs.'
  ],
  useCase: 'Take a clean image of a diagram, a form or a page of line art, or prepare page images for a slide deck without JPEG artefacts.',
  checks: 'PNG is lossless, so a rendered page stays sharp, but the files are larger than the same page as a JPG. Text is still pixels: nothing in the image can be selected, searched or linked.',
  faq: [
    ['PNG or JPG?', 'PNG for text, diagrams and flat colour. JPG for photos or when the ZIP has to be small.'],
    ['Why is my PNG larger than the PDF?', 'Each page becomes a full bitmap at the resolution you picked. A 300 DPI page is several times heavier than a 72 DPI one.'],
    ['Is the text still searchable?', 'No. The export is a picture of the page.']
  ]
};
toolGuidance['compare']={
  steps: [
    'Add exactly two PDFs. The first is labelled Original, the second Revised.',
    'Create the comparison. Each sheet holds one page from each file, side by side on a landscape page.',
    'Open the result and read across each sheet. A file with fewer pages shows No corresponding page on the extra sheets.',
    'Note the pages you need to change, then edit the source document rather than the comparison PDF.'
  ],
  useCase: 'Check what changed between two drafts of a contract, a proof and its corrected version, or the copy you sent and the one that came back.',
  checks: 'The comparison does not detect or list changes; it puts the pages next to each other so you can see them. Pages are rendered as images, so text in the report cannot be selected or searched.',
  faq: [
    ['Does it list the differences?', 'No. It builds a side-by-side report; reading across each sheet is the comparison.'],
    ['What if the files have different page counts?', 'The report runs to the longer file, and missing pages are marked No corresponding page.'],
    ['Can I compare more than two files?', 'No. Two at a time, original first.']
  ]
};
toolGuidance['metadata']={
  steps: [
    'Open the PDF. The title, author and subject fields show the values the document already carries.',
    'Type the title, author and subject you want a reader to show.',
    'Export, then reopen the download and check the document properties in your PDF reader.',
    'Use Remove metadata instead when the goal is to clear these fields before sharing.'
  ],
  useCase: 'Give a report a real title instead of a file name, put the right author on a document you wrote, or set a subject so a shared file is identifiable in a document library.',
  checks: 'Only the fields you fill are written. Metadata travels with the file and is easy to read, so never put anything private in it, and remember that clearing it is a separate tool.',
  faq: [
    ['Does this remove existing metadata?', 'No. It sets the title, author and subject you enter. Use Remove metadata to clear the fields.'],
    ['Where do I see the result?', 'In the document properties of your PDF reader, usually under File then Properties.'],
    ['Is metadata private?', 'No. Anyone with the file can read it, and some systems index it.']
  ]
};
toolGuidance['encrypt']={
  steps: [
    'Open the PDF. If it already has a password, enter it first so the file can be read.',
    'Type the password you want to set. It must be at least eight characters.',
    'Protect the PDF. The copy is encrypted with AES-256 and named with -protected.',
    'Open the download once and enter the password to confirm it works before you send the file.'
  ],
  useCase: 'Send a statement, a contract or an identity document by email with a password you share separately.',
  checks: 'There is no recovery: a forgotten password means nobody can open the file, including you. The owner password is generated by the tool, so the recipient can open the document but cannot change its permissions. Keep an unprotected original somewhere safe.',
  faq: [
    ['Can I choose which permissions the recipient has?', 'Not here. The tool sets a user password and a generated owner password; there are no copy, print or edit switches.'],
    ['What happens if the password is lost?', 'The file stays locked. Keep the original and the password in a safe place.'],
    ['Why does it refuse my password?', 'It needs at least eight characters.']
  ]
};
toolGuidance['decrypt']={
  steps: [
    'Open the protected PDF. The tool asks for the password it needs to read the file.',
    'Type the current password. A wrong password leaves the file closed, and you can try again.',
    'Export the unlocked copy, which is named with -unlocked.',
    'Open the download and confirm it opens without a prompt, then decide where to keep it.'
  ],
  useCase: 'Remove a password from your own statement or invoice so you can print it, merge it, or file it with other documents.',
  checks: 'The unlocked copy has no protection at all. Anyone who receives it can open it, so send it the way you would send any unencrypted file. Removing a password does not change the text or images inside.',
  faq: [
    ['Can it open a PDF whose password I do not know?', 'No. The tool needs the current password; it does not recover or guess one.'],
    ['Does the content change?', 'No. The same pages are saved without encryption.'],
    ['Is the new file still private?', 'No. Once the password is gone, the file opens for anyone who has it.']
  ]
};

toolGuidance['resize']={
  steps: [
    'Open the PDF and choose a page size: A4, US Letter, or Custom size with your own width and height in millimetres.',
    'Choose the orientation for A4 or Letter, then decide how the page sits on the new sheet: Fit keeps the whole page, Fill crops the visible edges to cover the sheet.',
    'Fill Pages to resize when only some pages should change. A blank field resizes every page, and pages you leave out are copied unchanged.',
    'Export and compare a page with small text before and after, because the whole page is scaled to the new sheet.'
  ],
  useCase: 'Put a mixed set of pages onto A4 for printing, shrink a poster to a sheet your printer handles, or fit a US Letter document into an A4 binder.',
  checks: 'Fit keeps everything and leaves a margin where the shapes differ; Fill covers the sheet and crops the edges, so check the outer text. Resize refuses a PDF with fillable fields: make them read-only in Flatten PDF first, then resize the result. Rebuilt pages lose bookmarks, links and editable fields.',
  faq: [
    ['Does resize change the text?', 'No. Each page is drawn at a new size, so text is scaled rather than reflowed. Small text stays small when a large page shrinks to A4.'],
    ['Why does it ask me to flatten first?', 'A PDF with fillable fields cannot be rebuilt safely. Make the fields read-only in Flatten PDF, then resize that copy.'],
    ['Can I resize only some pages?', 'Yes. List positions such as 1, 3-5 in Pages to resize; the rest are copied unchanged.']
  ]
};
toolGuidance['nup']={
  steps: [
    'Open the PDF and choose how many pages go on each sheet: 2, 4, 6, 9 or 16.',
    'Set the orientation and the margin, which controls the space around the grid.',
    'Export and check small text at print size. Each page is scaled down to fit its cell, with 16 points of padding inside it.',
    'Print one test sheet before a long run, and read across the grid to confirm the order.'
  ],
  useCase: 'Make a compact handout, turn a slide deck into a few sheets, or save paper on a long report that only needs skimming.',
  checks: 'Every page is scaled to fit its cell, so 16 pages per sheet leaves very small text. The rebuilt sheets lose bookmarks, editable fields and links; keep the original when navigation matters.',
  faq: [
    ['Which counts are supported?', '2, 4, 6, 9 and 16 pages per sheet. Other numbers are refused.'],
    ['Does it print double-sided?', 'The tool arranges pages on sheets; the printer decides duplex. Print one test sheet before a long run.'],
    ['Can I add gaps between pages?', 'The margin field sets the space around the grid. The 16-point padding inside each cell is fixed.']
  ]
};
toolGuidance['flip']={
  steps: [
    'Open the PDF and choose the mirror direction: Left to right flips the page horizontally, Top to bottom flips it vertically.',
    'Export the mirrored copy, which is named with -mirrored.',
    'Open the result and read a page with text: mirrored text runs backwards, which is what the operation does.',
    'Use Rotate instead when the page is sideways rather than reversed.'
  ],
  useCase: 'Correct a scan made through the back of a sheet, mirror artwork for a transfer or a print, or fix a page that arrived reversed.',
  checks: 'Every page is rebuilt, so bookmarks, editable fields and links are not carried over. Text and numbers read backwards after a horizontal mirror, so this is for artwork and for correcting reversed scans, not for ordinary documents.',
  faq: [
    ['Will the text still be readable?', 'No. A mirrored page reads backwards; that is what the operation does.'],
    ['Horizontal or vertical?', 'Left to right reverses the page sideways, Top to bottom turns it upside down.'],
    ['Is this the same as rotating?', 'No. Rotate turns the page by 90 degrees; flip reverses it like a mirror.']
  ]
};
toolGuidance['reverse']={
  steps: [
    'Open the PDF. A blank page range reverses the whole document, last page first.',
    'To reverse only part of the file, list the positions to reverse, such as 1, 3-5.',
    'Export and check the first and last page, then the join where the reversed section meets the rest.',
    'Keep the original file: the result is a new PDF with the new order.'
  ],
  useCase: 'Fix a scan that came out backwards, put a document captured last-page-first into reading order, or reverse a section that was scanned in the wrong direction.',
  checks: 'Reversing a range does not move the pages outside it, so a document can end up with two runs in opposite orders. Check the page before and after the reversed block.',
  faq: [
    ['Can I reverse only some pages?', 'Yes. List positions such as 1, 3-5; leave the field blank to reverse everything.'],
    ['Does it change the page content?', 'No. Only the order of the pages changes.'],
    ['What about numbers printed on the pages?', 'They travel with their page, so a reversed document usually shows descending numbers. Use Page numbers to print a fresh sequence.']
  ]
};
toolGuidance['duplicate']={
  steps: [
    'Open the PDF. A blank page range duplicates every page once, so the file doubles in length.',
    'To repeat only some pages, list their positions, such as 4 or 2, 6-7.',
    'Export and check where each copy landed, because a copy sits directly after the page it copies.',
    'Check the page count and the file size before you send it.'
  ],
  useCase: 'Print two copies of a form on one sheet, repeat a cover page in a pack, or give a page a blank back for double-sided printing.',
  checks: 'Duplicating increases the page count and the file size. A copy keeps the content of its original, so any mistake on that page is repeated too.',
  faq: [
    ['Does it duplicate the whole document or one page?', 'Both. A blank range duplicates every page; a listed range duplicates only those pages.'],
    ['Where does the copy appear?', 'Directly after the page it copies.'],
    ['Can I make more than one copy of a page?', 'One copy per run. Run the tool again on the result when you need a third copy.']
  ]
};
toolGuidance['interleave']={
  steps: [
    'Add the PDFs in the order you want their pages woven. The first file supplies the first page of each round.',
    'Run Alternate and Mix. Pages are taken one at a time from each file in turn until the longest file runs out.',
    'Export and read the first few pages to confirm the alternation matches your sources.',
    'Check the join where a shorter file ends, because the remaining pages of the longer file follow in order.'
  ],
  useCase: 'Combine separately scanned fronts and backs into reading order, or put two versions of a document page by page so corresponding pages sit next to each other.',
  checks: 'This is alternation, not merging. Files of different lengths leave the longer one running on its own at the end. Use Merge PDFs when you want one document after another instead of page by page.',
  faq: [
    ['What order do the pages come in?', 'One page from the first file, one from the second, and so on, then the next round.'],
    ['What if one file has fewer pages?', 'The shorter file drops out and the rest of the longer file follows in order.'],
    ['Is this the same as Merge?', 'No. Merge puts one document after another; Alternate and Mix interleaves page by page.']
  ]
};
toolGuidance['split-all']={
  steps: [
    'Open the PDF and note the page count.',
    'Run Split every page. Each page becomes its own single-page PDF inside one ZIP.',
    'Unzip the download, which is named with -pages, and open two or three files to check the order.',
    'If the PDF has fillable fields, make them read-only in Flatten PDF first: the tool refuses to split a fillable form.'
  ],
  useCase: 'Send one page to each person, file single pages separately, or hand out pages that must not travel as one document.',
  checks: 'The ZIP holds one PDF per page, named by page number, and your original stays as it was. Splitting removes nothing from a page, so a page that holds sensitive text still does.',
  faq: [
    ['Why does it refuse my file?', 'It stops on a PDF with fillable fields. Make them read-only in Flatten PDF, then split that copy.'],
    ['Are the files in order?', 'Yes. Each file is named by its page, so they sort in document order.'],
    ['Do I get one PDF or many?', 'Many, in one ZIP. Unzip it before opening a page in a reader.']
  ]
};
toolGuidance['bates']={
  steps: [
    'Open the PDF and type the prefix, such as DOC-, plus a starting reference number.',
    'Set the number of digits, 1 to 12, and an optional suffix. The number is padded with zeros to that width.',
    'Choose the position, text size, distance from the page edge and, when only some pages should be stamped, a page range.',
    'Export and check a first and a last page, plus any page whose edge already carries text.'
  ],
  useCase: 'Give every page of a disclosure or case bundle a unique reference such as DOC-000123, so a single page can be cited and found again.',
  checks: 'The reference is drawn onto the page as text, so every reader shows it. Numbers are fixed at export: adding a page later does not renumber the set, so stamp the final document.',
  faq: [
    ['How is the number formatted?', 'Prefix, then the number padded to the digit count, then the suffix. DOC- with 6 digits gives DOC-000123.'],
    ['How many digits can I use?', '1 to 12. Anything outside that is refused.'],
    ['Can I stamp only some pages?', 'Yes, list positions in the page range; leave it blank for every page.']
  ]
};

toolGuidance['text']={
  steps: [
    'Open the PDF. The tool reads the text layer of every page you have kept in the workspace.',
    'Run the extraction. When no page has selectable text it stops and points you to OCR instead of returning an empty file.',
    'Download the .txt and open it in any text editor. Each page follows the one before it, in reading order.',
    'Check a page with columns or a table: text comes out as lines, so the column order can change.'
  ],
  useCase: 'Move the words of a report into a notes app, feed a script, or keep a plain copy you can search without a PDF reader.',
  checks: 'Only text the PDF already carries is exported, so a scan returns nothing until OCR has run. Layout, images, links and table structure are not preserved, and multi-column pages can come out in a surprising order.',
  faq: [
    ['Why is my file empty?', 'The PDF has no text layer, which is normal for a scan. Run Searchable PDF (OCR) first, then extract again.'],
    ['Does it keep page breaks?', 'Pages follow one another in order. Use Export PDF text by page when you need one file per page.'],
    ['Is formatting kept?', 'No. You get plain text: no headings, bold, columns, images or links.']
  ]
};
toolGuidance['html']={
  steps: [
    'Open the PDF and run the conversion. Each page becomes a section of one HTML file.',
    'Download the .html and open it in a browser to read the result.',
    'Check paragraphs and line breaks, and any page with columns, which comes out as preformatted text.',
    'Keep the PDF for anything visual: images, tables and the original layout are not carried over.'
  ],
  useCase: 'Put the words of a PDF on a web page or into a content system, or read a document in a browser without a PDF plugin.',
  checks: 'The HTML holds escaped text in page sections with line breaks preserved. There are no images, links, fonts or table structure, and text that looks like markup stays text.',
  faq: [
    ['Are images included?', 'No. Only the text layer is written into the HTML.'],
    ['Is the layout kept?', 'Only line breaks. Each page is a section of preformatted text.'],
    ['Can I edit the HTML?', 'Yes. It is a single self-contained file you can open in any editor.']
  ]
};
toolGuidance['epub']={
  steps: [
    'Open the PDF. Add a title and author if you want them inside the EPUB metadata.',
    'Run the conversion. The text of every page becomes part of one chapter, in reading order.',
    'Download the .epub and open it in an e-reader app to check the flow and the contents page.',
    'Check the limits before you rely on it: images, styles and the original page layout are not carried over.'
  ],
  useCase: 'Read a text-heavy PDF on an e-reader at a comfortable size, or hand a long report to someone who reads on a phone.',
  checks: 'The EPUB holds reflowed text with a single contents entry, so bookmarks in the PDF do not become chapters. Scanned pages have no text to reflow.',
  faq: [
    ['Will the images appear?', 'No. The EPUB is built from the text layer only.'],
    ['Does it keep the chapters?', 'No. The pages flow into one document with one contents entry.'],
    ['Why is my EPUB empty?', 'The PDF has no selectable text. Run OCR first.']
  ]
};
toolGuidance['pptx']={
  steps: [
    'Open the PDF and run the conversion. Every page is rendered as an image and placed on its own slide.',
    'Download the .pptx and open it in PowerPoint, Keynote or Google Slides.',
    'Check that the slide order matches the PDF and that each page fits inside its slide without cropping.',
    'Add text boxes and shapes on top when you need to annotate a slide; the page itself stays a picture.'
  ],
  useCase: 'Turn a PDF report into slides you can present and annotate, or drop pages into a deck you are building.',
  checks: 'Slides hold images of the pages, so text inside them cannot be edited or searched. Each page is scaled to fit a 16:9 slide, which leaves a margin on tall pages.',
  faq: [
    ['Can I edit the text on a slide?', 'No. The page is an image. Add a text box over it, or convert the PDF to Word first.'],
    ['Does every page become a slide?', 'Yes, in page order.'],
    ['Why are there margins?', 'Pages are scaled to fit a 16:9 slide without cropping, so a tall page leaves space at the sides.']
  ]
};
toolGuidance['xlsx']={
  steps: [
    'Open a PDF with selectable text and run the conversion.',
    'Download the .xlsx and open it in Excel, LibreOffice or Google Sheets.',
    'Read the report: it gives the row count and how many pages had text to extract.',
    'Compare totals, dates and identifiers with the PDF before you use the sheet.'
  ],
  useCase: 'Get text rows out of a statement or a table you only have as a PDF, then clean them up in a spreadsheet.',
  checks: 'Rows come from text lines split on wide gaps or tabs, so this is heuristic: merged cells, wrapped lines and multi-column layouts need repair by hand, and a number can land in the wrong column.',
  faq: [
    ['Will my table come through perfectly?', 'No. PDFs do not reliably store table structure. Treat the sheet as a starting point and check every row.'],
    ['Why is a row split wrongly?', 'The split follows wide spaces and tabs in the text layer. Edit the cells after import.'],
    ['Does it work on scans?', 'Only after OCR, and the accuracy then depends on the scan.']
  ]
};
toolGuidance['csv']={
  steps: [
    'Open a PDF with selectable text and run the conversion.',
    'Download the .csv and open it in a spreadsheet or a text editor.',
    'Check the number of rows in the report against the pages that had text.',
    'Fix the columns before importing the file anywhere that expects a fixed format.'
  ],
  useCase: 'Move rows of text into a spreadsheet or a script when a CSV is easier to handle than a PDF.',
  checks: 'The CSV is the same heuristic row extraction as the spreadsheet export, written as plain comma-separated text. Check dates, leading zeros and totals by hand, because the split follows gaps in the text layer rather than table borders.',
  faq: [
    ['How are columns decided?', 'Rows are split on two or more spaces or a tab in the text layer, not on table borders.'],
    ['Why do some rows have one column?', 'The page had no wide gaps in its text, so the whole line stayed in one cell.'],
    ['Can I open it in Excel?', 'Yes. It is plain comma-separated text, which Excel, Sheets and Numbers all open.']
  ]
};
toolGuidance['create']={
  steps: [
    'Type or paste your text, or open a UTF-8 text file, in the document box.',
    'Choose A4 or US Letter and a font size between 6 and 36 points.',
    'Create the PDF, then check page breaks and any character the bundled font does not cover.',
    'Download the file, which is named pdf-studio-text.pdf, or keep editing.'
  ],
  useCase: 'Turn notes, a letter or a plain-text export into a PDF you can send, without opening a word processor.',
  checks: 'Text wraps across pages in the bundled Noto Sans font. Formatting from the source is not reconstructed: no bold, headings, tables or images, and a character the font does not cover is reported.',
  faq: [
    ['Can I paste instead of uploading?', 'Yes. Type or paste into the box, or open a UTF-8 text file.'],
    ['Which page sizes are available?', 'A4 and US Letter, with a font size from 6 to 36 points.'],
    ['Why is a character missing?', 'The bundled font does not cover it and the tool reports it. Replace the character, or use a tool that embeds your own font.']
  ]
};
toolGuidance['markdown']={
  steps: [
    'Paste Markdown into the box, or open a .md file.',
    'Create the PDF. Headings from one to three hashes are set larger, list dashes become bullets, and bold markers are removed.',
    'Check the pages: text flows as paragraphs, so tables and code blocks are not rendered as such.',
    'Download the PDF and compare a page with a heading against your source.'
  ],
  useCase: 'Turn a README, notes or a short document written in Markdown into a PDF you can share.',
  checks: 'This is a plain rendering: heading levels one to three are larger, bullets replace dashes, and bold and italic markers are dropped rather than styled. Tables, code fences, links and images are not rendered.',
  faq: [
    ['Are tables rendered?', 'No. Table rows come out as plain text lines.'],
    ['Is bold text bold in the PDF?', 'No. The markers are removed and the words stay plain.'],
    ['Which heading levels are styled?', 'One to three hashes are set at heading size; deeper levels are treated as body text.']
  ]
};

toolGuidance['privacy']={
  steps: [
    'Open the PDF. The scan reads the standard document properties and the selectable text.',
    'Download the JSON report and read its two parts: standardMetadata lists title, author, subject, keywords, creator and producer, and possibleSensitiveText lists anything that looks like a contact detail, card number or ID pattern.',
    'Check the pages yourself. Pattern matching misses things and cannot see inside an image, so the report is a starting point, not a clearance.',
    'Remove what you find with the right tool: Remove metadata for the properties, Redact for text on the page.'
  ],
  useCase: 'Check a file before you send it out, see what a document says about its author, or spot contact details you did not mean to share.',
  checks: 'The report is JSON from pattern matching plus the standard info fields. It does not read inside images, pages without text, or annotations, and a clean report is not proof the file is safe.',
  faq: [
    ['Does it remove anything?', 'No. It reports what it finds; you decide what to remove and with which tool.'],
    ['Why is something missing from the report?', 'Patterns cannot catch everything, and images or scans have no text to read.'],
    ['What does standardMetadata show?', 'Title, author, subject, keywords, creator and producer, as stored in the file.']
  ]
};
toolGuidance['clean']={
  steps: [
    'Open the PDF and run Remove metadata.',
    'The copy clears title, author, subject, keywords, creator and producer, removes the creation and modification dates, and drops the XMP metadata block.',
    'Download the file, which is named with -clean, and check the properties in your reader.',
    'Look at the visible page too: this does not touch text, images, comments or embedded files.'
  ],
  useCase: 'Send a file without your name, software or edit dates in its properties, or strip a template document before passing it on.',
  checks: 'This clears the standard properties, the two date fields and the XMP block. It does not remove annotations, attachments or anything printed on a page, so use Redact for visible content and Remove embedded files for attachments.',
  faq: [
    ['Does it remove comments or highlights?', 'No. Use Remove annotations for those.'],
    ['Will the file look different?', 'No. Only the properties change.'],
    ['Can metadata still be recovered?', 'The standard fields, the dates and the XMP block are gone from the copy. Data hidden elsewhere in the file is outside this tool, so check the result in your reader before sharing.']
  ]
};
toolGuidance['hash']={
  steps: [
    'Open the PDF. The digest is calculated from the exact bytes of the file.',
    'Download the .txt, which holds the file name and the 64-character SHA-256 digest.',
    'Compare it with the hash the sender published, character by character or by pasting both into a diff.',
    'Calculate again after any change: one altered byte produces a completely different digest.'
  ],
  useCase: 'Check that a file arrived unchanged, record a fingerprint of a signed document, or match a download against a published checksum.',
  checks: 'The digest identifies exact bytes, not content: saving the same document in another app changes it. It proves the file matches the one hashed, not who made it.',
  faq: [
    ['What is a SHA-256 hash?', 'A 64-character fingerprint of the file bytes. Two files with the same digest are the same bytes.'],
    ['Can it prove who sent a file?', 'No. It proves the bytes are unchanged; identity needs a signature.'],
    ['Why did the hash change after I saved it?', 'Saving in another app rewrites the file, even when the pages look identical.']
  ]
};
toolGuidance['zip']={
  steps: [
    'Add the PDFs you want in the archive. Their order in the workspace does not change the archive.',
    'Create the ZIP. Files keep their original names, and a repeated name gets a number such as (2) instead of overwriting.',
    'Download documents.zip and unzip it to check every file is there.',
    'Keep the ZIP under the size your email or portal accepts: this packs files and does not compress PDFs.'
  ],
  useCase: 'Send several documents as one attachment, or hand over a set of files that belong together.',
  checks: 'The archive holds the files as they are, so a 40 MB set stays about 40 MB. PDFs are already compressed; use Compress PDF on each file first when size matters.',
  faq: [
    ['Does it reduce the file size?', 'Barely. PDFs are already compressed; use Compress PDF when size matters.'],
    ['What happens to duplicate names?', 'The later file gets a number in its name, so nothing is overwritten.'],
    ['Which files can I add?', 'PDFs. Use another archiver for other file types.']
  ]
};
toolGuidance['grayscale']={
  steps: [
    'Open the PDF and run Grayscale. Every page is rendered as a 150 DPI image and converted to grey.',
    'Download the result and check small text and thin lines, which lose contrast when colour is removed.',
    'Keep the original when you may need the colour version, because the pages become pictures.',
    'Check the file size: image pages can be larger than the PDF you started with.'
  ],
  useCase: 'Prepare a document for a mono printer, cut colour distractions from a scan, or make a set of files look consistent in a pack.',
  checks: 'This rebuilds pages as images at 150 DPI, so selectable text, links and editable forms are removed and the file can grow. Run Compress PDF afterwards when size matters.',
  faq: [
    ['Is the text still selectable?', 'No. The pages become images.'],
    ['Why is the file bigger?', 'Each page is stored as a bitmap at 150 DPI. Run Compress PDF afterwards.'],
    ['Does it change every page?', 'Yes, every page in the workspace. Split the file first when only some pages should change.']
  ]
};
toolGuidance['invert']={
  steps: [
    'Open the PDF and run Invert colours. Every page is rendered as a 150 DPI image with each pixel flipped.',
    'Download the result and check photographs: inverted images look like negatives, which is expected.',
    'Keep the original, because pages become pictures and text stops being selectable.',
    'Check the size, then compress if the image pages are heavier than the original.'
  ],
  useCase: 'Make a dark-friendly copy of a slide or a poster, or look at artwork in negative.',
  checks: 'The operation flips every pixel, so photos become negatives and only text-heavy pages stay readable. Pages are rebuilt as images, which removes selectable text, links and forms.',
  faq: [
    ['Will text still be readable?', 'Black text on white becomes white on black. It reads on screen but prints badly on a mono printer.'],
    ['Is this a dark mode for any PDF?', 'It is a permanent inverted copy, not a viewer setting.'],
    ['Can I undo it?', 'Keep the original. Running it twice gets close, but each pass re-renders the pages at 150 DPI.']
  ]
};
toolGuidance['audio']={
  steps: [
    'Open the PDF. The text of the document is read out loud with your browser voices.',
    'Choose a voice and a speed where the player offers them, then press play.',
    'Pause and resume as you like; the player keeps your place in the document.',
    'For a scan, run Searchable PDF (OCR) first: a page with no text has nothing to read.'
  ],
  useCase: 'Listen to a long report while doing something else, check how a document sounds, or read a page when your eyes are tired.',
  checks: 'Reading uses your device or browser voices, so quality and language depend on what is installed, and some voices need a network connection. Nothing is downloaded as an audio file.',
  faq: [
    ['Does it save an audio file?', 'No. It plays the text; there is no download.'],
    ['Why does it read nothing?', 'The page has no text layer, which is normal for a scan. Run OCR first.'],
    ['Can I change the voice?', 'Yes, where your browser offers a choice. The list is what your device has installed.']
  ]
};
toolGuidance['viewer']={
  steps: [
    'Open the PDF and choose a reading layout: one page at a time, or two pages side by side.',
    'Save the PDF. The choice is written into the file as a viewer preference.',
    'Open the download in a desktop reader to see the layout applied.',
    'Expect some apps to ignore it: browsers and phone viewers often set their own layout.'
  ],
  useCase: 'Make a wide document open two pages at a time, or have a report open one page at a time on a tablet.',
  checks: 'This changes a preference, not the pages. Desktop readers such as Acrobat usually follow it; browsers and phone apps may not, and nothing about the content changes.',
  faq: [
    ['Does it change the pages?', 'No. Only the stored reading preference changes.'],
    ['Why did my reader ignore it?', 'Viewers are free to use their own layout. Desktop apps follow the preference more often than browsers.'],
    ['Can I set the opening page or zoom too?', 'Use Set how a PDF opens for the start page, zoom, layout and side panel.']
  ]
};

toolGuidance['bookmarks']={
  steps: [
    'Open the PDF and type one bookmark per line: the page position, then the title, such as 1 Introduction.',
    'Choose Append to add to the existing outline or Replace to remove it first.',
    'Review the before and after outline in the panel, then export the file, which is named with -bookmarks.',
    'Open the download in a reader that shows outlines, such as a desktop PDF app, and click two entries to check their destinations.'
  ],
  useCase: 'Give a long report or a manual a clickable contents list, or replace an outline that no longer matches the pages.',
  checks: 'Page numbers are positions in the file, which can differ from the numbers printed on the pages. Bookmarks are navigation only: they do not add a printed contents page, and browsers may show the outline differently from desktop readers.',
  faq: [
    ['What format do the lines take?', 'Page position, a space, then the title. One bookmark per line, for example 3 Invoice terms.'],
    ['Append or replace?', 'Append keeps the existing outline and adds to it. Replace removes the old entries first.'],
    ['Why do my bookmarks point at the wrong page?', 'The number is the page position in the file. A cover page shifts every printed number by one.']
  ]
};
toolGuidance['halve']={
  steps: [
    'Open the PDF and look at a page to confirm the content is arranged in left and right halves.',
    'Run the split. Each source page becomes two pages: the left half first, then the right half.',
    'Export the result, which is named with -halves, and read a few pages in order.',
    'Check the page count: it doubles, so a 20 page file becomes 40 pages.'
  ],
  useCase: 'Turn a side-by-side scan of a book spread into single pages, or split a two-up handout into pages that read one at a time.',
  checks: 'Each half is defined by the page boundary, so content that sat outside the visible half is hidden rather than deleted, and anything printed across the middle is cut. Check a page with a wide table before you share the result.',
  faq: [
    ['Does it delete the other half?', 'No. Each half becomes its own page; the original file is untouched.'],
    ['Why is my text cut off at the fold?', 'Content that crossed the middle of the page is split between the two halves.'],
    ['Can I do this on only some pages?', 'The tool splits every page in the workspace. Split the file first if only some pages should be halved.']
  ]
};
toolGuidance['remove-annotations']={
  steps: [
    'Open the original single PDF, before any other change in the workspace.',
    'Run Remove annotations. Comments, highlights, stamps and links are removed from the copy.',
    'Export the file, which is named pdf-studio-clean-annotations.pdf, and check the pages that carried marks.',
    'Confirm the fillable fields are still there if the form matters: they are kept on purpose.'
  ],
  useCase: 'Send a clean copy of a marked-up contract, or strip review comments before publishing a document.',
  checks: 'The report counts the non-form annotations removed. Fillable fields stay, and anything drawn into the page content cannot be removed this way, so check the result before sharing.',
  faq: [
    ['Are form fields removed?', 'No. Only comments, highlights, stamps and links go; fillable fields stay.'],
    ['Does it work on a PDF I already edited in the workspace?', 'It needs the original single PDF. Export other workspace changes first.'],
    ['Can it remove text printed on the page?', 'No. Use Redact for content that must be gone.']
  ]
};
toolGuidance['create-form']={
  steps: [
    'Enter one field label per line in the box, up to 60 labels of 80 characters each.',
    'Add a checkbox where you need one: use the Add checkbox button, then rename its label.',
    'Create the form. The fields are placed on new A4 pages, in English.',
    'Download the file, which is named fillable-form.pdf, fill a field in a reader and check that it saves.'
  ],
  useCase: 'Build a simple questionnaire, a sign-in sheet or an order form you can send as a fillable PDF.',
  checks: 'This creates a new form on new A4 pages; it does not add fields to an existing PDF. Field types are text and checkbox, and labels are English.',
  faq: [
    ['Can I add fields to an existing PDF?', 'No. This makes a new form. Use Fill PDF forms for a document that already has fields.'],
    ['How many fields can I add?', 'Up to 60 labels, each up to 80 characters.'],
    ['Can I use a checkbox?', 'Yes. Add a checkbox line, then rename its label.']
  ]
};
toolGuidance['edit']={
  steps: [
    'Open the PDF, choose Text, Image, Highlight, shape or Link, then click the page where the element should go.',
    'Select the element to set its colour, font, size or position; use the arrow keys to nudge it and the corner handles to resize.',
    'Export the PDF and inspect each added element at normal zoom.',
    'Use Edit existing text when the words already on the page must change, and Redact when something must be removed.'
  ],
  useCase: 'Add a note, a signature image, a highlight or a correction label to a page, or drop a logo onto a cover.',
  checks: 'Everything added here sits on top of the page: whiteout and shapes cover content without removing it, and the text underneath can still be copied. Editing a signed document invalidates its signature.',
  faq: [
    ['Can I change the existing words?', 'Not here. This adds elements over the page; use Edit existing text for supported text objects.'],
    ['Does whiteout remove what is underneath?', 'No. It covers it. Use Redact when content has to be gone.'],
    ['Can I add a link?', 'Yes. Choose Link, place it, then type the address in the element settings.']
  ]
};
toolGuidance['sheet']={
  steps: [
    'Open an .xlsx, .xls or .csv file and pick the sheets to print when the file has more than one.',
    'Run the conversion. Each sheet is laid out on print sheets with the columns that fit the page.',
    'Download the PDF and check the last column of a wide sheet, which may be pushed to another page.',
    'Check any cell that holds a formula: a formula with no stored result cannot show a value.'
  ],
  useCase: 'Print a spreadsheet without opening Excel, or send a PDF of a table that keeps its print layout.',
  checks: 'The PDF is built from print sheets, so a wide table splits across pages and the on-screen layout is not what you get. Formulas without cached values are reported instead of being recalculated.',
  faq: [
    ['Which files can I open?', '.xlsx, .xls and .csv.'],
    ['Why is a column on its own page?', 'The sheet is laid out to fit the paper width, so wide tables continue on the next page.'],
    ['Why is a cell empty?', 'The cell holds a formula with no stored result. Open the file in a spreadsheet app and save it once with values.']
  ]
};
toolGuidance['ebook']={
  steps: [
    'Open an .epub file. The tool reads its package manifest and the text of each chapter.',
    'Run the conversion. The chapters are laid out as flowing text in a new PDF.',
    'Download the PDF and compare the first chapter and a chapter with an image against the original.',
    'Check the limits: images, styles and the original layout are not carried over.'
  ],
  useCase: 'Read an EPUB on a device that only opens PDFs, or keep a printable copy of a book you already own.',
  checks: 'The PDF is rebuilt from the EPUB text, so images and styling are lost and long books reflow over many pages. An EPUB with no package manifest is refused.',
  faq: [
    ['Will the images come through?', 'No. The text is converted; images and styles are not.'],
    ['Why was my file refused?', 'The EPUB has no package manifest, so the tool cannot find its chapters.'],
    ['Does it keep the chapters?', 'The text keeps its order. Chapter headings appear only where the source marked them as text.']
  ]
};
toolGuidance['repair']={
  steps: [
    'Open the PDF that a reader refuses or opens badly.',
    'Run Resave. The tool rebuilds the page tree counts and writes a fresh file.',
    'Download the result and open it in two different readers before you rely on it.',
    'Keep the damaged original: a successful resave is not proof that every page survived.'
  ],
  useCase: 'Rescue a PDF that reports a broken page count or opens with missing pages, so you can at least read or print it.',
  checks: 'This repairs the structure the tool can read. Severely damaged files may not open at all, and a file that opens can still be missing content, so check the page count and the last page against what you expected.',
  faq: [
    ['Can it recover any damaged PDF?', 'No. It repairs the page structure it can read. A file that will not parse cannot be resaved.'],
    ['Does it change the content?', 'No. Pages are copied as they are; only the structure is rebuilt.'],
    ['Why should I check two readers?', 'A repaired file can open in one app and fail in another. Two checks catch that before you send it.']
  ]
};
