const MIB=1024*1024, MAX_WAV=16*MIB, MAX_ASS=256*1024;
type WaveChunk={name:string;offset:number;size:number};
function wave(bytes:Uint8Array){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const str=(at:number)=>String.fromCharCode(...bytes.subarray(at,at+4));
 if(bytes.length<12||bytes.length>MAX_WAV||str(0)!=='RIFF'||str(8)!=='WAVE'||v.getUint32(4,true)!==bytes.length-8)throw Error('Choose a complete little-endian RIFF WAV up to 16 MiB.');
 const chunks:WaveChunk[]=[];
 for(let at=12;at<bytes.length;){
  if(chunks.length>=256||at+8>bytes.length)throw Error('The WAV chunk table is incomplete or too large.');
  const size=v.getUint32(at+4,true),end=at+8+size+(size&1);
  if(end>bytes.length)throw Error('A WAV chunk is truncated.');
  chunks.push({name:str(at),offset:at+8,size});at=end;
 }
 function one(name:string){const found=chunks.filter(c=>c.name===name);if(found.length!==1)throw Error('The WAV needs exactly one '+name.trim()+' chunk.');return found[0];}
 const fmt=one('fmt '), data=one('data');
 if(fmt.size<16||fmt.offset>data.offset)throw Error('The WAV format chunk is missing or invalid.');
 const tag=v.getUint16(fmt.offset,true),channels=v.getUint16(fmt.offset+2,true),rate=v.getUint32(fmt.offset+4,true),byteRate=v.getUint32(fmt.offset+8,true),block=v.getUint16(fmt.offset+12,true),bits=v.getUint16(fmt.offset+14,true);
 if(channels<1||channels>2||rate<8000||rate>192000||block<1||byteRate!==block*rate||data.size<block||data.size%block)throw Error('Use a complete mono or stereo WAV at 8–192 kHz with whole frames.');
 return {v,fmt,data,one,tag,channels,rate,block,bits,frames:data.size/block};
}
function putAscii(bytes:Uint8Array,at:number,txt:string){for(let i=0;i<txt.length;i++)bytes[at+i]=txt.charCodeAt(i);}
function lawByte(value:number,aLaw:boolean){
 if(aLaw){
  const picked=value^0x55, segment=(picked>>4)&7;
  let n=((picked&15)<<4)+(segment===0?8:264);
  if(segment>1)n<<=segment-1;
  return picked&128?n:-n;
 }
 const picked=(~value)&255, n=((((picked&15)<<3)+132)<<((picked>>4)&7))-132;
 return picked&128?-n:n;
}
export function decodeG711Wav(bytes:Uint8Array){
 const {fmt,tag,channels,rate,block,bits,data,frames,v}=wave(bytes);
 if((tag!==6&&tag!==7)||bits!==8||block!==channels||(fmt.size!==16&&(fmt.size!==18||v.getUint16(fmt.offset+16,true)!==0)))throw Error('Use G.711 A-law or μ-law WAV; already uncompressed PCM is not supported.');
 if(data.size>8*MIB)throw Error('The encoded audio is larger than 8 MiB.');
 const output=new Uint8Array(44+data.size*2),q=new DataView(output.buffer);
 putAscii(output,0,'RIFF');q.setUint32(4,output.length-8,true);putAscii(output,8,'WAVEfmt ');q.setUint32(16,16,true);
 q.setUint16(20,1,true);q.setUint16(22,channels,true);q.setUint32(24,rate,true);q.setUint32(28,rate*channels*2,true);q.setUint16(32,channels*2,true);q.setUint16(34,16,true);
 putAscii(output,36,'data');q.setUint32(40,data.size*2,true);
 for(let i=0;i<data.size;i++)q.setInt16(44+i*2,lawByte(bytes[data.offset+i],tag===6),true);
 return {output,law:tag===6?'A-law':'μ-law',frames,channels,rate};
}
export function setBroadcastWavReference(bytes:Uint8Array,time:string){
 const {one,tag,channels,rate,block,bits,frames,v}=wave(bytes);
 if(tag!==1||bits!==16||block!==channels*2)throw Error('Use an uncompressed PCM16 Broadcast WAV.');
 const bext=one('bext');
 if(bext.size<602||v.getUint16(bext.offset+346,true)>2)throw Error('The bext metadata is incomplete or uses an unsupported version.');
 const m=time.trim().match(/^(\d\d):([0-5]\d):([0-5]\d)(?:\.(\d{1,3}))?$/);
 if(!m||Number(m[1])>23)throw Error('Enter a time from 00:00:00 to 23:59:59.999 as HH:MM:SS.mmm.');
 const millis=((Number(m[1])*3600+Number(m[2])*60+Number(m[3]))*1000+Number((m[4]??'').padEnd(3,'0')));
 const reference=Math.round(millis*rate/1000), output=Uint8Array.from(bytes), dv=new DataView(output.buffer);
 const old=v.getBigUint64(bext.offset+338,true).toString();
 dv.setBigUint64(bext.offset+338,BigInt(reference),true);
 return {output,reference,old,rate,channels,frames};
}
const toMs=(t:string)=>{
 const m=t.trim().match(/^(\d{1,2}):([0-5]\d):([0-5]\d)\.(\d\d)$/);
 if(!m)throw Error('Use ASS timestamps in H:MM:SS.cc format.');
 return (Number(m[1])*3600+Number(m[2])*60+Number(m[3]))*1000+10*Number(m[4]);
};
const srtStamp=(ms:number)=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0');
export function assDialogueToSrt(source:string){
 if(new TextEncoder().encode(source).length>MAX_ASS||source.includes('\0'))throw Error('Use UTF-8 ASS text up to 256 KiB.');
 let inEvents=false,seenEvents=false,fields:string[]=[],lastEnd=0,comments=0,styling=0;
 const rows:string[]=[];
 for(const line of source.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/)){
  const x=line.trim();
  if(!x||x.startsWith(';'))continue;
  if(/^\[[^\]]+\]$/.test(x)){
   inEvents=x.toLowerCase()==='[events]';
   if(inEvents&&seenEvents)throw Error('Use one [Events] section.');
   seenEvents||=inEvents;continue;
  }
  if(!inEvents)continue;
  const sep=line.indexOf(':'), kind=line.slice(0,sep).trim().toLowerCase(), body=line.slice(sep+1).trimStart();
  if(kind==='format'){
   if(fields.length||rows.length)throw Error('Use one event Format line before dialogue.');
   fields=body.split(',').map(s=>s.trim().toLowerCase());
   if(fields.length>24||new Set(fields).size!==fields.length||!fields.includes('start')||!fields.includes('end')||fields.at(-1)!=='text')throw Error('The event Format needs unique Start and End columns and Text last.');
  }else if(kind==='comment')comments++;
  else if(kind==='dialogue'){
   if(!fields.length||rows.length>=2000)throw Error('Use an event Format line before dialogue and no more than 2,000 cues.');
   const cells:string[]=[];let rest=body;
   for(let i=1;i<fields.length;i++){const comma=rest.indexOf(',');if(comma<0)throw Error('A dialogue line is missing event columns.');cells.push(rest.slice(0,comma));rest=rest.slice(comma+1);}
   const effect=fields.indexOf('effect');if(effect>=0&&cells[effect]?.trim())throw Error('Remove dialogue effects before exporting.');
   const start=toMs(cells[fields.indexOf('start')]),end=toMs(cells[fields.indexOf('end')]);
   if(start<lastEnd||end<=start)throw Error('Use chronological, non-overlapping cues with positive durations.');
   lastEnd=end;
   const unstyled=rest.replace(/\{([^{}]*)\}/g,(_whole:string,t:string)=>{
    if(!/^(?:\\[bius][01])+$/.test(t))throw Error('Only basic bold, italic, underline and strikeout overrides are supported. Remove complex styling or drawings first.');
    styling++;return '';
   });
   const text=unstyled.replace(/\\[Nn]/g,'\n').replace(/\\h/g,'\u00A0').trim();
   if(!text||/[{}<>\\]/.test(text)||Array.from(text).some(c=>c<' '&&c!=='\n'&&c!=='\t')||text.split('\n').some(l=>!l.trim()))throw Error('Dialogue must contain plain text without ambiguous escapes, markup, or empty lines.');
   rows.push(rows.length+1+'\n'+srtStamp(start)+' --> '+srtStamp(end)+'\n'+text);
  }else throw Error('Remove unsupported entries in the ASS Events section.');
 }
 if(!rows.length)throw Error('No supported dialogue was found in the ASS Events section.');
 return {srt:rows.join('\n\n')+'\n',cues:rows.length,comments,styling};
}
