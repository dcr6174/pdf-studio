// Container census based on https://www.w3.org/TR/2025/REC-png-3-20250624/.
// No PNG decoder, EXIF parser, text inflater, or pixel re-encode is used.
const maxBytes = 16 * 1024 * 1024;
const signature = [137, 80, 78, 71, 13, 10, 26, 10];
const table = Uint32Array.from({length:256},(_,i)=>{
  for(let n=0;n<8;n++)i=(i>>>1)^((i&1)?0xedb88320:0);
  return i;
});
const text = new Set(['tEXt','zTXt','iTXt']);
const profile = new Set(['iCCP','sRGB','gAMA','cHRM','cICP','mDCV','cLLI']);
const animation = new Set(['acTL','fcTL','fdAT']);
const critical = new Set(['IHDR','PLTE','IDAT','IEND']);
const legalDepths: Record<number,number[]> = {0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};
export async function auditPngMetadata(file:File){
  if(file.size>maxBytes)throw Error('Choose a PNG up to 16 MiB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const view=new DataView(bytes.buffer);
  if(!signature.every((v,i)=>bytes[i]===v))throw Error('Choose a PNG file with a valid PNG signature.');
  const ancillary=new Map<string,{count:number;payloadBytes:number}>();
  let width=0,height=0,bitDepth=0,colorType=0,offset=8,chunkCount=0,idat=0,idatClosed=false,palette=false,ended=false;
  let textChunks=0,exifChunks=0,colorChunks=0,animationChunks=0,declaredFrames:number|null=null;
  while(offset<bytes.length){
    if(++chunkCount>4096)throw Error('Use a PNG with at most 4,096 chunks.');
    if(bytes.length-offset<12)throw Error('The PNG contains a truncated chunk.');
    const length=view.getUint32(offset),start=offset+8;
    if(length>bytes.length-start-4)throw Error('The PNG contains a truncated chunk.');
    const type=String.fromCharCode(bytes[offset+4],bytes[offset+5],bytes[offset+6],bytes[offset+7]);
    if(!/^[A-Za-z]{2}[A-Z][A-Za-z]$/.test(type))throw Error('A PNG chunk type is invalid.');
    const end=start+length;
    let crc=0xffffffff;
    for(let i=offset+4;i<end;i++)crc=table[(crc^bytes[i])&255]^(crc>>>8);
    if(((crc^0xffffffff)>>>0)!==view.getUint32(end))throw Error('A PNG chunk checksum does not match.');
    if(chunkCount===1&&type!=='IHDR')throw Error('The first PNG chunk must be IHDR.');
    if(type!=='IDAT'&&idat)idatClosed=true;
    if(type==='IHDR'){
      if(chunkCount!==1||length!==13)throw Error('The PNG image header is invalid.');
      width=view.getUint32(start);height=view.getUint32(start+4);
      bitDepth=bytes[start+8];colorType=bytes[start+9];
      if(!width||!height||width>0x7fffffff||height>0x7fffffff||!legalDepths[colorType]?.includes(bitDepth)||
          bytes[start+10]!==0||bytes[start+11]!==0||bytes[start+12]>1)throw Error('The PNG image header is invalid.');
    }else if(type==='PLTE'){
      if(palette||idat||!length||length>768||length%3||colorType===0||colorType===4||
         (colorType===3&&length/3>2**bitDepth))throw Error('The PNG palette is invalid.');
      palette=true;
    }else if(type==='IDAT'){
      if(idatClosed||(colorType===3&&!palette))throw Error('The PNG image-data chunks are out of order.');
      idat++;
    }else if(type==='IEND'){
      if(!idat||length!==0)throw Error('The PNG end marker is invalid.');
      ended=true;offset=end+4;break;
    }else{
      if(!critical.has(type)&&type[0]===type[0].toUpperCase())throw Error('The PNG uses an unrecognized critical chunk.');
      const previous=ancillary.get(type)??{count:0,payloadBytes:0};
      ancillary.set(type,{count:previous.count+1,payloadBytes:previous.payloadBytes+length});
      if(text.has(type))textChunks++;
      if(type==='eXIf')exifChunks++;
      if(profile.has(type))colorChunks++;
      if(animation.has(type))animationChunks++;
      if(type==='acTL'&&declaredFrames===null&&length===8&&view.getUint32(start)>0)declaredFrames=view.getUint32(start);
    }
    offset=end+4;
  }
  if(!ended)throw Error('The PNG is missing its end marker.');
  return {width,height,bitDepth,colorType,textChunks,exifChunks,colorChunks,animationChunks,declaredFrames,
    trailingBytes:bytes.length-offset,
    ancillaryChunks:[...ancillary.entries()].map(([type,data])=>({type,...data})),
    scope:'Chunk structure and stored checksums only. No text, EXIF contents, profiles or pixels are decoded. Frame counts are declared, not playback-verified.'};
}
