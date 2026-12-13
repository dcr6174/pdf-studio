export type DeadlineKind='return'|'warranty';
export type PurchaseDeadline={product:string;retailer:string;id:string;returnBy:string;warrantyBy:string;disposition:'keeping'|'returned'|'open';note:string};
export type DeadlineEvent={id:string;product:string;kind:DeadlineKind;date:string;remaining:number;status:'passed'|'today'|'upcoming'};
const MAX_PURCHASES=120;
const DAY=86_400_000;
function dateNumber(value:string){
 const m=/^(20\d\d)-([01]\d)-([0-3]\d)$/.exec(value);
 if(!m)throw Error('Use a real date between 2000 and 2099.');
 const y=Number(m[1]),month=Number(m[2]),day=Number(m[3]);
 const t=Date.UTC(y,month-1,day);
 if(new Date(t).toISOString().slice(0,10)!==value)throw Error('Use a real calendar date.');
 return t/DAY;
}
function bounded(text:unknown,max:number,field:string){
 if(typeof text!=='string'||text.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ud800-\udfff]/u.test(text))throw Error(field+' must be readable text up to '+max+' characters.');
 return text.trim();
}
export function validatedPurchase(entry:unknown):PurchaseDeadline {
 if(!entry||typeof entry!=='object'||Array.isArray(entry))throw Error('A purchase record is not readable.');
 const r=entry as Record<string,unknown>;
 const product=bounded(r.product,80,'Item');
 const retailer=bounded(r.retailer,80,'Retailer');
 const note=bounded(r.note,400,'Notes');
 const id=bounded(r.id,64,'Record ID');
 if(!product)throw Error('Enter an item name.');
 if(!/^[a-zA-Z0-9_-]{1,64}$/.test(id))throw Error('Record ID is invalid.');
 const returnBy=bounded(r.returnBy,10,'Return deadline');
 const warrantyBy=bounded(r.warrantyBy,10,'Warranty deadline');
 if(!returnBy&&!warrantyBy)throw Error('Enter a return or warranty deadline from your paperwork.');
 if(returnBy)dateNumber(returnBy);
 if(warrantyBy)dateNumber(warrantyBy);
 const disposition=r.disposition;
 if(disposition!=='keeping'&&disposition!=='returned'&&disposition!=='open')throw Error('Choose an item status.');
 return {id,product,retailer,returnBy,warrantyBy,note,disposition};
}
export function restorePurchaseDeadlines(raw:string){
 if(raw.length>150_000)throw Error('Choose a backup up to 150 KB.');
 let d:unknown;try{d=JSON.parse(raw);}catch{throw Error('This file is not a readable JSON backup.');}
 if(!d||typeof d!=='object'||(d as {version?:number}).version!==1)throw Error('Choose a version 1 Return & Warranty Desk backup.');
 const records=(d as {records?:unknown}).records;
 if(!Array.isArray(records)||records.length>MAX_PURCHASES)throw Error('A backup may hold up to 120 purchase records.');
 const checked=records.map(validatedPurchase);
 if(new Set(checked.map(r=>r.id)).size!==checked.length)throw Error('The backup has repeated record IDs.');
 return checked;
}
export function upcomingPurchaseDeadlines(records:readonly PurchaseDeadline[],today:string):DeadlineEvent[]{
 const anchor=dateNumber(today);
 const events:DeadlineEvent[]=[];
 for(const item of records){
   if(item.disposition==='returned')continue;
   const add=(kind:DeadlineKind,date:string)=>{
     if(!date)return;
     const remaining=dateNumber(date)-anchor;
     events.push({id:item.id,product:item.product,kind,date,remaining,status:remaining<0?'passed':remaining===0?'today':'upcoming'});
   };
   if(item.disposition==='open')add('return',item.returnBy);
   add('warranty',item.warrantyBy);
 }
 return events.sort((a,b)=>Number(a.remaining<0)-Number(b.remaining<0)||
   (a.remaining<0?b.remaining-a.remaining:a.remaining-b.remaining)||
   a.kind.localeCompare(b.kind)||a.id.localeCompare(b.id));
}
const escapeIcs=(x:string)=>x.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/([,;])/g,'\\$1');
function foldIcs(line:string){
 const enc=new TextEncoder();
 let bytes=0,out='';
 for(const ch of line){
  const count=enc.encode(ch).length;
  if(bytes+count>75){out+='\r\n ';bytes=1;}
  out+=ch;bytes+=count;
 }
 return out;
}
/** Deliberately exports only selected future dates, not retailer, notes, or past dates. */
export async function exportPurchaseCalendar(events:readonly DeadlineEvent[],now=new Date(),hideItemNames=false){
 const eligible=events.filter(e=>e.remaining>=0);
 if(!eligible.length||eligible.length>MAX_PURCHASES*2)throw Error('Select at least one upcoming deadline to export.');
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PDF Studio//Return and warranty deadlines//EN','CALSCALE:GREGORIAN'];
 for(const e of eligible){
  dateNumber(e.date);
  if(!/^[a-zA-Z0-9_-]{1,64}$/.test(e.id))throw Error('Calendar event ID is invalid.');
  const label=e.kind==='return'?'Return deadline':'Warranty deadline';
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('pdf-studio:purchase-deadline:'+e.id+':'+e.kind));
  const uid=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('').slice(0,32);
  lines.push('BEGIN:VEVENT','UID:'+uid+'@pdf-studio.in','DTSTAMP:'+stamp,
    'DTSTART;VALUE=DATE:'+e.date.replace(/-/g,''),'TRANSP:TRANSPARENT',
    'SUMMARY:'+escapeIcs(hideItemNames?label:label+': '+e.product),'END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.map(foldIcs).join('\r\n')+'\r\n';
}
