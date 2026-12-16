export const qrChecker = {
  slug: 'qr-code-checker',
  title: 'QR Code Checker',
  description: 'Check what a QR code really contains before you trust it: hidden characters, lookalike hosts, Wi-Fi and contact payloads, read on your device.',
  category: 'Files',
} as const;
export const qrCheckerGuides = [
  {
    slug: 'check-a-qr-code-before-you-trust-it',
    title: 'Check a QR code before you open what it points at',
    intro: 'A printed code hides its destination until you scan it, so read the payload first and look for the signs of a swap.',
    steps: ['Scan the code with the QR Code Scanner, or photograph it and read the image here. Do not open the link yet.', 'Paste the decoded text into QR Code Checker, or drop the same image here, and read the verdict.', 'Fix anything listed as a problem before going further. Sign-in details inside a link, invisible characters and punycode hosts are the usual tricks.', 'Compare the address with the one you expected. If it is short and readable, read it from the start, not from the end.'],
    check: 'A clean verdict means the payload is structurally sound, not that the destination is safe. A checker cannot visit the page for you.',
  },
  {
    slug: 'spot-a-lookalike-link-in-a-qr-code',
    title: 'Spot a lookalike link hiding in a QR code',
    intro: 'Codes are easy to reprint, so the address behind one is worth reading character by character.',
    steps: ['Read the payload and find the host: everything between https:// and the first slash.', 'Look for xn-- in the host. That is punycode, which is how a domain with non-Latin letters is written, and it is how lookalike domains are built.', 'Look for a user name or password before the host, as in https://name@example.com. Scanners show the real host after the @, and the part before it is decoration.', 'Check the number of dots. bank.example.co.secure-login.test is not example.com, however it reads at a glance.'],
    check: 'Type the address you expect from a saved bookmark instead of following a code you did not expect. If the code came from a poster, a sticker or an email, treat it as unverified.',
  },
] as const;
