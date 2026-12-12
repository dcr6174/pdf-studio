export const officeB26Guides=[
 {
  "tool": "docx-referenced-footnotes-to-text",
  "slug": "export-citations-in-first-reference-order",
  "title": "Export citations in first-reference order",
  "sampleAsset": "/samples/office-b26/editor-source-note-order.docx",
  "sampleLabel": "Download the Office example",
  "input": "Open the Word example and choose Export referenced footnotes. Compare its output with the first and second citation appearances in the source.",
  "expected": "Note 1 (stored ID 7)\nArchive folder A2.\n\nNote 2 (stored ID 4)\nFollow-up interview, 2026.\n",
  "interpretation": "Repeated references to the same stored note produce one entry. Reviewing only the cited material leaves unreferenced draft notes and the document body out of the handoff."
 },
 {
  "tool": "docx-referenced-footnotes-to-text",
  "slug": "carry-a-two-paragraph-note-into-an-editable-handoff",
  "title": "Carry a two-paragraph note into an editable handoff",
  "sampleAsset": "/samples/office-b26/handoff-note-paragraphs.docx",
  "sampleLabel": "Download the Office example",
  "input": "Choose Export referenced footnotes, then download the text. Confirm both sentences and their accents survived in separate paragraphs.",
  "expected": "Note 1 (stored ID 2)\nCafé archive: revisão.\nKeep original spelling.\n",
  "interpretation": "The displayed numbers reflect first-use order, not custom symbols or the formatting a Word reader uses. Reattach the exported note to its relevant passage manually."
 },
 {
  "tool": "pptx-table-to-markdown",
  "slug": "move-the-second-slide-table-into-status-notes",
  "title": "Move the second slide table into status notes",
  "sampleAsset": "/samples/office-b26/status-slide-tables.pptx",
  "sampleLabel": "Download the Office example",
  "input": "Select slide 1 and table 2. Export the table to Markdown and paste the result into a report that supports pipe tables.",
  "expected": "| Owner | State |\n| --- | --- |\n| Ana | Ready |\n| Ivo | Review |\n",
  "interpretation": "Only the selected table is included. Table order is drawing order, not the left-to-right position on screen."
 },
 {
  "tool": "pptx-table-to-markdown",
  "slug": "keep-pipes-and-markup-in-table-cell-text",
  "title": "Keep pipes and markup in table cell text",
  "sampleAsset": "/samples/office-b26/special-markup-table.pptx",
  "sampleLabel": "Download the Office example",
  "input": "Select slide 1, table 1. Check the output text before pasting it into a Markdown preview. The pipe inside the first data cell should not be a column separator.",
  "expected": "| Text | Markup |\n| --- | --- |\n| A \\| B | &lt;img&gt; &amp; \\*stars\\* |\n",
  "interpretation": "Your Markdown reader should treat HTML-looking characters as text, not introduce a new image. PowerPoint fonts, fills and merged cells are not carried over."
 },
 {
  "tool": "xlsx-formulas-to-json",
  "slug": "take-model-formulas-without-cached-cell-results",
  "title": "Take model formulas without cached cell results",
  "sampleAsset": "/samples/office-b26/check-model-formulas.xlsx",
  "sampleLabel": "Download the Office example",
  "input": "Choose worksheet 1 and export JSON. Confirm B2 and D2 both show original stored expressions, including D2, which has no saved result.",
  "expected": "{\n  \"worksheet\": 1,\n  \"formulas\": [\n    {\n      \"cell\": \"B2\",\n      \"formula\": \"=A2*2\"\n    },\n    {\n      \"cell\": \"D2\",\n      \"formula\": \"=SUM(B2:C2)\"\n    }\n  ],\n  \"skipped\": []\n}\n",
  "interpretation": "The JSON contains formulas but no input cells or cached results. Formula expressions can themselves contain sensitive constants or references, so review before sharing."
 },
 {
  "tool": "xlsx-formulas-to-json",
  "slug": "separate-shared-excel-formulas-from-editable-expressions",
  "title": "Separate shared Excel formulas from editable expressions",
  "sampleAsset": "/samples/office-b26/check-shared-and-ordinary-formulas.xlsx",
  "sampleLabel": "Download the Office example",
  "input": "Choose worksheet 2. The ordinary C2 formula is exportable. Confirm both shared records appear as separately skipped addresses without being expanded.",
  "expected": "{\n  \"worksheet\": 2,\n  \"formulas\": [\n    {\n      \"cell\": \"C2\",\n      \"formula\": \"=IF(A2<0,0,A2)\"\n    }\n  ],\n  \"skipped\": [\n    {\n      \"cell\": \"B1\",\n      \"type\": \"shared\"\n    },\n    {\n      \"cell\": \"B2\",\n      \"type\": \"shared\"\n    }\n  ]\n}\n",
  "interpretation": "A shared record can rely on a master expression and address translation. Use Excel if you need fully expanded copy-ready formulas from shared or array regions."
 }
] as const;
