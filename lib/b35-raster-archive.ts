export const IMAGE_FILE_CAP = 8 * 1024 * 1024;
const maxPixels = 4_000_000;
const PNG = Uint8Array.from([137,80,78,71,13,10,26,10]);
const crcTable = Uint32Array.from({length:256}, (_, i) => {
  for (let j=0; j<8; j++) i = (i>>>1) ^ (i&1 ? 0xedb88320 : 0);
  return i;
});
function crc(a: Uint8Array) {
  let v=0xffffffff;
  for (const b of a) v=(v>>>8)^crcTable[(v^b)&255];
  return (v^0xffffffff)>>>0;
}
const text = new TextDecoder("ascii");
function requireValid(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
function view(a: Uint8Array) {return new DataView(a.buffer,a.byteOffset,a.byteLength)}
function equal(a: Uint8Array,b: Uint8Array) {return a.length===b.length&&a.every((n,i)=>n===b[i])}
function concat(chunks: Uint8Array[]) {
  const a = new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));
  let pos=0;
  for (const c of chunks) {a.set(c,pos);pos+=c.length}
  return a;
}
type Frame = { width:number;height:number;x:number;y:number;numerator:number;denominator:number;dispose:number;blend:number;chunks:Uint8Array[];defaultFrame:boolean };
export function parseApng(a:Uint8Array) {
  requireValid(a.length<=IMAGE_FILE_CAP&&equal(a.subarray(0,8),PNG),"Choose an APNG no larger than 8 MiB.");
  const v=view(a), frames:Frame[]=[];
  let p=8, w=0,h=0,count=0,plays=0,seq=0,last="",idat=false,end=false,chunkCount=0;
  const poster: Uint8Array[]=[];
  while (p+12<=a.length && !end) {
    requireValid(++chunkCount<=20000,"Too many PNG chunks.");
    const n=v.getUint32(p), next=p+12+n;
    requireValid(next<=a.length&&crc(a.subarray(p+4,next-4))===v.getUint32(next-4),"Invalid PNG chunk length or checksum.");
    const type=text.decode(a.subarray(p+4,p+8)), b=p+8, data=a.subarray(b,b+n);
    requireValid(/^[A-Za-z]{2}[A-Z][A-Za-z]$/.test(type),"Invalid PNG chunk type.");
    if (p===8) requireValid(type==="IHDR","Missing initial PNG header.");
    if(type==="IHDR"){
      requireValid(p===8&&n===13,"Invalid PNG header.");
      w=v.getUint32(b);h=v.getUint32(b+4);
      requireValid(w>0&&h>0&&w<=1024&&h<=1024&&equal(data.subarray(8),Uint8Array.of(8,6,0,0,0)),"Only 8-bit RGBA, non-interlaced APNGs up to 1024 × 1024 are supported.");
    } else if(type==="acTL"){
      requireValid(!idat&&!count&&n===8,"Invalid APNG animation header.");
      count=v.getUint32(b);plays=v.getUint32(b+4);
      requireValid(count>0&&count<=12&&w*h*count<=maxPixels,"Use 1–12 frames and at most 4 million total output pixels.");
    } else if(type==="fcTL"){
      requireValid(count&&n===26&&v.getUint32(b)===seq++&&frames.length<count&&(!frames.length||frames.at(-1)!.chunks.length),"Invalid APNG frame sequence.");
      const f:Frame={width:v.getUint32(b+4),height:v.getUint32(b+8),x:v.getUint32(b+12),y:v.getUint32(b+16),numerator:v.getUint16(b+20),denominator:v.getUint16(b+22)||100,dispose:a[b+24],blend:a[b+25],chunks:[],defaultFrame:!idat};
      requireValid(f.width&&f.height&&f.x+f.width<=w&&f.y+f.height<=h&&f.dispose<=2&&f.blend<=1,"Invalid APNG frame rectangle or blend/disposal option.");
      requireValid(idat||(!frames.length&&f.width===w&&f.height===h&&f.x===0&&f.y===0),"The default animation frame must cover the entire canvas.");
      frames.push(f);
    } else if(type==="IDAT"){
      requireValid(count&&(!idat||last==="IDAT"),"Invalid APNG default-image data sequence.");
      idat=true;
      const f=frames.at(-1);
      requireValid(!f||f.defaultFrame,"Unexpected default-image data.");
      (f?.chunks??poster).push(data);
    } else if(type==="fdAT"){
      const f=frames.at(-1);
      requireValid(idat&&f&&!f.defaultFrame&&n>=4&&v.getUint32(b)===seq++,"Invalid APNG frame data sequence.");
      f.chunks.push(data.subarray(4));
    } else if(type==="IEND"){
      requireValid(n===0&&next===a.length&&idat,"Invalid PNG ending.");
      end=true;
    } else {
      // Never silently discard color profiles or interpret a different color encoding.
      requireValid(!["cHRM","gAMA","iCCP","sBIT","sRGB","cICP","mDCV","cLLI","tRNS","PLTE"].includes(type)&&type[0]===type[0].toLowerCase(),"Unsupported PNG color profile or critical chunk.");
    }
    last=type;p=next;
  }
  requireValid(end&&count>0&&frames.length===count&&frames.every(f=>f.chunks.some(c=>c.length>0)),"Missing APNG animation or incomplete frame data.");
  return {width:w,height:h,plays,frames,poster};
}
function paeth(a:number,b:number,c:number) {
  const p=a+b-c, x=Math.abs(p-a),y=Math.abs(p-b),z=Math.abs(p-c);
  return x<=y&&x<=z?a:y<=z?b:c;
}
async function inflateExact(chunks:Uint8Array[],size:number){
  const out=new Uint8Array(size);
  const reader=new Blob([concat(chunks)]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  let p=0;
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if(done)break;
      requireValid(p+value.length<=size,"APNG compressed data exceeds its declared frame size.");
      out.set(value,p);p+=value.length;
    }
    requireValid(p===size,"APNG decompressed data is incomplete.");
    return out;
  } finally {await reader.cancel().catch(()=>undefined);reader.releaseLock()}
}
export async function decodePngScanlines(chunks:Uint8Array[],w:number,h:number,channels:1|3|4=4) {
  const stride=w*channels, raw=await inflateExact(chunks,(stride+1)*h), rgba=new Uint8Array(stride*h);
  for(let y=0;y<h;y++){
    const start=y*(stride+1), filter=raw[start];
    requireValid(filter<=4,"Invalid APNG scanline filter.");
    for(let x=0;x<stride;x++){
      const i=y*stride+x,a=x>=channels?rgba[i-channels]:0,b=y?rgba[i-stride]:0,c=y&&x>=channels?rgba[i-stride-channels]:0;
      rgba[i]=raw[start+x+1]+(filter===1?a:filter===2?b:filter===3?(a+b)>>>1:filter===4?paeth(a,b,c):0);
    }
  }
  return rgba;
}
// Straight-alpha source-over. At fully transparent output there is no visible RGB.
export function blendPixel(dest: Uint8Array, di:number, src:Uint8Array, si:number) {
  const sa=src[si+3]/255, da=dest[di+3]/255;
  if(sa===0)return;
  const alpha=sa+da*(1-sa);
  for(let c=0;c<3;c++)dest[di+c]=Math.round((src[si+c]*sa+dest[di+c]*da*(1-sa))/alpha);
  dest[di+3]=Math.round(alpha*255);
}
export async function apngFrames(a:Uint8Array) {
  const doc=parseApng(a), {width,height}=doc, canvas=new Uint8Array(width*height*4);
  if(doc.poster.length) await decodePngScanlines(doc.poster,width,height);
  const rendered=[];
  for (const [index,f] of doc.frames.entries()) {
    const frame=await decodePngScanlines(f.chunks,f.width,f.height);
    const before=f.dispose===2&&index>0?canvas.slice():null;
    for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++){
      const di=((f.y+y)*width+f.x+x)*4,si=(y*f.width+x)*4;
      if(f.blend===0)for(let channel=0;channel<4;channel++)canvas[di+channel]=frame[si+channel];
      else blendPixel(canvas,di,frame,si);
    }
    rendered.push({image:canvas.slice(),numerator:f.numerator,denominator:f.denominator});
    if(before)canvas.set(before);
    else if(f.dispose!==0)for(let y=0;y<f.height;y++) {
      const start=((f.y+y)*width+f.x)*4;
      canvas.fill(0,start,start+f.width*4);
    }
  }
  return {width,height,plays:doc.plays,frames:rendered};
}

