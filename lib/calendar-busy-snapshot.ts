export const CALENDAR_BYTES_LIMIT=512*1024;
export const CALENDAR_EVENTS_LIMIT=4000;
const DAY=86400000;

export type BusyInterval={start:number;end:number};
export type BusyCalendar={intervals:BusyInterval[];events:number;notBlocking:number};
const CLOCK=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/;
const DAY_PATTERN=/^(\d{4})-(\d{2})-(\d{2})$/;

function timestamp(y:number,m:number,d:number,h=0,min=0,s=0) {
  const t=Date.UTC(y,m-1,d,h,min,s);
  const date=new Date(t);
  if(y<1900 || y>2199 || date.getUTCFullYear()!==y || date.getUTCMonth()!==m-1 || date.getUTCDate()!==d ||
    date.getUTCHours()!==h || date.getUTCMinutes()!==min || date.getUTCSeconds()!==s) throw new Error('A UTC date or time is invalid.');
  return t;
}
function dateInput(value:string) {
  const m=value.match(DAY_PATTERN);
  if(!m) throw new Error('Choose both dates for the snapshot.');
  return timestamp(+m[1],+m[2],+m[3]);
}
type Property={key:string;params:string;value:string};
const lineProperty=(line:string):Property=>{
  let split=-1,quoted=false;
  for(let i=0;i<line.length;i++){
    if(line[i]==='"')quoted=!quoted;
    if(line[i]===':'&&!quoted){split=i;break;}
  }
  if(split<1)throw new Error('The calendar has a malformed property.');
  const [key,...paramParts]=line.slice(0,split).split(';');
  if(!/^[A-Z0-9-]+$/i.test(key))throw new Error('The calendar has a malformed property name.');
  return {key:key.toUpperCase(),params:paramParts.join(';').toUpperCase(),value:line.slice(split+1)};
};
function dateTime(property:Property|undefined) {
  if(!property) throw new Error('Every active event needs explicit UTC start and end times.');
  if(property.params && property.params!=='VALUE=DATE-TIME') throw new Error('All-day events and named time zones are not supported. Use events with explicit UTC times.');
  const m=property.value.match(CLOCK);
  if(!m) throw new Error('An event uses a floating time or an all-day date. This tool only accepts UTC times ending in Z.');
  return timestamp(+m[1],+m[2],+m[3],+m[4],+m[5],+m[6]);
}

const FIELD_NAMES=new Set(['DTSTART','DTEND','UID','STATUS','TRANSP']);
const UNSUPPORTED_FIELDS=new Set(['RRULE','RDATE','EXRULE','EXDATE','RECURRENCE-ID','DURATION']);
export function readBusyCalendar(bytes:Uint8Array):BusyCalendar {
  if (!bytes.length || bytes.length>CALENDAR_BYTES_LIMIT) throw new Error('Choose a nonempty calendar file up to 512 KiB.');
  // Unfold on bytes before UTF-8 validation: a producer may fold inside a multibyte character.
  const unfolded=new Uint8Array(bytes.length);let out=0;
  for(let i=0;i<bytes.length;i++) {
    if(bytes[i]===13 && bytes[i+1]===10 && (bytes[i+2]===32 || bytes[i+2]===9)){i+=2;continue;}
    if(bytes[i]===10 && (bytes[i+1]===32 || bytes[i+1]===9)){i++;continue;}
    unfolded[out++]=bytes[i];
  }
  let input:string;
  try{input=new TextDecoder('utf-8',{fatal:true}).decode(unfolded.subarray(0,out));}
  catch{throw new Error('This calendar is not valid UTF-8.');}
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(input) || /\r(?!\n)/.test(input)) {
    throw new Error('The calendar contains invalid control characters or line breaks.');
  }
  const lines=input.split(/\r?\n/);
  if(lines.length>60000)throw new Error('This calendar contains too many lines.');
  let root=false,closed=false,version=false,method=false,events=0,notBlocking=0;
  let fields:Map<string,Property>|null=null;
  let alarm=false;
  const intervals:BusyInterval[]=[];
  const uids=new Set<string>();
  for(const line of lines){
    if(!line)continue;
    if(line.length>16384)throw new Error('A calendar property is too large.');
    const p=lineProperty(line);
    if(p.key==='BEGIN'||p.key==='END'){
      if(p.params)throw new Error('A calendar component is malformed.');
      const component=p.value.toUpperCase();
      if(p.key==='BEGIN'){
        if(!root && !closed && component==='VCALENDAR'){root=true;continue;}
        if(root && !fields && component==='VEVENT'){fields=new Map();if(++events>CALENDAR_EVENTS_LIMIT)throw new Error('This calendar has more than 4,000 events.');continue;}
        if(fields && !alarm && component==='VALARM'){alarm=true;continue;}
      }else{
        if(alarm && component==='VALARM'){alarm=false;continue;}
        if(fields && !alarm && component==='VEVENT'){
          const uid=fields.get('UID');
          if(!uid || uid.params || !uid.value.trim() || uid.value.length>512)throw new Error('Every event needs a valid unique UID.');
          if(uids.has(uid.value))throw new Error('This file contains two events with the same UID. Export a calendar without duplicate event versions.');
          uids.add(uid.value);
          const status=fields.get('STATUS');
          const transp=fields.get('TRANSP');
          if(status && (status.params||!['TENTATIVE','CONFIRMED','CANCELLED'].includes(status.value.toUpperCase())))throw new Error('An event has an unsupported status.');
          if(transp && (transp.params||!['TRANSPARENT','OPAQUE'].includes(transp.value.toUpperCase())))throw new Error('An event has an unsupported transparency setting.');
          if(status?.value.toUpperCase()==='CANCELLED' || transp?.value.toUpperCase()==='TRANSPARENT')notBlocking++;
          else{
            const start=dateTime(fields.get('DTSTART'));
            const end=dateTime(fields.get('DTEND'));
            if(end<=start)throw new Error('An active event ends before or at its start.');
            intervals.push({start,end});
          }
          fields=null;continue;
        }
        if(root && !fields && component==='VCALENDAR'){root=false;closed=true;continue;}
      }
      throw new Error('Only a single calendar of stand-alone events is supported. Named time zones, recurrence and other calendar components are not accepted.');
    }
    if(!root)throw new Error('Choose one valid iCalendar file.');
    if(alarm)continue;
    if(!fields){
      if(p.key==='VERSION'){
        if(version || p.params || p.value!=='2.0')throw new Error('Only one iCalendar 2.0 calendar is supported.');
        version=true;
      }
      if(p.key==='METHOD'){
        if(method || p.params || p.value.toUpperCase()!=='PUBLISH')throw new Error('An invitation or update file is not a complete calendar snapshot.');
        method=true;
      }
      continue;
    }
    if(UNSUPPORTED_FIELDS.has(p.key))throw new Error('Repeating events, exceptions and inferred ends are not supported. Use stand-alone events with explicit UTC start and end times.');
    if(FIELD_NAMES.has(p.key)){
      if(fields.has(p.key))throw new Error('An event repeats a timing, status or identifier property.');
      fields.set(p.key,p);
    }
  }
  if(root||fields||alarm||!closed||!version||!events)throw new Error('The calendar is incomplete or contains no events.');
  return {intervals,events,notBlocking};
}

