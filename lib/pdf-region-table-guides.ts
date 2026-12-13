export const pdfRegionTableGuides=[
 {
  tool:'pdf-table-region-review',slug:'keep-inventory-codes-from-two-pdf-page-regions',
  title:'Keep inventory codes from two PDF page regions',
  setupTitle:'Try a two-page inventory',
  input:'Open the two-page inventory example. Select pages 1 and 2, and keep the sample region (11% to 85% across, 12% to 42% down) and the divider at 50%.',
  expected:'The preview shows a Code/Qty header, code 007 from page 1 and code 008 from page 2. The identical first row on page 2 is omitted. Page titles and footers are outside the selection.',
  steps:['Review the outlined region and keep Remove repeated first rows selected.','Read both source page numbers and compare “007” and “008” against the sample. Download the reviewed spreadsheet.'],
  interpretation:'A single region is reused on the selected pages. Identical first rows can be skipped deliberately; text values such as 007 stay written as text.',
 },
 {
  tool:'pdf-table-region-review',slug:'exclude-a-pdf-table-row-that-crosses-a-column-divider',
  title:'Exclude a PDF table row that crosses a column divider',
  setupTitle:'Try a row that needs review',
  input:'Open the sample register. A long label spans the divider and a separate unflagged row contains Notebook and the string =1+1.',
  expected:'The crossing row is flagged. Exclude just that row, then verify the export contains the header and Notebook row. The =1+1 cell remains text; it is not evaluated.',
  steps:['Inspect the crossing label beside the divider in the preview. In the reviewed row list, exclude that line.','Keep the Notebook row and download the spreadsheet. Confirm its source page is 1 and the Code is stored as literal text.'],
  interpretation:'Text overlapping a divider is flagged rather than silently split. The tool does not infer merged cells or recover image-only text.',
 },
];
