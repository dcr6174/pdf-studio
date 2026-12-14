export const formats = {
  pdf: ['Documents', 'Portable document', 'application/pdf'],
  docx: [
    'Documents',
    'Word document',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  txt: ['Documents', 'Plain text', 'text/plain'],
  jpg: ['Images', 'JPEG image', 'image/jpeg'],
  png: ['Images', 'PNG image', 'image/png'],
  webp: ['Images', 'WebP image', 'image/webp'],
  gif: ['Images', 'Animated GIF', 'image/gif'],
  csv: ['Data', 'Comma-separated values', 'text/csv'],
  xlsx: ['Data', 'Excel workbook', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  json: ['Data', 'JSON records', 'application/json'],
  mp4: ['Video', 'MP4 video', 'video/mp4'],
  webm: ['Video', 'WebM video', 'video/webm'],
  mp3: ['Audio', 'MP3 audio', 'audio/mpeg'],
  wav: ['Audio', 'Wave audio', 'audio/wav'],
} as const;

export type Format = keyof typeof formats;
export const routes = {
  pdf: ['docx', 'png', 'jpg', 'txt'],
  docx: ['pdf', 'txt'],
  txt: ['pdf'],
  png: ['webp', 'jpg', 'pdf'],
  jpg: ['png', 'webp', 'pdf'],
  webp: ['png', 'jpg', 'pdf'],
  csv: ['xlsx', 'json'],
  xlsx: ['csv'],
  json: ['csv'],
  mp4: ['pdf', 'gif', 'png'],
  webm: ['pdf', 'gif', 'png'],
  mp3: ['wav', 'png'],
  wav: ['png'],
} satisfies Partial<Record<Format, Format[]>>;
export type Source = keyof typeof routes;
export const sources = Object.keys(routes) as Source[];
// Quarantine a pair here to remove it from both pickers and execution.
type Pair = { [K in Source]: `${K}->${(typeof routes)[K][number]}` }[Source];
const disabled: readonly Pair[] = [];

export const isSource = (s: string): s is Source => Object.hasOwn(routes, s);
export const destinations = (s: Source): Format[] =>
  routes[s].filter((t) => !disabled.some((pair) => pair === s + '->' + t));
export const targets = [...new Set<Format>(sources.flatMap(destinations))];
export const routeCount = sources.flatMap(destinations).length;
export const matches = (a: string, b: string) => isSource(a) && destinations(a).some((x) => x === b);
export const limits: Record<Source, number> = {
  pdf: 64,
  docx: 16,
  txt: 1,
  jpg: 32,
  png: 32,
  webp: 32,
  csv: 2,
  xlsx: 8,
  json: 2,
  mp4: 64,
  webm: 64,
  mp3: 8,
  wav: 32,
};

export function hint(file: Pick<File, 'name' | 'type'>) {
  const ext =
    file.name
      .split('.')
      .pop()
      ?.toLowerCase()
      .replace(/^jpeg$/, 'jpg') || '';
  return isSource(ext) ? ext : sources.find((f) => formats[f][2] === file.type);
}
export type Settings = {
  quality: number;
  matte: string;
  pages: string;
  sheet: number;
  seconds: number;
  interval: number;
  appearance: boolean;
  separator: string;
  paper: 'a4' | 'letter';
  orientation: 'auto' | 'portrait' | 'landscape';
  margin: number;
  dpi: number;
  maxEdge: number;
  fontSize: number;
  gifWidth: number;
  gifFps: number;
  gifDuration: number;
};
export const defaults: Settings = {
  quality: 88,
  matte: '#ffffff',
  pages: '',
  sheet: 1,
  seconds: 0,
  interval: 5,
  appearance: false,
  separator: ',',
  paper: 'a4',
  orientation: 'auto',
  margin: 24,
  dpi: 144,
  maxEdge: 0,
  fontSize: 11,
  gifWidth: 360,
  gifFps: 8,
  gifDuration: 4,
};

export function explanation(from: Source, to: Format) {
  if (from === 'pdf') {
    if (to === 'docx')
      return 'Editable text with local OCR for scans, or fixed page images. Check complex layouts.';
    if (to === 'txt') return 'Selectable text only. Scanned pages need OCR.';
    return 'One image per page. Multiple pages download as a ZIP.';
  }
  if (from === 'docx') return 'Text only. Pictures, styles and original page layout are omitted.';
  if (from === 'mp4' || from === 'webm')
    return to === 'pdf'
      ? 'Timestamped storyboard, up to 60 frames. No audio.'
      : to === 'gif'
        ? 'Silent loop. The clip ends at the end of your video if it is shorter.'
        : 'Save one frame at a chosen time.';
  if (from === 'mp3' || from === 'wav')
    return to === 'wav'
      ? '16-bit audio at 44.1 kHz. Up to 3 minutes.'
      : 'Waveform image of each channel. Up to 3 minutes.';
  if (from === 'csv') return 'Use unique column headers. Values are read as text to keep leading zeros.';
  if (from === 'xlsx') return 'One sheet of displayed values. Formulas and styling are omitted.';
  if (from === 'json') return 'Use a flat list of records. Nested objects and lists are unsupported.';
  if (from === 'txt') return 'Wrap text onto pages with embedded fonts.';
  if (to === 'pdf') return 'Fit one image per page without cropping. Image metadata is removed.';
  if (to === 'jpg') return 'JPG replaces transparency with a solid background.';
  return 'Preserves transparency. Image metadata is removed.';
}
