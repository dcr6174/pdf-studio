export const readerExtensions = [
  'pdf',
  'epub',
  'docx',
  'pptx',
  'xlsx',
  'odt',
  'cbz',
  'txt',
  'md',
  'markdown',
  'html',
  'htm',
  'csv',
  'tsv',
  'jpg',
  'jpeg',
  'png',
  'webp',
];
export const pickerFormats = readerExtensions.map((name) => '.' + name).join(',') + ',application/pdf';
export const pictures = /\.(png|jpe?g|webp)$/i;
export const MB = 1024 * 1024;
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
