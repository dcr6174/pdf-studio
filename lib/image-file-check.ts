/**
 * One image upload, the stored-property checks that need no setting.
 * PNG checks run on a PNG and JPEG checks on a JPEG; the checks that do not
 * apply to the file say so and the rest still report. Nothing leaves the browser.
 */
import {summarizeChecks,type CheckSection} from './check-report.ts';

type Check={key:string;label:string;run:(file:File)=>Promise<unknown>};
export type ImageCheckSection=CheckSection;

const checks:Check[]=[
 {key:'png-metadata',label:'PNG metadata (PNG)',run:async file=>(await import('./png-metadata-audit.ts')).auditPngMetadata(file)},
 {key:'png-alpha-histogram',label:'PNG alpha levels (PNG)',run:async file=>(await import('./raster-workflows.ts')).pngAlphaHistogram(file)},
 {key:'jpeg-exif',label:'JPEG EXIF (JPEG)',run:async file=>(await import('./jpeg-exif-audit.ts')).auditJpegExif(file)},
 {key:'jpeg-encoding',label:'JPEG encoding (JPEG)',run:async file=>(await import('./image-declarations.ts')).jpegEncoding(file)},
];

/** Some checks answer with a report object and some with a file result; keep both readable. */
async function normalize(raw:unknown){
 if(raw&&typeof raw==='object'){
  const result=raw as {download?:Blob;summary?:string};
  if(result.download){
   try{return JSON.parse(await result.download.text());}catch{return result.summary??{};}
  }
  if(result.summary&&Object.keys(raw as Record<string,unknown>).length===1)return result.summary;
 }
 if(typeof raw!=='string')return raw;
 const text=raw.trim();
 if(!text)return {};
 try{return JSON.parse(text);}catch{return text;}
}

export function summarizeImageFileCheck(sections:ImageCheckSection[]){
 return summarizeChecks(sections,'Stored properties only: no pixel colours or file contents are printed.');
}

export async function imageFileCheck(file:File){
 const sections:ImageCheckSection[]=[];
 for(const check of checks){
  try{sections.push({key:check.key,label:check.label,report:await normalize(await check.run(file))});}
  catch(error){sections.push({key:check.key,label:check.label,error:error instanceof Error?error.message:'This property could not be read from the file.'});}
 }
 return {summary:summarizeImageFileCheck(sections),json:JSON.stringify({checks:sections},null,2)};
}
