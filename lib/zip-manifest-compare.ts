const maxDirectory=4*1024*1024,maxEntries=4000,maxName=1024,maxArchive=2*1024*1024*1024;
export const zipManifestLimits={maxDirectory,maxEntries,maxName,maxArchive};
type Entry={path:string;bytes:number;crc32:string};
type Manifest={entries:Entry[];ignoredDirectories:number};
const endLength=22, maxComment=65535, signatureEnd=0x06054b50, signatureCentral=0x02014b50;
export async function readZipManifest(file:Blob):Promise<Manifest>{
 if(file.size<endLength||file.size>maxArchive)throw Error('Choose a classic ZIP up to 2 GiB.');
 const tailOffset=Math.max(0,file.size-endLength-maxComment);
 const tail=new DataView(await file.slice(tailOffset).arrayBuffer());
 let eocd=-1;
 for(let i=tail.byteLength-endLength;i>=0;i--){
  if(tail.getUint32(i,true)===signatureEnd&&i+endLength+tail.getUint16(i+20,true)===tail.byteLength){
   if(eocd>=0)throw Error('This ZIP has ambiguous directory end markers.');
   eocd=i;
  }
 }
 if(eocd<0)throw Error('The ZIP end record is missing or has unsupported trailing data.');
 const disk=tail.getUint16(eocd+4,true),directoryDisk=tail.getUint16(eocd+6,true),onDisk=tail.getUint16(eocd+8,true),count=tail.getUint16(eocd+10,true),
  length=tail.getUint32(eocd+12,true),offset=tail.getUint32(eocd+16,true);
 if(disk||directoryDisk||onDisk!==count||count===65535||length===0xffffffff||offset===0xffffffff)throw Error('ZIP64 and split ZIPs are not supported.');
 if(count>maxEntries||length>maxDirectory)throw Error('Use at most 4,000 entries and a 4 MiB central directory.');
 if(offset+length!==tailOffset+eocd||length<count*46||(!count&&(offset||length)))throw Error('The ZIP directory boundaries are inconsistent or unsupported.');
 const buffer=await file.slice(offset,offset+length).arrayBuffer(), d=new DataView(buffer);
 const seen=new Set<string>(), entries:Entry[]=[];
 const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
 let pos=0,ignoredDirectories=0;
 for(let i=0;i<count;i++){
  if(pos+46>d.byteLength||d.getUint32(pos,true)!==signatureCentral)throw Error('Invalid central-directory entry '+(i+1)+'.');
  const flags=d.getUint16(pos+8,true),compressed=d.getUint32(pos+20,true),bytes=d.getUint32(pos+24,true),
   nameSize=d.getUint16(pos+28,true),extra=d.getUint16(pos+30,true),comment=d.getUint16(pos+32,true),entryDisk=d.getUint16(pos+34,true),
   local=d.getUint32(pos+42,true);
  const next=pos+46+nameSize+extra+comment;
  if(flags&0x2041)throw Error('Encrypted ZIP entries are not supported.');
  if(entryDisk||compressed===0xffffffff||bytes===0xffffffff||local===0xffffffff)throw Error('ZIP64 and split ZIP entries are not supported.');
  if(!nameSize||nameSize>maxName||next>d.byteLength||local+30+compressed>offset)throw Error('Invalid name or size in ZIP entry '+(i+1)+'.');
  const raw=new Uint8Array(buffer,pos+46,nameSize);
  if(!(flags&0x800)&&raw.some(v=>v>127))throw Error('Entry '+(i+1)+' uses an unsupported filename encoding. Use UTF-8 filenames.');
  let path:string;
  try{path=decoder.decode(raw);}catch{throw Error('Invalid UTF-8 filename in ZIP entry '+(i+1)+'.');}
  if([...path].some(c=>{const n=c.charCodeAt(0);return n<32||(n>=127&&n<=159);})||/[\u202a-\u202e\u2066-\u2069\\]/u.test(path)||path.startsWith('/')||/^[a-z]:/i.test(path))throw Error('Unsafe or ambiguous path in ZIP entry '+(i+1)+'.');
  const attrs=d.getUint32(pos+38,true),host=d.getUint8(pos+5),mode=host===3||host===19?(attrs>>>16)&0xf000:0;
  if(mode!==0&&mode!==0x8000&&mode!==0x4000)throw Error('Special file types are not supported in these manifests.');
  const isDirectory=path.endsWith('/')||mode===0x4000||(attrs&16)!==0;
  if((path.endsWith('/')?path.slice(0,-1):path).split('/').some(part=>!part||part==='.'||part==='..'))throw Error('Noncanonical path in ZIP entry '+(i+1)+'.');
  if(seen.has(path))throw Error('Duplicate filename at ZIP entry '+(i+1)+'.');
  seen.add(path);
  if(isDirectory)ignoredDirectories++;
  else entries.push({path,bytes,crc32:d.getUint32(pos+16,true).toString(16).padStart(8,'0')});
  pos=next;
 }
 if(pos!==d.byteLength)throw Error('Unexpected records after the ZIP central directory entries.');
 return {entries,ignoredDirectories};
}
type Difference={path:string;kind:'Changed'|'Removed'|'Added';reference:{bytes:number;crc32:string}|null;candidate:{bytes:number;crc32:string}|null};
export function compareZipManifests(reference:Manifest,candidate:Manifest){
 const a=new Map(reference.entries.map(x=>[x.path,{bytes:x.bytes,crc32:x.crc32}])),b=new Map(candidate.entries.map(x=>[x.path,{bytes:x.bytes,crc32:x.crc32}]));
 const differences:Difference[]=[];
 let changed=0,unchanged=0,removed=0,added=0;
 for(const path of [...new Set([...a.keys(),...b.keys()])].sort()){
  const reference=a.get(path)??null,candidate=b.get(path)??null;
  if(!reference){added++;differences.push({path,kind:'Added',reference,candidate});}
  else if(!candidate){removed++;differences.push({path,kind:'Removed',reference,candidate});}
  else if(reference.bytes!==candidate.bytes||reference.crc32!==candidate.crc32){changed++;differences.push({path,kind:'Changed',reference,candidate});}
  else unchanged++;
 }
 return {changed,unchanged,removed,added,referenceFoldersIgnored:reference.ignoredDirectories,candidateFoldersIgnored:candidate.ignoredDirectories,differences};
}
