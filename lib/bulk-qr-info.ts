export const bulkQr = {
  slug: 'bulk-qr-codes',
  title: 'Bulk QR Code Maker',
  description: 'Paste a list, one value per line, and download a ZIP with one QR code per line plus an index. Everything is generated on your device.',
  category: 'Files',
} as const;
export const bulkQrGuides = [
  {
    slug: 'make-a-qr-code-for-every-line-in-a-list',
    title: 'Make one QR code for every line in a list',
    intro: 'A room list, a stock list or a set of event links can become a folder of codes in one pass instead of one at a time.',
    steps: ['Put one value per line: a full address with https:// for links, or plain text. Blank lines are ignored.', 'Choose Text or Web link so the values are checked before anything is encoded. Web link rejects a line that is not a complete address.', 'Make the codes and read the count. Up to 200 lines at a time, and each value must fit in 420 bytes, which is what a readable code holds.', 'Download the ZIP and open index.csv first. It lists each file next to the exact value it carries, so a mislabelled code is caught before printing.'],
    check: 'Open two codes from the ZIP with your phone, one from the start of the list and one from the end. The names are numbered in list order, so a scan that lands on the wrong entry means the list itself was out of order.',
  },
  {
    slug: 'keep-bulk-qr-file-names-findable',
    title: 'Keep the file names in a bulk QR batch findable',
    intro: 'A folder of 001.png to 200.png is useless once it is printed and handed out, so the names matter as much as the codes.',
    steps: ['Start each line with the value you will look for later, such as a room number or an asset tag, so the generated name begins with it.', 'Download the ZIP and check index.csv: every file is listed next to the value it encodes.', 'Where two lines produce the same name, the batch adds -2, -3 and so on rather than overwriting. Read those rows in the index before printing.', 'Rename files in the folder, not after printing, and keep index.csv with the batch so a reprint uses the same values.'],
    check: 'Search the folder for the name you expect. If it is not there, the line it came from was longer than 40 characters of usable text and the name was shortened.',
  },
] as const;
