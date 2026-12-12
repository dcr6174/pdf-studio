export const practicalB36Slugs=['grouped-header-html-table','weekly-availability-rota','printable-emergency-contact-card'] as const;
export type PracticalB36Slug=typeof practicalB36Slugs[number];
export function isPracticalB36(value:string):value is PracticalB36Slug{return (practicalB36Slugs as readonly string[]).includes(value);}

const xml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c));
function text(value:string,max:number,what:string){
 const clean=value.trim();
 if(!clean||[...clean].length>max||/[\u0000-\u001f\u007f\ud800-\udfff]/u.test(clean))throw Error(what+' must have 1–'+max+' visible characters without line breaks.');
 return clean;
}
function lines(value:string,max:number){
 if(value.length>12000)throw Error('The input exceeds 12,000 characters.');
 const rows=value.replace(/\r\n/g,'\n').split('\n').map(x=>x.trim()).filter(Boolean);
 if(rows.length<1||rows.length>max)throw Error('Enter 1–'+max+' nonempty lines.');
 return rows;
}
function unique(data:string[],message:string){
 if(new Set(data.map(x=>x.normalize('NFC').toLowerCase())).size!==data.length)throw Error(message);
}
const page=(title:string,body:string,css:string,lang='en')=>'<!doctype html>\n<html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+xml(title)+'</title><style>'+css+'</style></head><body>'+body+'</body></html>\n';

