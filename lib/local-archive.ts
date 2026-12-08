import {archiveLimits as limits} from './archive-tools';

const utf8=new TextEncoder();
const decode=new TextDecoder('utf-8',{fatal:true});
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n;});
function checksum(bytes:Uint8Array,crc=0xffffffff){for(const x of bytes)crc=(crc>>>8)^crcTable[(crc^x)&255];return crc;}
const pause=()=>new Promise<void>(resolve=>setTimeout(resolve,0));

function safePath(path:string){
  const parts=path.replace(/\/$/,'').split('/');
  const badPart=(part:string)=>!part||part==='.'||part==='..'||/[\\<>:"|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(part)||/[. ]$/.test(part)||/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/iu.test(part);
  if(utf8.encode(path).length>1024||parts.some(badPart))throw Error('A file or folder name is not supported. Rename it before using this tool.');
  return path;
}

function verifyBatch(files:readonly File[]){
 if(!files.length||files.length>limits.entries||files.some(f=>f.size>limits.single)||files.reduce((n,f)=>n+f.size,0)>limits.input)
  throw Error('Choose 1–300 files, up to 32 MiB per file and 64 MiB total.');
}

export function renameFiles(files:readonly File[],prefix:string,start:number){
 verifyBatch(files);
 prefix=prefix.trim();
 if(!prefix||utf8.encode(prefix).length>120||prefix.includes('/')||!Number.isInteger(start)||start<1||start>999999)
  throw Error('Use a filename prefix up to 120 bytes and a starting number from 1 to 999999.');
 safePath(prefix);
 const width=Math.max(2,String(start+files.length-1).length);
 return files.map((file,i)=>{
  const split=file.name.lastIndexOf('.');
  const ext=split>0?file.name.slice(split):'';
  return {file,name:safePath(prefix+'-'+String(start+i).padStart(width,'0')+ext)};
 });
}

function header(size:number,signature:number){
 const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
 view.setUint32(0,signature,true);
 return {bytes,u16:(p:number,v:number)=>view.setUint16(p,v,true),u32:(p:number,v:number)=>view.setUint32(p,v,true)};
}

export async function createZip(items:readonly {file:File;name:string}[]){
 verifyBatch(items.map(item=>item.file));
 const seen=new Set<string>(),names=items.map(({name})=>{
  safePath(name);
  if(name.includes('/'))throw Error('Choose individual files. Folder creation is not supported.');
  const key=name.normalize('NFC').toLowerCase();
  if(seen.has(key))throw Error('Two files have the same name. Use Batch rename before creating a ZIP.');
  seen.add(key);return utf8.encode(name);
 });
 const parts:BlobPart[]=[],directory:BlobPart[]=[];
 let offset=0,dirSize=0;
 for(let i=0;i<items.length;i++){
  const {file}=items[i],name=names[i];
  let crc=0xffffffff;
  for(let j=0;j<file.size;j+=1024*1024){
   crc=checksum(new Uint8Array(await file.slice(j,j+1024*1024).arrayBuffer()),crc);
   if(j&&j%(4*1024*1024)===0)await pause();
  }
  crc=(crc^0xffffffff)>>>0;
  const local=header(30,0x04034b50);
  local.u16(4,20);local.u16(6,0x800);local.u16(12,33);local.u32(14,crc);local.u32(18,file.size);local.u32(22,file.size);local.u16(26,name.length);
  const central=header(46,0x02014b50);
  central.u16(4,20);central.u16(6,20);central.u16(8,0x800);central.u16(14,33);central.u32(16,crc);central.u32(20,file.size);central.u32(24,file.size);central.u16(28,name.length);central.u32(42,offset);
  parts.push(local.bytes,name,file);directory.push(central.bytes,name);
  offset+=30+name.length+file.size;dirSize+=46+name.length;
 }
 const end=header(22,0x06054b50);
 end.u16(8,items.length);end.u16(10,items.length);end.u32(12,dirSize);end.u32(16,offset);
 return new Blob([...parts,...directory,end.bytes],{type:'application/zip'});
}

export type ZipEntry = {name:string;size:number;compressed:number;directory:boolean;method:number;crc:number;offset:number;flags:number};
export type ZipContents = {file:File;entries:ZipEntry[];directoryStart:number};
const malformed=()=>Error('This ZIP is incomplete or not supported. Choose a standard, single-part ZIP.');
const viewOf=(b:ArrayBuffer)=>new DataView(b);
async function slice(file:File,start:number,end:number){return file.slice(start,end).arrayBuffer();}
function readName(bytes:Uint8Array,flags:number){
 if(!(flags&0x800)&&bytes.some(x=>x>127))throw Error('This ZIP uses a legacy filename encoding. Re-save it with UTF-8 filenames.');
 try{return safePath(decode.decode(bytes));}catch(e){if(e instanceof TypeError)throw Error('A ZIP filename is not valid UTF-8.');throw e;}
}

export async function inspectZip(file:File):Promise<ZipContents>{
 if(file.size>limits.input)throw Error('Choose a ZIP of 64 MiB or less.');
 const tailStart=Math.max(0,file.size-65557),tail=viewOf(await slice(file,tailStart,file.size));
 let end=-1;
 for(let i=tail.byteLength-22;i>=0;i--)if(tail.getUint32(i,true)===0x06054b50&&i+22+tail.getUint16(i+20,true)===tail.byteLength){end=i;break;}
 if(end<0)throw malformed();
 const count=tail.getUint16(end+10,true),size=tail.getUint32(end+12,true),start=tail.getUint32(end+16,true);
 if(tail.getUint16(end+4,true)||tail.getUint16(end+6,true)||count!==tail.getUint16(end+8,true)||start+size!==tailStart+end)throw malformed();
 if(count>limits.entries||size>limits.directory)throw Error('Use a ZIP with no more than 300 entries and a standard-size directory.');
 const dir=viewOf(await slice(file,start,start+size));
 const entries:ZipEntry[]=[],seen=new Set<string>();
 let p=0;
 for(let i=0;i<count;i++){
  if(p+46>size||dir.getUint32(p,true)!==0x02014b50||dir.getUint16(p+34,true))throw malformed();
  const flags=dir.getUint16(p+8,true),method=dir.getUint16(p+10,true),crc=dir.getUint32(p+16,true),compressed=dir.getUint32(p+20,true),unpacked=dir.getUint32(p+24,true);
  const len=dir.getUint16(p+28,true),offset=dir.getUint32(p+42,true);
  const next=p+46+len+dir.getUint16(p+30,true)+dir.getUint16(p+32,true);
  if(!len||next>size||offset+30>start||compressed>start||unpacked===0xffffffff)throw malformed();
  const name=readName(new Uint8Array(dir.buffer,p+46,len),flags);
  const key=name.replace(/\/$/,'').normalize('NFC').toLowerCase();
  if(seen.has(key))throw Error('This ZIP contains repeated filenames.');
  seen.add(key);
  // Symlinks and other Unix special entries are not offered as files.
  const mode=dir.getUint32(p+38,true)>>>16&0xf000;
  if(mode!==0&&mode!==0x8000&&mode!==0x4000)throw Error('This ZIP contains a special file type that is not supported.');
  entries.push({name,size:unpacked,compressed,directory:name.endsWith('/')||mode===0x4000,method,crc,offset,flags});
  p=next;
 }
 if(p!==size)throw malformed();
 return {file,entries,directoryStart:start};
}

export function extractIssue(entry:ZipEntry){
 if(entry.directory)return 'Folder';
 if(entry.flags&0x2041)return 'Encrypted entry';
 if(entry.method!==0&&entry.method!==8)return 'Unsupported compression';
 if(entry.size>limits.single)return 'Over 32 MiB';
 return '';
}

export async function extractEntry(zip:ZipContents,entry:ZipEntry){
 const issue=extractIssue(entry);
 if(issue||!zip.entries.includes(entry))throw Error(issue||'Choose a file from the open ZIP.');
 const local=viewOf(await slice(zip.file,entry.offset,entry.offset+30));
 const flags=local.getUint16(6,true);
 if(local.getUint32(0,true)!==0x04034b50||flags!==entry.flags||local.getUint16(8,true)!==entry.method)throw malformed();
 const nameLen=local.getUint16(26,true),nameStart=entry.offset+30;
 const dataStart=nameStart+nameLen+local.getUint16(28,true);
 if(dataStart+entry.compressed>zip.directoryStart||nameLen>1024||(!entry.method&&entry.compressed!==entry.size))throw malformed();
 if(readName(new Uint8Array(await slice(zip.file,nameStart,nameStart+nameLen)),flags)!==entry.name)throw malformed();
 let stream=zip.file.slice(dataStart,dataStart+entry.compressed).stream();
 if(entry.method===8){
  let decompression;
  try{decompression=new DecompressionStream('deflate-raw');}
  catch{throw Error('This browser cannot unpack this ZIP. Try a current browser or a stored ZIP.');}
  stream=stream.pipeThrough(decompression);
 }
 const reader=stream.getReader(),chunks:BlobPart[]=[];
 let progress=0,crc=0xffffffff;
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   if(progress+value.length>entry.size||progress+value.length>limits.single)throw malformed();
   crc=checksum(value,crc);progress+=value.length;chunks.push(new Uint8Array(value));
  }
 }catch{void reader.cancel().catch(()=>{});throw malformed();}
 finally{reader.releaseLock();}
 if(progress!==entry.size||((crc^0xffffffff)>>>0)!==entry.crc)throw Error('The file did not pass the ZIP integrity check.');
 return new Blob(chunks,{type:'application/octet-stream'});
}
