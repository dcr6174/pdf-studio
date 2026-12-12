import type {WavAudio} from './wav-audio.ts';

type Box={kind:string;start:number;end:number};
type Packet={offset:number;size:number};
export const AAC_MP4_LIMIT=24*1024*1024;
const MAX_PACKETS=6000;
const notSupported=(reason:string)=>new Error('This MP4 is not supported: '+reason+'. Use a self-contained MP4 with one mono or stereo AAC-LC track.');
function parse(bytes:ArrayBuffer){
 const v=new DataView(bytes);
 const u=(i:number)=>v.getUint32(i),h=(i:number)=>v.getUint16(i),b=(i:number)=>v.getUint8(i),tag=(i:number)=>String.fromCharCode(b(i),b(i+1),b(i+2),b(i+3));
 const exact=(p:number)=>{const n=v.getBigUint64(p);if(n>BigInt(Number.MAX_SAFE_INTEGER))throw notSupported('offset or duration is too large');return Number(n);};
 let visited=0;
 function boxes(start:number,end:number){
  const list:Box[]=[];
  for(let p=start;p<end;){
   if(end-p<8||++visited>65536)throw notSupported('invalid box layout');
   const raw=u(p),skip=raw===1?16:8;
   if(end-p<skip)throw notSupported('truncated header');
   const size=raw===1?exact(p+8):raw===0?end-p:raw;
   if(size<skip||size>end-p)throw notSupported('truncated box');
   list.push({kind:tag(p+4),start:p+skip,end:p+size});p+=size;
  }
  return list;
 }
 function find(list:Box[],kind:string,optional=false){
  const found=list.filter(x=>x.kind===kind);
  if(found.length>1||(!optional&&found.length!==1))throw notSupported('expected one '+kind+' box');
  return found[0];
 }
 const ph=(box:Box,min:number)=>{if(box.end-box.start<min)throw notSupported('truncated '+box.kind+' box');return box.start;};
 const full=(box:Box,min:number)=>{const p=ph(box,min);if(u(p)!==0)throw notSupported('unrecognized '+box.kind+' version or flags');return p;};
 const children=(box:Box)=>boxes(box.start,box.end);
 const top=boxes(0,bytes.byteLength);
 if(!find(top,'ftyp',true)||top.some(x=>x.kind==='moof'))throw notSupported('missing file type or fragmented MP4');
 const mdats=top.filter(x=>x.kind==='mdat');if(!mdats.length||mdats.length>64)throw notSupported('invalid media data layout');
 const movie=children(find(top,'moov'));if(find(movie,'mvex',true))throw notSupported('fragmented track');
 const tracks=movie.filter(x=>x.kind==='trak').map(x=>{const all=children(x),media=children(find(all,'mdia')),p=ph(find(media,'hdlr'),12);return {all,media,handler:tag(p+8)};}).filter(x=>x.handler==='soun');
 if(tracks.length!==1)throw notSupported('expected exactly one audio track');
 const {all,media}=tracks[0],minf=children(find(media,'minf')),stbl=children(find(minf,'stbl'));
 if(stbl.some(x=>['senc','saiz','saio','ctts'].includes(x.kind)))throw notSupported('encrypted or reordered samples');
 const refs=find(children(find(minf,'dinf')),'dref'),rp=full(refs,8),entries=boxes(rp+8,refs.end);
 if(u(rp+4)!==1||entries.length!==1||entries[0].kind!=='url '||entries[0].end-entries[0].start!==4||u(entries[0].start)!==1)throw notSupported('external media reference');
 const stsd=find(stbl,'stsd'),desc=full(stsd,8),formats=boxes(desc+8,stsd.end);
 if(u(desc+4)!==1||formats.length!==1||formats[0].kind!=='mp4a')throw notSupported('audio track is not plain MP4 AAC');
 const format=formats[0],a=ph(format,28);
 if(h(a+6)!==1||h(a+8)!==0||h(a+18)!==16)throw notSupported('unrecognized audio sample entry');
 const configs=children({kind:'sample entry',start:a+28,end:format.end});
 if(configs.some(x=>x.kind==='sinf'))throw notSupported('encrypted audio sample entry');
 const esds=find(configs,'esds');
 function descriptor(p:number,end:number,expected:number){
  if(p>=end||b(p++)!==expected)throw notSupported('invalid AAC descriptor');
  let len=0;
  for(let i=0;i<4&&p<end;i++){
   const part=b(p++);len=len*128+(part&127);
   if(!(part&128)){if(len>end-p)throw notSupported('truncated AAC descriptor');return {start:p,end:p+len};}
  }
  throw notSupported('invalid AAC descriptor length');
 }
 const es=descriptor(full(esds,5)+4,esds.end,3);
 if(es.end-es.start<3||b(es.start+2)!==0)throw notSupported('dependent AAC stream');
 const cfg=descriptor(es.start+3,es.end,4);
 if(cfg.end-cfg.start<14||b(cfg.start)!==0x40||(b(cfg.start+1)>>2)!==5)throw notSupported('unexpected AAC codec');
 const asc=descriptor(cfg.start+13,cfg.end,5);
 if(asc.end-asc.start!==2&&asc.end-asc.start!==5)throw notSupported('extended AAC codec options');
 const bits=h(asc.start),index=(bits>>>7)&15,channels=(bits>>>3)&15,rate=[96000,88200,64000,48000,44100,32000,24000,22050,16000,12000,11025,8000,7350][index];
 if((bits>>>11)!==2||(bits&7)!==0||!rate||rate<8000||rate>48000||(channels!==1&&channels!==2))throw notSupported('unsupported AAC-LC profile, frequency or channel count');
 // ISO 14496-3 backwards-compatible extension: accept an explicit SBR-absent marker only.
 if(asc.end-asc.start===5&&((b(asc.start+2)<<16)|(b(asc.start+3)<<8)|b(asc.start+4))!==0x56e500)throw notSupported('AAC extension or SBR');
 if((u(a+24)>>>16)!==rate)throw notSupported('inconsistent AAC sample-entry rate');
 function timescale(box:Box){
  const p=ph(box,20),version=b(p),offset=version===0?12:version===1?20:-1;
  if(offset<0)throw notSupported('unknown timeline version');
  ph(box,offset+4);const n=u(p+offset);if(!n)throw notSupported('invalid timescale');return n;
 }
 const mdhd=find(media,'mdhd'),time=timescale(mdhd);if(time!==rate)throw notSupported('media clock differs from AAC frame rate');
 const sizes=find(stbl,'stsz'),s=full(sizes,12),fixed=u(s+4),count=u(s+8);
 if(!count||count>MAX_PACKETS||sizes.end-s!==12+(fixed?0:count*4))throw notSupported('invalid or oversized sample table');
 const timing=find(stbl,'stts'),t=full(timing,8),runs=u(t+4);
 if(!runs||timing.end-t!==8+runs*8||runs>count)throw notSupported('invalid timeline');
 let n=0,duration=0;
 for(let i=0;i<runs;i++){
  const run=u(t+8+i*8),delta=u(t+12+i*8);
  if(!run||run+n>count||!delta||delta>1024||(delta!==1024&&(i!==runs-1||run!==1)))throw notSupported('unrecognized AAC sample timing');
  n+=run;duration+=run*delta;
 }
 if(n!==count||count*1024>rate*60+2048)throw notSupported('audio track exceeds 60 seconds or has missing samples');
 const md=mdhd.start,mdDuration=b(md)===0?(ph(mdhd,20),u(md+16)):(ph(mdhd,32),exact(md+24));
 if(mdDuration!==duration)throw notSupported('inconsistent media duration');
 let from=0,length=duration;
 const ed=find(all,'edts',true);
 if(ed){
  const e=find(children(ed),'elst'),p=ph(e,20),version=b(p),stride=version===0?12:version===1?20:0;
  if(!stride||e.end-p!==8+stride||(u(p)&0xffffff)!==0||u(p+4)!==1||u(p+4+stride)!==0x00010000)throw notSupported('complex edit list; only one continuous rate-1 edit is accepted');
  const movieDuration=version===0?u(p+8):exact(p+8);
  from=version===0?v.getInt32(p+12):Number(v.getBigInt64(p+16));
  const product=movieDuration*rate,scale=timescale(find(movie,'mvhd'));
  if(!Number.isSafeInteger(product)||product%scale!==0||!Number.isSafeInteger(from)||from<0)throw notSupported('edit must align to whole PCM frames with no inserted gaps');
  length=product/scale;
 }
 if(!length||from+length>duration||length>rate*60)throw notSupported('invalid or oversized edited audio duration');
 const wide=!!find(stbl,'co64',true),narrow=!!find(stbl,'stco',true);
 if(wide===narrow)throw notSupported('expected one chunk-offset table');
 const offsets=find(stbl,wide?'co64':'stco'),o=full(offsets,8),chunks=u(o+4),width=wide?8:4;
 if(!chunks||chunks>count||offsets.end-o!==8+chunks*width)throw notSupported('invalid chunk offsets');
 const mapping=find(stbl,'stsc'),m=full(mapping,8),maps=u(m+4);
 if(!maps||maps>chunks||mapping.end-m!==8+maps*12)throw notSupported('invalid chunk map');
 let prior=0;
 const chunkRuns=Array.from({length:maps},(_,i)=>{
  const p=m+8+i*12,first=u(p),per=u(p+4);
  if(first<=prior||first>chunks||(!i&&first!==1)||!per||per>count||u(p+8)!==1)throw notSupported('invalid chunk map entries');
  prior=first;return {first,per};
 });
 const packets:Packet[]=[];let r=0;
 for(let j=0;j<chunks;j++){
  while(r+1<maps&&chunkRuns[r+1].first<=j+1)r++;
  let at=wide?exact(o+8+j*8):u(o+8+j*4);
  const mediaData=mdats.find(x=>at>=x.start&&at<x.end);
  if(!mediaData)throw notSupported('chunk is outside media data');
  for(let k=0;k<chunkRuns[r].per;k++){
   if(packets.length>=count)throw notSupported('more samples than declared');
   const size=fixed||u(s+12+packets.length*4);
   if(!size||size>65536||at+size>mediaData.end)throw notSupported('AAC packet lies outside media data');
   packets.push({offset:at,size});at+=size;
  }
 }
 if(packets.length!==count)throw notSupported('missing samples');
 const sorted=packets.slice().sort((x,y)=>x.offset-y.offset);
 if(sorted.some((x,i)=>i>0&&x.offset<sorted[i-1].offset+sorted[i-1].size))throw notSupported('overlapping sample data');
 return {rate,channels:channels as 1|2,description:new Uint8Array(bytes.slice(asc.start,asc.end)),from,length,packets};
}

