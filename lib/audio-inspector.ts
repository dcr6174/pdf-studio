export type AudioReport = {
  format: 'WAV' | 'MP3';
  codec: string;
  bytes: number;
  duration: number;
  channels: number;
  sampleRate: number;
  bitDepth?: number;
  bitrate: number;
  frames: number;
  tags: Record<string,string>;
  warnings: string[];
};
export const audioInspectorLimit=32*1024*1024;
const labelMap:Record<string,string>={TIT2:'Title',TPE1:'Artist',TALB:'Album',TCON:'Genre',TRCK:'Track',TYER:'Year',TDRC:'Date',INAM:'Title',IART:'Artist',IPRD:'Album',ICRD:'Date',IGNR:'Genre',ITRK:'Track',ICMT:'Comment'};
function clean(value:string){return value.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,240);}
function decode(bytes:Uint8Array,encoding='windows-1252'){return clean(new TextDecoder(encoding).decode(bytes));}
function id3Text(payload:Uint8Array){
  if(payload.length<2)return '';
  const code=payload[0],body=payload.subarray(1);
  if(code===0)return decode(body);
  if(code===3)return decode(body,'utf-8');
  if(code===2)return decode(body,'utf-16be');
  if(code===1&&body.length>1)return decode(body,body[0]===0xfe&&body[1]===0xff?'utf-16be':'utf-16le');
  return '';
}
function syncsafe(data:Uint8Array,offset:number){
  if(offset+4>data.length||data.subarray(offset,offset+4).some(byte=>byte>127))throw Error('The MP3 has an invalid ID3 size.');
  return ((data[offset]*128+data[offset+1])*128+data[offset+2])*128+data[offset+3];
}
export function inspectAudio(data:Uint8Array):AudioReport{
  if(data.length<12)throw Error('Choose a complete WAV or MP3 file.');
  if(data.length>audioInspectorLimit)throw Error('Choose a file 32 MiB or smaller.');
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
  const ascii=(start:number,end=start+4)=>String.fromCharCode(...data.subarray(start,end));
  const tags:AudioReport['tags']={},warnings:string[]=[];
  if(ascii(0)==='RIFF'&&ascii(8)==='WAVE'){
    const end=view.getUint32(4,true)+8;
    if(end>data.length||end<12)throw Error('The WAV container is incomplete.');
    let fmt=-1,total=0,hasData=false;
    for(let i=12;i+8<=end;){
      const len=view.getUint32(i+4,true),start=i+8,next=start+len+(len%2),kind=ascii(i);
      if(next>end)throw Error('A WAV data block is incomplete.');
      if(kind==='fmt '&&len>=16&&fmt<0)fmt=start;
      if(kind==='data'){total+=len;hasData=true;}
      if(kind==='LIST'&&len>=4&&ascii(start)==='INFO'){
        for(let j=start+4;j+8<=start+len;){
          const fieldSize=view.getUint32(j+4,true),fieldStart=j+8,fieldEnd=fieldStart+fieldSize;
          if(fieldEnd>start+len)break;
          const key=labelMap[ascii(j)];
          if(key&&!tags[key]){const value=decode(data.subarray(fieldStart,Math.min(fieldEnd,fieldStart+512)));if(value)tags[key]=value;}
          j=fieldEnd+(fieldSize%2);
        }
      }
      i=next;
    }
    if(fmt<0||!hasData)throw Error('A WAV format or audio data block is missing.');
    const code=view.getUint16(fmt,true),channels=view.getUint16(fmt+2,true),sampleRate=view.getUint32(fmt+4,true),byteRate=view.getUint32(fmt+8,true),blockAlign=view.getUint16(fmt+12,true),bitDepth=view.getUint16(fmt+14,true);
    if(code!==1&&code!==3)throw Error('Only PCM and IEEE float RIFF WAV encodings are supported.');
    if(!channels||!sampleRate||!blockAlign||(code===1?![8,16,24,32].includes(bitDepth):![32,64].includes(bitDepth))||blockAlign!==channels*bitDepth/8||byteRate!==sampleRate*blockAlign||total%blockAlign)throw Error('The WAV format fields or sample alignment are invalid.');
    const frames=total/blockAlign;
    return {format:'WAV',codec:code===1?'Linear PCM':'IEEE float PCM',bytes:data.length,duration:frames/sampleRate,channels,sampleRate,bitDepth,bitrate:byteRate*8,frames,tags,warnings};
  }

  let cursor=0;
  if(ascii(0,3)==='ID3'){
    const version=data[3],flags=data[5],end=10+syncsafe(data,6);
    cursor=end+(version===4&&(flags&16)?10:0);
    if(cursor>data.length)throw Error('The MP3 metadata block is incomplete.');
    if((version===3||version===4)&&!(flags&128)&&!(flags&64)){
      for(let i=10;i+10<=end;){
        const id=ascii(i);if(!/^[A-Z0-9]{4}$/.test(id))break;
        const size=version===4?syncsafe(data,i+4):view.getUint32(i+4),start=i+10,next=start+size;
        if(!size||next>end)break;
        const unsupportedFlags=data[i+9]&(version===3?224:79);
        const key=labelMap[id];
        if(key&&!unsupportedFlags&&!tags[key]){const value=id3Text(data.subarray(start,Math.min(next,start+1024)));if(value)tags[key]=value;}
        i=next;
      }
    }else warnings.push('ID3 tag version or options are not supported; audio properties can still be inspected.');
  }
  let end=data.length;
  if(end-cursor>=128&&ascii(end-128,end-125)==='TAG'){
    const base=end-125;
    for(const [key,begin,count] of [['Title',0,30],['Artist',30,30],['Album',60,30],['Year',90,4]] as const){
      const value=decode(data.subarray(base+begin,base+begin+count));if(value&&!tags[key])tags[key]=value;
    }
    end-=128;
  }
  const rate1=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320];
  const rate2=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
  function readFrame(at:number){
    if(at+4>end)return;
    const a=data[at],b=data[at+1],c=data[at+2],d=data[at+3],version=(b>>3)&3,layer=(b>>1)&3,k=(c>>4)&15,s=(c>>2)&3;
    if(a!==255||(b&224)!==224||version===1||layer!==1||!k||k===15||s===3)return;
    const sampleRate=[44100,48000,32000][s]/(version===3?1:version===2?2:4),samples=version===3?1152:576;
    const bytes=Math.floor(samples/8*(version===3?rate1[k]:rate2[k])*1000/sampleRate)+((c>>1)&1);
    return {sampleRate,samples,bytes,channels:d>>6===3?1:2,version};
  }
  let first=readFrame(cursor);
  for(const stop=Math.min(end-4,cursor+4096);cursor<stop;cursor++){
    const base=readFrame(cursor),next=base&&readFrame(cursor+base.bytes);
    if(base&&next&&base.sampleRate===next.sampleRate&&base.version===next.version){first=base;break;}
    first=undefined;
  }
  if(!first||cursor+first.bytes>end)throw Error('No supported WAV or MPEG Layer III audio frames found.');
  let frames=0,audioBytes=0,samples=0,channels=first.channels;
  for(let i=cursor;i<end;){
    const frame=readFrame(i);
    if(!frame||i+frame.bytes>end||frame.sampleRate!==first.sampleRate||frame.version!==first.version){warnings.push('Inspection stopped at unrecognized or incomplete data; duration and bitrate cover only the recognized frame sequence.');break;}
    if(frame.channels!==channels)channels=Math.max(channels,frame.channels);
    frames++;samples+=frame.samples;audioBytes+=frame.bytes;i+=frame.bytes;
  }
  if(frames<2)throw Error('At least two complete MPEG Layer III frames are required.');
  warnings.push('MP3 duration counts encoded frames and can include encoder delay or padding.');
  const duration=samples/first.sampleRate;
  return {format:'MP3',codec:'MPEG '+(first.version===3?'1':first.version===2?'2':'2.5')+' Layer III',bytes:data.length,duration,channels,sampleRate:first.sampleRate,bitrate:Math.round(audioBytes*8/duration),frames,tags,warnings};
}
