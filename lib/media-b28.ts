import {decodeWav} from './wav-audio.ts';
const MiB=1024*1024;
const ascii=(b:Uint8Array,p:number,n:number)=>String.fromCharCode(...b.subarray(p,p+n));
const encode=new TextEncoder();

export function embedWavCueMarkers(source:ArrayBuffer,text:string){
 if(source.byteLength>16*MiB)throw Error('Choose a PCM16 WAV of up to 16 MiB.');
 const audio=decodeWav(source),old=new Uint8Array(source),v=new DataView(source),frames=audio.samples.length/audio.channels;
 if(v.getUint32(4,true)+8!==old.length)throw Error('The WAV has bytes outside its declared RIFF container.');
 let p=12,chunkCount=0;
 for(;p+8<=old.length;){
  const id=ascii(old,p,4),size=v.getUint32(p+4,true);
  if(++chunkCount>4096)throw Error('Use a WAV with at most 4,096 chunks.');
  if(id==='cue '||id==='LIST'&&size>=4&&ascii(old,p+8,4)==='adtl')throw Error('This WAV already contains cues or cue labels. Choose an unmarked copy.');
  p+=8+size+size%2;
 }
 if(p!==old.length)throw Error('The WAV has an incomplete RIFF chunk.');
 if(text.length>32768)throw Error('Use a marker list up to 32 KiB.');
 const rows=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n');
 if(rows.at(-1)==='')rows.pop();
 if(!rows.length||rows.length>100)throw Error('Provide 1 to 100 markers.');
 let last=-1;
 const markers=rows.map((row,i)=>{
  const m=/^(\d{1,8})\t([\x20-\x7e]{1,80})$/.exec(row);
  if(!m||!m[2].trim())throw Error('Marker row '+(i+1)+': enter a frame number, a tab, and a printable ASCII label.');
  const frame=Number(m[1]);
  if(frame<=last||frame>=frames)throw Error('Marker row '+(i+1)+': use increasing, unique frame numbers from 0 to '+(frames-1)+'.');
  last=frame;return {frame,label:encode.encode(m[2].trim())};
 });
 const cueSize=4+24*markers.length,listSize=4+markers.reduce((n,m)=>n+8+5+m.label.length+(5+m.label.length)%2,0);
 const output=new ArrayBuffer(old.length+16+cueSize+listSize),bytes=new Uint8Array(output),out=new DataView(output);
 bytes.set(old);
 const key=(i:number,s:string)=>bytes.set(encode.encode(s),i),u32=(i:number,n:number)=>out.setUint32(i,n,true);
 u32(4,output.byteLength-8);key(p,'cue ');u32(p+4,cueSize);u32(p+8,markers.length);
 markers.forEach((m,i)=>{const k=p+12+i*24;u32(k,i+1);u32(k+4,m.frame);key(k+8,'data');u32(k+20,m.frame);});
 p+=8+cueSize;key(p,'LIST');u32(p+4,listSize);key(p+8,'adtl');p+=12;
 markers.forEach((m,i)=>{const n=5+m.label.length;key(p,'labl');u32(p+4,n);u32(p+8,i+1);bytes.set(m.label,p+12);p+=8+n+n%2;});
 return {output,frames,rate:audio.rate,count:markers.length};
}

