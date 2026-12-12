import {decodeWav} from './wav-audio.ts';

function uint(raw:string,label:string,min:number,max:number){
 if(!/^\d{1,10}$/.test(raw))throw Error('Enter a whole number for '+label+'.');
 const value=Number(raw);
 if(value<min||value>max)throw Error('Check '+label+': allowed range '+min+' to '+max+'.');
 return value;
}
function four(v:DataView,p:number){return String.fromCharCode(...new Uint8Array(v.buffer,v.byteOffset+p,4));}
export function wavSamplerLoop(source:ArrayBuffer,startText:string,endText:string){
 if(source.byteLength>16*1024*1024)throw Error('Use a PCM16 WAV no larger than 16 MiB.');
 const a=decodeWav(source),frames=a.samples.length/a.channels,v=new DataView(source);
 if(v.getUint32(4,true)+8!==v.byteLength)throw Error('The declared RIFF length must match the file.');
 let cursor=12,chunks=0;
 while(cursor<v.byteLength){
  if(cursor+8>v.byteLength||++chunks>4096)throw Error('Incomplete or excessive WAV chunks.');
  if(four(v,cursor)==='smpl')throw Error('This file has a sampler chunk already. Its settings were not overwritten.');
  const count=v.getUint32(cursor+4,true);
  cursor+=8+count+(count%2);
  if(cursor>v.byteLength)throw Error('A WAV chunk is truncated.');
 }
 const start=uint(startText,'start frame',0,frames-1),end=uint(endText,'last included frame',0,frames-1);
 if(end<=start)throw Error('The last included frame must follow the start frame.');
 const output=new ArrayBuffer(source.byteLength+68),bytes=new Uint8Array(output),o=new DataView(output),base=source.byteLength;
 bytes.set(new Uint8Array(source));bytes.set([115,109,112,108],base);
 o.setUint32(4,output.byteLength-8,true);
 o.setUint32(base+4,60,true);o.setUint32(base+16,Math.round(1e9/a.rate),true);
 o.setUint32(base+20,60,true);o.setUint32(base+36,1,true);
 // Loop ID zero, forward type zero, fractional displacement zero, play count zero (infinite).
 o.setUint32(base+52,start,true);o.setUint32(base+56,end,true);
 return {output,start,end,frames,rate:a.rate};
}
function stamp(ms:number){
 const h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60;
 return [h,m,s].map(v=>String(v).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0');
}
export function lrcToSrt(source:string,lastText:string){
 const last=uint(lastText,'last cue duration',250,10000), events:{start:number,text:string}[]=[];
 let offset=0,offsetSeen=false;
 for(const raw of source.replace(/^\ufeff/,'').split(/\r\n|\r|\n/)){
  const line=raw.trim();
  if(!line)continue;
  const off=/^\[offset:([+-]?\d{1,6})\]$/i.exec(line);
  if(off){
   if(offsetSeen||events.length)throw Error('Use at most one offset header before the timed lines.');
   offset=Number(off[1]);offsetSeen=true;continue;
  }
  if(/^\[(?:ar|al|ti|au|by|re|ve|length):[^\]\r\n]{0,500}\]$/i.test(line))continue;
  let rest=line,tag:RegExpExecArray|null;
  const starts:number[]=[];
  while((tag=/^\[(\d{1,3}):([0-5]\d)(?:[.:](\d{2,3}))?\]/.exec(rest))){
   const start=(Number(tag[1])*60+Number(tag[2]))*1000+Number((tag[3]??'0').padEnd(3,'0'))+offset;
   if(start<0||start>=21600000)throw Error('A lyric starts before zero or at six hours or more after the offset.');
   starts.push(start);if(starts.length+events.length>2000)throw Error('Use up to 2,000 timed cues.');
   rest=rest.slice(tag[0].length);
  }
  rest=rest.trim();
  if(!starts.length||!rest||rest.length>500||/[<>\[\]\u0000-\u001f\u007f]/u.test(rest))throw Error('Use plain timed lyrics with nonempty text; inline timing or markup is not supported.');
  for(const start of starts)events.push({start,text:rest});
 }
 if(!events.length)throw Error('No timed lyrics found.');
 events.sort((a,b)=>a.start-b.start);
 for(let i=1;i<events.length;i++)if(events[i].start===events[i-1].start)throw Error('Two lyrics start at the same time. Give each lyric a unique start.');
 const output=events.map((event,i)=>String(i+1)+'\n'+stamp(event.start)+' --> '+stamp(events[i+1]?.start??event.start+last)+'\n'+event.text).join('\n\n')+'\n';
 return {output,cues:events.length,offset};
}
type On={tick:number,clock:bigint,channel:number,note:number,velocity:number};
export function midiNotesCsv(source:ArrayBuffer){
 if(source.byteLength<26||source.byteLength>1024*1024)throw Error('Choose a Standard MIDI file up to 1 MiB.');
 const v=new DataView(source),size=v.byteLength;
 if(four(v,0)!=='MThd'||v.getUint32(4)!==6||v.getUint16(8)!==0||v.getUint16(10)!==1||four(v,14)!=='MTrk'||v.getUint32(18)!==size-22)throw Error('Use a complete format 0 MIDI file with one track.');
 const ppqn=v.getUint16(12);if(!ppqn||ppqn&0x8000)throw Error('Use ticks per quarter note (PPQN), not SMPTE timing.');
 let p=22,tick=0,clock=BigInt(0),tempo=BigInt(500000),status=0,ended=false,events=0,tempoChanges=0;
 const active=new Map<number,On>(),notes:(On&{endTick:number,endClock:bigint})[]=[];
 const read=()=>{if(p>=size)throw Error('A MIDI event is truncated.');return v.getUint8(p++);};
 function vlq(){let x=0;for(let i=0;i<4;i++){const b=read();x=x*128+(b&127);if(!(b&128))return x;}throw Error('Invalid MIDI variable length value.');}
 function value(){const x=read();if(x>127)throw Error('Invalid channel data byte.');return x;}
 while(p<size){
  if(++events>100000)throw Error('Use at most 100,000 track events.');
  const delta=vlq();tick+=delta;clock+=BigInt(delta)*tempo;
  if(tick>100000000||clock>BigInt(ppqn)*BigInt(86400000000))throw Error('Use up to 100 million ticks and 24 hours.');
  let code=read(),running=false;
  if(code<128){if(!status)throw Error('Running status is missing its channel event.');p--;code=status;running=true;}
  if(code===255){
   status=0;const type=read(),n=vlq();
   if(p+n>size)throw Error('A MIDI meta event is truncated.');
   if(type===47){if(n||p!==size)throw Error('Use one end-of-track marker at the end.');ended=true;break;}
   if(type===81){
    if(n!==3)throw Error('A MIDI tempo event is malformed.');
    tempo=BigInt(v.getUint8(p)*65536+v.getUint8(p+1)*256+v.getUint8(p+2));if(!tempo)throw Error('MIDI tempo must be positive.');
    tempoChanges++;
   }
   p+=n;continue;
  }
  if(code===240||code===247){status=0;const n=vlq();if(p+n>size)throw Error('A system-exclusive event is truncated.');p+=n;continue;}
  if(code<128||code>=240)throw Error('Unsupported MIDI status.');
  if(!running)status=code;
  const kind=code>>4,channel=(code&15)+1,note=value(),velocity=kind===12||kind===13?0:value();
  if(kind!==8&&kind!==9)continue;
  const key=channel*128+note;
  if(kind===9&&velocity){
   if(active.has(key))throw Error('Overlapping note-ons on the same channel and pitch are ambiguous.');
   active.set(key,{tick,clock,channel,note,velocity});continue;
  }
  const start=active.get(key);if(!start)throw Error('A note-off has no matching note-on.');
  active.delete(key);notes.push({...start,endTick:tick,endClock:clock});
  if(notes.length>12000)throw Error('Use at most 12,000 paired notes.');
 }
 if(!ended||active.size||!notes.length)throw Error('Use a complete MIDI track with paired notes.');
 notes.sort((a,b)=>a.tick-b.tick||a.channel-b.channel||a.note-b.note);
 const micros=(clock:bigint)=>{const d=BigInt(ppqn);return ((clock*BigInt(2)+d)/(d*BigInt(2))).toString();};
 const output='channel,note,velocity,start_tick,end_tick,start_us,end_us,duration_us\n'+notes.map(n=>[
  n.channel,n.note,n.velocity,n.tick,n.endTick,micros(n.clock),micros(n.endClock),micros(n.endClock-n.clock),
 ].join(',')).join('\n')+'\n';
 return {output,notes:notes.length,ppqn,tempoChanges};
}
