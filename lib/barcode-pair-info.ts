export const barcodePair = {
  slug: 'barcode-with-text',
  title: 'Barcode With Text',
  description: 'Print an EAN-13 or UPC-A barcode with the line you want under it, such as a product name or a shelf price, as SVG or PNG.',
  category: 'Files',
} as const;
export const barcodePairGuides = [
  {
    slug: 'print-a-barcode-with-a-product-name-under-it',
    title: 'Print a barcode with a product name under it',
    intro: 'The digits under a barcode are for the scanner and the shelf check. A caption tells a person what the item is.',
    steps: ['Enter the 12 or 13 digits you already own. The check digit is added for you when you leave it off, and checked when you include it.', 'Write the caption a person needs: the product name, the size, or a shelf code. Keep it under 60 characters so it stays one line at print size.', 'Set the width in millimetres. Keep it at least 30 mm for an EAN-13 so a handheld scanner reads it from a short distance.', 'Download SVG for a print layout, or PNG for a label editor, and scan one printed proof before the run.'],
    check: 'A caption is not encoded in the barcode, so changing it never changes what a scanner reads. Only the digits are scanned.',
  },
  {
    slug: 'choose-a-width-that-still-scans',
    title: 'Choose a barcode width that still scans',
    intro: 'A barcode squeezed onto a small label is the usual reason a shop scanner refuses it.',
    steps: ['Start at 60 mm wide for an EAN-13 and 45 mm for a UPC-A, then check the printed proof with the scanner you will actually use.', 'Leave the white margin on both sides. Cutting into it is the second most common reason a code fails.', 'Do not stretch the artwork. Change the width here, which keeps the bars in proportion, rather than scaling it unevenly in a layout program.', 'If the label is smaller than 30 mm, use a shorter code or a two-line label instead of shrinking further.'],
    check: 'Scan the proof at the distance a person uses at a till, not with the phone against the paper. If it reads only when touching, the print is too small.',
  },
] as const;
