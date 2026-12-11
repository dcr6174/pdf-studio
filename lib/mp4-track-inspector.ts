/** Deliberately narrow ISO BMFF metadata reader. Media payloads are skipped and descriptive tags are not interpreted. */
const MiB=1024*1024;
const maxMoov=8*MiB;
const maxBoxes=4_096;
type Box={type:string;data:number;end:number};
const bad=()=>Error('Invalid or unsupported MP4 box structure.');
function code(view:DataView,at:number){
 const s=String.fromCharCode(view.getUint8(at),view.getUint8(at+1),view.getUint8(at+2),view.getUint8(at+3));
 return /^[\x20-\x7e]{4}$/.test(s)?s:'(unlisted)';
}
function readHeader(view:DataView,offset:number,parentEnd:number):Box{
 if(view.byteLength<8||parentEnd-offset<8)throw bad();
 const size32=view.getUint32(0),type=code(view,4),header=size32===1?16:8;
 if(view.byteLength<header)throw bad();
 const size=size32===1?Number(view.getBigUint64(8)):size32||parentEnd-offset;
 if(!Number.isSafeInteger(size)||size<header||size>parentEnd-offset)throw bad();
 return {type,data:offset+header,end:offset+size};
}
const part=async(file:Blob,start:number,end:number)=>new DataView(await file.slice(start,end).arrayBuffer());
function expect(b:Box,length:number){if(b.end-b.data<length)throw bad();}
function duration(view:DataView,b:Box){
 expect(b,4);
 const version=view.getUint8(b.data);
 if(version!==0&&version!==1)throw bad();
 expect(b,version===1?32:20);
 const timescale=view.getUint32(b.data+(version===1?20:12));
 const ticks=version===1?Number(view.getBigUint64(b.data+24)):view.getUint32(b.data+16);
 if(!timescale||!Number.isSafeInteger(ticks)||ticks===0xffffffff&&version===0)throw bad();
 return Number((ticks/timescale).toFixed(6));
}
export async function inspectMp4Tracks(file:Blob){
 if(file.size<32||file.size>2048*MiB)throw Error('Choose a nonfragmented MP4 video up to 2 GiB.');
 let count=0;
 const top:Box[]=[];
 for(let at=0;at<file.size;){
  if(++count>256)throw Error('Use at most 256 top-level MP4 boxes.');
  const short=await part(file,at,Math.min(at+8,file.size));
  const head=short.byteLength===8&&short.getUint32(0)===1?await part(file,at,Math.min(at+16,file.size)):short;
  const box=readHeader(head,at,file.size);top.push(box);at=box.end;
 }
 const one=(xs:Box[],type:string)=>{
  const matched=xs.filter(x=>x.type===type);
  if(matched.length!==1)throw bad();
  return matched[0];
 };
 if(top.some(x=>x.type==='moof'))throw Error('Fragmented MP4 is not supported.');
 const ftyp=one(top,'ftyp'),moov=one(top,'moov');
 if(!top.some(x=>x.type==='mdat'&&x.end>x.data))throw Error('The MP4 has no media payload box.');
 if(ftyp.end-ftyp.data<8||ftyp.end-ftyp.data>512||(ftyp.end-ftyp.data)%4)throw bad();
 const brandView=await part(file,ftyp.data,ftyp.end);
 const brand=code(brandView,0),brands=[brand];
 for(let i=8;i<brandView.byteLength;i+=4)brands.push(code(brandView,i));
 if(!brands.some(b=>/^(?:isom|iso[2-9]|mp4[12]|avc1|M4V |MSNV|dash)$/.test(b))||brand==='qt  ')throw Error('Choose an ISO MP4 video. MOV, WebM and other containers are not supported.');
 if(moov.end-moov.data>maxMoov)throw Error('Use an MP4 with at most 8 MiB of movie metadata.');
 const view=await part(file,moov.data,moov.end);
 function list(start:number,end:number){
  const result:Box[]=[];
  for(let at=start;at<end;){
   if(++count>maxBoxes)throw Error('This MP4 contains too many metadata boxes.');
   if(end-at<8)throw bad();
   const box=readHeader(new DataView(view.buffer,at,Math.min(16,end-at)),at,end);
   result.push(box);at=box.end;
  }
  return result;
 }
 const contents=list(0,view.byteLength);
 if(contents.some(x=>x.type==='mvex'))throw Error('Fragmented MP4 is not supported.');
 const movieSeconds=duration(view,one(contents,'mvhd'));
 const tracks=contents.filter(b=>b.type==='trak');
 if(!tracks.length||tracks.length>32)throw Error('Use a video with 1–32 track declarations.');
 const result=tracks.map((track,i)=>{
  const media=one(list(track.data,track.end),'mdia');
  const fields=list(media.data,media.end),handler=one(fields,'hdlr');
  expect(handler,12);
  const kind=code(view,handler.data+8),base={track:i+1,type:kind==='vide'?'video':kind==='soun'?'audio':'other'};
  if(base.type==='other')return base;
  const info=one(fields,'minf'),table=one(list(info.data,info.end),'stbl');
  const descriptions=one(list(table.data,table.end),'stsd');
  expect(descriptions,8);
  if(view.getUint8(descriptions.data)!==0||view.getUint32(descriptions.data+4)!==1)throw Error('Use one sample description per video or audio track.');
  const entries=list(descriptions.data+8,descriptions.end);
  if(entries.length!==1)throw bad();
  const entry=entries[0],sampleEntry=entry.type;
  if(sampleEntry==='encv'||sampleEntry==='enca')throw Error('Encrypted MP4 tracks are not supported.');
  const mediaSeconds=duration(view,one(fields,'mdhd'));
  if(kind==='soun'){expect(entry,28);return {...base,sampleEntry,mediaSeconds};}
  expect(entry,78);
  const width=view.getUint16(entry.data+24),height=view.getUint16(entry.data+26);
  if(!width||!height)throw bad();
  return {...base,sampleEntry,mediaSeconds,width,height};
 });
 if(!result.some(track=>track.type==='video'))throw Error('No video track was declared. Choose an MP4 video, not an audio-only file.');
 return {brand,movieSeconds,tracks:result,scope:'Declared MP4 headers only. Encoded dimensions ignore display rotation and pixel aspect ratio. No decoding, frame preview, tags, playback or codec compatibility check.'};
}
