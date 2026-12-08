/** Interleaved signed 16-bit PCM. No browser codecs or network needed. */
export type WavAudio={rate:number;channels:1|2;samples:Int16Array};
export type WavResult={audio:WavAudio;clipped:number;note?:string};
export const MAX_WAV_BYTES=32*1024*1024;
const MAX_SAMPLES=(MAX_WAV_BYTES-44)/2;
function check(audio:WavAudio){
 if(!Number.isInteger(audio.rate)||audio.rate<8000||audio.rate>192000||![1,2].includes(audio.channels)||audio.samples.length<1||audio.samples.length%audio.channels||audio.samples.length>MAX_SAMPLES)throw Error('Use mono or stereo audio, 8–192 kHz, within the 32 MiB limit.');
}
function fourCC(v:DataView,i:number){return String.fromCharCode(v.getUint8(i),v.getUint8(i+1),v.getUint8(i+2),v.getUint8(i+3));}
export function decodeWav(bytes:ArrayBuffer):WavAudio{
 if(bytes.byteLength<44||bytes.byteLength>MAX_WAV_BYTES)throw Error('Choose a nonempty PCM16 WAV file of up to 32 MiB.');
 const v=new DataView(bytes);
 if(fourCC(v,0)!=='RIFF'||fourCC(v,8)!=='WAVE')throw Error('Only little-endian RIFF/WAVE files are supported.');
 const end=v.getUint32(4,true)+8;
 if(end>bytes.byteLength||end<44)throw Error('The WAV container is incomplete.');
 let rate=0,channels=0,align=0,dataAt=-1,dataSize=0,formatSeen=false;
 for(let p=12;p+8<=end;){
  const name=fourCC(v,p),size=v.getUint32(p+4,true),start=p+8,next=start+size+(size%2);
  if(next>end)throw Error('A WAV chunk is truncated.');
  if(name==='fmt '){
   if(formatSeen||size<16)throw Error('Invalid WAV format chunk.');
   formatSeen=true;channels=v.getUint16(start+2,true);rate=v.getUint32(start+4,true);align=v.getUint16(start+12,true);
   if(v.getUint16(start,true)!==1||v.getUint16(start+14,true)!==16||![1,2].includes(channels)||align!==channels*2||v.getUint32(start+8,true)!==rate*align)throw Error('Use uncompressed 16-bit PCM WAV (mono or stereo). Other WAV codecs are not supported.');
  }else if(name==='data'){
   if(dataAt!==-1)throw Error('Multiple audio data chunks are not supported.');
   dataAt=start;dataSize=size;
  }
  p=next;
 }
 if(!formatSeen||dataAt<0||!dataSize||dataSize%align)throw Error('No complete PCM audio frames found.');
 const samples=new Int16Array(dataSize/2);for(let i=0;i<samples.length;i++)samples[i]=v.getInt16(dataAt+i*2,true);
 const audio:WavAudio={rate,channels:channels as 1|2,samples};check(audio);return audio;
}
export function encodeWav(audio:WavAudio):ArrayBuffer{
 check(audio);const bytes=new ArrayBuffer(44+audio.samples.length*2),v=new DataView(bytes);
 const name=(at:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};
 name(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);name(8,'WAVE');name(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,audio.channels,true);v.setUint32(24,audio.rate,true);v.setUint32(28,audio.rate*audio.channels*2,true);v.setUint16(32,audio.channels*2,true);v.setUint16(34,16,true);name(36,'data');v.setUint32(40,audio.samples.length*2,true);
 for(let i=0;i<audio.samples.length;i++)v.setInt16(44+i*2,audio.samples[i],true);return bytes;
}
export function wavInfo(audio:WavAudio){check(audio);let peak=0,sum=0;for(const sample of audio.samples){const n=sample/32768;peak=Math.max(peak,Math.abs(n));sum+=n*n;}return {seconds:audio.samples.length/audio.channels/audio.rate,rate:audio.rate,channels:audio.channels,peakDb:peak===0?null:20*Math.log10(peak),rmsDb:sum===0?null:10*Math.log10(sum/audio.samples.length)};}
function setting(values:Record<string,string>,key:string,min:number,max:number){const raw=values[key],n=Number(raw);if(!raw?.trim()||!Number.isFinite(n)||n<min||n>max)throw Error('Check '+key+': use a number from '+min+' to '+max+'.');return n;}
export function processWav(source:WavAudio,slug:string,values:Record<string,string>):WavResult{
 check(source);const {samples,rate,channels}=source,frames=samples.length/channels,seconds=frames/rate;let output:Int16Array,clipped=0,note:string|undefined;
 const result=(s:Int16Array,c:1|2=channels):WavResult=>{const audio={rate,channels:c,samples:s};check(audio);return {audio,clipped,note};};
 const bounded=(n:number)=>{const v=Math.round(n);if(v>32767||v< -32768)clipped++;return Math.max(-32768,Math.min(32767,v));};
 if(slug==='wav-trim'){
  const start=setting(values,'start',0,seconds),end=setting(values,'end',0,seconds),a=Math.round(start*rate),b=Math.round(end*rate);
  if(b<=a)throw Error('End must be after start by at least one audio frame.');return result(samples.slice(a*channels,b*channels));
 }
 if(slug==='wav-reverse'){output=new Int16Array(samples.length);for(let f=0;f<frames;f++)for(let c=0;c<channels;c++)output[f*channels+c]=samples[(frames-1-f)*channels+c];return result(output);}
 if(slug==='wav-mono'||slug==='wav-extract-channel'){
  if(slug==='wav-extract-channel'&&channels!==2)throw Error('Channel extraction needs stereo input.');
  if(channels===1){note='Already mono; audio unchanged.';return result(samples.slice(),1);}
  const channel=slug==='wav-extract-channel'?setting(values,'channel',1,2):0;
  if(!Number.isInteger(channel))throw Error('Select channel 1 or 2.');
  output=new Int16Array(frames);for(let i=0;i<frames;i++)output[i]=channel?samples[i*2+channel-1]:Math.round((samples[i*2]+samples[i*2+1])/2);return result(output,1);
 }
 if(slug==='wav-normalize'||slug==='wav-gain'){
  let gain:number;
  if(slug==='wav-normalize'){const target=setting(values,'target',-60,0);let peak=0;for(const x of samples)peak=Math.max(peak,Math.abs(x));if(!peak){note='The audio is silent; nothing to normalize.';return result(samples.slice());}gain=32767*Math.pow(10,target/20)/peak;}
  else gain=Math.pow(10,setting(values,'gain',-60,24)/20);
  output=new Int16Array(samples.length);for(let i=0;i<samples.length;i++)output[i]=bounded(samples[i]*gain);return result(output);
 }
 if(slug==='wav-fade-in'||slug==='wav-fade-out'){
  const duration=setting(values,'duration',.001,seconds),count=Math.min(frames,Math.max(1,Math.round(duration*rate)));output=samples.slice();
  for(let i=0;i<count;i++){const f=slug==='wav-fade-in'?i:frames-1-i,factor=count===1?0:i/(count-1);for(let c=0;c<channels;c++)output[f*channels+c]=Math.round(samples[f*channels+c]*factor);}return result(output);
 }
 if(slug==='wav-remove-edge-silence'){
  const threshold=32768*Math.pow(10,setting(values,'threshold',-90,-1)/20);
  const quiet=(f:number)=>{for(let c=0;c<channels;c++)if(Math.abs(samples[f*channels+c])>=threshold)return false;return true;};
  let start=0,end=frames;while(start<end&&quiet(start))start++;while(end>start&&quiet(end-1))end--;
  if(start===end)throw Error('All audio is below this threshold. Choose a lower threshold.');
  return result(samples.slice(start*channels,end*channels));
 }
 if(slug==='wav-add-silence'){
  const before=Math.round(setting(values,'before',0,60)*rate)*channels,after=Math.round(setting(values,'after',0,60)*rate)*channels;
  if(before+samples.length+after>MAX_SAMPLES)throw Error('The padded result exceeds 32 MiB.');
  output=new Int16Array(before+samples.length+after);output.set(samples,before);return result(output);
 }
 throw Error('Unknown audio tool.');
}
export function sampleWav():WavAudio{
 const rate=16000,channels=2,samples=new Int16Array(rate*2*channels);
 for(let i=rate/4;i<rate*7/4;i++){const envelope=Math.min(1,(i-rate/4)/160,(rate*7/4-i)/160);samples[i*2]=Math.round(10000*envelope*Math.sin(2*Math.PI*440*i/rate));samples[i*2+1]=Math.round(8000*envelope*Math.sin(2*Math.PI*660*i/rate));}
 return {rate,channels,samples};
}
