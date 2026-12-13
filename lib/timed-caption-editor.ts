export const EDITOR_MAX_SRT_BYTES=1024*1024;
export const EDITOR_MAX_CUES=800;
export const EDITOR_MAX_TEXT=2000;
export const EDITOR_MAX_TIME=359_999_999;
const blocked=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
const positioning=/^(?:[ \t]+[XY][12]:\d{1,5}){0,4}[ \t]*$/u;
export type TimedCaption={id:number;start:number;end:number;body:string;positioning:string};
export type CaptionChange={start:string;end:string;body:string};
export type CaptionWarning={id:number;kind:'overlap'|'beyond video'};

export function parseCaptionTime(value:string) {
  const m=/^(\d{1,2}):([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(value.trim());
  if(!m)throw Error('Use hours:minutes:seconds, then three milliseconds digits (00:00:02,500).');
  return ((Number(m[1])*60+Number(m[2]))*60+Number(m[3]))*1000+Number(m[4]);
}

export function captionStamp(ms:number) {
  if(!Number.isSafeInteger(ms)||ms<0||ms>EDITOR_MAX_TIME)throw Error('Choose a time from 0 through 99:59:59,999.');
  const pad=(n:number,length=2)=>String(n).padStart(length,'0');
  return `${pad(Math.floor(ms/3600000))}:${pad(Math.floor(ms/60000)%60)}:${pad(Math.floor(ms/1000)%60)},${pad(ms%1000,3)}`;
}

function captionBody(text:string) {
  const body=text.replace(/\r\n?/gu,'\n').replace(/^\n+|\n+$/gu,'');
  if(!body.trim()) throw Error('Enter caption text.');
  if(/(?:^|\n)[ \t]*(?:\n|$)/u.test(body)) throw Error('Use an ordinary line break; a completely blank line ends an SRT cue.');
  if(body.length>EDITOR_MAX_TEXT||blocked.test(body))throw Error('Use up to 2,000 characters per caption without binary control characters.');
  return body;
}

export function editCaption(id:number,change:CaptionChange,extras=''):TimedCaption {
  const start=parseCaptionTime(change.start);
  const end=parseCaptionTime(change.end);
  if(end<=start)throw Error('End time must be later than start time.');
  if(extras.length>60||!positioning.test(extras))throw Error('Unsupported SRT cue positioning.');
  return {id,start,end,body:captionBody(change.body),positioning:extras.replace(/[ \t]+$/u,'')};
}

export function readCaptionProject(source:string):TimedCaption[] {
  if(source.length>EDITOR_MAX_SRT_BYTES||new TextEncoder().encode(source).length>EDITOR_MAX_SRT_BYTES||blocked.test(source))
    throw Error('Choose a UTF-8 SRT up to 1 MiB without binary control characters.');
  const clean=source.replace(/^\uFEFF/u,'').replace(/\r\n?/gu,'\n').replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/gu,'');
  const blocks=clean?clean.split(/\n[ \t]*\n(?:[ \t]*\n)*/u):[];
  if(blocks.length<1||blocks.length>EDITOR_MAX_CUES)throw Error('Choose an SRT with 1–800 captions.');
  return blocks.map((block,i)=>{
    try {
      const [num,timing,...text]=block.split('\n');
      if(!/^\d{1,10}$/u.test(num.trim())||!timing)throw Error('Missing cue number or timing line.');
      const times=/^[ \t]*(\S+)[ \t]+-->[ \t]+([^ \t]+)([ \t].*)?$/u.exec(timing);
      if(!times)throw Error('Invalid SRT timing line.');
      return editCaption(i+1,{start:times[1],end:times[2],body:text.join('\n')},times[3]??'');
    } catch(e) {throw Error('Caption '+(i+1)+': '+(e instanceof Error?e.message:'Could not read this cue.'));}
  });
}

export function orderCaptionProject(cues:readonly TimedCaption[]) {
  return [...cues].sort((a,b)=>a.start-b.start||a.end-b.end||a.id-b.id);
}

export function makeCaptionSrt(cues:readonly TimedCaption[]) {
  if(!cues.length||cues.length>EDITOR_MAX_CUES)throw Error('Add 1–800 captions before downloading.');
  const text=orderCaptionProject(cues).map((cue,i)=>
    (i+1)+'\r\n'+captionStamp(cue.start)+' --> '+captionStamp(cue.end)+cue.positioning+'\r\n'+cue.body.replace(/\n/g,'\r\n')).join('\r\n\r\n')+'\r\n';
  if(new TextEncoder().encode(text).length>EDITOR_MAX_SRT_BYTES)throw Error('Reduce the captions to fit the 1 MiB export limit.');
  return text;
}

export function captionWarnings(cues:readonly TimedCaption[],videoDurationMs?:number):CaptionWarning[] {
  let latestEnd=-1, latestId=0;
  const overlap=new Set<number>();
  const out:CaptionWarning[]=[];
  for(const cue of orderCaptionProject(cues)){
    if(cue.start<latestEnd){overlap.add(latestId);overlap.add(cue.id);}
    if(cue.end>latestEnd){latestEnd=cue.end;latestId=cue.id;}
    if(videoDurationMs!=null&&Number.isFinite(videoDurationMs)&&cue.end>videoDurationMs)
      out.push({id:cue.id,kind:'beyond video'});
  }
  return [...out,...Array.from(overlap,id=>({id,kind:'overlap' as const}))];
}

export function captionPreview(cues:readonly TimedCaption[],positionMs:number) {
  return orderCaptionProject(cues.filter(cue=>cue.start<=positionMs&&positionMs<cue.end))
    .map(cue=>cue.body.replace(/<\/?(?:b|i|u)>/giu,''));
}

const EDITOR_HISTORY_LIMIT=30;
export type CaptionHistory={past:TimedCaption[][];current:TimedCaption[];future:TimedCaption[][]};
export function newCaptionHistory(current:TimedCaption[]=[]):CaptionHistory{
  return {past:[],current,future:[]};
}
export function recordCaptionEdit(history:CaptionHistory,next:TimedCaption[]):CaptionHistory {
  if(next===history.current)return history;
  return {past:[...history.past.slice(-(EDITOR_HISTORY_LIMIT-1)),history.current],current:next,future:[]};
}
export function goBackCaptionEdit(history:CaptionHistory):CaptionHistory {
  if(!history.past.length)return history;
  return {past:history.past.slice(0,-1),current:history.past.at(-1)!,future:[history.current,...history.future]};
}
export function goForwardCaptionEdit(history:CaptionHistory):CaptionHistory {
  if(!history.future.length)return history;
  return {past:[...history.past,history.current],current:history.future[0],future:history.future.slice(1)};
}

export const EDITOR_PREVIEW_MAX_BYTES=100*1024*1024;
export function localPreviewType(bytes:Uint8Array) {
  if(bytes.length<16)return null;
  if(bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3) {
    // Recognize the explicit EBML WebM document type inside its bounded header.
    const docType=[0x42,0x82,0x84,0x77,0x65,0x62,0x6d];
    for(let i=5;i+docType.length<=Math.min(bytes.length,128);i++)if(docType.every((n,j)=>bytes[i+j]===n))return 'video/webm';
    return null;
  }
  const ascii=(i:number)=>String.fromCharCode(...bytes.subarray(i,i+4));
  const boxSize=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0);
  if(ascii(4)==='ftyp'&&boxSize>=16&&boxSize<=4096&&['isom','iso2','mp41','mp42','avc1','M4V '].includes(ascii(8)))return 'video/mp4';
  return null;
}
