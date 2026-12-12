import {decodeWav,encodeWav} from './wav-audio.ts';
const M=1024*1024, ascii=(b:Uint8Array,p:number,n:number)=>String.fromCharCode(...b.subarray(p,p+n));
function syncsafe(b:Uint8Array,p:number){
 let n=0;
 for(let i=0;i<4;i++){const d=b[p+i];if(d===undefined||d>=128)throw Error('Malformed ID3 size.');n=n*128+d;}
 return n;
}
export function readWavCueTable(source:ArrayBuffer){
 if(source.byteLength>16*M)throw Error('Choose a WAV of at most 16 MiB.');
 const audio=decodeWav(source),b=new Uint8Array(source),v=new DataView(source),total=audio.samples.length/audio.channels;
 if(v.getUint32(4,true)+8!==b.length)throw Error('The RIFF container has trailing bytes.');
 const markers:{id:number;frame:number}[]=[],labels=new Map<number,string>(),ids=new Set<number>();
 let p=12,chunks=0,listChunks=0,hasTable=false;
 for(;p+8<=b.length;){
  const kind=ascii(b,p,4),n=v.getUint32(p+4,true),s=p+8,e=s+n,next=e+n%2;
  if(++chunks>4096||next>b.length)throw Error('The WAV contains invalid or too many chunks.');
  if(kind==='cue '){
   if(hasTable||n<4)throw Error('Use one complete WAV cue table.');
   hasTable=true;
   const count=v.getUint32(s,true);
   if(!count||count>100||n!==4+24*count)throw Error('The cue table must have 1 to 100 complete entries.');
   for(let k=s+4;k<e;k+=24){
    const id=v.getUint32(k,true),frame=v.getUint32(k+20,true);
    if(ids.has(id)||ascii(b,k+8,4)!=='data'||v.getUint32(k+12,true)||v.getUint32(k+16,true)||frame>=total)throw Error('Cue IDs must be unique and point into the single WAV data chunk.');
    ids.add(id);markers.push({id,frame});
   }
  }else if(kind==='LIST'&&n>=4&&ascii(b,s,4)==='adtl'){
   let k=s+4;
   for(;k+8<=e;){
    const type=ascii(b,k,4),length=v.getUint32(k+4,true),payload=k+8,tail=payload+length,padded=tail+length%2;
    if(++listChunks>4096||padded>e)throw Error('The WAV cue label list is incomplete.');
    if(type==='labl'){
     if(length<5||length>85||b[tail-1]!==0)throw Error('Only short null-terminated ASCII cue labels are supported.');
     const id=v.getUint32(payload,true),label=ascii(b,payload+4,length-5);
     if(labels.has(id)||!/^[\x20-\x7e]{0,80}$/.test(label))throw Error('Cue labels must be unique per ID and printable ASCII.');
     labels.set(id,label.trim());
    }
    k=padded;
   }
   if(k!==e)throw Error('The WAV cue label list is incomplete.');
  }
  p=next;
 }
 if(p!==b.length||!markers.length)throw Error('Choose a WAV with an embedded RIFF cue table.');
 markers.sort((a,b)=>a.frame-b.frame);
 if(markers.some((x,i)=>i>0&&markers[i-1].frame===x.frame))throw Error('Two cue markers share a frame. Keep only one marker at each cut.');
 return {audio,markers,labels,total};
}
export function sliceWavAtCues(source:ArrayBuffer){
 const {audio,markers,labels,total}=readWavCueTable(source);
 if(markers[0].frame>0)markers.unshift({id:-1,frame:0});
 const clips=markers.map((m,i)=>{
  const end=markers[i+1]?.frame??total,label=m.id===-1?'lead-in':labels.get(m.id)??'';
  const base=label.replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase();
  const name=String(i+1).padStart(3,'0')+'-'+(base||'clip')+'.wav';
  return {name,start:m.frame,end,bytes:encodeWav({...audio,samples:audio.samples.subarray(m.frame*audio.channels,end*audio.channels)})};
 });
 return {clips,total,rate:audio.rate,channels:audio.channels};
}
function firstMp3Frame(b:Uint8Array){
 if(b.length<4||b[0]!==255||(b[1]&224)!==224)return 0;
 const version=b[1]>>3&3,layer=b[1]>>1&3,index=b[2]>>4,frequency=b[2]>>2&3;
 if(version===1||layer!==1||!index||index===15||frequency===3||(b[3]&3)===2)return 0;
 const base=[44100,48000,32000][frequency],hz=version===3?base:version===2?base/2:base/4;
 const rates=version===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
 return Math.floor((version===3?144000:72000)*rates[index]/hz)+(b[2]>>1&1);
}
export async function removeMp3AttachedPictures(source:Blob){
 if(source.size>48*M)throw Error('Choose an MP3 of at most 48 MiB.');
 const h=new Uint8Array(await source.slice(0,10).arrayBuffer());
 if(h.length!==10||ascii(h,0,3)!=='ID3'||![3,4].includes(h[3])||h[4]!==0||h[5]!==0)throw Error('Use a leading plain ID3v2.3 or ID3v2.4 tag with no extended header, unsynchronization or footer.');
 const size=syncsafe(h,6),offset=10+size;
 if(size>12*M||offset+4>source.size)throw Error('The leading ID3 tag is truncated or exceeds 12 MiB.');
 const frame=firstMp3Frame(new Uint8Array(await source.slice(offset,offset+4).arrayBuffer()));
 if(!frame||offset+frame>source.size)throw Error('No complete MPEG Layer III first audio frame follows the tag.');
 const tag=new Uint8Array(await source.slice(10,offset).arrayBuffer()),view=new DataView(tag.buffer),kept:Uint8Array<ArrayBuffer>[]=[];
 let removed=0,count=0,p=0,cleanSize=0;
 while(p<tag.length){
  if(tag[p]===0){if(tag.subarray(p).some(Boolean))throw Error('The ID3 tag has invalid padding.');break;}
  const id=ascii(tag,p,4);
  if(++count>4096||p+10>tag.length||!/^[A-Z0-9]{4}$/.test(id))throw Error('Malformed ID3 frame header.');
  const n=h[3]===3?view.getUint32(p+4):syncsafe(tag,p+4),end=p+10+n;
  if(!n||end>tag.length)throw Error('The ID3 frame is incomplete.');
  if(id==='APIC')removed++;
  else{const original=tag.subarray(p,end);kept.push(original);cleanSize+=original.length;}
  p=end;
 }
 if(!removed)throw Error('No attached-picture (APIC) frames were found in the leading tag.');
 h.set([cleanSize>>>21&127,cleanSize>>>14&127,cleanSize>>>7&127,cleanSize&127],6);
 return {blob:new Blob([h,...kept,source.slice(offset)],{type:'audio/mpeg'}),removed,retained:kept.length,tailBytes:source.size-offset};
}
type Cue={start:number;end:number;text:string;positionTail?:string};
export function mergeSrtComplementary(a:Cue[],b:Cue[]){
 if(!a.length||!b.length||a.length+b.length>10000)throw Error('Choose two nonempty SRT tracks with at most 10,000 cues combined.');
 for(const [name,track] of [['A',a],['B',b]] as const){
  let previous=-1;
  for(const [i,c] of track.entries()){
   if(c.start<previous)throw Error('Track '+name+' cue '+(i+1)+' begins before its preceding cue ends. Sort or repair the source track.');
   previous=c.end;
  }
 }
 const tagged=[...a.map((cue,index)=>({cue,index,track:'A'})),...b.map((cue,index)=>({cue,index,track:'B'}))].sort((x,y)=>x.cue.start-y.cue.start);
 let prior=tagged[0],touches=0;
 for(const next of tagged.slice(1)){
  if(next.cue.start<prior.cue.end)throw Error('Track '+prior.track+' cue '+(prior.index+1)+' overlaps track '+next.track+' cue '+(next.index+1)+' by '+(Math.min(prior.cue.end,next.cue.end)-next.cue.start)+' ms. No combined file was produced.');
  if(next.cue.start===prior.cue.end)touches++;
  prior=next;
 }
 return {cues:tagged.map(x=>x.cue),touches};
}