function syncsafe(b:Uint8Array,p:number){
 let n=0;
 for(let i=0;i<4;i++){const d=b[p+i];if(d===undefined||d>127)throw Error('Invalid ID3 size.');n=n*128+d;}
 return n;
}
function pictureMime(b:Uint8Array){
 const n=b.length,v=new DataView(b.buffer,b.byteOffset,n);
 function bounds(w:number,h:number){if(!w||!h||w>8192||h>8192||w*h>20_000_000)throw Error('Cover art must fit within 8,192 pixels per side and 20 megapixels.');}
 if(n>=45&&[137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x)&&v.getUint32(8)===13&&ascii(b,12,4)==='IHDR'&&v.getUint32(n-12)===0&&ascii(b,n-8,4)==='IEND'){
  bounds(v.getUint32(16),v.getUint32(20));return 'image/png' as const;
 }
 if(n>=12&&b[0]===255&&b[1]===216&&b[n-2]===255&&b[n-1]===217){
  for(let p=2;p+4<=n;){
   if(b[p++]!==255)break;
   while(b[p]===255)p++;
   const m=b[p++];
   if(m===0xda||m===0xd9||p+2>n)break;
   const size=v.getUint16(p);
   if(size<2||p+size>n)break;
   if([0xc0,0xc1,0xc2].includes(m)&&size>=8){bounds(v.getUint16(p+5),v.getUint16(p+3));return 'image/jpeg' as const;}
   p+=size;
  }
 }
 throw Error('Unsupported or incomplete JPEG or PNG picture headers.');
}
export async function extractMp3Cover(file:Blob){
 const head=new Uint8Array(await file.slice(0,10).arrayBuffer());
 if(head.length<10||ascii(head,0,3)!=='ID3'||![3,4].includes(head[3]))throw Error('Choose an MP3 with a leading ID3v2.3 or ID3v2.4 tag.');
 if(head[5]!==0)throw Error('Extended, unsynchronized or footer-bearing ID3 tags are not supported.');
 const size=syncsafe(head,6);
 if(size>12*MiB||size+10>file.size)throw Error('The ID3 tag is truncated or larger than 12 MiB.');
 const tag=new Uint8Array(await file.slice(10,size+10).arrayBuffer()),v=new DataView(tag.buffer);
 let first:{image:Uint8Array<ArrayBuffer>;mime:'image/png'|'image/jpeg';front:boolean}|undefined;
 let count=0,frames=0,why='';
 for(let p=0;p<tag.length;){
  if(tag[p]===0){if(tag.subarray(p).some(Boolean))throw Error('Unexpected ID3 padding.');break;}
  if(++frames>4096||p+10>tag.length||!/^[A-Z0-9]{4}$/.test(ascii(tag,p,4)))throw Error('Invalid ID3 frame headers.');
  const bytes=head[3]===3?v.getUint32(p+4):syncsafe(tag,p+4),end=p+10+bytes;
  if(!bytes||end>tag.length)throw Error('The ID3 frame is incomplete.');
  if(ascii(tag,p,4)==='APIC')try{
   if(tag[p+9]!==0)throw Error('Special flags on the picture tag are not supported.');
   const b=tag.subarray(p+10,end),enc=b[0],zero=b.subarray(0,65).indexOf(0,1);
   if(enc===undefined||enc>3||zero<2||zero+2>=b.length)throw Error('The picture tag is missing a valid description or media type.');
   const declared=ascii(b,1,zero-1).toLowerCase();
   if(declared==='-->')throw Error('Linked pictures are never opened.');
   if(!['image/jpeg','image/jpg','image/png'].includes(declared))throw Error('Only embedded JPEG or PNG artwork is supported.');
   const wide=enc===1||enc===2,start=zero+2;
   let i=start;
   for(;i+(wide?1:0)<Math.min(start+4096,b.length);i+=wide?2:1)if(b[i]===0&&(!wide||b[i+1]===0))break;
   if(i>=start+4096||b[i]!==0||wide&&b[i+1]!==0)throw Error('The image description is not terminated.');
   const image=b.subarray(i+(wide?2:1));
   if(image.length>8*MiB)throw Error('Embedded artwork is larger than 8 MiB.');
   const mime=pictureMime(image),front=b[zero+1]===3;
   if(mime!==(declared==='image/jpg'?'image/jpeg':declared))throw Error('The picture tag and actual image headers disagree.');
   count++;
   if(!first||front&&!first.front)first={image,mime,front};
  }catch(e){why||=e instanceof Error?e.message:'Invalid picture tag.';}
  p=end;
 }
 if(!first)throw Error(why||'No embedded JPEG or PNG artwork was found.');
 return {...first,count};
}

type Cue={start:number;end:number;text:string;positionTail?:string};
export function splitSrtLongCues(cues:Cue[],max:number,min:number){
 if(!Number.isInteger(max)||max<12||max>100)throw Error('Set characters per cue to a whole number from 12 to 100.');
 if(!Number.isInteger(min)||min<200||min>3000)throw Error('Set the minimum new cue length to a whole number from 200 to 3,000 ms.');
 if(typeof Intl.Segmenter!=='function')throw Error('This browser does not support safe Unicode character counting.');
 const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'}),len=(s:string)=>[...segmenter.segment(s)].length,output:Cue[]=[];
 let split=0,keptLong=0,end=-1;
 for(const [idx,c] of cues.entries()){
  if(c.start<end)throw Error('Cue '+(idx+1)+' starts before the prior cue ends. Repair overlaps or sort cues first.');
  end=c.end;
  if(c.text.length>4096)throw Error('Cue '+(idx+1)+' has more than 4,096 text units.');
  const words=c.text.trim().split(/\s+/u),sizes=words.map(len);
  if(sizes.reduce((a,b)=>a+b,words.length-1)<=max){output.push(c);continue;}
  if(c.positionTail||/[<>{}]/u.test(c.text)||sizes.some(n=>n>max)){output.push(c);keptLong++;continue;}
  const groups:{text:string;weight:number}[]=[];
  for(let i=0;i<words.length;){
   let j=i,n=0,preferred=-1;
   while(j<words.length&&n+(j>i?1:0)+sizes[j]<=max){
    n+=(j>i?1:0)+sizes[j];
    if(n>=max/2&&/[.!?।…;,。！？；，]$/u.test(words[j]))preferred=j+1;
    j++;
   }
   if(j<words.length&&preferred>i)j=preferred;
   const text=words.slice(i,j).join(' ');groups.push({text,weight:len(text)});i=j;
  }
  const duration=c.end-c.start;
  if(groups.length<2||groups.length*min>duration){output.push(c);keptLong++;continue;}
  if(output.length+groups.length>10000)throw Error('Output would exceed 10,000 cues. Choose a shorter SRT.');
  let previous=c.start,cum=0;
  const extra=duration-groups.length*min,total=groups.reduce((a,g)=>a+g.weight,0);
  groups.forEach((g,i)=>{cum+=g.weight;const next=c.start+(i+1)*min+Math.floor(extra*cum/total);output.push({start:previous,end:next,text:g.text});previous=next;});
  split++;
 }
 if(output.length>10000)throw Error('Output would exceed 10,000 cues. Choose a shorter SRT.');
 return {output,split,keptLong};
}
