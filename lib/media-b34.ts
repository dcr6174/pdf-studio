const second=1000,maxMs=35_999_999_999;
const timePattern='(\\d{2,4}):(\\d{2}):(\\d{2}),(\\d{3})';
const cueLine=new RegExp('^'+timePattern+'[ \\t]+-->[ \\t]+'+timePattern+'$');
const stamp=(ms:number)=>[Math.floor(ms/3_600_000),Math.floor(ms/60_000)%60,Math.floor(ms/second)%60].map(x=>String(x).padStart(2,'0')).join(':')+','+String(ms%second).padStart(3,'0');
type Range=[number,number];
function readCutRanges(source:string):Range[]{
 if(source.length>5600||!source.trim())throw Error('Enter 1–200 cut ranges as start–end milliseconds separated by semicolons.');
 const lines=source.trim().split(';');
 if(lines.length>200)throw Error('Use 1–200 cut ranges.');
 const ranges:Range[]=[];
 for(const line of lines){
  const found=/^[ \t]*(\d{1,11})[ \t]*[-–][ \t]*(\d{1,11})[ \t]*$/.exec(line);
  if(!found)throw Error('Use start–end in milliseconds, for example 1000-2000; 4800-5500.');
  const start=Number(found[1]),end=Number(found[2]),prior=ranges.at(-1);
  if(end<=start||end>maxMs||(prior&&start<prior[1]))throw Error('Enter ordered, nonoverlapping cuts with end later than start.');
  if(prior&&start===prior[1])prior[1]=end;else ranges.push([start,end]);
 }
 return ranges;
}
function exactTime(h:string,m:string,s:string,ms:string){
 if(Number(m)>59||Number(s)>59)throw Error('Use valid SRT minutes and seconds.');
 return Number(h)*3_600_000+Number(m)*60_000+Number(s)*second+Number(ms);
}
export function rippleSrt(text:string,cuts:string){
 const ranges=readCutRanges(cuts);
 if(new TextEncoder().encode(text).length>1024*1024||text.includes('\0'))throw Error('Use an SRT file up to 1 MiB without null bytes.');
 const normalized=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/^\n+|\n+$/g,'');
 const blocks=normalized.split(/\n(?:[ \t]*\n)+/);
 if(!normalized||blocks.length>5000)throw Error('Use an SRT with 1–5,000 numbered cues.');
 const shift=(ms:number)=>{
  let result=ms;
  for(const [start,end] of ranges){if(start>=ms)break;result-=Math.min(ms,end)-start;}
  return result;
 };
 const result:string[]=[];
 let dropped=0,shortened=0,prior=-1;
 for(const block of blocks){
  const [id,times,...body]=block.split('\n'),m=cueLine.exec(times??'');
  if(!/^\d{1,10}$/.test(id)||!m||!body.length||!body.some(line=>line.trim()))throw Error('Use numbered SRT cues with plain timing and at least one caption line.');
  const start=exactTime(m[1],m[2],m[3],m[4]),end=exactTime(m[5],m[6],m[7],m[8]);
  if(start<prior||end<=start)throw Error('Use cues in start-time order with end later than start.');
  prior=start;
  const a=shift(start),b=shift(end);
  if(a===b){dropped++;continue;}
  if(b-a<end-start)shortened++;
  result.push(`${result.length+1}\n${stamp(a)} --> ${stamp(b)}\n${body.join('\n')}`);
 }
 return {srt:result.length?result.join('\n\n')+'\n':'',kept:result.length,dropped,shortened,removedMs:ranges.reduce((sum,[a,b])=>sum+b-a,0)};
}

