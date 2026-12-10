export const qrScanner = {
  slug: 'qr-scanner',
  title: 'QR Code Scanner',
  description: 'Read a QR code from a photo, screenshot or live camera without uploading it.',
  category: 'Files',
} as const;
export const qrScannerGuides = [
  {
    slug: 'read-a-qr-code-from-a-screenshot',
    title: 'Read a QR code that is already on your phone',
    intro: 'You do not need a second device to scan a QR code displayed on your own screen.',
    steps: ['Take a screenshot that includes the full code and its light border.', 'In QR Code Scanner, choose the screenshot from your files or photo library. The image stays on this device.', 'If there are multiple codes, crop the screenshot around the one you want, then scan the crop. Keep all four edges and some blank space.', 'Read the decoded text. If it contains a link, check the domain before opening it yourself.'],
    check: 'A readable QR code should show a result you can copy or save. When there is no result, try an original image instead of a compressed copy.'
  },
  {
    slug: 'check-a-printed-qr-code-with-your-camera',
    title: 'Test a printed QR code before distributing it',
    intro: 'Catch a poor print or outdated URL while there is still time to fix the sign, flyer or label.',
    steps: ['Open the scanner, select Start camera and grant camera access when your browser asks.', 'Put the whole printed code in frame under even light. Move back if the camera cannot focus, or tilt glossy paper away from glare.', 'Read the result and compare it with the exact destination or text you intended to encode.', 'Repeat the test at the distance where someone will actually scan the print. Use a larger code or more blank space around it if scanning is inconsistent.'],
    check: 'The camera switches off after a code is read. A successful scan verifies the encoded text, not the safety or availability of a website.'
  }
] as const;
