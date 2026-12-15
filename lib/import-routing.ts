/** Where an imported file should go. The pickers accept any file the site can
 * use; this table sends it to the tool that fits it instead of refusing it.
 * The Universal Converter accepts any file and lists what it can turn it into,
 * so it is the last stop rather than a dead end. */
export type ImportRoute =
  | {kind:'pdf'}
  | {kind:'route';path:string;label:string};

const extensionOf=(name:string)=>(name.match(/\.([a-z0-9]{1,5})$/i)?.[1]??'').toLowerCase();

export function importRoute(file:{name:string;type:string}):ImportRoute{
  const extension=extensionOf(file.name);
  if(file.type==='application/pdf'||extension==='pdf')return {kind:'pdf'};
  if(['jpg','jpeg','png','webp'].includes(extension))return {kind:'route',path:'/tools/images-to-pdf',label:'Images to PDF'};
  if(['gif','bmp','svg','avif'].includes(extension))return {kind:'route',path:'/lab/image-studio',label:'Image Studio'};
  if(extension==='docx')return {kind:'route',path:'/tools/word-to-pdf',label:'Word to PDF'};
  if(extension==='txt'||extension==='md')return {kind:'route',path:'/tools/markdown-to-pdf',label:'Text to PDF'};
  return {kind:'route',path:'/convert',label:'Universal Converter'};
}