const moovMax=4*1024*1024;
export const maxSyncMp4Bytes=128*1024*1024;
type Box={type:string;start:number;body:number;end:number};
const atomError=()=>Error('The MP4 box layout or declared sample timing is invalid.');
const kind=(v:DataView,at:number)=>String.fromCharCode(v.getUint8(at),v.getUint8(at+1),v.getUint8(at+2),v.getUint8(at+3));
function header(v:DataView,start:number,end:number,at=start):Box{
 if(end-start<8||v.byteLength-at<8)throw atomError();
 const raw=v.getUint32(at),type=kind(v,at+4);
 const size=raw===1?(v.byteLength-at>=16?Number(v.getBigUint64(at+8)):NaN):raw;
 const overhead=raw===1?16:8;
 if(!Number.isSafeInteger(size)||size<overhead||size>end-start)throw atomError();
 return {type,start,body:start+overhead,end:start+size};
}
function children(v:DataView,start:number,end:number,limit=96):Box[]{
 const boxes:Box[]=[];
 for(let p=start;p<end;){
  if(boxes.length>=limit)throw atomError();
  const b=header(v,p,end);boxes.push(b);p=b.end;
 }
 return boxes;
}
function sole(xs:Box[],type:string,optional=false):Box|undefined{
 const matches=xs.filter(x=>x.type===type);
 if(matches.length>1||(!optional&&matches.length!==1))throw atomError();
 return matches[0];
}
function required(xs:Box[],type:string){return sole(xs,type)!;}
function table(v:DataView,b:Box,width:number,max:number,acceptV1=false){
 if(b.end-b.body<8)throw atomError();
 const version=v.getUint8(b.body),flags=v.getUint32(b.body)&0xFFFFFF,count=v.getUint32(b.body+4);
 if((version!==0&&(!acceptV1||version!==1))||flags||!count||count>max||b.body+8+count*width!==b.end)throw atomError();
 return {version,count,at:b.body+8};
}
export function mp4SyncTimeline(moovBody:ArrayBuffer){
 if(!moovBody.byteLength||moovBody.byteLength>moovMax)throw atomError();
 const v=new DataView(moovBody),root=children(v,0,v.byteLength);
 if(root.some(b=>b.type==='mvex'))throw Error('Fragmented MP4 is not supported.');
 const tracks=root.filter(b=>b.type==='trak').map(trak=>{
  const tr=children(v,trak.body,trak.end),mdia=required(tr,'mdia'),m=children(v,mdia.body,mdia.end),hdlr=required(m,'hdlr');
  if(hdlr.end-hdlr.body<12)throw atomError();
  return {tr,m,isVideo:kind(v,hdlr.body+8)==='vide'};
 }).filter(t=>t.isVideo);
 if(tracks.length!==1)throw Error('Choose an MP4 containing exactly one video track.');
 const {tr,m}=tracks[0];
 if(tr.some(b=>b.type==='edts'))throw Error('This video uses an edit list. The tool only reports unedited track time.');
 const mdhd=required(m,'mdhd');
 if(mdhd.end-mdhd.body<24)throw atomError();
 const mdVersion=v.getUint8(mdhd.body);
 if((mdVersion!==0&&mdVersion!==1)||(mdVersion===1&&mdhd.end-mdhd.body<36))throw atomError();
 const timescale=v.getUint32(mdhd.body+(mdVersion===0?12:20));
 if(!timescale)throw atomError();
 const minf=required(m,'minf'),stbl=required(children(v,minf.body,minf.end),'stbl'),tables=children(v,stbl.body,stbl.end);
 const sizeBox=required(tables,'stsz');
 if(sizeBox.end-sizeBox.body<12||v.getUint32(sizeBox.body)!==0)throw atomError();
 const fixedSize=v.getUint32(sizeBox.body+4),sampleCount=v.getUint32(sizeBox.body+8);
 if(!sampleCount||sampleCount>1_000_000||sizeBox.body+12+(fixedSize?0:sampleCount*4)!==sizeBox.end)throw atomError();
 const syncBox=sole(tables,'stss',true);
 if(!syncBox)throw Error('This MP4 has no explicit sync-sample table. It may mark every sample as sync; no report was created.');
 const sync=table(v,syncBox,4,5000),times=table(v,required(tables,'stts'),8,100_000);
 const offsetsBox=sole(tables,'ctts',true),offsets=offsetsBox?table(v,offsetsBox,8,100_000,true):null;
 function runs(t:ReturnType<typeof table>,offset=false){
  const out:{first:number;last:number;value:number;tick:number}[]=[];
  let first=1,tick=0;
  for(let i=0;i<t.count;i++){
   const pos=t.at+i*8,n=v.getUint32(pos),value=offset&&t.version===1?v.getInt32(pos+4):v.getUint32(pos+4),last=first+n-1;
   if(!n||last>sampleCount||(!offset&&!value))throw atomError();
   out.push({first,last,value,tick});first=last+1;
   if(!offset){tick+=n*value;if(!Number.isSafeInteger(tick))throw atomError();}
  }
  if(first!==sampleCount+1)throw atomError();
  return out;
 }
 const decode=runs(times),presentation=offsets?runs(offsets,true):null;
 const rows:string[]=['sample_index,timescale,decode_ticks,presentation_ticks,decode_seconds,presentation_seconds'];
 let cursor=0,ccursor=0,previous=0;
 for(let i=0;i<sync.count;i++){
  const n=v.getUint32(sync.at+i*4);
  if(n<=previous||n>sampleCount)throw atomError();
  previous=n;
  while(decode[cursor].last<n)cursor++;
  const d=decode[cursor],dts=d.tick+(n-d.first)*d.value;
  if(presentation)while(presentation[ccursor].last<n)ccursor++;
  const pts=dts+(presentation?.[ccursor].value??0);
  if(!Number.isSafeInteger(pts))throw atomError();
  rows.push([n,timescale,dts,pts,(dts/timescale).toFixed(6),(pts/timescale).toFixed(6)].join(','));
 }
 return {csv:rows.join('\n')+'\n',count:sync.count,sampleCount,timescale};
}
export async function mp4SyncFile(file:Blob){
 if(file.size<24||file.size>maxSyncMp4Bytes)throw Error('Choose an MP4 up to 128 MiB.');
 const root:Box[]=[];
 for(let p=0;p<file.size;){
  if(root.length>=128)throw atomError();
  const d=new DataView(await file.slice(p,p+16).arrayBuffer()),box=header(d,p,file.size,0);
  root.push(box);p=box.end;
 }
 if(!sole(root,'ftyp',true)||!root.some(b=>b.type==='mdat')||root.some(b=>b.type==='moof'))throw Error('Choose a complete, nonfragmented MP4 file.');
 const moov=required(root,'moov');
 if(moov.end-moov.body>moovMax)throw Error('This MP4 has more than 4 MiB of movie metadata.');
 return mp4SyncTimeline(await file.slice(moov.body,moov.end).arrayBuffer());
}