function pngChunk(type:string,data:Uint8Array) {
  const b = new Uint8Array(data.length+12), v = view(b);
  v.setUint32(0,data.length);
  b.set(new TextEncoder().encode(type),4);b.set(data,8);
  v.setUint32(b.length-4,crc(b.subarray(4,b.length-4)));
  return b;
}
export async function encodeRgba(width:number,height:number,rgba:Uint8Array) {
  const stride=width*4+1, pixels=new Uint8Array(stride*height);
  for(let y=0;y<height;y++)pixels.set(rgba.subarray(y*width*4,(y+1)*width*4),y*stride+1);
  const packed=new Uint8Array(await new Response(new Blob([pixels]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const hdr=new Uint8Array(13);
  view(hdr).setUint32(0,width);view(hdr).setUint32(4,height);hdr.set([8,6],8);
  return concat([PNG,pngChunk("IHDR",hdr),pngChunk("IDAT",packed),pngChunk("IEND",new Uint8Array())]);
}
function segments(a:Uint8Array, full:boolean) {
  const v=view(a);
  requireValid(a.length>=4&&v.getUint16(0)===0xffd8,"Choose a valid JPEG image.");
  let p=2,w=0,h=0,scans=0,entropy=false;
  const exif:Uint8Array[]=[];
  while(p<a.length) {
    requireValid(full||p<=2*1024*1024,"JPEG metadata before the first scan exceeds 2 MiB.");
    if(entropy){
      while(p<a.length&&a[p]!==255)p++;
      requireValid(p<a.length,"Incomplete JPEG thumbnail scan.");
    }
    requireValid(a[p++]===255,"Invalid JPEG marker alignment.");
    while(p<a.length&&a[p]===255)p++;
    const code=a[p++];
    if(entropy&&(code===0||(code>=0xd0&&code<=0xd7)))continue;
    entropy=false;
    if(code===0xd9){
      requireValid(full&&p===a.length&&w&&h&&scans,"Thumbnail has no complete JPEG image or contains trailing bytes.");
      return {w,h,exif};
    }
    requireValid(code>=0xc0&&code<=0xfe&&p+2<=a.length&&code!==0xd8&&(code<0xd0||code>0xd7),"Invalid JPEG marker.");
    const n=v.getUint16(p), end=p+n;
    requireValid(n>=2&&end<=a.length,"Truncated JPEG segment.");
    requireValid(full||end<=2*1024*1024,"JPEG metadata before the first scan exceeds 2 MiB.");
    if(code===0xe1&&equal(a.subarray(p+2,Math.min(end,p+8)),Uint8Array.of(69,120,105,102,0,0)))exif.push(a.subarray(p+8,end));
    if([0xc0,0xc1,0xc2].includes(code)){
      requireValid(!w&&n>=11&&a[p+2]===8&&n===8+3*a[p+7],"Unsupported JPEG frame header.");
      h=v.getUint16(p+3);w=v.getUint16(p+5);
      requireValid(w&&h&&(!full||(w<=512&&h<=512)),"Embedded JPEG thumbnail exceeds 512 × 512, or has invalid dimensions.");
    }
    if(code===0xda){
      if(!full){
        requireValid(w&&h&&n>=8,"JPEG has no supported main image header.");
        return {w,h,exif};
      }
      requireValid(w&&h&&n>=8&&++scans<=128,"Invalid JPEG thumbnail scan header.");
      entropy=true;
    }
    p=end;
  }
  throw Error("Incomplete JPEG image.");
}
export function extractThumbnail(a:Uint8Array) {
  requireValid(a.length<=IMAGE_FILE_CAP,"Choose a JPEG up to 8 MiB.");
  const {exif}=segments(a,false);
  requireValid(exif.length===1,"Expected one EXIF block with a stored JPEG thumbnail.");
  const t=exif[0], v=view(t);
  requireValid(t.length>=8&&(v.getUint16(0)===0x4949||v.getUint16(0)===0x4d4d),"Invalid EXIF TIFF header.");
  const le=v.getUint16(0)===0x4949, u16=(p:number)=>v.getUint16(p,le), u32=(p:number)=>v.getUint32(p,le);
  requireValid(u16(2)===42,"Invalid EXIF TIFF identifier.");
  const ifd=(p:number)=>{
    requireValid(p>=8&&p+2<=t.length&&p%2===0,"Invalid EXIF directory offset.");
    const n=u16(p),end=p+2+n*12;
    requireValid(n<=512&&end+4<=t.length,"Truncated EXIF directory.");
    return {n,end};
  };
  const first=u32(4), ifd0=ifd(first), second=u32(ifd0.end);
  requireValid(second>0,"No stored EXIF thumbnail directory.");
  const ifd1=ifd(second);
  // Do not use entries that overlap either directory.
  requireValid(second>=ifd0.end+4||ifd1.end+4<=first,"Overlapping EXIF directories.");
  const tags=new Map<number,number>();
  for(let p=second+2;p<ifd1.end;p+=12){
    const tag=u16(p);
    if(![0x0103,0x0201,0x0202].includes(tag))continue;
    requireValid(!tags.has(tag)&&u32(p+4)===1&&u16(p+2)===(tag===0x0103?3:4),"Invalid or duplicate EXIF thumbnail tag.");
    tags.set(tag,tag===0x0103?u16(p+8):u32(p+8));
  }
  requireValid(tags.get(0x0103)===6,"No compressed JPEG thumbnail in EXIF.");
  const offset=tags.get(0x0201)??0, size=tags.get(0x0202)??0, end=offset+size;
  requireValid(offset>=8&&size>=4&&end<=t.length&&(offset>=ifd0.end+4||end<=first)&&(offset>=ifd1.end+4||end<=second),"EXIF thumbnail bytes do not fit inside their declared range.");
  const pixels=t.slice(offset,end);
  const {w:width,h:height}=segments(pixels,true);
  return {pixels,width,height};
}
export type Layer = {width:number;height:number;data:Uint8Array;x:number;y:number;name:string};
export function mergeLayers(layers:Layer[]) {
  requireValid(layers.length>=2&&layers.length<=6,"Choose 2–6 PNG layers.");
  const {width,height}=layers[0];
  let total=0;
  for(const {width:w,height:h,data,x,y} of layers){
    requireValid([w,h,x,y].every(Number.isInteger)&&w>=1&&h>=1&&x>=0&&y>=0&&w+x<=width&&h+y<=height&&width<=1024&&height<=1024&&data.length===w*h*4,"Each layer must fit within the bottom layer, up to 1024 × 1024.");
    total+=w*h;
  }
  requireValid(total<=maxPixels,"Choose PNG layers with at most 4 million pixels combined.");
  const data=new Uint8Array(width*height*4);
  for(const l of layers)for(let y=0;y<l.height;y++)for(let x=0;x<l.width;x++){
    const di=((y+l.y)*width+x+l.x)*4,si=(y*l.width+x)*4;
    blendPixel(data,di,l.data,si);
  }
  return {width,height,data};
}
