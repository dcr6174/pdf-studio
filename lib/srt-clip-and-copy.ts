type Cue={id:string;start:number;end:number;line:string;settings:string;text:string};
const maxCues=10_000;
const maxTime=35_999_999_999;
const controls=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;
const time=/^(\d{2,4}):([0-5]\d):([0-5]\d),(\d{3})$/;
function readTime(value:string){
 const m=time.exec(value);
 if(!m)throw Error('Use SRT times in HH:MM:SS,mmm format.');
 return ((Number(m[1])*60+Number(m[2]))*60+Number(m[3]))*1000+Number(m[4]);
}
function stamp(value:number){
 const pad=(n:number,d=2)=>String(n).padStart(d,'0');
 return pad(Math.floor(value/3600000))+':'+pad(Math.floor(value/60000)%60)+':'+pad(Math.floor(value/1000)%60)+','+pad(value%1000,3);
}
function blocks(input:string){
 if(input.length>2*1024*1024||controls.test(input))throw Error('Choose a UTF-8 text file up to 2 MiB without binary control characters.');
 const rows=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n');
 const result:string[][]=[];
 let group:string[]=[];
 for(const row of rows){
  if(/^[ \t]*$/.test(row)){
   if(group.length){result.push(group);group=[];}
  }else group.push(row);
  if(result.length>maxCues)throw Error('Use at most 10,000 caption blocks.');
 }
 if(group.length)result.push(group);
 if(!result.length||result.length>maxCues)throw Error('Use 1–10,000 caption blocks.');
 return result;
}
function cues(input:string){
 return blocks(input).map(([id,timing,...body],i):Cue=>{
  if(!/^\d{1,10}$/.test(id)||!timing||!body.length)throw Error('SRT block '+(i+1)+' needs a numeric cue number, timing line and text.');
  const m=/^[ \t]*(\S+)[ \t]+-->[ \t]+([^ \t]+)([ \t].*)?$/.exec(timing);
  if(!m)throw Error('SRT block '+(i+1)+' has an invalid timing line.');
  const start=readTime(m[1]),end=readTime(m[2]),settings=m[3]??'';
  if(end<=start)throw Error('SRT block '+(i+1)+' must end after it starts.');
  if(settings.length>120||! /^(?:[ \t]+(?:[XY][12]:\d{1,5}))*[ \t]*$/.test(settings))throw Error('SRT block '+(i+1)+' uses unsupported timing settings.');
  return {id,start,end,line:timing,settings,text:body.join('\n')};
 });
}
function output(items:string[]){return items.join('\n\n')+'\n';}

export function clipSrt(source:string,clipStart:number,clipEnd:number){
 if(!Number.isSafeInteger(clipStart)||!Number.isSafeInteger(clipEnd)||clipStart<0||clipEnd>maxTime||clipEnd<=clipStart)throw Error('Clip end must be after the start, within 0–35,999,999,999 milliseconds.');
 const original=cues(source);
 if(original.some((cue,i)=>i>0&&cue.start<original[i-1].start))throw Error('Sort the original SRT by cue start before extracting a clip.');
 const result:string[]=[];
 let trimmed=0;
 for(const cue of original){
  const start=Math.max(cue.start,clipStart),end=Math.min(cue.end,clipEnd);
  if(start>=end)continue;
  if(start!==cue.start||end!==cue.end)trimmed++;
  result.push((result.length+1)+'\n'+stamp(start-clipStart)+' --> '+stamp(end-clipStart)+cue.settings+'\n'+cue.text);
 }
 if(!result.length)throw Error('No captions overlap this clip. Check its start and end.');
 return {text:output(result),kept:result.length,trimmed,skipped:original.length-result.length};
}
/** Grow ends into existing gaps only; the original cue starts and text are retained. */
export function holdShortSrtCues(source:string,minimum:number,keepGap:number,endOfVideo:number){
 timestampInput([minimum,keepGap,endOfVideo]);
 if(minimum<100||minimum>10000||keepGap>3000||!endOfVideo)throw Error("Use a 100–10,000 ms target, a 0–3,000 ms gap and a positive video end.");
 const original=cues(source);
 if(original.some((cue,i)=>cue.end>endOfVideo||(i>0&&cue.start<original[i-1].end)))throw Error("Use sorted non-overlapping SRT cues that end within the supplied video length.");
 let extended=0,stillShort=0,addedMs=0;
 const edited=original.map((cue,i)=>{
  const next=original[i+1];
  const stop=next?next.start-keepGap:endOfVideo;
  const end=Math.max(cue.end,Math.min(cue.start+minimum,stop));
  if(end>cue.end)extended++;
  if(end-cue.start<minimum)stillShort++;
  addedMs+=end-cue.end;
  const line=end===cue.end?cue.line:cue.line.replace(/^(.*?[ \t]+-->[ \t]+)[^ \t]+/u,(_match,prefix:string)=>prefix+stamp(end));
  return cue.id+"\n"+line+"\n"+cue.text;
 });
 return {text:output(edited),count:original.length,extended,stillShort,addedMs};
}

