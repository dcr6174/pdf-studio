/** Where an imported file should go. The pickers accept any file the site can
 * use; this table decides what happens next instead of refusing the file. */
export type ImportRoute =
  | {kind:'pdf'}
  | {kind:'route';path:string;label:string}
  | {kind:'none';label:string};

const extensionOf=(name:string)=>(name.match(/\.([a-z0-9]{1,5})$/i)?.[1]??'').toLowerCase();

const labels:Record<string,string>={
  jpg:'a JPG image',jpeg:'a JPEG image',png:'a PNG image',webp:'a WebP image',gif:'a GIF image',
  bmp:'a BMP image',tif:'a TIFF image',tiff:'a TIFF image',svg:'an SVG image',heic:'a HEIC image',heif:'a HEIC image',avif:'an AVIF image',
  doc:'a Word document',docx:'a Word document',
  xls:'an Excel workbook',xlsx:'an Excel workbook',
  ppt:'a PowerPoint deck',pptx:'a PowerPoint deck',
  txt:'a text file',md:'a Markdown file',csv:'a CSV file',json:'a JSON file',
  mp3:'an audio file',wav:'an audio file',m4a:'an audio file',ogg:'an audio file',
  mp4:'a video file',mov:'a video file',webm:'a video file',m4v:'a video file',
  zip:'a ZIP archive',
};

export function fileLabel(file:{name:string;type:string}){
  const extension=extensionOf(file.name);
  if(labels[extension])return labels[extension];
  if(file.type.startsWith('image/'))return 'an image';
  if(file.type.startsWith('audio/'))return 'an audio file';
  if(file.type.startsWith('video/'))return 'a video file';
  if(file.type==='application/pdf'||extension==='pdf')return 'a PDF';
  return 'that file type';
}

export function importRoute(file:{name:string;type:string}):ImportRoute{
  const extension=extensionOf(file.name);
  if(file.type==='application/pdf'||extension==='pdf')return {kind:'pdf'};
  if(['jpg','jpeg','png','webp'].includes(extension))return {kind:'route',path:'/tools/images-to-pdf',label:'Images to PDF'};
  if(extension==='docx')return {kind:'route',path:'/tools/word-to-pdf',label:'Word to PDF'};
  if(extension==='txt'||extension==='md')return {kind:'route',path:'/tools/markdown-to-pdf',label:'Text to PDF'};
  return {kind:'none',label:fileLabel(file)};
}
