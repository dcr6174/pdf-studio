export const docxStructuredGuides=[
 {tool:'docx-structured-to-pdf',slug:'print-a-word-shift-handover-table',title:'Export a shift handover with its inventory table',
  sampleAsset:'/samples/word-shift-handover-v1.docx',sampleLabel:'Download shift handover DOCX',
  input:'Open the sample and keep Follow document for paper size. It is a one-section, portrait Letter document. The first row of its two-column table is marked as a header in the Word table settings. The supply-check time is bold within a regular paragraph.',
  expected:'One 612 × 792 pt page. Shift handover appears as a larger heading; 08:30 is bold and searchable. The Item and Count cells sit in distinct columns over the Sealed kits / 12 and Spare tags / 4 rows. Numbers confirmed. is right-aligned below the table.',
  interpretation:'Open the PDF and search for Sealed kits, then read across its row to verify the count is 12. This is a reflowed handover, not a screenshot: the tool uses equal column widths, Helvetica and its own spacing. Do not rely on original Word colors or visual spacing.'},
 {tool:'docx-structured-to-pdf',slug:'keep-a-word-workshop-checklist-on-its-own-pdf-page',title:'Keep a workshop checklist on its own printed page',
  sampleAsset:'/samples/word-workshop-checklist-v1.docx',sampleLabel:'Download workshop checklist DOCX',
  input:'Open the landscape Letter workshop sample and choose A4. The Room reset heading in the sample has the Word paragraph setting Page break before, not a pile of blank lines. The title paragraph is centered and the checklist uses italic type for one phrase.',
  expected:'Two landscape A4 pages (about 842 × 595 pt each). Workshop overview is centered on page 1. Room reset begins page 2. Return borrowed tools is italic and café remains searchable with the accent.',
  interpretation:'Print page 2 alone as the room reset handout. Verify the page thumbnails as well as the paper size before printing. This tool handles a single uniform section and explicit breaks; use Word’s export if your document has mixed orientations, pictures, or precise typography.'},
] as const;
