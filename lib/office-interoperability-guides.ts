export const officeInteroperabilityGuides=[
 {
  "tool": "pptx-speaker-notes-export",
  "slug": "reuse-facilitator-cues-in-a-run-sheet",
  "title": "Reuse facilitator cues in a separate run sheet",
  "sampleAsset": "/samples/office-presenter-cues-v1.pptx",
  "sampleLabel": "Download office-presenter-cues-v1.pptx",
  "input": "Choose the sample deck, extract notes, then download the editable text.",
  "expected": "Slide 1\nHand out cards.\nAllow two minutes.\n\nSlide 2\nCollect the blue cards.\n",
  "interpretation": "The 2-slide export preserves the note paragraphs. It does not reproduce the slide design or include general slide text."
 },
 {
  "tool": "pptx-speaker-notes-export",
  "slug": "check-hidden-slide-notes-before-sharing",
  "title": "Find forgotten notes on a hidden backup slide",
  "sampleAsset": "/samples/office-hidden-notes-v1.pptx",
  "sampleLabel": "Download office-hidden-notes-v1.pptx",
  "input": "Choose the reordered deck and extract notes. Review the slide markers before sending the presentation.",
  "expected": "Slide 1\n[No supported speaker notes]\n\nSlide 2 [hidden]\nArchive café agenda.\n",
  "interpretation": "The visible opening slide has no notes. The hidden slide does. The slide deck itself has not been changed; remove text in your presentation editor if needed."
 },
 {
  "tool": "docx-hyperlink-inventory",
  "slug": "compare-two-word-links-with-identical-labels",
  "title": "Compare two destinations with identical visible link text",
  "sampleAsset": "/samples/office-redirect-review-v1.docx",
  "sampleLabel": "Download office-redirect-review-v1.docx",
  "input": "Choose the supplier handover DOCX, list link destinations and download the JSON report.",
  "expected": "{\n  \"scope\": \"Main document body: explicit hyperlink elements only\",\n  \"count\": 2,\n  \"links\": [\n    {\n      \"bodyBlock\": 1,\n      \"kind\": \"external\",\n      \"target\": \"https://supplier.example/old\"\n    },\n    {\n      \"bodyBlock\": 2,\n      \"kind\": \"external\",\n      \"target\": \"https://supplier.example/new\"\n    }\n  ]\n}\n",
  "interpretation": "The two instances of Supplier portal go to different stored addresses. No destination was opened or verified."
 },
 {
  "tool": "docx-hyperlink-inventory",
  "slug": "distinguish-word-bookmarks-from-unresolved-links",
  "title": "Separate an internal bookmark from an unresolved link",
  "sampleAsset": "/samples/office-bookmark-links-v1.docx",
  "sampleLabel": "Download office-bookmark-links-v1.docx",
  "input": "Choose the sample agenda and list the explicit hyperlink elements.",
  "expected": "{\n  \"scope\": \"Main document body: explicit hyperlink elements only\",\n  \"count\": 2,\n  \"links\": [\n    {\n      \"bodyBlock\": 1,\n      \"kind\": \"bookmark\",\n      \"anchor\": \"appendixA\"\n    },\n    {\n      \"bodyBlock\": 2,\n      \"kind\": \"unresolved\"\n    }\n  ]\n}\n",
  "interpretation": "The first pointer names a bookmark; the audit does not determine whether it exists. There is no linked address for the second pointer."
 },
 {
  "tool": "xlsx-stored-values-to-csv",
  "slug": "move-one-worksheet-with-commas-and-blanks-to-csv",
  "title": "Move one worksheet to CSV without shifting empty columns",
  "sampleAsset": "/samples/office-contact-export-v1.xlsx",
  "sampleLabel": "Download office-contact-export-v1.xlsx",
  "input": "Choose the sample Contacts workbook, leave Worksheet number at 1 and select Export stored values.",
  "expected": "Name,,Unit\r\n,,\r\n\"Rowe, Casey\",,Café\r\n",
  "interpretation": "The missing column and row are still present, and the comma in the contact name is quoted. This export does not change the original workbook."
 },
 {
  "tool": "xlsx-stored-values-to-csv",
  "slug": "export-cached-totals-from-a-second-xlsx-worksheet",
  "title": "Take a snapshot of saved totals from a second worksheet",
  "sampleAsset": "/samples/office-cached-totals-v1.xlsx",
  "sampleLabel": "Download office-cached-totals-v1.xlsx",
  "input": "Choose the sample workbook, set Worksheet number to 2, and export the stored values.",
  "expected": "Price,Marked\r\n-2.5,TRUE\r\n",
  "interpretation": "The stored cached formula result is −2.5, not the formula itself. Cached totals can be stale; recalculate beforehand if you need up-to-date numbers."
 }
] as const;
