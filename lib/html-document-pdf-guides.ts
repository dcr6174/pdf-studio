export const htmlDocumentPdfGuides=[
 {tool:'html-to-pdf',slug:'turn-a-pasted-html-checklist-into-a-pdf',title:'Turn a pasted HTML checklist into a selectable PDF',
  setupTitle:'Make an A4 packing note',input:'Paste <h1>Dispatch checklist</h1><p>Ready for packing &amp; review.</p><ul><li>Check the address</li><li>Add the packing slip</li></ul> into HTML code. Leave paper on A4 and orientation on Portrait.',
  expected:'The download is one A4 page. It shows a large Dispatch checklist heading, a real ampersand, and two separate bullet items. The text can be selected in a PDF reader.',
  steps:['Select Create PDF, then Download PDF.','Open the PDF. Copy “Ready for packing & review.” to make sure the text is selectable and the ampersand was decoded.'],
  interpretation:'Use this for structure and readable text rather than preserving an original browser layout. CSS and images are not included.'},
 {tool:'html-to-pdf',slug:'save-a-wide-letter-handout-from-an-html-file',title:'Save a local HTML handout as a landscape Letter PDF',
  setupTitle:'Prepare a local handover file',input:'Save <h1>Shift handover</h1><ol><li><p>Count the locked trays</p></li><li>Record the fridge reading</li></ol> as handover.html (UTF-8).',
  expected:'The PDF is one landscape Letter page (11 × 8.5 inches), with the two tasks numbered in order.',
  steps:['Select Choose HTML file and open handover.html. Check that Shift handover appears in the editor.','Choose Letter and Landscape. Create and download the PDF, then check paper dimensions and list order in your PDF reader.'],
  interpretation:'The file is read on your device. No webpage is fetched. A supplied style sheet, photo or hyperlink destination does not carry into the PDF.'},
];
