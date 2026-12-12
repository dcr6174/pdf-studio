const kib=1024;
export const calendarCap=512*kib, cardCap=2048*kib, opmlCap=512*kib;
type Export={output:string;count:number};

export function strictDataBytes(raw:ArrayBuffer,cap:number){
 if(!raw.byteLength||raw.byteLength>cap)throw Error('Choose a nonempty file up to '+cap/kib+' KiB.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(raw);}
 catch{throw Error('Save this file as UTF-8 first.');}
}

function check(s:string,cap:number){
 if(!s.trim()||s.length>cap||new TextEncoder().encode(s).length>cap||/[\p{Surrogate}\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(s))throw Error('Use nonempty UTF-8 input up to '+cap/kib+' KiB, without control characters.');
}
function unfold(s:string,cap:number){
 check(s,cap);
 if(/\r(?!\n)/.test(s))throw Error('Use Windows or Unix line endings.');
 const lines=s.replace(/\r\n/g,'\n').replace(/\n[ \t]/g,'').trimEnd().split('\n');
 if(lines.length>25000||lines.some(l=>l.length>32768))throw Error('Use up to 25,000 lines and 32,768 characters per unfolded line.');
 return lines;
}
function content(line:string){
 let quoted=false,i=0;
 for(;i<line.length;i++){
  const c=line[i];
  if(c==='"')quoted=!quoted;
  if(c===':'&&!quoted)break;
 }
 const prefix=line.slice(0,i), split=prefix.indexOf(';');
 const name=(split<0?prefix:prefix.slice(0,split)).toUpperCase(), param=split<0?'':prefix.slice(split);
 if(i===line.length||!/^([A-Z0-9-]+\.)?[A-Z0-9-]+$/.test(name))throw Error('A content line is not supported.');
 return {name,param,value:line.slice(i+1)};
}
function plainText(s:string,split=false){
 const result=[''];
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(c==='\\'){
   const next=s[++i];
   if(!next||!['\\',',',';','n','N'].includes(next))throw Error('Use standard text escapes.');
   result[result.length-1]+=next.toLowerCase()==='n'?'\n':next;
  }else if(c===';'&&split) result.push('');
  else result[result.length-1]+=c;
 }
 return result;
}
function quotedCsv(value:string){
 // Literal user-supplied text must not become a spreadsheet formula.
 const v=/^[\s\p{Cf}]*[=+@\-＝＋＠－]|^[\r\n\t]/u.test(value)?"'"+value:value;
 return /[",\n\r]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
}
function csv(headers:string[],rows:string[][]){
 return [headers,...rows].map(row=>row.map(quotedCsv).join(',')).join('\r\n')+'\r\n';
}
function calDate(v:string,p:string){
 const day=p.toUpperCase()===';VALUE=DATE';
 const re=day?/^(\d{4})(\d\d)(\d\d)$/:/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/;
 const match=re.exec(v);
 if(!match||(!day&&p!==''&&p.toUpperCase()!==';VALUE=DATE-TIME'))throw Error('Use all-day DATE values or explicit UTC times ending in Z. Time zones and floating times are not supported.');
 const [,y,m,d,h='00',i='00',s='00']=match;
 const iso=y+'-'+m+'-'+d+'T'+h+':'+i+':'+s+'Z', ts=Date.parse(iso);
 if(+y<1||!Number.isFinite(ts)||new Date(ts).toISOString()!==iso.slice(0,-1)+'.000Z')throw Error('An event date or time is invalid.');
 return {iso:day?iso.slice(0,10):iso,ts,day};
}
type Content=ReturnType<typeof content>;
export function calendarEventsCsv(raw:string):Export{
 const lines=unfold(raw,calendarCap), rows:string[][]=[], seen=new Set<string>();
 if(lines[0]?.toUpperCase()!=='BEGIN:VCALENDAR'||lines.at(-1)?.toUpperCase()!=='END:VCALENDAR')throw Error('Choose one complete iCalendar file.');
 let event:Map<string,Content>|undefined, version=false, alarm=false;
 for(const line of lines.slice(1,-1)){
  const c=content(line), v=c.value.toUpperCase();
  if(c.name==='BEGIN'||c.name==='END'){
   if(c.param)throw Error('Invalid calendar section marker.');
   if(c.name==='BEGIN'&&v==='VEVENT'&&!event){event=new Map();continue;}
   if(c.name==='BEGIN'&&v==='VALARM'&&event&&!alarm){alarm=true;continue;}
   if(c.name==='END'&&v==='VALARM'&&alarm){alarm=false;continue;}
   if(c.name==='END'&&v==='VEVENT'&&event&&!alarm){
    const uid=event.get('UID'), start=event.get('DTSTART'), end=event.get('DTEND'), label=event.get('SUMMARY');
    if(!uid||uid.param||!uid.value.trim()||uid.value.length>4096||seen.has(uid.value)||!start||!end)throw Error('Each event needs a unique UID, DTSTART and explicit DTEND.');
    const a=calDate(start.value,start.param), b=calDate(end.value,end.param);
    if(a.day!==b.day||b.ts<=a.ts)throw Error('The event end must use the same time format and follow its start.');
    if(label&&(label.value.length>4096||(label.param&&!/^;LANGUAGE=[A-Za-z0-9-]+$/i.test(label.param))))throw Error('Use simple event titles up to 4,096 characters.');
    seen.add(uid.value);
    rows.push([a.day?'All-day':'UTC',a.iso,b.iso,String((b.ts-a.ts)/1000),label?plainText(label.value)[0]:'']);
    if(rows.length>500)throw Error('Use up to 500 events.');
    event=undefined;continue;
   }
   throw Error('Only a single calendar with standalone events is supported. Remove other calendar sections first.');
  }
  if(alarm)continue;
  if(!event){
   if(c.name==='VERSION'){if(version||c.param||c.value!=='2.0')throw Error('Use iCalendar version 2.0.');version=true;}
   continue;
  }
  if(['RRULE','RDATE','EXRULE','EXDATE','RECURRENCE-ID','DURATION'].includes(c.name))throw Error('Recurring events and inferred ends are not supported.');
  if(['UID','DTSTART','DTEND','SUMMARY'].includes(c.name)){
   if(event.has(c.name))throw Error('A calendar field is repeated.');
   event.set(c.name,c);
  }
 }
 if(event||alarm||!version||!rows.length)throw Error('No complete supported events were found.');
 return {count:rows.length,output:csv(['Kind','Start','End exclusive','Duration seconds','Summary'],rows)};
}

type Contact={name:string;organizations:string[][];emails:string[];phones:string[]};
function cardParam(p:string,kind:string,version:string){
 if(!p)return '';
 let value='';
 for(const part of p.slice(1).split(';')){
  if(/^TYPE=(?:"[\w, -]+"|[\w,-]+)$/i.test(part)||/^PREF=\d{1,3}$/i.test(part)||/^LANGUAGE=[A-Za-z0-9-]+$/i.test(part))continue;
  if(/^VALUE=(TEXT|URI)$/i.test(part)&&!value){value=part.slice(6).toLowerCase();continue;}
  throw Error('A selected contact property uses an unsupported parameter or legacy encoding.');
 }
 if(value==='uri'&&(kind!=='TEL'||version!=='4.0'))throw Error('Only vCard 4 telephone URI values are supported.');
 return value;
}
export function vCardContacts(raw:string):Export{
 const lines=unfold(raw,cardCap), contacts:Contact[]=[];
 let card:Contact|undefined, version='';
 for(const line of lines){
  const c=content(line), name=c.name.split('.').at(-1)!;
  if(c.name==='BEGIN'&&c.value.toUpperCase()==='VCARD'&&!c.param&&!card){
   card={name:'',organizations:[],emails:[],phones:[]};version='';continue;
  }
  if(c.name==='END'&&c.value.toUpperCase()==='VCARD'&&!c.param&&card){
   if(!version||!card.name.trim())throw Error('Each contact needs a supported VERSION and a formatted name (FN).');
   contacts.push(card);card=undefined;
   if(contacts.length>1000)throw Error('Use up to 1,000 contacts.');
   continue;
  }
  if(!card||name==='BEGIN'||name==='END')throw Error('Choose complete, unnested vCard records.');
  if(c.name==='VERSION'){
   if(version||c.param||!['3.0','4.0'].includes(c.value))throw Error('Use vCard 3.0 or 4.0.');
   version=c.value;continue;
  }
  if(!version)throw Error('Put VERSION immediately after BEGIN:VCARD.');
  if(!['FN','ORG','EMAIL','TEL'].includes(name))continue;
  if(c.value.length>4096)throw Error('Use up to 4,096 characters in each exported contact field.');
  const kind=cardParam(c.param,name,version);
  if(name==='FN'){
   if(card.name||!c.value.trim())throw Error('Use one nonempty formatted name per contact.');
   card.name=plainText(c.value)[0];continue;
  }
  if(name==='ORG'){
   card.organizations.push(plainText(c.value,true));
   if(card.organizations.length>20)throw Error('Use up to 20 organization fields per contact.');
   continue;
  }
  if(name==='EMAIL'){
   const email=plainText(c.value)[0];
   if(!/^[^\s@]+@[^\s@]+$/.test(email))throw Error('An exported email must contain one address.');
   card.emails.push(email);
   if(card.emails.length>20)throw Error('Use up to 20 email addresses per contact.');
   continue;
  }
  const tel=version==='4.0'&&kind!=='text'?/^tel:\+?[0-9().-]+$/i.test(c.value)?c.value.slice(4):null:plainText(c.value)[0];
  if(!tel||!/^\+?[0-9().\- ]*[0-9][0-9().\- ]*$/.test(tel))throw Error('Use plain phone numbers or simple vCard 4 tel: numbers. Extensions and complex URIs are not supported.');
  card.phones.push(tel);
  if(card.phones.length>20)throw Error('Use up to 20 phone numbers per contact.');
 }
 if(card||!contacts.length)throw Error('No complete contacts were found.');
 return {output:JSON.stringify(contacts,null,2)+'\n',count:contacts.length};
}

function webAddress(address:string){
 if(!/^https?:\/\/[^\s]+$/i.test(address)||/[\\\u0000-\u0020\u007f]/.test(address)||/%(?![\da-fA-F]{2})/.test(address)||address.length>4096)throw Error('Use an absolute HTTP or HTTPS feed address.');
 let u:URL;
 try{u=new URL(address);}catch{throw Error('Use a valid feed address.');}
 if(u.username||u.password||address.split('/')[2].includes('@'))throw Error('Feed addresses must not include usernames or passwords.');
 return address;
}
export function opmlSubscriptionsCsv(raw:string):Export{
 check(raw,opmlCap);
 if(/<!\s*(DOCTYPE|ENTITY)\b|<\?(?!xml(?:\s|\?))/i.test(raw))throw Error('OPML with a DTD, entity declaration or processing instruction is not supported.');
 const doc=new DOMParser().parseFromString(raw,'application/xml'), root=doc.documentElement;
 if(doc.querySelector('parsererror')||root.tagName!=='opml'||root.namespaceURI||!['1.0','2.0'].includes(root.getAttribute('version')??''))throw Error('Choose well-formed OPML version 1.0 or 2.0.');
 const bodies=[...root.children].filter(e=>e.tagName==='body'&&!e.namespaceURI);
 if(bodies.length!==1)throw Error('Use exactly one OPML body.');
 const rows:string[][]=[];
 let visited=0;
 function walk(parent:Element,path:string[]){
  for(const child of parent.children){
   if(++visited>3500||path.length>12)throw Error('Use up to 3,500 outlines and 12 folder levels.');
   if(child.tagName!=='outline'||child.namespaceURI)throw Error('Use unqualified OPML outlines in the body.');
   const kind=(child.getAttribute('type')??'').toLowerCase(), label=child.getAttribute('text');
   if(!label?.trim()||label.length>256)throw Error('Each folder or feed needs a label up to 256 characters.');
   if(kind==='rss'){
    if(child.children.length)throw Error('A feed outline cannot contain other outlines.');
    rows.push([JSON.stringify(path),label,webAddress(child.getAttribute('xmlUrl')??'')]);
    if(rows.length>1000)throw Error('Use up to 1,000 feeds.');
   }else{
    if(kind||child.hasAttribute('xmlUrl')||child.hasAttribute('url')||!child.children.length)throw Error('Use RSS feed outlines or folders with feeds. Remote inclusions and other outline types are not supported.');
    walk(child,[...path,label]);
   }
  }
 }
 walk(bodies[0],[]);
 if(!rows.length)throw Error('No RSS subscriptions were found.');
 const output=csv(['Folder path (JSON)','Feed label','Feed URL'],rows);
 if(new TextEncoder().encode(output).length>4*1024*kib)throw Error('The result would exceed 4 MiB. Split the subscription list and retry.');
 return {output,count:rows.length};
}
