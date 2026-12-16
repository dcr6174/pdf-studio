import {findFeaturedTool,homeTools, pdfEntries, type HomeTool} from './home-catalog';

import {hint as converterSource} from './convert/formats';
import {readerExtensions} from './reading/formats';

const byPath = new Map(homeTools.map(tool => [tool.href, tool]));
const byId = new Map(pdfEntries.map(tool => [tool.pdfId, tool]));
const pdfActions = ['compress','split','merge','rotate','sign','edit','word','jpg','organize','numbers','encrypt','/tools/deskew-pdf','ocr'];
const types: Record<string, string> = {
  pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xls: 'application/vnd.ms-excel',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', csv: 'text/csv',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml',
  gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif', wav: 'audio/wav', mp3: 'audio/mpeg',
  m4a: 'audio/mp4', flac: 'audio/flac', ogg: 'audio/ogg', aac: 'audio/aac',
  mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mkv: 'video/x-matroska',
};
export function fileKind(file: File) {
  const extension = file.name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? '';
  const mime = file.type && file.type !== 'application/octet-stream' ? file.type.toLowerCase() : types[extension] ?? '';
  return {extension, mime};
}
export function actionsForFile(file: File) {
  const {extension, mime} = fileKind(file);
  const ext = extension || Object.keys(types).find(key => types[key] === mime);
  const isPdf = ext === 'pdf' || mime === 'application/pdf';
  let label = 'File';
  let keys: string[] = [];
  if (isPdf) { label = 'PDF'; keys = pdfActions; }
  else if (ext === 'docx') { label = 'Word document'; keys = ['docx']; }
  else if (ext === 'pptx') { label = 'PowerPoint presentation'; keys = ['/utilities/pptx-text-to-pdf']; }
  else if (ext && ['xlsx','xls','csv'].includes(ext)) { label = 'Spreadsheet'; keys = ['sheet']; }
  else if (mime.startsWith('image/')) {
    label = 'Image';
    if (Object.values(types).includes(mime)) keys = ['/lab/image-resizer','/lab/image-crop','/lab/image-compressor'];
    if (['image/png','image/jpeg','image/webp'].includes(mime)) keys.push('/lab/image-size-reducer','images','/lab/app-icon-generator','/lab/add-text-to-photo','/lab/screenshot-studio');
    if (mime==='image/gif') keys.push('/lab/gif-frame-extractor');
  } else if (mime.startsWith('video/')) {
    label = 'Video'; keys = ['/media/video-information','/media/video-frame-capture','/media/video-to-gif','/media/video-trim'];
  } else if (mime.startsWith('audio/')) {
    label = 'Audio';
    if (ext === 'wav' || ['audio/wav','audio/x-wav','audio/wave'].includes(mime)) keys = ['/media/wav-trim','/media/wav-normalize','/media/wav-spectrogram'];
  }
  if (converterSource(file)) keys = ['/convert', ...keys];
  if (isPdf || (ext && readerExtensions.includes(ext))) keys = ['/read', ...keys];
  if (!isPdf) keys.push('/utilities/file-information', '/utilities/file-signature');
  const actions = keys.map(key => byId.get(key) ?? byPath.get(key) ?? (key.startsWith('/utilities/') ? findFeaturedTool(key) : undefined)).filter((tool): tool is HomeTool => !!tool);
  return {label, isPdf, actions};
}
