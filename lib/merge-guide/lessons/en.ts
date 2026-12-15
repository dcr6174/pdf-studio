import type { Book, Labels } from './types';
export const labels: Labels = {
  by: 'By PDF Studio',
  updated: 'Updated',
  toolLanguage: '',
  otherLanguage: '',
  download: 'Download',
  limits: 'Know the limits',
  tipsTitle: 'Practical tips',
  faqTitle: 'Questions',
  privacy: 'Privacy and local storage',
  keep: 'Keep your original files.',
  top: 'Back to top',
  reset: 'Reset',
  header: {
    learn: 'Learn',
    language: 'Language',
    theme: 'Dark mode',
    saved: 'Saved language',
    contents: 'In this guide',
    outline: [
      'Three steps',
      'Worked example',
      'Quick practice',
      'Check the result',
      'Practical tips',
      'Questions',
    ],
  },
  player: {
    play: 'Play',
    pause: 'Pause',
    replay: 'Replay',
  },
  checkTitle: 'Check the result',
  more: 'Read next',
  correct: 'Exactly.',
  retry: 'Try another answer. Look at the example above for a clue.',
  sample: 'Download the practice file and follow the steps above.',
  result: 'Reference output',
};
export const lessons: Book = {
  split: {
    topic: 'Split PDF',
    headline: 'How to save just the PDF pages you need',
    summary:
      'Send a two-page chapter without sharing the whole handbook. Learn how a cover changes the page numbers to enter in Split PDF.',
    action: 'Open Split PDF',
    tags: ['Page ranges', 'Extract pages'],
    steps: [
      [
        'Find the chapter',
        'Open the sample in Split PDF. Count the cover as position 1 and the contents as position 2. The chapters start at positions 3 and 4.',
      ],
      [
        'Enter the range',
        'In “Pages to extract”, type 3-4 with a short hyphen. Under “Save extracted pages as”, choose “One PDF”.',
      ],
      [
        'Save the extract',
        'Select “Extract selected pages” and download the file. Open it in a fresh tab and compare it with the reference below.',
      ],
    ],
    example: 'Two chapters from a handbook',
    explanation:
      'The printed chapter numbers start at 1. The PDF viewer counts two earlier pages. The saved file should start with Chapter 1 and end with Chapter 2.',
    story: [
      'A quick way to catch a mistake',
      'If the contents page appears first, the selection started too early. Go back to the original and match the thumbnails to the chapter headings.',
    ],
    question: 'Which range keeps both chapters together?',
    choices: ['1-2', '3-4', '2-3'],
    answer: 1,
    reason: 'The first two positions belong to the cover and contents.',
    check:
      'Count two pages. Check the first heading and the last line. Look for missing footnotes that might continue onto a later page.',
    limit:
      'A blank range can include the entire file. Enter a range before exporting a document with private pages.',
    tips: [
      'Use a comma between separate positions.',
      'Keep an original copy of filled forms.',
      'Name the extract after the chapter so you can recognise it later.',
    ],
    faq: [
      [
        'Can I keep positions 1 and 4?',
        'Enter 1,4 and select One PDF. Reopen the download and confirm both pages are present.',
      ],
      [
        'Why do I still see the original?',
        'The tool creates a separate file. Open the download from your browser’s downloads list.',
      ],
    ],
  },
  compress: {
    topic: 'Compress PDF',
    headline: 'How to fit a PDF under an upload limit',
    summary:
      'A smaller application file still needs legible marks, dates and stamps. Try a size target, then compare the result with the original.',
    action: 'Open Compress PDF',
    tags: ['Size limits', 'Image quality'],
    steps: [
      [
        'Read the limit',
        'Check the portal’s units and the size of the original PDF. If a 200 KB limit already fits, keep the original.',
      ],
      [
        'Start with Balanced',
        'Choose Balanced for a first pass. Open “Optional size limit” and type the target in KB. For fine print, try Keep quality first.',
      ],
      [
        'Compare both copies',
        'Run compression and read the reported size. Zoom in on a stamp or small number. Try Smaller file from the original only if needed.',
      ],
    ],
    example: 'When six pages barely shrink',
    explanation:
      'The six-page sample is about 4 KB. The saved reference is the same size. It already consists largely of compact text, so there is little to gain.',
    story: [
      'A stamp is a useful test',
      'On your own scan, compare the smallest date at the same zoom in both files. A readable date matters more than a few extra KB saved.',
    ],
    question: 'A portal accepts up to 200 KB. Which file should you send?',
    choices: ['210 KB, clear', '90 KB, blurred', '185 KB, clear'],
    answer: 2,
    reason: 'The last copy meets the limit and keeps the details legible.',
    check:
      'Reopen the download. Confirm its actual size, all six sample pages and the digits on the first page.',
    limit:
      'A target is a best effort. Stronger settings can flatten text or links. Test search and links if they matter.',
    tips: [
      'Save the original before experimenting.',
      'Remove unnecessary pages first.',
      'Avoid repeated compression of a scan.',
    ],
    faq: [
      [
        'Why did the size stay the same?',
        'Simple text PDFs often have little left to compress. Keep the smaller readable copy.',
      ],
      [
        'What if the result is still too large?',
        'Try a smaller setting on the original or split the document if the portal accepts multiple files.',
      ],
    ],
  },
  word: {
    topic: 'PDF to Word',
    headline: 'How to turn PDF text into an editable Word file',
    summary:
      'Bring paragraphs from a PDF into a DOCX you can edit. Check the reading order and catch numbers that moved during extraction.',
    action: 'Open PDF to Word',
    tags: ['Text extraction', 'DOCX'],
    steps: [
      [
        'Try selecting a line',
        'Try copying a sentence. For a photo-only page, leave text recognition on Automatic and select the recognition language that matches the scan.',
      ],
      [
        'Convert the text',
        'Choose “Editable document” and select “Convert to Word”. Download the DOCX. “Page appearance” creates pictures of the pages, so their text cannot be edited.',
      ],
      [
        'Read it in Word',
        'Open the DOCX and compare the first and last paragraphs. Check columns, lists and number groups before editing.',
      ],
    ],
    example: 'Find a number after conversion',
    explanation:
      'Convert the sample and search the DOCX for 1234567890. Then look for WORD-1 and WORD-6. Compare their order with the supplied document.',
    story: [
      'When columns get mixed',
      'Read across a line in the PDF, then read the same line in Word. If the next sentence belongs to a different column, move the paragraphs before sharing.',
    ],
    question: 'What should you try first on a photo-only scan?',
    choices: ['Recognise text with OCR', 'Rename it .docx', 'Increase zoom'],
    answer: 0,
    reason: 'OCR supplies text the converter can read. Proofread the result.',
    check:
      'Check that the digits are editable, that each page marker appears once and that the paragraphs read in order.',
    limit:
      'Text extraction cannot guarantee the original fonts, tables, columns or pictures. Keep the PDF for visual reference.',
    tips: [
      'Check decimal points separately.',
      'Watch for repeated page headers.',
      'Use Word styles to rebuild headings.',
    ],
    faq: [
      [
        'Can I edit a scanned invoice this way?',
        'Run OCR first. Check the amounts against the scan before using the text.',
      ],
      [
        'Will tables stay aligned?',
        'Cells may appear as lines of text. Rebuild important tables and verify each row against the PDF.',
      ],
    ],
  },
  docx: {
    topic: 'Word to PDF',
    headline: 'How to save a Word document as a PDF',
    summary:
      'Make a PDF from the text of a DOCX letter. Review page breaks, names and the final line before sending it.',
    action: 'Open Word to PDF',
    tags: ['DOCX', 'Page breaks'],
    steps: [
      [
        'Prepare the document',
        'Save the finished text as a .docx file. Resolve comments and tracked changes in the original editor before conversion.',
      ],
      [
        'Create the PDF',
        'Choose the DOCX in Word to PDF and start the conversion. Save the new PDF alongside the source.',
      ],
      [
        'Read across page breaks',
        'Open the PDF. Compare headings with their paragraphs and check the final line of each page against Word.',
      ],
    ],
    example: 'Follow two headings',
    explanation:
      'The practice file begins with “Alpha chapter”. A line about PDF Studio follows. Look for “Delta chapter” after that sentence in the PDF.',
    story: [
      'A letter that grew to two pages',
      'If a closing line sits alone on a second page, shorten the spacing in the source or use the original editor’s PDF export for exact layout.',
    ],
    question: 'Which source fits this text conversion best?',
    choices: ['A complex brochure', 'A simple DOCX letter', 'A scanned JPG'],
    answer: 1,
    reason: 'A text letter relies on reading order more than positioned artwork.',
    check:
      'Compare the names, dates and paragraph order with the original. Make sure the final heading and last sentence appear.',
    limit:
      'This conversion focuses on text. Letterheads, graphics, tables and exact page breaks may change or disappear.',
    tips: [
      'Keep the editable DOCX.',
      'Use short, clear paragraphs.',
      'Check punctuation in names with accents.',
    ],
    faq: [
      [
        'Will an older .doc file work?',
        'Save a fresh .docx copy in your word processor first. Changing the extension alone does not convert the file.',
      ],
      [
        'How do I keep a designed résumé intact?',
        'Use the PDF export in the application that created the résumé, then inspect the result on another screen.',
      ],
    ],
  },
  images: {
    topic: 'JPG to PDF',
    headline: 'How to turn receipt photos into one PDF',
    summary:
      'Put two JPG receipts in date order and send a single PDF. Keep the totals readable and the paper edges in view.',
    action: 'Open JPG to PDF',
    tags: ['Receipt photos', 'Page order'],
    steps: [
      [
        'Choose the photos',
        'Download both sample JPGs or take one clear photo of each receipt. Include the date, shop name and bottom edge.',
      ],
      [
        'Arrange the pages',
        'Add both JPGs and check the thumbnails. Rotate sideways photos. Drag receipt 01 ahead of receipt 02. On a phone, hold the photo before dragging.',
      ],
      [
        'Export and inspect',
        'Create the PDF and download it. Open both pages on your phone and zoom in on the smallest amounts.',
      ],
    ],
    example: 'Two purchases in one claim',
    explanation:
      'Receipt 01 shows 120.00 and receipt 02 shows 85.00. The finished PDF should have two pages, with the 120.00 purchase first.',
    story: [
      'A missing decimal changes the claim',
      'A fold or flash reflection can hide the decimal point. Retake a blurred photo before converting. Zooming in cannot restore missing detail.',
    ],
    question: 'The first page shows 85.00. What needs changing?',
    choices: ['PDF name', 'Page size', 'Photo order'],
    answer: 2,
    reason: 'Move receipt 01 ahead of receipt 02 and export again.',
    check: 'Read the date, merchant and total on each page. Check all four edges and count two pages.',
    limit: 'The PDF contains photographs. Use OCR separately if you need searchable receipt text.',
    tips: [
      'Use indirect light.',
      'Hold the phone parallel to the receipt.',
      'Name photos 01 and 02 before choosing them.',
    ],
    faq: [
      [
        'Can I combine more than two receipts?',
        'Add the other JPG files and check the full order before export.',
      ],
      [
        'Why does a receipt look sideways?',
        'Some photos store rotation separately. Rotate the source, save a copy and check the preview again.',
      ],
    ],
  },
  jpg: {
    topic: 'PDF to JPG',
    headline: 'How to save PDF pages as JPG images',
    summary:
      'Export a multi-page PDF as a ZIP of individual pictures. Choose a resolution that keeps captions readable without making the images awkward to share.',
    action: 'Open PDF to JPG',
    tags: ['Resolution', 'ZIP files'],
    steps: [
      [
        'Choose a PDF',
        'Open the six-page sample. Decide whether you need the whole document or just a few pages. Extract a smaller PDF first if needed.',
      ],
      [
        'Pick a resolution',
        'Start with a screen-friendly setting for messages. Choose a higher resolution when small labels need extra detail.',
      ],
      [
        'Unpack the ZIP',
        'Export and download the archive. Extract its contents, then open the individual JPG files in page order.',
      ],
    ],
    example: 'Check six page images',
    explanation:
      'Find JPG-1 on the first image and JPG-6 on the last. You should have six separate pictures. Compare the row of digits at actual size.',
    story: [
      'When only one page is needed',
      'To send page 3 alone, extract position 3 into a new PDF first. Convert that file and share just the resulting picture.',
    ],
    question: 'Where are the individual pictures after export?',
    choices: ['Inside the ZIP', 'In the source PDF folder automatically', 'In a DOCX'],
    answer: 0,
    reason: 'Extract the downloaded archive to see a separate JPG for each page.',
    check:
      'Count the images and zoom in on a caption. Confirm that corners, page numbers and small symbols are visible.',
    limit: 'JPG turns text into pixels. Search, copying, clickable links and form fields stay with the PDF.',
    tips: [
      'Keep the source for printing.',
      'Check the file size before messaging.',
      'Avoid repeatedly saving the JPG.',
    ],
    faq: [
      [
        'Why is my download a ZIP?',
        'The archive keeps multiple page images together. Use Extract or Unzip in your file manager.',
      ],
      [
        'Can I improve a blurry original?',
        'A higher resolution helps sharp PDF text. A low-detail scan still needs a better source.',
      ],
    ],
  },
  edit: {
    topic: 'Edit PDF text',
    headline: 'How to fix a phone number in a PDF',
    summary:
      'Correct a digit in existing PDF text. Keep the edit short, then check the line at normal size and up close.',
    action: 'Open Edit PDF Text',
    tags: ['Typos', 'Font spacing'],
    steps: [
      [
        'Find editable text',
        'Open an unsigned copy in the text editor. Select the existing text object containing the number. Scanned images need a different workflow.',
      ],
      [
        'Change one digit',
        'Keep the rest of the line intact. Replace the final digit, then preview the change. Use characters that fit the available font.',
      ],
      [
        'Export a new copy',
        'Click another text line to keep the change. Choose “Download PDF”, open the new file and inspect the edited line and neighbouring characters.',
      ],
    ],
    example: 'From 7890 to 7891',
    explanation:
      'On page 1 of the sample, find the line ending in 1234567890. Change only the last 0 to 1. The full number should read 1234567891.',
    story: [
      'The last digit fits, but does it match?',
      'Compare its baseline and weight with the digits next to it. A similar width reduces the risk of overlap.',
    ],
    question: 'Which replacement keeps the same length as 7890?',
    choices: ['78901', '7891', '789'],
    answer: 1,
    reason: 'Only the final digit changes and the four positions stay occupied.',
    check:
      'Read the whole number aloud. Search for the old value on the edited page and inspect the new line at high zoom.',
    limit:
      'A text edit is unsuitable for hiding sensitive information. Use proper redaction for confidential content.',
    tips: [
      'Work on an unsigned copy.',
      'Change one text object at a time.',
      'Return to the source for a full paragraph rewrite.',
    ],
    faq: [
      [
        'Why can’t I select the line?',
        'It may be an image or outlined lettering. Look for the original editable document or use OCR to recover text.',
      ],
      [
        'Will a longer sentence fit?',
        'Long lines can wrap automatically. Check the next line for overlaps. For a large rewrite, edit the original document.',
      ],
    ],
  },
  sign: {
    topic: 'Sign PDF',
    headline: 'How to sign a PDF without printing it',
    summary:
      'Place a visible signature on the correct page, add a date where needed and verify the saved PDF before sending it.',
    action: 'Open Sign PDF',
    tags: ['Signature placement', 'Date'],
    steps: [
      [
        'Find the signature line',
        'Open the PDF and find the right page. Select “Create signature”. To type a signature, enter a name in the dialog.',
      ],
      [
        'Prepare a signature',
        'You can also draw or upload a signature. Choose “Use signature”, then “Place signature” if shown. Tap the page where it should go and adjust its size.',
      ],
      [
        'Save the signed copy',
        'Add initials or a date only where requested. Choose “Sign PDF” and reopen the downloaded copy.',
      ],
    ],
    example: 'Practise without personal details',
    explanation:
      'Use the sample and type the fictional initials A.B. Place them in the blank area on page 2, below SIGN-2. Keep page 1 clear.',
    story: [
      'Check the page after scrolling',
      'Zoom out and look at the page marker again. An empty area on the next page can look almost identical to the intended one.',
    ],
    question: 'Where should the practice initials appear?',
    choices: ['Page 1', 'Every page', 'Page 2 only'],
    answer: 2,
    reason: 'The sample asks for one placement below SIGN-2.',
    check:
      'Reopen the export. Confirm the mark appears once, is fully visible and leaves the printed text readable.',
    limit:
      'This adds a visual signature. If the recipient requires a certificate-based digital signature, check their required signing method.',
    tips: [
      'Finish text edits first.',
      'Leave space for the date.',
      'Store the unsigned original separately.',
    ],
    faq: [
      [
        'Can I use an image of my signature?',
        'Choose upload in the signature dialog. Inspect the image edges and background before confirming.',
      ],
      [
        'Can I move a misplaced mark?',
        'Adjust it in the workspace before export. For a saved copy, start again from the unsigned original.',
      ],
    ],
  },
  remove: {
    topic: 'Delete PDF pages',
    headline: 'How to remove unwanted pages from a PDF',
    summary:
      'Remove a duplicate or blank page without disturbing the rest of the document. Verify the pages on either side of the gap.',
    action: 'Open Delete PDF Pages',
    tags: ['Thumbnails', 'Page count'],
    steps: [
      [
        'Identify the page',
        'Open the sample and find ORGANIZE-3 in the third thumbnail. Note the pages immediately before and after it.',
      ],
      [
        'Remove one thumbnail',
        'Click the preview or tick “Select page 3”. Confirm only that page is selected. If you picked the wrong one, click it again to clear the selection.',
      ],
      [
        'Save the shorter PDF',
        'Choose “Delete pages & download” and download the result. Compare the first, last and neighbouring pages with the original.',
      ],
    ],
    example: 'Six pages become five',
    explanation:
      'Remove only page 3. The source labels should now read 1, 2, 4, 5, 6. The third position in the new file shows ORGANIZE-4.',
    story: [
      'Watch the gap close',
      'After deletion the following pages move up. Use their contents to identify another unwanted page before deleting it.',
    ],
    question: 'Which original page follows page 2 now?',
    choices: ['4', '3', '5'],
    answer: 0,
    reason: 'Page 3 was removed. The next surviving page carries the label 4.',
    check:
      'Count five pages, confirm ORGANIZE-3 is gone and make sure the final page still reads ORGANIZE-6.',
    limit: 'Deleting removes an entire page. For a private number on a page you need to keep, use redaction.',
    tips: [
      'Keep at least one page.',
      'Count the selected pages before confirming.',
      'Check both sides of a scanned sheet.',
    ],
    faq: [
      [
        'Will printed page numbers change?',
        'The PDF positions change. Numbers already printed on the pages remain part of the content.',
      ],
      [
        'Can I keep only a few pages instead?',
        'Use Split PDF and enter the positions you want to keep. This is easier for a long document.',
      ],
    ],
  },
};
