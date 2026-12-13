export const pdfSearchabilityGuides=[
 {tool:'pdf-searchability-check',slug:'spot-a-page-without-searchable-text-in-a-mixed-pdf',title:'Spot a page without text in a mixed PDF',
  setupTitle:'Try the fictional three-page document',input:'Select Try sample. The first page has a sentence stored as text, the second has only a drawn panel, and the third has a panel with a short heading.',
  expected:'Page 1 shows Text found. Page 2 shows No text found. Page 3 shows Little text. Pages to review reads 2–3.',
  steps:['Check the page list before running OCR. A page with no text might also be blank or contain only artwork.','Download the CSV if you need to share just the page numbers and status, without sharing the PDF or its text.'],
  interpretation:'A count of zero means this browser could not extract any letters or digits from that page. It does not establish why.'},
 {tool:'pdf-searchability-check',slug:'check-a-scan-with-only-a-searchable-cover-heading',title:'Check a scan with only a searchable cover heading',
  setupTitle:'Make a scan with a short heading',input:'Put a screenshot containing several lines of text on a slide. Add a real text box reading Cover, then export the slide as a one-page PDF. Choose that PDF.',
  expected:'The report shows 5 extractable letters and Little text on page 1, rather than treating the screenshot text as searchable.',
  steps:['Select Choose PDF and open your test PDF. Compare the page’s visible text with the reported letter count.','Try finding a word from inside the screenshot in a PDF reader. If it cannot find the word, review OCR options for that page.'],
  interpretation:'A few searchable letters can come from a header or footer, even if the rest of the page is an image. The check measures extractable text, not OCR accuracy.'},
];
