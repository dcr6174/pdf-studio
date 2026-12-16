export const barcodePair = {
  slug: 'barcode-with-text',
  title: 'Barcode With Text',
  description: 'Print an EAN-13, UPC-A or Code 128 barcode with the line you want under it, such as a product name or an asset tag, as SVG or PNG.',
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
  {
    slug: 'encode-an-asset-tag-with-code-128',
    title: 'Encode an asset tag or serial number as a Code 128 barcode',
    intro: 'Code 128 carries letters as well as digits, so a tag like PDF-STUDIO-001 fits without a second printed number.',
    steps: ['Choose Code 128 and type the tag exactly as it is written, including hyphens and capitals. Printable ASCII only: no accents, emoji or line breaks.', 'Keep the tag short. A run of four or more digits is packed two per symbol, so an all-digit serial prints narrower than a mixed one of the same length.', 'Set the printed width, then scan one proof with the reader you will actually use. A Code 128 code has no check digit for you to calculate: the symbology carries its own checksum, which this tool adds and verifies.', 'Download SVG for print layouts. If a reader rejects the proof, print larger before you retype the tag.'],
    check: 'A Code 128 reader either returns the whole tag or nothing. A partial read means the print is too small or the margin was trimmed, not that the tag was typed wrong.',
  },
] as const;
