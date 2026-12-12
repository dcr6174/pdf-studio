import {decodeWav,type WavAudio} from './wav-audio.ts';

export function wavToPcmAiff(bytes:ArrayBuffer){
 if(bytes.byteLength>8*1024*1024)throw Error('Choose a PCM16 WAV of up to 8 MiB.');
 const {channels,rate,samples}=decodeWav(bytes);
 const size=samples.length*2,buffer=new ArrayBuffer(54+size),v=new DataView(buffer);
 const put=(offset:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i));};
 const frames=samples.length/channels,exponent=31-Math.clz32(rate);
 put(0,'FORM');v.setUint32(4,46+size);put(8,'AIFFCOMM');v.setUint32(16,18);
 v.setUint16(20,channels);v.setUint32(22,frames);v.setUint16(26,16);
 v.setUint16(28,16383+exponent);v.setBigUint64(30,BigInt(rate)<<BigInt(63-exponent));
 put(38,'SSND');v.setUint32(42,8+size);
 for(let i=0;i<samples.length;i++)v.setInt16(54+2*i,samples[i]);
 return {buffer,rate,channels,frames};
}

const escapeXml=(s:string)=>s.replace(/[&<>]/g,c=>c==='&'?'&amp;':c==='<'?'&lt;':'&gt;');
const ttmlTime=/^(\d{2,3}):([0-5]\d):([0-5]\d),(\d{3})$/u;
function ms(value:string){
 const m=ttmlTime.exec(value);
 if(!m)throw Error('Use SRT times in HH:MM:SS,mmm format.');
 return Number(m[1])*3600000+Number(m[2])*60000+Number(m[3])*1000+Number(m[4]);
}
export function srtToPlainTtml(source:string,language:string){
 if(!/^[a-z]{2,3}(?:-[A-Z]{2})?$/u.test(language))throw Error('Use an ISO language tag such as en, en-IN or te.');
 if(!source||new TextEncoder().encode(source).length>512*1024||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff\p{Cs}]/u.test(source))
  throw Error('Choose valid UTF-8 SRT text up to 512 KiB, without binary control characters.');
 const blocks=source.replace(/^\uFEFF/u,'').replace(/\r\n?/g,'\n') .replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/gu,'').split(/\n[ \t]*\n(?:[ \t]*\n)*/u);
 if(blocks.length>2000)throw Error('Use no more than 2,000 cues.');
 const ids=new Set<string>();
 let previousEnd=-1;
 const rows=blocks.map((block,i)=>{
  const [id,line,...body]=block.split('\n'),m=/^(\S+)[ \t]+-->[ \t]+(\S+)\s*$/u.exec(line??'');
  if(!/^\d{1,9}$/u.test(id)||ids.has(String(Number(id)))||!m||!body.length||!body.some(x=>x.trim()))throw Error('Cue '+(i+1)+' needs a unique numeric ID, a plain timing line and caption text.');
  ids.add(String(Number(id)));const begin=ms(m[1]),end=ms(m[2]);
  if(begin<previousEnd||end<=begin)throw Error('Use sorted nonoverlapping cues with positive durations.');
  previousEnd=end;
  if(body.some(l=>/<\/?(?:i|b|u|s|font|ruby|rt)\b|\{\\/iu.test(l)))throw Error('Remove inline SRT styling before making plain TTML.');
  return '   <p begin="'+begin+'ms" end="'+end+'ms">'+body.map(escapeXml).join('<br/>')+'</p>';
 });
 return {count:rows.length,text:['<?xml version="1.0" encoding="UTF-8"?>','<tt xmlns="http://www.w3.org/ns/ttml" xml:lang="'+language+'" xml:space="preserve">',' <body>','  <div>',...rows,'  </div>',' </body>','</tt>',''].join('\n')};
}

const n=2048;
const bands=[{min:0,max:250,label:'Low'},{min:250,max:2000,label:'Mid'},{min:2000,max:null,label:'High'}];
function fft(re:Float64Array,im:Float64Array){
 for(let i=1,j=0;i<n;i++){
  let bit=n>>1;
  while(j&bit){j^=bit;bit>>=1;}
  j^=bit;
  if(i<j){[re[i],re[j]]=[re[j],re[i]];}
 }
 for(let len=2;len<=n;len<<=1){
  for(let j=0;j<len/2;j++){
   const c=Math.cos(-2*Math.PI*j/len),s=Math.sin(-2*Math.PI*j/len);
   for(let a=j;a<n;a+=len){
    const b=a+len/2,tr=re[b]*c-im[b]*s,ti=re[b]*s+im[b]*c;
    re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;
   }
  }
 }
}
export function bandSnapshot(audio:WavAudio,startMs:number){
 const {rate,channels,samples}=audio;
 if(rate>48000)throw Error('Use a PCM16 WAV at 8–48 kHz.');
 const frame=Math.round(startMs*rate/1000);
 if(!Number.isInteger(startMs)||startMs<0||startMs>60000||frame+n>samples.length/channels)
  throw Error('Choose a whole start time from 0–60,000 ms with 2,048 frames still available.');
 const reports=[];
 for(let c=0;c<channels;c++){
  const re=new Float64Array(n),im=new Float64Array(n),power=[0,0,0];
  let mean=0;
  for(let i=0;i<n;i++)mean+=samples[(frame+i)*channels+c];
  mean/=n;
  for(let i=0;i<n;i++) re[i]=(samples[(i+frame)*channels+c]-mean)*(0.5-0.5*Math.cos(2*Math.PI*i/(n-1)));
  fft(re,im);
  for(let k=1;k<=n/2;k++){const hz=k*rate/n;
   power[hz<250?0:hz<2000?1:2]+=(re[k]**2+im[k]**2)*(k===n/2?1:2);}
  const total=power.reduce((a,b)=>a+b,0);
  reports.push({channel:channels===1?'Mono':c===0?'Left':'Right',bandPercent:bands.map((band,i)=>({...band,percent:total?Math.round(power[i]*1e6/total)/1e4:null}))});
 }
 return {startFrame:frame,frameCount:n,rateHz:rate,binWidthHz:rate/n,nyquistHz:rate/2,reports};
}
