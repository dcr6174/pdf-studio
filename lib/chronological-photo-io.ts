import {auditJpegExif} from './jpeg-exif-audit.ts';
import {checkPhotoBatch,storedCaptureDate,type OrderedPhoto,type PhotoInspection} from './chronological-photo-core.ts';

export async function inspectPhotoBatch(files:File[],signal:AbortSignal,onProgress:(done:number)=>void){
  checkPhotoBatch(files);
  const inspections:PhotoInspection[]=[];
  for(const [index,file] of files.entries()){
    signal.throwIfAborted();
    const identity={index,name:file.name,size:file.size};
    try{
      if(!/\.(?:jpe?g)$/i.test(file.name)||file.size<4)throw Error('Not a .jpg or .jpeg photo.');
      const tail=new Uint8Array(await file.slice(-2).arrayBuffer());
      if(tail[0]!==0xff||tail[1]!==0xd9)throw Error('JPEG end marker is missing or followed by extra data.');
      signal.throwIfAborted();
      const audit=await auditJpegExif(file);
      const capture=storedCaptureDate(audit.dateTimeOriginal);
      inspections.push({...identity,capture,...(capture?{}:{reason:'No valid stored capture date.'})});
    }catch(error){
      signal.throwIfAborted();
      inspections.push({...identity,capture:null,reason:error instanceof Error?error.message:'JPEG metadata could not be read.'});
    }
    signal.throwIfAborted();
    onProgress(inspections.length);
  }
  return inspections;
}
export async function buildPhotoArchive(files:File[],ordered:OrderedPhoto[],signal:AbortSignal,onProgress:(percent:number)=>void){
  checkPhotoBatch(files);
  if(!ordered.length)throw Error('At least one dated JPEG is required.');
  const {default:JSZip}=await import('jszip');
  signal.throwIfAborted();
  const zip=new JSZip();
  for(const [i,row] of ordered.entries()){
    signal.throwIfAborted();
    if(!/^\d{4}_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.jpg$/.test(row.target)||!files[row.index]||zip.file(row.target))throw Error('The preview is out of date. Select the photos again.');
    const bytes=new Uint8Array(await files[row.index].arrayBuffer());
    signal.throwIfAborted();
    zip.file(row.target,bytes,{binary:true,date:new Date(2000,0,1),createFolders:false});
    onProgress(Math.floor(65*(i+1)/ordered.length));
  }
  return new Promise<Blob>((resolve,reject)=>{
    const work=zip.generateInternalStream({type:'uint8array',compression:'STORE',streamFiles:true});
    const parts:BlobPart[]=[];
    const stop=()=>{
      work.pause();parts.length=0;signal.removeEventListener('abort',stop);
      reject(signal.reason??new DOMException('Cancelled','AbortError'));
    };
    if(signal.aborted){stop();return;}
    signal.addEventListener('abort',stop,{once:true});
    work.on('data',(data,metadata)=>{
      if(signal.aborted)return;
      parts.push(new Uint8Array(data));
      onProgress(65+Math.floor((metadata.percent||0)*.35));
    });
    work.on('error',error=>{signal.removeEventListener('abort',stop);parts.length=0;reject(error);});
    work.on('end',()=>{signal.removeEventListener('abort',stop);resolve(new Blob(parts,{type:'application/zip'}));});
    work.resume();
  });
}