export function takeBusySnapshot(calendar:BusyCalendar, from:string, through:string):BusyInterval[]{
  const lo=dateInput(from),hi=dateInput(through)+DAY;
  if(hi<=lo)throw new Error('The through date cannot be before the start date.');
  if(hi-lo>31*DAY)throw new Error('Choose up to 31 calendar days.');
  const ordered=calendar.intervals
    .filter(time=>time.start<hi&&time.end>lo)
    .map(time=>({start:Math.max(lo,time.start),end:Math.min(hi,time.end)}))
    .sort((a,b)=>a.start-b.start || a.end-b.end);
  const merged:BusyInterval[]=[];
  for(const current of ordered){
    const previous=merged.at(-1);
    if(previous && previous.end>=current.start)previous.end=Math.max(previous.end,current.end);
    else merged.push(current);
  }
  return merged;
}
export function stampBusyTime(ms:number):string {
  const iso=new Date(ms).toISOString();
  return iso.slice(0,10)+' '+iso.slice(11,19);
}
export function busyText(intervals:readonly BusyInterval[],from:string,through:string):string{
  return 'Busy times (UTC)\nDate range: '+from+' through '+through+'\n'+
    (intervals.length? intervals.map(t=>stampBusyTime(t.start)+' to '+stampBusyTime(t.end)).join('\n') : 'No busy times in this file for the selected dates.')+'\n';
}

function event(uid:string,start:string,end:string,rest:string[]=[]):string[]{
  return ['BEGIN:VEVENT','UID:'+uid,'DTSTAMP:20261201T000000Z','DTSTART:'+start,'DTEND:'+end,...rest,'END:VEVENT'];
}
export const BUSY_SAMPLES=[
  {name:'Share a workday',from:'2026-12-14',through:'2026-12-14',body:[
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PDF Studio//Practice//EN',
    ...event('private-work-1','20261214T090000Z','20261214T100000Z',['SUMMARY:Private review','LOCATION:Room 13','ATTENDEE;CN="A: B":mailto:person@example.invalid']),
    ...event('private-work-2','20261214T093000Z','20261214T103000Z',['DESCRIPTION:Confidential',' continued','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Private alert','END:VALARM']),
    ...event('private-work-3','20261214T113000Z','20261214T120000Z',['TRANSP:TRANSPARENT']),
    ...event('private-work-4','20261214T123000Z','20261214T133000Z',['STATUS:CANCELLED']),
    ...event('private-work-5','20261214T150000Z','20261214T153000Z',['SUMMARY:Personal']),
    'END:VCALENDAR','',
  ].join('\r\n')},
  {name:'Clip an overnight booking',from:'2026-12-15',through:'2026-12-15',body:[
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PDF Studio//Practice//EN',
    ...event('private-night-1','20261214T233000Z','20261215T003000Z',['SUMMARY:Personal reservation','URL:https://example.invalid/private']),
    ...event('private-night-2','20261215T003000Z','20261215T004500Z',['CLASS:PRIVATE']),
    ...event('private-night-3','20261216T090000Z','20261216T093000Z',['SUMMARY:Outside range']),
    'END:VCALENDAR','',
  ].join('\r\n')},
] as const;
export function calendarExample(input:string):string{
  const selection=BUSY_SAMPLES.find(sample=>sample.name.toLowerCase()===input.trim().toLowerCase());
  if(!selection)throw new Error('Use Share a workday or Clip an overnight booking.');
  const calendar=readBusyCalendar(new TextEncoder().encode(selection.body));
  return busyText(takeBusySnapshot(calendar,selection.from,selection.through),selection.from,selection.through);
}
