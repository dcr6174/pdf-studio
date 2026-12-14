export const contactFileLimit=2*1024*1024;
export const contactCountLimit=1500;
const lineCountLimit=60000;
const hintCountLimit=500;
type Card={start:number;end:number;number:number;name:string;emails:string[];phones:string[]};
type ExactGroup={id:number;cards:Card[]};
type Hint={label:'Email'|'Phone';value:string;cards:Card[]};
export type ContactReview={source:string;cards:Card[];exact:ExactGroup[];hints:Hint[];moreHints:boolean};

function property(line:string){
  let quoted=false;
  for(let i=0;i<line.length;i++){
    if(line[i]==='"')quoted=!quoted;
    if(!quoted&&line[i]===':'){
      const head=line.slice(0,i);
      const match=/^(?:[A-Za-z0-9-]+\.)?([A-Za-z0-9-]+)(?:;.*)?$/.exec(head);
      if(!match)break;
      return {name:match[1].toUpperCase(),head,value:line.slice(i+1)};
    }
  }
  throw Error('A contact has an unreadable property. Export again as a standard UTF-8 vCard.');
}
function showText(raw:string,max:number){
  return raw.replace(/\\([\\,;nN])/g,(_all:string,char:string)=>char==='n'||char==='N'?' ':char)
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,max);
}
function emailKey(raw:string){
  const value=raw.trim();if(value.length>254)return '';
  const parts=value.match(/^([A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+)@([A-Za-z0-9.-]+)$/);
  return parts?parts[1]+'@'+parts[2].toLowerCase():'';
}
function phoneKey(raw:string){
  const value=raw.trim().replace(/^tel:/i,'');
  if(!/^\+?[0-9][0-9(). \-]{4,27}$/.test(value)&&!/^\([0-9]{2,5}\)[0-9 .-]{3,23}$/.test(value))return '';
  const digits=value.replace(/[(). \-]/g,'');
  return /^\+?[0-9]{5,18}$/.test(digits)?digits:'';
}
export function readContacts(bytes:Uint8Array){
  if(!bytes.length||bytes.length>contactFileLimit)throw Error('Choose a nonempty UTF-8 vCard no larger than 2 MB.');
  let source:string;
  try{source=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}
  catch{throw Error('This file is not valid UTF-8. Export your contacts as UTF-8 vCards.');}
  return reviewContacts(source);
}
export function reviewContacts(source:string):ContactReview{
  if(!source||source.length>contactFileLimit||/[\u0000]|\r(?!\n)/.test(source))throw Error('Choose a nonempty UTF-8 vCard no larger than 2 MB, with LF or CRLF line breaks.');
  const cards:Card[]=[];const groups=new Map<string,Card[]>();
  let offset=source.startsWith('\uFEFF')?1:0, start=-1, physical=0;
  let lines:string[]=[];
  const pattern=/([^\r\n]*)(?:\r\n|\n|$)/g;pattern.lastIndex=offset;
  for(let hit=pattern.exec(source);hit?.[0];hit=pattern.exec(source)){
    const line=hit[1];const lineStart=offset;offset+=hit[0].length;
    if(++physical>lineCountLimit)throw Error('This vCard export has too many lines. Try a smaller export.');
    if(start<0){
      if(!line.trim())continue;
      if(!/^BEGIN:VCARD$/i.test(line))throw Error('Choose a complete vCard export, not CSV or another file type.');
      start=lineStart;lines=[];continue;
    }
    if(/^END:VCARD$/i.test(line)){
      if(cards.length>=contactCountLimit)throw Error('Choose an export with at most 1,500 contacts.');
      const version=/^VERSION:(3\.0|4\.0)$/i.exec(lines[0]??'');
      if(!version)throw Error('Use vCard 3.0 or 4.0 with VERSION immediately after BEGIN:VCARD.');
      const card:Card={start,end:offset,number:cards.length+1,name:'',emails:[],phones:[]};
      for(const propertyLine of lines.slice(1)){
        const p=property(propertyLine);
        if(['BEGIN','END','VERSION'].includes(p.name))throw Error('This file has a nested or repeated contact boundary.');
        if(p.name==='FN'&&!card.name)card.name=showText(p.value,160);
        if(p.name==='EMAIL'&&card.emails.length<32){
          const key=emailKey(p.value);if(key&&!card.emails.includes(key))card.emails.push(key);
        }
        if(p.name==='TEL'&&card.phones.length<32){
          const key=phoneKey(p.value);if(key&&!card.phones.includes(key))card.phones.push(key);
        }
      }
      if(!card.name)throw Error('Every contact needs a nonempty formatted name (FN).');
      cards.push(card);
      const signature=source.slice(start,lineStart+line.length);
      const members=groups.get(signature);
      if(members)members.push(card);else groups.set(signature,[card]);
      start=-1;continue;
    }
    if(/^[ \t]/.test(line)){
      if(lines.length<2)throw Error('A contact has an unexpected continuation line.');
      lines[lines.length-1]+=line.slice(1);
    }else{
      if(!line)throw Error('A contact has a missing property line or boundary.');
      lines.push(line);
    }
  }
  if(start>=0||!cards.length)throw Error('The file has an incomplete or missing vCard. Export it again.');
  const exact:ExactGroup[]=[];
  const distinct:Card[]=[];
  for(const members of groups.values()){
    distinct.push(members[0]);if(members.length>1)exact.push({id:members[0].number,cards:members});
  }
  const shared=new Map<string,Hint>();
  for(const card of distinct){
    for(const [label,keys] of [['Email',card.emails],['Phone',card.phones]] as const){
      for(const value of keys){
        const key=label+':'+value;
        const hint=shared.get(key);
        if(hint)hint.cards.push(card);else shared.set(key,{label,value,cards:[card]});
      }
    }
  }
  const sharedHints=[...shared.values()].filter(group=>group.cards.length>1);
  return {source,cards,exact,hints:sharedHints.slice(0,hintCountLimit),moreHints:sharedHints.length>hintCountLimit};
}

export function reviewedContacts(review:ContactReview, groups:ReadonlySet<number>){
  const excluded=review.exact.filter(group=>groups.has(group.id)).flatMap(group=>group.cards.slice(1)).sort((a,b)=>a.start-b.start);
  if(!excluded.length)throw Error('Select at least one exact-copy group before downloading a changed copy.');
  const parts:string[]=[];
  let cursor=0;
  for(const card of excluded){
    parts.push(review.source.slice(cursor,card.start));cursor=card.end;
  }
  parts.push(review.source.slice(cursor));
  return {text:parts.join(''),excluded:excluded.length,kept:review.cards.length-excluded.length};
}
export const contactExampleA='BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Mira Sen\r\nTEL;TYPE=WORK:+1 202 555 0142\r\nNOTE:Bring the blue folder\r\nEND:VCARD\r\n';
export const contactExampleB='BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Design reception\r\nTEL:+1 (202) 555-0188\r\nEMAIL:studio@example.test\r\nEND:VCARD\r\n';
export const contactExampleC='BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Design deliveries\r\nTEL:+1 202 555 0188\r\nEMAIL:deliveries@example.test\r\nEND:VCARD\r\n';
export const contactExampleExact=contactExampleA+contactExampleB+contactExampleA;
export const contactExampleShared=contactExampleB+contactExampleC;
