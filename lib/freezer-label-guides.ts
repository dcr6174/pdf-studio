export const freezerLabelGuides=[
 {tool:'freezer-label-maker',slug:'label-soup-and-rice-from-one-cooking-session',title:'Label soup and rice from one cooking session',
  setupTitle:'Make six labels for two foods',input:'Select Try sample. It puts four Tomato soup labels and two Lemon rice labels on one A4 sheet.',
  expected:'The A4 PDF has one sheet and six filled cut-out labels. Only Lemon rice shows Use first 20 Nov 2026; the tomato soup labels say 2 portions.',
  steps:['Check the two food rows. Both are packed on 8 November 2026, but the Lemon rice has a separate use-first date and a Lunch shelf note.','Download label PDF. Print at Actual size or 100%, then cut only the filled labels along their borders.'],
  interpretation:'Copies repeat the entire label for one food. A blank optional date does not add an expiry date.'},
 {tool:'freezer-label-maker',slug:'print-thirteen-freezer-labels-across-two-letter-sheets',title:'Print 13 freezer labels across two Letter sheets',
  setupTitle:'Make matching labels for a bulk batch',input:'Start with a blank form. Enter Black bean chili, Packed on 1 December 2026, Copies 13, and note Mild. Set Paper size to US Letter.',
  expected:'The PDF has two US Letter sheets. Sheet 1 has twelve identical filled labels and sheet 2 has one. No blank labels are printed to fill the sheet.',
  steps:['Check that the count reads 13 labels and 2 sheets. Select Next to review the single label on sheet 2.','Download label PDF and choose US Letter and Actual size in the print dialog. Check that the first cut border is 88 × 34 mm with a ruler.'],
  interpretation:'This tool lays labels out on uncut paper or full-sheet label stock, not pre-cut brand-specific sticker sheets.'},
];
