export const docxPageSetupGuides=[
 {tool:'docx-page-setup-audit',slug:'spot-mixed-word-paper-sizes-before-printing',title:'Find mixed A4 and Letter settings before printing a Word packet',
  sampleAsset:'/samples/word-mixed-page-shapes-v1.docx',sampleLabel:'Download mixed-paper DOCX',
  input:'The onboarding packet starts with portrait front matter and ends with a wide rota. Choose the sample DOCX, then select Check page setup. Read the section list in order, rather than trusting the first paper size that Word displays. Download the report if you are asking another editor to verify the section settings.',
  expected:'Section 1 is 210.01 × 297 mm A4 portrait with 25.4 mm margins. Section 2 is 279.4 × 215.9 mm US Letter landscape with 12.7 mm top and bottom margins. The result flags mixed page sizes and reports one explicit page break marker.',
  interpretation:'If the print run must be A4 only, check the Section 2 page settings in Word and decide whether to keep its landscape orientation or scale the rota. Reopen Print Preview after changing it. The audit reads stored sizes; the printer or app can still scale or substitute paper.'},
 {tool:'docx-page-setup-audit',slug:'review-word-booklet-gutter-and-chapter-breaks',title:'Check a booklet’s stored gutter and forced chapter starts',
  sampleAsset:'/samples/word-booklet-margins-v1.docx',sampleLabel:'Download booklet DOCX',
  input:'Open the A5 sample and check how its document settings and section settings work together. Inspect the stored left and right margins, gutter, mirror flag and column count. The second paragraph has Page break before enabled; the third sets the same setting off explicitly.',
  expected:'One 148.01 × 210.01 mm A5 portrait section, mirrored margins on, gutter at top off, stored left margin 24.99 mm, right margin 14.99 mm, gutter 4.99 mm and two stored columns. One enabled page-break-before setting and zero explicit run page breaks.',
  interpretation:'For facing pages the margin values are stored values, not a promise about the left and right edges of every printed leaf. Check facing pages in native print preview, including the physical binding edge. The marker total does not account for styles, breaks in nested markup, or automatic pagination.'},
] as const;
