export const retailSheetTool={slug:'retail-barcode-label-sheet',title:'Retail Barcode Label Sheet',category:'Files',description:'Make printable A4 or US Letter sheets of repeated EAN-13 and UPC-A labels, with cutting guides.'} as const;
export const retailSheetGuides=[
 {slug:'mix-two-retail-codes-on-a4',title:'Print two barcode types on one A4 proof sheet',paper:'a4',input:'EAN13 400638133393 3\nUPCA 036000291452 2',
  expected:'5 labels on 1 A4 page: 3 EAN-13 labels reading 4006381333931, then 2 UPC-A labels reading 036000291452.',
  advice:'Print an actual-size proof on plain white paper first. Keep the whitespace around the bars, confirm every distinct code reads as expected, and trim only on the gray guides. Practice numbers are not assigned to your products.'},
 {slug:'continue-upc-labels-on-letter',title:'Split a repeated UPC-A run across two US Letter pages',paper:'letter',input:'UPCA 03600029145 23',
  expected:'23 labels on 2 US Letter pages: 21 on page 1 and 2 on page 2. Every label uses the completed UPC-A number 036000291452.',
  advice:'Check your printer is set to US Letter and Actual size (100%). The 3 × 7 grid is designed for plain stock and cutting, not for alignment with commercial precut label sheets.'},
] as const;
export const retailSheetPapers={a4:{label:'A4',width:210,height:297},letter:{label:'US Letter',width:215.9,height:279.4}} as const;