export function replaceSrtText(source:string,edited:string){
 const original=cues(source),lookup=new Map<string,string>();
 if(new Set(original.map(cue=>cue.id)).size!==original.length)throw Error('Original SRT cue numbers must be unique.');
 for(const [header,...body] of blocks(edited)){
  const match=/^Cue (\d{1,10})$/i.exec(header);
  if(!match||!body.length)throw Error('Each edited block must start with Cue and its original number, then nonempty text.');
  if(lookup.has(match[1]))throw Error('Edited cue '+match[1]+' appears more than once.');
  const content=body.join('\n');
  if(!content.trim()||/[<>]/.test(content)||content.includes('-->'))throw Error('Edited cue '+match[1]+' needs plain text, without angle brackets or timing arrows.');
  lookup.set(match[1],content);
 }
 if(lookup.size!==original.length||original.some(cue=>!lookup.has(cue.id)))throw Error('Edited text must contain every original cue number exactly once, with no extra numbers.');
 let changed=0;
 const text=output(original.map(cue=>{
  const updated=lookup.get(cue.id)!;
  if(updated!==cue.text)changed++;
  return cue.id+'\n'+cue.line+'\n'+updated;
 }));
 return {text,cues:original.length,changed};
}

function timestampInput(values:number[]){
 if(values.some(n=>!Number.isSafeInteger(n)||n<0||n>maxTime))throw Error('Enter whole milliseconds between 0 and 35,999,999,999.');
}
export function adjustSrtDrift(source:string,oldFirst:number,oldLast:number,newFirst:number,newLast:number){
 timestampInput([oldFirst,oldLast,newFirst,newLast]);
 if(oldFirst>=oldLast||newFirst>=newLast)throw Error('Enter two increasing times for the original track and two increasing times for the destination.');
 const anchored=BigInt(oldLast-oldFirst),destination=BigInt(newLast-newFirst);
 function apply(value:number){
  const numerator=BigInt(newFirst)*anchored+(BigInt(value)-BigInt(oldFirst))*destination;
  if(numerator<BigInt(0))throw Error('A corrected time would be negative. Choose different anchors.');
  const mapped=Number((numerator+anchored/BigInt(2))/anchored);
  if(mapped>maxTime)throw Error('A corrected time is above the supported range.');
  return mapped;
 }
 let adjusted=0;
 const original=cues(source);
 const text=output(original.map(cue=>{
  const start=apply(cue.start),end=apply(cue.end);
  if(end<=start)throw Error('The correction would leave a cue shorter than one millisecond.');
  if(start!==cue.start||end!==cue.end)adjusted++;
  return cue.id+'\n'+stamp(start)+' --> '+stamp(end)+cue.settings+'\n'+cue.text;
 }));
 return {text,adjusted,count:original.length};
}
export function srtCaptionFreeIntervals(source:string,endMs:number,minimumMs:number){
 timestampInput([endMs,minimumMs]);
 if(endMs<1||minimumMs<1||minimumMs>endMs)throw Error('Use a positive video end and a minimum gap no longer than the video.');
 const ordered=cues(source).sort((a,b)=>a.start-b.start);
 if(ordered.some(c=>c.end>endMs))throw Error('At least one cue ends after the supplied video end.');
 const gaps:{startMs:number;endMs:number;durationMs:number}[]=[];
 let cursor=0,captionFreeMs=0;
 function record(end:number){
  if(end<=cursor)return;
  const durationMs=end-cursor;
  captionFreeMs+=durationMs;
  if(durationMs>=minimumMs)gaps.push({startMs:cursor,endMs:end,durationMs});
 }
 for(const cue of ordered){record(cue.start);cursor=Math.max(cursor,cue.end);}
 record(endMs);
 return {endMs,minimumMs,cueCount:ordered.length,captionFreeMs,gaps};
}

