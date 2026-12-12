export const practicalB28Slugs = ['event-countdown','world-clock','css-viewport-unit-calculator'] as const;
export function isPracticalB28(slug:string):slug is (typeof practicalB28Slugs)[number] {
 return practicalB28Slugs.some(item=>item===slug);
}
const secondsPerDay=86400;

export function fixedInstant(local:string, offset:string){
 if(!/^(?:19|20)\d\d-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(local))
  throw Error('Enter a date and time from 1900 through 2099.');
 const time=local.length===16?local+':00':local;
 const wall=Date.parse(time+'Z');
 if(!Number.isFinite(wall)||new Date(wall).toISOString().slice(0,19)!==time)
  throw Error('Enter a real calendar date and clock time.');
 if(offset==='Z')return wall;
 const parts=/^([+-])(\d{2}):([0-5]\d)$/.exec(offset);
 if(!parts||Number(parts[2])>14||Number(parts[2])===14&&Number(parts[3])!==0||offset==='-00:00')
  throw Error('Use Z for UTC or an offset like +05:30, up to ±14:00.');
 const minutes=Number(parts[2])*60+Number(parts[3]);
 return wall-(parts[1]==='-'?-1:1)*minutes*60_000;
}

export function eventDistance(target:number, now:number){
 if(!Number.isFinite(target)||!Number.isFinite(now)) throw Error('Enter valid event and comparison times.');
 const delta=target-now;
 const seconds=delta>0?Math.ceil(delta/1000):Math.floor(-delta/1000);
 const days=Math.floor(seconds/secondsPerDay),hours=Math.floor((seconds%secondsPerDay)/3600),minutes=Math.floor((seconds%3600)/60),rest=seconds%60;
 return {direction:delta>0?'Until the event':delta<0?'Since the event':'Event time',days,hours,minutes,seconds:rest,
  display:days+'d '+[hours,minutes,rest].map(n=>String(n).padStart(2,'0')).join(':')};
}

export const clockZones=[
 ['UTC','UTC'],['Asia/Kolkata','Kolkata'],['Asia/Kathmandu','Kathmandu'],
 ['Asia/Karachi','Karachi'],['Asia/Dubai','Dubai'],['Asia/Singapore','Singapore'],
 ['Asia/Tokyo','Tokyo'],['Pacific/Auckland','Auckland'],['Australia/Sydney','Sydney'],
 ['Europe/London','London'],['Europe/Paris','Paris'],['Africa/Nairobi','Nairobi'],
 ['Africa/Johannesburg','Johannesburg'],['America/New_York','New York'],
 ['America/Los_Angeles','Los Angeles'],['America/Sao_Paulo','São Paulo'],
 ['America/Mexico_City','Mexico City'],
] as const;
const clockFormatters=new Map<string,Intl.DateTimeFormat>();
export function clocksAt(zones:readonly string[], at:number){
 if(zones.length<1||zones.length>3||new Set(zones).size!==zones.length||!Number.isFinite(at))
  throw Error('Choose one to three different clocks and a valid comparison time.');
 return zones.map(zone=>{
  const city=clockZones.find(([id])=>id===zone)?.[1];
  if(!city)throw Error('Choose a listed city or UTC.');
  let formatter=clockFormatters.get(zone);
  if(!formatter){
   formatter=new Intl.DateTimeFormat('en-GB',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
   clockFormatters.set(zone,formatter);
  }
  const parts=Object.fromEntries(formatter.formatToParts(at).map(p=>[p.type,p.value]));
  return {zone,city,date:parts.year+'-'+parts.month+'-'+parts.day,clock:parts.hour+':'+parts.minute+':'+parts.second};
 });
}

const unitKeys=['vw','vh','vmin','vmax'] as const;
export type ViewportUnit=(typeof unitKeys)[number];
export const viewportUnits=unitKeys;
function dimension(raw:string,label:string){
 if(!/^\d{1,5}$/.test(raw)||Number(raw)<1||Number(raw)>16384)
  throw Error('Enter '+label+' from 1 to 16,384 whole CSS pixels.');
 return Number(raw);
}
export function viewportPixels(width:string,height:string,value:string,unit:string){
 const w=dimension(width,'width'), h=dimension(height,'height');
 if(!/^\d{1,4}(?:\.\d{1,4})?$/.test(value)||Number(value)>1000)
  throw Error('Enter an amount from 0 to 1,000, with up to four decimals.');
 if(!unitKeys.some(key=>key===unit)) throw Error('Choose vw, vh, vmin or vmax.');
 const basis=unit==='vw'?w:unit==='vh'?h:unit==='vmin'?Math.min(w,h):Math.max(w,h);
 // Inputs have at most four fractional digits, so the exact result has at most six.
 return {basis,pixels:Number((Number(value)*basis/100).toFixed(6))};
}
export function runPracticalB28(slug:(typeof practicalB28Slugs)[number], sample:string){
 if(sample.length>200)throw Error('Use at most 200 characters.');
 const fields=sample.trim().split(/[ \t]+/);
 if(slug==='event-countdown'&&fields.length===3)return JSON.stringify(eventDistance(fixedInstant(fields[0],fields[1]),fixedInstant(fields[2],'Z')));
 if(slug==='world-clock'&&fields.length>=2)return JSON.stringify(clocksAt(fields.slice(1),fixedInstant(fields[0],'Z')));
 if(slug==='css-viewport-unit-calculator'&&fields.length===4)return JSON.stringify(viewportPixels(fields[0],fields[1],fields[2],fields[3]));
 throw Error('Check the number of settings.');
}
