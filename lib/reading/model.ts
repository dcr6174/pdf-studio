import type { PDFDocumentProxy } from 'pdfjs-dist';

export type Inline = { start: number; end: number; href?: string; target?: number; bold?: boolean };
export type Block = {
  ids?: string[];
  runs?: Inline[];
  cells?: string[];
  heading?: boolean;
  kind: 'p' | 'h2' | 'pre' | 'blockquote' | 'li' | 'image';
  text: string;
  src?: string;
};
export type Leaf = {
  label: string;
  blocks: Block[];
  text: string;
  ratio?: number;
  image?: string;
  clean?: string;
  grid?: string;
  joins?: number[];
  chapter?: string;
  depth?: number;
};
export type Book = {
  id: string;
  file: File;
  title: string;
  author: string;
  format: string;
  pages: Leaf[];
  pdf?: PDFDocumentProxy;
  dispose: () => void;
  sample?: number;
  profile?: string;
  openScan?: boolean;
  warning?: string;
  raw?: string;
  indexed?: number;
};
export type Location = { page: number; fraction: number };
export type Hit = { page: number; start: number; end: number };
export type Point = { x: number; y: number; pressure: number };
export type DrawingTool =
  | 'Pen'
  | 'Pencil'
  | 'Marker'
  | 'Highlighter'
  | 'Line'
  | 'Arrow'
  | 'Rectangle'
  | 'Ellipse'
  | 'Callout'
  | 'Sticky note'
  | 'Eraser';
export type Brush = { tool: DrawingTool; color: string; width: number };
export type Mark = Hit & {
  drawing?: { tool: DrawingTool; points: Point[]; width: number };
  id: string;
  kind: 'bookmark' | 'note' | 'highlight' | 'underline' | 'strikethrough' | 'drawing';
  color: string;
  quote: string;
  note: string;
  time: number;
  fraction: number;
};
export type RecordData = Location & {
  percent: number;
  marks: Mark[];
  zoom: number;
  layout: Layout;
  reflow: boolean;
  fit?: string;
  title?: string;
  phone?: boolean;
  desktopView?: { layout: Layout; zoom: number };
  phoneView?: { layout: Layout; zoom: number };
  version: 1;
  updated: number;
};
export type Stored = Pick<Book, 'id' | 'title' | 'author' | 'format'> & {
  size: number;
  saved: number;
  favorite: boolean;
  collection?: string;
  cover?: string;
};
export type Layout = 'Scroll' | 'Horizontal' | 'Page' | 'Spread' | 'Manga';
export const themes = {
  Paper: ['#f8f6ef', '#28342e', '#1f624f'],
  Light: ['#ffffff', '#1e2b2b', '#215c52'],
  Sepia: ['#f6e6c8', '#462f1e', '#844321'],
  Mist: ['#e1efea', '#183a36', '#165c54'],
  Dark: ['#202729', '#e4e6dd', '#a6dbc6'],
  OLED: ['#000000', '#e2e2e2', '#a7dabf'],
};
export type Theme = keyof typeof themes | 'System' | 'Scheduled' | 'Custom';
export const fonts = {
  Literary: 'Lora, Georgia, serif',
  Classic: 'Georgia, "Times New Roman", serif',
  Modern: '"DM Sans Variable", system-ui, sans-serif',
  Simple: 'Verdana, Arial, sans-serif',
  Mono: 'ui-monospace, monospace',
  Custom: '"Reader Local", Georgia, serif',
};
export const defaults = {
  theme: 'Paper' as Theme,
  paper: '#e9eedf',
  ink: '#27352a',
  font: 'Literary' as keyof typeof fonts,
  size: 20,
  line: 1.86,
  spacing: 0,
  margin: 9,
  width: 820,
  align: 'Start',
  brightness: 100,
  warmth: 0,
  contrast: 100,
  ruler: 'Off',
  rulerY: 44,
  rulerHeight: 60,
  speed: 24,
  countdown: false,
  turn: true,
  ramp: true,
  hand: 'Right',
  wpm: 220,
  volume: 28,
  boundary: 0,
  pdfColors: 'Original',
  remember: true,
  voice: '',
  pitch: 1,
  rate: 1,
  language: 'eng',
  wake: false,
};
export type Settings = typeof defaults;
export type SettingChange = (values: Partial<Settings>) => void;
export function initialRecord(): RecordData {
  return {
    version: 1,
    page: 0,
    fraction: 0,
    percent: 0,
    marks: [],
    zoom: 100,
    layout: 'Scroll',
    reflow: false,
    updated: 0,
  };
}
export const preferenceKey = 'pdf-studio.reader.preferences.v1';
export function loadSettings(profile = ''): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(preferenceKey + profile) ?? '{}');
    const result = { ...defaults };
    for (const [key, value] of Object.entries(defaults)) {
      if (typeof raw[key] === typeof value) Object.assign(result, { [key]: raw[key] });
    }
    if (result.font === 'Custom') result.font = defaults.font;
    if (
      ![...Object.keys(themes), 'System', 'Scheduled', 'Custom'].includes(result.theme) ||
      !Object.hasOwn(fonts, result.font)
    )
      return defaults;
    return result;
  } catch {
    return defaults;
  }
}
