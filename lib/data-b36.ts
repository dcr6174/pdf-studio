import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {strictDataBytes} from './data-b34.ts';

const MiB=1024*1024, UTF8=new TextEncoder();
const controls=/[\p{Surrogate}\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
function input(s:string,limit:number){
 if(!s.trim()||s.length>limit||UTF8.encode(s).length>limit||controls.test(s))throw Error('Choose nonempty UTF-8 without control characters, within the size limit.');
}
export async function readDataB36(file:File,limit:number){
 if(!file.size||file.size>limit)throw Error('Choose a nonempty UTF-8 file within the size limit.');
 return strictDataBytes(await file.arrayBuffer(),limit);
}
function escapeText(s:string){
 return s.replaceAll('\\','\\\\').replaceAll(';','\\;').replaceAll(',','\\,').replace(/\r\n|\r|\n/g,'\\n');
}
// Both calendar and contact formats fold physical lines at 75 UTF-8 octets.
function folded(line:string){
 let output='',len=0;
 for(const ch of line){
  const code=ch.codePointAt(0)!;
  const n=code<128?1:code<2048?2:code<65536?3:4;
  if(len+n>75){output+='\r\n ';len=1;}
  output+=ch;len+=n;
 }
 return output;
}
const outputLines=(lines:string[])=>lines.map(folded).join('\r\n')+'\r\n';
function eventTime(s:string){
 const allDay=/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(s);
 if(!allDay&&!/^(?!0000)\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\dZ$/.test(s))
  throw Error('Use YYYY-MM-DD for all-day dates or YYYY-MM-DDTHH:MM:SSZ for UTC times.');
 const iso=allDay?s+'T00:00:00Z':s;
 const ms=Date.parse(iso);
 if(!Number.isFinite(ms)||new Date(ms).toISOString()!==iso.slice(0,-1)+'.000Z')throw Error('A calendar date is not valid.');
 return {ms,allDay,value:s.replace(/[-:]/g,'')};
}
export async function calendarFromCsv(raw:string,stamp=new Date()){
 input(raw,512*1024);
 const {headers,rows}=parseReconcileCsv(raw);
 if(!rows.length||rows.length>500||!['title','start','end'].every(h=>headers.includes(h))||headers.some(h=>!['title','start','end','location'].includes(h)))
  throw Error('Use title,start,end and optional location columns, with 1 to 500 events.');
 const col=(name:string)=>headers.indexOf(name), unique=new Set<string>();
 const records=rows.map(row=>{
  const title=row[col('title')],location=row[col('location')]??'';
  if(!title.trim()||[title,location].some(s=>s.length>500||s.includes('\t')))
   throw Error('Use a nonblank title and no tabs, up to 500 characters per title or location.');
  const a=eventTime(row[col('start')]),b=eventTime(row[col('end')]);
  if(a.allDay!==b.allDay||b.ms<=a.ms)throw Error('The end must follow the start and use the same time format.');
  const key=JSON.stringify([title,a.value,b.value,location]);
  if(unique.has(key))throw Error('Remove exact duplicate events before exporting.');
  unique.add(key);
  return {title,location,a,b,key};
 });
 const now=stamp.toISOString().replace(/[-:]|\.\d{3}/g,'');
 if(!/^\d{8}T\d{6}Z$/.test(now))throw Error('Check the current device date before exporting.');
 const uids=await Promise.all(records.map(async r=>{
  const digest=await globalThis.crypto.subtle.digest('SHA-256',UTF8.encode(r.key));
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')+'@pdf-studio.invalid';
 }));
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PDF Studio//Local Schedule Export//EN','CALSCALE:GREGORIAN'];
 records.forEach(({title,location,a,b},i)=>{
  const type=a.allDay?';VALUE=DATE':'';
  lines.push('BEGIN:VEVENT','UID:'+uids[i],'DTSTAMP:'+now,'DTSTART'+type+':'+a.value,'DTEND'+type+':'+b.value,'SUMMARY:'+escapeText(title));
  if(location)lines.push('LOCATION:'+escapeText(location));
  lines.push('END:VEVENT');
 });
 lines.push('END:VCALENDAR');
 return {count:records.length,output:outputLines(lines)};
}

const GPX='http://www.topografix.com/GPX/1/1', rad=Math.PI/180, earthMeanRadiusM=6371008.8;
function gpxValue(value:string|null,minimum:number,maximum:number,exclusiveMaximum=false){
 if(!value||value.length>40||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))throw Error('Use simple decimal track coordinates and elevations.');
 const negative=value.startsWith('-');
 const [whole,fraction='']=value.replace(/^[-+]/,'').split('.');
 const magnitude=BigInt(whole||'0'),limit=BigInt(negative?-minimum:maximum);
 const n=Number(value);
 if(!Number.isFinite(n)||magnitude>limit||magnitude===limit&&(/[1-9]/.test(fraction)||exclusiveMaximum&&!negative))throw Error('A coordinate or elevation is outside its supported range.');
 return n;
}
type Point={lat:number;lon:number;ele:number|null};
function metres(a:Point,b:Point){
 const x=Math.sin((b.lat-a.lat)*rad/2),y=Math.sin((b.lon-a.lon)*rad/2);
 const h=Math.max(0,Math.min(1,x*x+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*y*y));
 return 2*earthMeanRadiusM*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
}
const near=(v:number)=>Math.round(v*10)/10;
export function gpxSegmentSummary(raw:string){
 input(raw,2*MiB);
 const body=raw.replace(/^<\?xml\s+version=["']1\.0["'](?:\s+encoding=["']UTF-8["'])?(?:\s+standalone=["'](?:yes|no)["'])?\s*\?>/i,'');
 if(/<!\s*(?:DOCTYPE|ENTITY)\b|<\?/i.test(body))throw Error('Use GPX without external definitions or processing instructions.');
 const xml=new DOMParser().parseFromString(raw,'application/xml'),root=xml.documentElement;
 if(root?.localName!=='gpx'||root.namespaceURI!==GPX||root.getAttribute('version')!=='1.1'||
  ['http://www.mozilla.org/newlayout/xml/parsererror.xml','http://www.w3.org/1999/xhtml'].some(ns=>xml.getElementsByTagNameNS(ns,'parsererror').length))
  throw Error('Choose well-formed GPX 1.1.');
 const children=(e:Element,n:string)=>Array.from(e.children).filter(c=>c.localName===n&&c.namespaceURI===GPX);
 const segments:{track:number;segment:number;points:number;horizontal_m:number;ascent_m:number|null;descent_m:number|null;elevation_edges:number;missing_elevation_edges:number}[]=[];
 let points=0,total=0,up=0,down=0,known=0,missing=0,numbered=0;
 children(root,'trk').forEach((track,t)=>children(track,'trkseg').forEach((seg,s)=>{
  if(++numbered>2000)throw Error('Use up to 2,000 track segments.');
  let prior:Point|undefined,dist=0,rise=0,fall=0,hits=0,gaps=0,count=0;
  for(const e of children(seg,'trkpt')){
   if(++points>10000)throw Error('Use up to 10,000 track points.');
   count++;
   const es=children(e,'ele');
   if(es.length>1||es[0]?.children.length)throw Error('A point must have at most one simple elevation.');
   const p={lat:gpxValue(e.getAttribute('lat'),-90,90),lon:gpxValue(e.getAttribute('lon'),-180,180,true),ele:es[0]?gpxValue(es[0].textContent?.trim()??null,-100000,100000):null};
   if(prior){
    dist+=metres(prior,p);
    if(prior.ele!==null&&p.ele!==null){
     const delta=p.ele-prior.ele;
     rise+=Math.max(0,delta);fall+=Math.max(0,-delta);hits++;
    }else gaps++;
   }
   prior=p;
  }
  if(!count)return;
  total+=dist;up+=rise;down+=fall;known+=hits;missing+=gaps;
  segments.push({track:t+1,segment:s+1,points:count,horizontal_m:near(dist),ascent_m:hits?near(rise):null,descent_m:hits?near(fall):null,elevation_edges:hits,missing_elevation_edges:gaps});
 }));
 if(!points)throw Error('No track points found. Waypoints and routes are not measured.');
 const totals={points,horizontal_m:near(total),ascent_m:known?near(up):null,descent_m:known?near(down):null,elevation_edges:known,missing_elevation_edges:missing};
 return {totals,count:segments.length,output:JSON.stringify({totals,segments},null,2)+'\n'};
}

