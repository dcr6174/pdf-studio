/**
 * One image upload, the stored-property checks that need no setting.
 * PNG checks run on a PNG and JPEG checks on a JPEG; the checks that do not
 * apply to the file say so and the rest still report. Nothing leaves the browser.
 */
type Check={key:string;label:string;run:(file:File)=>Promise<unknown>};
export type ImageCheckSection={key:string;label:string;report?:unknown;error?:string};

const checks:Check[]=[
 {key:'png-metadata',label:'PNG metadata (PNG)',run:async file=>(await import('./png-metadata-audit.ts')).auditPngMetadata(file)},
 {key:'png-alpha-histogram',label:'PNG alpha levels (PNG)',run:async file=>(await import('./raster-workflows.ts')).pngAlphaHistogram(file)},
 {key:'jpeg-exif',label:'JPEG EXIF (JPEG)',run:async file=>(await import('./jpeg-exif-audit.ts')).auditJpegExif(file)},
 {key:'jpeg-encoding',label:'JPEG encoding (JPEG)',run:async file=>(await import('./image-declarations.ts')).jpegEncoding(file)},
 {key:'jpeg-grid-seam',label:'JPEG 8-pixel grid seams (JPEG)',run:async file=>(await import('./raster-b43-client.ts')).runRasterB43({kind:'jpeg',file})},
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

const scalar=(value:unknown):string=>{
 if(typeof value==='string')return value.length>200?value.slice(0,197)+'...':value;
 if(typeof value==='number'||typeof value==='boolean')return String(value);
 if(value===null)return 'null';
 if(Array.isArray(value))return value.length+(value.length===1?' item':' items');
 return '';
};

const oneLine=(record:Record<string,unknown>)=>Object.entries(record)
 .map(([key,value])=>{
  if(Array.isArray(value))return key+'='+value.length;
  if(value&&typeof value==='object')return key+'='+Object.entries(value as Record<string,unknown>).map(([inner,entry])=>Array.isArray(entry)?entry.length:scalar(entry)).join('/');
  return key+'='+scalar(value);
 })
 .join(' · ');

function lines(value:unknown,indent:string,depth=0):string[]{
 if(Array.isArray(value)){
  const shown=value.slice(0,5).map(item=>item&&typeof item==='object'&&!Array.isArray(item)
   ?indent+'- '+oneLine(item as Record<string,unknown>)
   :indent+'- '+scalar(item));
  if(value.length>5)shown.push(indent+'- '+(value.length-5)+' more in the JSON report');
  return shown;
 }
 if(value&&typeof value==='object'){
  const out:string[]=[];
  for(const [key,entry] of Object.entries(value as Record<string,unknown>)){
   if(Array.isArray(entry)){
    out.push(indent+key+': '+entry.length+(entry.length===1?' item':' items'));
    if(depth<1)out.push(...lines(entry,indent+'  ',depth+1));
   }else if(entry&&typeof entry==='object'){
    out.push(indent+key+':');
    if(depth<2)out.push(...lines(entry,indent+'  ',depth+1));
   }else out.push(indent+key+': '+scalar(entry));
  }
  return out;
 }
 return [indent+scalar(value)];
}

export function summarizeImageFileCheck(sections:ImageCheckSection[]){
 const done=sections.filter(section=>!section.error).length;
 const out=[done+' of '+sections.length+' checks completed on this image.',
  'Stored properties only: no pixel colours or file contents are printed.',''];
 sections.forEach((section,index)=>{
  out.push((index+1)+'. '+section.label);
  if(section.error)out.push('   Could not check: '+section.error);
  else out.push(...lines(section.report,'   '));
  out.push('');
 });
 return out.join('\n').trimEnd()+'\n';
}

export async function imageFileCheck(file:File){
 const sections:ImageCheckSection[]=[];
 for(const check of checks){
  try{sections.push({key:check.key,label:check.label,report:await normalize(await check.run(file))});}
  catch(error){sections.push({key:check.key,label:check.label,error:error instanceof Error?error.message:'This property could not be read from the file.'});}
 }
 return {summary:summarizeImageFileCheck(sections),json:JSON.stringify({checks:sections},null,2)};
}
