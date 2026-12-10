export const qrLabelSheet = {
  slug: 'qr-label-sheet',
  title: 'QR Label Sheet Maker',
  description: 'Turn a list of links or text into printable QR labels on A4 or US Letter paper. Make copies and download a PDF without uploading your list.',
  category: 'Files',
} as const;

export const qrLabelSheetGuides = [
  {
    slug: 'print-asset-qr-labels',
    title: 'Print unique QR labels for equipment',
    intro: 'Make a sheet of unique equipment labels with an asset ID you can read even when your camera is unavailable.',
    steps: [
      'List your asset IDs, such as CAM-01 and CAM-02, one per line. To link each item to an existing inventory record, put its ID first, add a tab, then paste the record URL.',
      'Choose your paper size and start with the 3-column layout for better readability. Set copies to 1 so each label is different.',
      'Download the PDF. Print one proof on plain paper at Actual size or 100%, then measure the rectangles before using adhesive paper. The layouts are for full sheets you cut, not pre-cut label templates.',
    ],
    check: 'Scan two neighboring labels on the printed proof and compare both values with your inventory. Avoid making a private inventory public merely to make a link work.',
  },
  {
    slug: 'print-repeat-qr-table-cards',
    title: 'Make repeat QR table cards for an event',
    intro: 'Print multiple identical sign-up or menu codes on a single sheet, with a short caption telling people what they get.',
    steps: [
      'Paste one public URL, with a caption such as Scan for the menu before a tab. Test the destination without signing into your own account.',
      'Use the larger 2-column cards and enter the number of tables as copies per code. The PDF adds pages automatically.',
      'Print at Actual size or 100%. Trim on the light outlines and leave all the white space around each code intact. Use matte paper when lights or windows might cause glare.',
    ],
    check: 'Scan from where a guest would sit, with the paper flat and in normal room light. If it is slow to scan, use a shorter URL or a larger printed label.',
  },
] as const;