export async function mp4AacToWav(bytes:ArrayBuffer):Promise<WavAudio>{
 if(bytes.byteLength>AAC_MP4_LIMIT||bytes.byteLength<32)throw notSupported('file is empty or over 24 MiB');
 let plan:ReturnType<typeof parse>;
 try{plan=parse(bytes);}catch(e){if(e instanceof RangeError)throw notSupported('truncated sample information');throw e;}
 if(typeof AudioDecoder==='undefined')throw Error('This browser does not provide local AAC decoding. Try a current Chromium browser with AAC support.');
 const {rate,channels,description,from,length,packets}=plan;
 const config={codec:'mp4a.40.2',sampleRate:rate,numberOfChannels:channels,description};
 if(!(await AudioDecoder.isConfigSupported(config)).supported)throw Error('This browser cannot decode AAC-LC locally.');
 const samples=new Int16Array(length*channels),planes=Array.from({length:channels},()=>new Float32Array(1024));
 let frames=0,written=0,failure:Error|undefined;
 const decoder=new AudioDecoder({error:()=>{failure=new Error('The browser could not decode the AAC track.');},output:block=>{
  try{
   const size=block.numberOfFrames;
   if(!size||size>1024||block.sampleRate!==rate||block.numberOfChannels!==channels||frames+size>packets.length*1024)throw Error('Unexpected decoded AAC frame shape.');
   const begin=Math.max(0,from-frames),end=Math.min(size,from+length-frames);
   if(end>begin&&!failure){
    for(let c=0;c<channels;c++){
     block.copyTo(planes[c],{planeIndex:c,format:'f32-planar'});
     for(let i=begin;i<end;i++){
      const x=planes[c][i];if(!Number.isFinite(x))throw Error('Invalid decoded AAC amplitude.');
      samples[(frames+i-from)*channels+c]=Math.max(-32768,Math.min(32767,Math.round(x*32768)));
     }
    }
    written+=end-begin;
   }
   frames+=size;
  }catch(error){failure=error instanceof Error?error:new Error('Invalid decoded AAC block.');}
  finally{block.close();}
 }});
 const timeout=setTimeout(()=>{if(decoder.state!=='closed'){failure=Error('Local AAC decoding timed out. Try a shorter clip.');decoder.close();}},30000);
 try{
  decoder.configure(config);
  for(let i=0;i<packets.length;i++){
   if(failure)throw failure;
   const {offset,size}=packets[i];
   decoder.decode(new EncodedAudioChunk({type:'key',timestamp:Math.round(i*1024e6/rate),data:new Uint8Array(bytes,offset,size)}));
   if(decoder.decodeQueueSize>=16)await new Promise<void>((done,reject)=>{
    const check=()=>{if(decoder.state==='closed'||decoder.decodeQueueSize<16){decoder.removeEventListener('dequeue',check);clearTimeout(timer);if(failure)reject(failure);else done();}};
    const timer=setTimeout(()=>{decoder.removeEventListener('dequeue',check);reject(failure??Error('Local AAC decoding timed out.'));},5000);
    decoder.addEventListener('dequeue',check);check();
   });
  }
  await decoder.flush();
  if(failure)throw failure;
  if(frames!==packets.length*1024||written!==length)throw Error('The decoded audio did not cover the declared timeline.');
  return {rate,channels,samples};
 }finally{clearTimeout(timeout);if(decoder.state!=='closed')decoder.close();}
}