export function groupedHeaderTable(captionInput:string,groupsInput:string,rowsInput:string){
 const caption=text(captionInput,100,'Caption');
 const groups=lines(groupsInput,4).map(line=>{
  const [group,...columns]=line.split('|');
  if(!columns.length)throw Error('Give each group at least one column after a | separator.');
  const label=text(group,42,'Group label');
  const leaves=columns.map(x=>text(x,42,'Column label'));
  unique(leaves,'Use distinct column labels within each group.');
  return {label,leaves};
 });
 unique(groups.map(g=>g.label),'Use different group labels.');
 const columns=groups.flatMap((group,g)=>group.leaves.map((name,c)=>({name,g,c})));
 if(groups.length<2||columns.length>8)throw Error('Use 2–4 groups and no more than 8 data columns.');
 const rows=lines(rowsInput,20).map(line=>{
  const cells=line.split('|');
  if(cells.length!==columns.length+1)throw Error('Each line needs a row heading and exactly '+columns.length+' data cells.');
  return {name:text(cells[0],48,'Row heading'),cells:cells.slice(1).map(x=>x.trim()?text(x,80,'Data cell'):'')};
 });
 unique(rows.map(r=>r.name),'Use distinct row headings.');
 const table='<table><caption>'+xml(caption)+'</caption><colgroup span="1"></colgroup>'+groups.map(g=>'<colgroup span="'+g.leaves.length+'"></colgroup>').join('')+
  '<thead><tr><th scope="col" rowspan="2">Row</th>'+groups.map((g,i)=>'<th id="group-'+i+'" scope="colgroup" colspan="'+g.leaves.length+'">'+xml(g.label)+'</th>').join('')+
  '</tr><tr>'+columns.map(({name,g,c})=>'<th id="col-'+g+'-'+c+'" scope="col" headers="group-'+g+'">'+xml(name)+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map(({name,cells},i)=>'<tr><th scope="row" id="row-'+i+'">'+xml(name)+'</th>'+cells.map((value,j)=>{
   const {g,c}=columns[j];return '<td headers="row-'+i+' group-'+g+' col-'+g+'-'+c+'">'+xml(value)+'</td>';
  }).join('')+'</tr>').join('')+'</tbody></table>';
 const html=page(caption,table,'body{font:1rem system-ui,sans-serif;color:#172033;margin:1rem}table{border-collapse:collapse;max-width:100%}caption{text-align:left;padding:.7rem;font-size:1.2rem;font-weight:bold}th,td{border:1px solid #66758a;padding:.5rem;overflow-wrap:anywhere}th{background:#f0f5fa}');
 return {caption,groups,columns,rows,html};
}
export const weekDays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] as const;
export function weeklyRota(input:string,daysValue:string,maxValue:string){
 if(!/^[1-7]$/.test(maxValue))throw Error('Use a maximum of 1–7 assignments per person.');
 const cap=Number(maxValue);
 const takenDays=(v:string)=>{
  const names=v.split(',').map(x=>x.trim());
  const ids=names.map(n=>weekDays.findIndex(d=>d.toLowerCase()===n.toLowerCase()));
  if(ids.some(x=>x<0)||new Set(ids).size!==ids.length)throw Error('Use distinct comma-separated days: Mon, Tue, Wed, Thu, Fri, Sat, Sun.');
  return ids;
 };
 const wanted=takenDays(daysValue).sort((a,b)=>a-b);
 const people=lines(input,8).map(line=>{
  const parts=line.split('|');
  if(parts.length!==2)throw Error('Use one line per person: Name | available days, or Name | all.');
  return {name:text(parts[0],38,'Name'),allowed:parts[1].trim().toLowerCase()==='all'?[0,1,2,3,4,5,6]:takenDays(parts[1])};
 });
 if(people.length<2)throw Error('Enter at least two people.');
 unique(people.map(p=>p.name),'Use distinct names so assignments are unambiguous.');
 const candidates=wanted.map(d=>people.flatMap((p,i)=>p.allowed.includes(d)?[i]:[]));
 const uncovered=candidates.findIndex(arr=>!arr.length);
 if(uncovered>=0)throw Error('No one is available on '+weekDays[wanted[uncovered]]+'. Adjust availability or remove that day.');
 const memo=new Map<string,{cost:number;path:number[]}|null>();
 const solve=(at:number,counts:number[]):{cost:number;path:number[]}|null=>{
  if(at===wanted.length)return {cost:counts.reduce((sum,x)=>sum+x*x,0),path:[]};
  const key=at+'|'+counts.join('');
  if(memo.has(key))return memo.get(key)??null;
  let best:{cost:number;path:number[]}|null=null;
  for(const idx of candidates[at]){
   if(counts[idx]>=cap)continue;
   counts[idx]++;
   const tail=solve(at+1,counts);
   counts[idx]--;
   if(tail&&(!best||tail.cost<best.cost))best={cost:tail.cost,path:[idx,...tail.path]};
  }
  memo.set(key,best);return best;
 };
 const answer=solve(0,people.map(()=>0));
 if(!answer)throw Error('No rota fits these availability rules and assignment cap. Raise the cap or add availability.');
 const entries=wanted.map((d,i)=>({day:weekDays[d],name:people[answer.path[i]].name}));
 const loads=people.map((p,i)=>({name:p.name,count:answer.path.filter(x=>x===i).length}));
 return {entries,loads,output:entries.map(r=>r.day+': '+r.name).join('\n')+'\n'};
}
export function emergencyContactCard(headingValue:string,fieldsValue:string,size:string,language:string){
 const heading=text(headingValue,45,'Card heading');
 if(!['wallet','a6'].includes(size)||!['en','te','hi','es','ar','ur','und'].includes(language))throw Error('Choose a card size and language from the menu.');
 const fields=lines(fieldsValue,size==='wallet'?4:8).map(line=>{
  const parts=line.split('|');
  if(parts.length!==2)throw Error('Use one line per field: Label | Value.');
  return {label:text(parts[0],size==='wallet'?18:45,'Label'),value:text(parts[1],size==='wallet'?30:72,'Value')};
 });
 unique(fields.map(f=>f.label),'Use each label only once.');
 const wallet=size==='wallet';
 const card='<main><h1 dir="auto">'+xml(heading)+'</h1><dl>'+fields.map(f=>'<div><dt dir="auto">'+xml(f.label)+'</dt><dd dir="auto">'+xml(f.value)+'</dd></div>').join('')+'</dl></main>';
 const css='@page{margin:12mm}*{box-sizing:border-box}html{color:#172033;background:white;font-family:system-ui,sans-serif}body{margin:10px}main{width:'+ (wallet?'86mm':'105mm') +';max-width:100%;min-height:'+(wallet?'54mm':'148mm')+';border:1px solid #172033;padding:'+(wallet?'3mm':'6mm')+';overflow-wrap:anywhere;break-inside:avoid}h1{font-size:'+(wallet?'12pt':'20pt')+';line-height:1.25;margin:0 0 5px}dl{margin:0;display:grid;gap:3px}dl div{display:grid;grid-template-columns:1fr 1.6fr;gap:5px}dt,dd{margin:0;font-size:'+(wallet?'9pt':'12pt')+';line-height:1.25}dt{font-weight:bold}@media print{body{margin:0}main{max-width:none}}';
 return {heading,fields,wallet,html:page(heading,card,css,language)};
}