/** Keep the original media clock; subtract ordered half-open caption blackout windows only. */
export function subtractSrtWindows(source:string,windows:string){
 if(windows.length>1200||!windows.trim())throw Error('Enter blackout windows in start ms:end ms format.');
 const pieces=windows.split(';');
 if(pieces.length>40)throw Error('Use at most 40 blackout windows.');
 const ranges=pieces.map((item)=>{
  const match=/^[ \t]*(\d{1,11})[ \t]*:[ \t]*(\d{1,11})[ \t]*$/.exec(item);
  if(!match)throw Error('Use start ms:end ms separated by semicolons.');
  const a=Number(match[1]),b=Number(match[2]);
  if(b<=a||b>maxTime)throw Error('Use a later end within the supported SRT clock.');
  return {a,b};
 });
 if(ranges.some((r,i)=>i>0&&r.a<ranges[i-1].b))throw Error('Use ordered, nonoverlapping blackout windows.');
 const original=cues(source);
 if(original.some((cue,i)=>i>0&&cue.start<original[i-1].start))throw Error('Sort the original SRT by cue start first.');
 const kept:{start:number;end:number;cue:Cue}[]=[];
 let adjusted=0,split=0,dropped=0,size=0;
 function keep(cue:Cue,start:number,end:number){
  if(start>=end)return;
  size+=new TextEncoder().encode(cue.text+cue.settings).length+68;
  if(kept.length>=maxCues||size>4*1024*1024)throw Error('The edited track would exceed the 4 MiB or 10,000-cue output limit.');
  kept.push({start,end,cue});
 }
 for(const cue of original){
  const first=kept.length;let pos=cue.start,changed=false;
  for(const {a,b} of ranges){
   if(b<=pos)continue;
   if(a>=cue.end)break;
   changed=true;keep(cue,pos,a);pos=Math.min(cue.end,b);
   if(pos===cue.end)break;
  }
  keep(cue,pos,cue.end);
  if(changed)adjusted++;
  if(kept.length===first)dropped++;
  else if(kept.length-first>1)split++;
 }
 if(!adjusted)throw Error('No captions overlap the specified blackout windows.');
 if(!kept.length)throw Error('These windows would remove every cue; no subtitle file was created.');
 kept.sort((a,b)=>a.start-b.start);
 const text=output(kept.map(({start,end,cue},i)=>(i+1)+'\n'+stamp(start)+' --> '+stamp(end)+cue.settings+'\n'+cue.text));
 return {text,adjusted,dropped,split,count:kept.length};
}

