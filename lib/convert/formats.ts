import {
  captionFormats,
  captionAliases,
  captionLimits,
  captionRoutes,
  isCaption,
} from './caption-formats.ts';
import {
  imageFormats,
  photos,
  writers,
  basic,
  usesImageCodec,
  aliases,
  keepsAlpha,
  isStack,
  isMono,
  type Photo,
} from './photo-formats.ts';
export const formats = {
  pdf: ['Documents', 'Portable document', 'application/pdf'],
  docx: [
    'Documents',
    'Word document',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  txt: ['Documents', 'Plain text', 'text/plain'],
  ...imageFormats,
  ...captionFormats,
  csv: ['Data', 'Comma-separated values', 'text/csv'],
  xlsx: ['Data', 'Excel workbook', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  json: ['Data', 'JSON records', 'application/json'],
  mp4: ['Video', 'MP4 video', 'video/mp4'],
  webm: ['Video', 'WebM video', 'video/webm'],
  mp3: ['Audio', 'MP3 audio', 'audio/mpeg'],
  wav: ['Audio', 'Wave audio', 'audio/wav'],
} as const;

export type Format = keyof typeof formats;
// Common directions retain the lightweight native path and the original ordering.
const photoRoutes = Object.fromEntries(
  photos.map((source) => {
    const preferred: Format[] =
      source === 'png'
        ? ['webp', 'jpg', 'pdf']
        : source === 'jpg'
          ? ['png', 'webp', 'pdf']
          : source === 'webp'
            ? ['png', 'jpg', 'pdf']
            : [];
    return [source, [...preferred, ...writers.filter((t) => t !== source && !preferred.includes(t))]];
  }),
) as Record<Photo, Format[]>;
export const routes = {
  pdf: ['docx', 'png', 'jpg', 'txt'],
  docx: ['pdf', 'txt'],
  txt: ['pdf'],
  ...photoRoutes,
  ...captionRoutes,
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
  ...captionLimits,
  pdf: 64,
  docx: 16,
  txt: 1,
  ...(Object.fromEntries(photos.map((p) => [p, basic(p) ? 32 : 16])) as Record<Photo, number>),
  csv: 2,
  xlsx: 8,
  json: 2,
  mp4: 64,
  webm: 64,
  mp3: 8,
  wav: 32,
};

// The homepage shares this helper. Keep its existing file recommendations stable.
const homeSources: readonly Source[] = [
  'pdf',
  'docx',
  'txt',
  'png',
  'jpg',
  'webp',
  'csv',
  'xlsx',
  'json',
  'mp4',
  'webm',
  'mp3',
  'wav',
];
export function hint(file: Pick<File, 'name' | 'type'>, scope: 'home' | 'converter' = 'home') {
  const ext =
    file.name
      .split('.')
      .pop()
      ?.toLowerCase()
      .replace(/^jpeg$/, 'jpg') || '';
  if (scope === 'home') {
    return isSource(ext) && homeSources.includes(ext)
      ? ext
      : homeSources.find((id) => formats[id][2] === file.type);
  }
  if (Object.hasOwn(captionAliases, ext)) return captionAliases[ext];
  const key = Object.hasOwn(aliases, ext) ? aliases[ext] : ext;
  return isSource(key) ? key : sources.find((f) => formats[f][2] === file.type);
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
  iconEdge: number;
  cursorPoint: 'corner' | 'center' | 'bottom';
  offsetMs: number;
  captionFps: number;
  singleFrame: boolean;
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
  iconEdge: 256,
  cursorPoint: 'corner',
  offsetMs: 0,
  captionFps: 25,
  singleFrame: false,
};

export function explanation(from: Source, to: Format) {
  if (isCaption(from)) {
    const limits =
      to === 'lrc'
        ? 'Lyrics keep start times only. Lines within a caption are joined. '
        : to === 'ass'
          ? 'Times are rounded to 10 ms. '
          : '';
    const inferred =
      from === 'lrc'
        ? 'Each line ends at the next timestamp. The last line lasts 3 seconds. '
        : from === 'sami' || from === 'realtext'
          ? 'Missing end times use the next cue or 3 seconds for the last cue. '
          : '';
    return limits + inferred + 'Plain text and timing only. Styles, positions and effects are removed.';
  }
  if (usesImageCodec(from, to)) {
    const tone = isMono(to)
      ? 'Black and white. '
      : to === 'pgm'
        ? 'Grayscale. '
        : to === 'gif'
          ? 'Still image with up to 256 colors. '
          : to === 'hrz'
            ? 'SSTV at 256 × 240 with 6-bit channels and padding to fit. '
            : to === 'cur'
              ? 'One cursor with a selectable click point. '
              : to === 'ico'
                ? 'One icon up to 256 px. '
                : '';
    return (
      tone +
      (from === 'icns'
        ? 'Uses the largest embedded PNG. '
        : from === 'kra' || from === 'ora'
          ? 'Uses the saved composite without layers. '
          : from === 'cut'
            ? 'Uses grayscale without an external palette. '
            : isStack(from)
              ? 'Only the first image or composite is exported. '
              : '') +
      (keepsAlpha(to) ? 'Transparency retained. ' : 'Transparency is replaced by the selected background. ') +
      (to === 'psb' || to === 'psd' ? 'No editable layers. ' : '') +
      (to === 'hrz' ? 'Original metadata removed.' : '8-bit image, without original metadata.')
    );
  }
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
