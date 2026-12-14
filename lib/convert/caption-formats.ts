export const captionFormats = {
  srt: ['Captions', 'SubRip subtitles', 'application/x-subrip'],
  vtt: ['Captions', 'WebVTT subtitles', 'text/vtt'],
  sbv: ['Captions', 'YouTube subtitles', 'text/x-sbv'],
  ass: ['Captions', 'Advanced SubStation Alpha', 'text/x-ssa'],
  lrc: ['Captions', 'Timed lyrics', 'text/x-lrc'],
  ttml: ['Captions', 'Timed Text Markup Language', 'application/ttml+xml'],
  microdvd: ['Captions', 'MicroDVD frames', 'text/x-microdvd'],
  mpl2: ['Captions', 'MPL2 subtitles', 'text/x-mpl2'],
  subviewer: ['Captions', 'SubViewer subtitles', 'text/x-subviewer'],
  sami: ['Captions', 'Synchronized captions', 'application/x-sami'],
  realtext: ['Captions', 'RealText subtitles', 'text/x-realtext'],
  jacosub: ['Captions', 'JACOsub subtitles', 'text/x-jacosub'],
} as const;
export type Caption = keyof typeof captionFormats;
export const captionTypes = Object.keys(captionFormats) as Caption[];
export const isCaption = (id: string): id is Caption => Object.hasOwn(captionFormats, id);
export const captionAliases: Record<string, Caption> = {
  smi: 'sami',
  rt: 'realtext',
  mpl: 'mpl2',
  jss: 'jacosub',
  dfxp: 'ttml',
  sub: 'subviewer',
};
const outputs = ['srt', 'vtt', 'sbv', 'ass', 'ttml', 'lrc'] as const;
export const captionRoutes = Object.fromEntries(
  captionTypes.map((from) => [
    from,
    outputs.filter((to) => to !== from && (to !== 'lrc' || outputs.some((id) => id === from))),
  ]),
) as Record<Caption, (typeof outputs)[number][]>;
export const captionLimits = Object.fromEntries(captionTypes.map((id) => [id, 1])) as Record<Caption, number>;
export type Cue = { start: number; end: number; text: string };
export type Track = { count: number; first: Cue; last: number; fps?: number; embeddedRate?: boolean };
export function clock(ms: number) {
  const t = Math.round(Math.abs(ms)),
    pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return (
    (ms < 0 ? '-' : '') +
    pad(t / 3600000) +
    ':' +
    pad((t / 60000) % 60) +
    ':' +
    pad((t / 1000) % 60) +
    '.' +
    String(t % 1000).padStart(3, '0')
  );
}
