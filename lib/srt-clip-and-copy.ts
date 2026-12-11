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