const profiles=['Names only','Names and email','Names and phone','Names, email and phone'];
function decodeVcardText(s:string){
 let out='';
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(c!=='\\'){out+=c;continue;}
  const escaped=s[++i];
  if(!escaped||!['\\',',',';','n','N'].includes(escaped))throw Error('Use standard vCard text escapes.');
  out+=escaped.toLowerCase()==='n'?'\n':escaped;
 }
 return out;
}
export function shareVcards(raw:string,profile:string){
 input(raw,2*MiB);
 const index=profiles.indexOf(profile);
 if(index<0)throw Error('Choose which fields to keep.');
 if(/\r(?!\n)/.test(raw))throw Error('Use standard Windows or Unix line endings.');
 const unfolded=raw.replace(/\r\n/g,'\n').replace(/\n[ \t]/g,'').trimEnd().split('\n');
 if(unfolded.length>25000||unfolded.some(l=>l.length>32768))throw Error('Use up to 25,000 lines and 32,768 characters per line.');
 const lines:string[]=[], keepEmail=(index&1)>0, keepPhone=(index&2)>0;
 let card:{name:string;emails:string[];phones:string[]}|undefined,version='',count=0;
 for(const line of unfolded){
  if(!line.trim()&&!card)continue;
  if(/^BEGIN:VCARD$/i.test(line)&&!card){card={name:'',emails:[],phones:[]};version='';continue;}
  if(!card||/^BEGIN:/i.test(line))throw Error('Choose complete, unnested vCard records.');
  if(!version){
   const match=/^VERSION:(3\.0|4\.0)$/i.exec(line);
   if(!match)throw Error('Use VERSION 3.0 or 4.0 immediately after BEGIN:VCARD.');
   version=match[1];continue;
  }
  if(/^END:VCARD$/i.test(line)){
   if(!card.name.trim()||++count>500)throw Error('Use 1–500 vCards with a nonempty formatted name.');
   lines.push('BEGIN:VCARD','VERSION:4.0','FN:'+escapeText(card.name),
    ...card.emails.map(s=>'EMAIL:'+escapeText(s)),
    ...card.phones.map(s=>'TEL;VALUE=text:'+escapeText(s)),'END:VCARD');
   card=undefined;continue;
  }
  const property=/^([A-Z0-9-]+)(?:\.([A-Z0-9-]+))?(?=[:;])/i.exec(line);
  if(!property)throw Error('A contact property is not valid.');
  const name=(property[2]??property[1]).toUpperCase();
  if(['BEGIN','END','VERSION'].includes(name))throw Error('Repeated or malformed vCard structure.');
  if(name!=='FN'&&!(name==='EMAIL'&&keepEmail)&&!(name==='TEL'&&keepPhone))continue;
  let i=property[0].length,quoted=false;
  for(;i<line.length;i++){
   if(line[i]==='"')quoted=!quoted;
   if(line[i]===':'&&!quoted)break;
  }
  const par=line.slice(property[0].length,i), val=line.slice(i+1);
  if(i===line.length||val.length>500||!/^(?:(?:;TYPE=(?:[A-Z0-9,-]+|"[A-Z0-9, -]+")|;PREF=\d{1,3}|;LANGUAGE=[A-Z0-9-]+|;VALUE=(?:TEXT|URI)))*$/i.test(par))
   throw Error('A kept property has unsupported encoding or values.');
  const matches=[...par.matchAll(/;VALUE=(TEXT|URI)/gi)];
  if(matches.length>1||matches[0]?.[1].toUpperCase()==='URI'&&(name!=='TEL'||version!=='4.0'))throw Error('A kept property has an unsupported value type.');
  const value=decodeVcardText(val);
  if(name==='FN'){
   if(card.name||!value.trim()||/[\t\r]/.test(value))throw Error('Use one nonempty formatted name per contact.');
   card.name=value;
  }else if(name==='EMAIL'){
   if(!/^[^@\s:]+@[^@\s:]+$/u.test(value)||card.emails.length>=12)throw Error('Use up to 12 simple email addresses per contact.');
   card.emails.push(value);
  }else{
   const kind=matches[0]?.[1].toUpperCase();
   const uri=version==='4.0'&&(kind==='URI'||!kind&&/^tel:/i.test(value));
   const phone=uri?(/^tel:/i.test(value)?value.slice(4):''):value;
   if(!/^\+?[0-9(). -]*[0-9][0-9(). -]*$/.test(phone)||card.phones.length>=12)throw Error('Use up to 12 simple phone numbers without extensions.');
   card.phones.push(phone);
  }
 }
 if(card||!count)throw Error('Choose complete vCard 3.0 or 4.0 records.');
 return {count,output:outputLines(lines)};
}