export const toneRate=16000;
export const toneDefault={left:'220',right:'224',seconds:'2'};
export function tonesSettings(l:string,r:string,d:string){
 const hz=(value:string)=>{
  if(!/^\d{2,4}$/.test(value)||Number(value)<40||Number(value)>2000)throw Error('Enter a whole frequency from 40 to 2,000 Hz for each channel.');
  return Number(value);
 };
 if(!/^\d{1,2}(?:\.\d{1,2})?$/.test(d)||Number(d)<1||Number(d)>30)throw Error('Enter 1–30 seconds, with up to two decimal places.');
 return {left:hz(l),right:hz(r),frames:Math.round(Number(d)*toneRate)};
}
export function pairDifference(s:ReturnType<typeof tonesSettings>){return Math.abs(s.left-s.right);}
export function tonesWav(l:string,r:string,d:string){
 const {left,right,frames}=tonesSettings(l,r,d);
 const buffer=new ArrayBuffer(44+frames*4),v=new DataView(buffer);
 const latin=(at:number,t:string)=>{for(let i=0;i<t.length;i++)v.setUint8(at+i,t.charCodeAt(i));};
 latin(0,'RIFF');v.setUint32(4,36+frames*4,true);latin(8,'WAVE');latin(12,'fmt ');
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,toneRate,true);
 v.setUint32(28,toneRate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);
 latin(36,'data');v.setUint32(40,frames*4,true);
 const phase=2*Math.PI/toneRate,ramp=toneRate*.025;
 for(let i=0;i<frames;i++){
  const gain=Math.min(1,i/ramp,(frames-1-i)/ramp)*.12*32767;
  v.setInt16(44+i*4,Math.round(Math.sin(i*left*phase)*gain),true);
  v.setInt16(46+i*4,Math.round(Math.sin(i*right*phase)*gain),true);
 }
 return buffer;
}