export function maskSrtPhrase(source:string,phrase:string){
 if(!phrase.trim()||[...phrase].length>120||/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}█<>]/u.test(phrase))throw Error('Enter one plain nonblank phrase of at most 120 characters.');
 let count=0;
 const result=cues(source).map(cue=>{
  if(/<\/?[a-z]|\{\\/iu.test(cue.text))throw Error('Choose plain captions without inline subtitle styling.');
  const parts=cue.text.split(phrase);
  count+=parts.length-1;
  return cue.id+'\n'+cue.line+'\n'+parts.join('█');
 });
 return {text:output(result),count};
}

/** Report Unicode bidi controls only; never retain or echo dialogue. */
export function srtDirectionalControlAudit(source:string){
 if(source.length>512*1024||new TextEncoder().encode(source).length>512*1024)
  throw Error('Choose a UTF-8 SRT up to 512 KiB.');
 const entries:{block:number;cue:string;line:number;column:number;codePoint:string}[]=[];
 const parsed=cues(source),pattern=/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;
 for(let i=0;i<parsed.length;i++){
  const cue=parsed[i],lines=cue.text.split('\n');
  for(let row=0;row<lines.length;row++){
   let col=0;
   for(const ch of lines[row]){
    col++;
    if(!pattern.test(ch))continue;
    if(entries.length>=2000)throw Error('Use an SRT with no more than 2,000 direction marks.');
    entries.push({block:i+1,cue:cue.id,line:row+1,column:col,codePoint:'U+'+ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4,'0')});
   }
  }
 }
 return {cueCount:parsed.length,markCount:entries.length,entries};
}

/** Rewrite strictly contiguous, plain, progressive-prefix cues to show just newly added words. */
export function cleanSrtRollingPrefixes(source:string){
 const original=cues(source);
 if(original.some((cue,i)=>i>0&&cue.start<original[i-1].end))throw Error('Sort the captions and resolve overlaps before cleaning rolling prefixes.');
 let changed=0;
 const plain=(cue:Cue)=>cue.settings.trim()===''&&cue.text.trim()===cue.text&&!/[\n<>{}]/u.test(cue.text)&&!cue.text.includes('-->');
 const text=output(original.map((cue,i)=>{
  const prev=original[i-1];
  if(!prev||prev.end!==cue.start||!plain(cue)||!plain(prev)||!cue.text.startsWith(prev.text))return cue.id+'\n'+cue.line+'\n'+cue.text;
  const addition=/^[ \t]+(\S.*)$/u.exec(cue.text.slice(prev.text.length));
  if(!addition)return cue.id+'\n'+cue.line+'\n'+cue.text;
  changed++;
  return cue.id+'\n'+cue.line+'\n'+addition[1];
 }));
 return {text,changed,count:original.length};
}

/** Keep the first track's clock; move the second's first cue to a declared position. */
export function appendSrtSegment(head:string,tail:string,placement:number){
 if(!Number.isSafeInteger(placement)||placement<0||placement>maxTime)throw Error('Enter a whole millisecond placement from 0 to 35,999,999,999.');
 const a=cues(head),b=cues(tail);
 if(a.length+b.length>maxCues)throw Error('Use at most 10,000 combined cues.');
 const ordered=(rows:Cue[])=>!rows.some((v,i)=>i>0&&v.start<rows[i-1].end);
 if(!ordered(a)||!ordered(b))throw Error('Sort each segment and resolve its overlaps first.');
 if(placement<a[a.length-1].end)throw Error('Start the second segment at or after the first segment ends.');
 const delta=placement-b[0].start;
 if(b[b.length-1].end+delta>maxTime)throw Error('The appended segment would exceed 9999:59:59,999.');
 const text=output([...a.map(({start,end,settings,text})=>({start,end,settings,text})),...b.map(({start,end,settings,text})=>({start:start+delta,end:end+delta,settings,text}))].map((cue,i)=>
  (i+1)+'\n'+stamp(cue.start)+' --> '+stamp(cue.end)+cue.settings+'\n'+cue.text));
 return {text,first:a.length,second:b.length};
}
