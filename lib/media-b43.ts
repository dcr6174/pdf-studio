import {decodeWav,encodeWav} from './wav-audio.ts';

const MAX=8*1024*1024;
function setting(raw:string|undefined,min:number,max:number,label:string){
 const n=Number(raw);
 if(!raw?.trim()||!Number.isInteger(n)||n<min||n>max)throw Error(label+': enter a whole number from '+min+' to '+max+'.');
 return n;
}

/** Linked envelope with a hard knee. Attack/release are one-pole time constants. */
export function compressWav(input:ArrayBuffer,values:Record<string,string>){
 if(input.byteLength>MAX)throw Error('Choose a PCM16 WAV up to 8 MiB.');
 const {rate,channels,samples}=decodeWav(input);
 const threshold=setting(values.threshold,-60,-1,'Threshold');
 const ratio=setting(values.ratio,2,12,'Ratio');
 const coefficient=(ms:number)=>ms===0?0:Math.exp(-1000/(ms*rate));
 const attack=coefficient(setting(values.attack,0,200,'Attack'));
 const release=coefficient(setting(values.release,0,2000,'Release'));
 const cutoff=32768*10**(threshold/20), exponent=1/ratio-1;
 const changed=new Int16Array(samples.length);
 let gain=1,limitedFrames=0;
 for(let i=0;i<samples.length;i+=channels){
  const peak=Math.max(Math.abs(samples[i]),channels===2?Math.abs(samples[i+1]):0);
  const target=peak>cutoff?(peak/cutoff)**exponent:1;
  const c=target<gain?attack:release;
  gain=target+c*(gain-target);
  let updated=false;
  for(let j=0;j<channels;j++){
   const s=samples[i+j],next=Math.sign(s)*Math.round(Math.abs(s)*gain);
   changed[i+j]=next;
   if(s!==next)updated=true;
  }
  if(updated)limitedFrames++;
 }
 return {buffer:encodeWav({rate,channels,samples:changed}),frames:samples.length/channels,changed:limitedFrames};
}

const tag=(v:DataView,o:number)=>String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));

/** Inspect signed sample words as stored; zero low planes do not prove effective recording precision. */
export function auditWavBitUse(input:ArrayBuffer){
 if(input.byteLength<44||input.byteLength>MAX)throw Error('Choose a WAV from 44 bytes to 8 MiB.');
 const v=new DataView(input),end=v.getUint32(4,true)+8;
 if(tag(v,0)!=='RIFF'||tag(v,8)!=='WAVE'||end!==v.byteLength)throw Error('Choose a complete little-endian RIFF WAV.');
 let bits=0,rate=0,channels=0,align=0,start=-1,length=0;
 for(let i=12;i<end;){
  if(i+8>end)throw Error('Truncated WAV chunk header.');
  const type=tag(v,i),n=v.getUint32(i+4,true),p=i+8;
  i=p+n+(n%2);
  if(i>end)throw Error('Truncated WAV chunk data or missing pad byte.');
  if(type==='fmt '){
   if(bits||n<16)throw Error('Invalid WAV format chunk.');
   if(v.getUint16(p,true)!==1)throw Error('Use classic integer PCM WAV, not float, compressed or extensible WAV.');
   channels=v.getUint16(p+2,true);rate=v.getUint32(p+4,true);align=v.getUint16(p+12,true);bits=v.getUint16(p+14,true);
   if(channels<1||channels>8||rate<8000||rate>192000||![16,24,32].includes(bits)||align!==channels*(bits/8)||v.getUint32(p+8,true)!==rate*align)throw Error('Use supported 16-, 24- or 32-bit integer PCM, 8–192 kHz and up to 8 channels.');
  }else if(type==='data'){
   if(start!==-1)throw Error('Multiple PCM data chunks are not supported.');
   start=p;length=n;
  }
 }
 if(!bits||start<0||!length||length%align)throw Error('No complete PCM sample frames found.');
 const masks=new Uint32Array(channels),frames=length/align,step=bits/8;
 for(let i=start;i<start+length;){
  for(let c=0;c<channels;c++,i+=step){
   const word=bits===32?v.getUint32(i,true):bits===24?v.getUint16(i,true)|(v.getUint8(i+2)<<16):v.getUint16(i,true);
   masks[c]|=word;
  }
 }
 return {storedBits:bits,rate,frames,channels:Array.from(masks,(mask,i)=>{
  const trailingZeroBits=mask===0?null:31-Math.clz32(mask&-mask);
  return {channel:i+1,silent:mask===0,trailingZeroBits};
 })};
}
