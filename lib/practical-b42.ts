export const practicalB42Slugs=['printable-knockout-bracket','staggered-tile-dry-layout','fifo-service-desk-timeline'] as const;
export type PracticalB42Slug=(typeof practicalB42Slugs)[number];
export const isPracticalB42=(s:string):s is PracticalB42Slug=>(practicalB42Slugs as readonly string[]).includes(s);

function lines(raw:string,max:number){
 if(raw.length>4000)throw Error('Keep the input under 4,000 characters.');
 const records=raw.trim().split(/\r\n|\n|\r/).map(s=>s.trim());
 if(records.length>max||records.some(s=>!s))throw Error('Enter complete lines without blanks, up to '+max+'.');
 return records;
}
function label(raw:string){
 if(!raw||raw.length>36||/[\p{C}\u2028\u2029]/u.test(raw))throw Error('Use short plain labels up to 36 characters.');
 return raw;
}
export async function knockoutBracket(source:string,paper:string){
 const names=lines(source,16).map(label);
 if(![4,8,16].includes(names.length))throw Error('Enter exactly 4, 8 or 16 names in the intended first-round order.');
 if(new Set(names.map(n=>n.normalize('NFC').toLowerCase())).size!==names.length)throw Error('Use a distinct label for every entrant.');
 if(!['A4','Letter'].includes(paper))throw Error('Choose A4 or US Letter.');
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),ink=rgb(.07,.10,.14);
 pdf.setTitle('Single-elimination bracket');
 const w=paper==='A4'?297*72/25.4:792,h=paper==='A4'?210*72/25.4:612,margin=27;
 const page=pdf.addPage([w,h]),rounds=Math.log2(names.length),column=(w-2*margin)/(rounds+1);
 function text(value:string,x:number,y:number,size:number){page.drawText(value,{x,y,font,size,color:ink});}
 const line=(x:number,y:number,u:number,v:number)=>page.drawLine({start:{x,y},end:{x:u,y:v},thickness:.55,color:ink});
 text('Single-elimination bracket',margin,h-30,17);
 text('Enter winners on the next line. Match order follows the input list.',margin,h-47,9);
 ['Entrants',...Array.from({length:rounds-1},(_,i)=>'Round '+(i+1)+' winners'),'Champion'].forEach((n,i)=>text(n,margin+i*column,h-74,10));
 let ys=names.map((_,i)=>h-105-i*(h-138)/(names.length-1));
 const nameSize=names.length===16?8:10;
 for(const [i,name] of names.entries()){
  try{if(font.widthOfTextAtSize(name,nameSize)>column-22)throw Error('wide');}
  catch{throw Error('Use shorter labels with Latin lettering or common accents.');}
  text(name,margin+2,ys[i]+3,nameSize);
 }
 for(let i=0;i<=rounds;i++){
  const x=margin+i*column;
  for(const y of ys)line(x,y,x+column-16,y);
  if(i===rounds)break;
  const next=[];
  for(let j=0;j<ys.length;j+=2){
   const a=ys[j],b=ys[j+1],y=(a+b)/2,k=x+column-9;
   line(x+column-16,a,k,a);line(x+column-16,b,k,b);line(k,a,k,b);line(k,y,x+column,y);next.push(y);
  }
  ys=next;
 }
 return {entrants:names.length,matches:names.length-1,bytes:await pdf.save({useObjectStreams:false})};
}

function measure(value:string,title:string){
 const m=/^(\d{1,5})(?:\.(\d{1,2}))?$/.exec(value.trim());
 if(!m)throw Error(title+' needs a value in mm, with up to two decimals.');
 return Number(m[1])*100+Number((m[2]??'').padEnd(2,'0'));
}
export function staggeredLayout(span:string,tile:string,joint:string,rowCount:string,pattern:string){
 const length=measure(span,'Row span'),body=measure(tile,'Tile length'),gap=measure(joint,'Joint width'),rows=Number(rowCount);
 const cycle=pattern==='Half module'?2:pattern==='Third module'?3:0;
 if(!cycle||!/^\d{1,2}$/.test(rowCount)||rows<1||rows>24)throw Error('Choose 1 to 24 rows and a half- or third-module pattern.');
 if(!length||body<100||gap>=body||Math.ceil(length/(body+gap))*rows>1200)throw Error('Use a positive span, tile length of at least 1 mm, and a smaller joint. Keep the plan under 1,200 tile positions.');
 const pitch=(body+gap)*cycle,edge=length*cycle,cut=body*cycle;
 const mm=(n:number)=>Math.round(n/cycle)/100;
 return Array.from({length:rows},(_,i)=>{
  const offset=(body+gap)*(i%cycle),segments:number[]=[];
  let first=0,last=0,full=0;
  for(let x=-offset;x<edge;x+=pitch){
   const a=Math.max(0,x),b=Math.min(edge,x+cut);
   if(b<=a)continue;
   if(!segments.length)first=a;
   last=b;
   if(b-a===cut)full++;
   segments.push(mm(b-a));
  }
  return {offset:mm(offset),segments,full,startGap:mm(first),endGap:mm(edge-last)};
 });
}

export function serviceTimeline(source:string,deskCount:string){
 const count=Number(deskCount);
 if(!/^\d$/.test(deskCount)||count<1||count>8)throw Error('Choose 1 to 8 identical desks.');
 const available=Array<number>(count).fill(0),names=new Set<string>();
 let prior=-1;
 const jobs=lines(source,80).map((entry,i)=>{
  const p=entry.split('|').map(s=>s.trim());
  if(p.length!==3||!p.slice(1).every(v=>/^\d{1,4}$/.test(v)))throw Error('Line '+(i+1)+': enter label | arrival minute | service minutes.');
  const name=label(p[0]),arrival=Number(p[1]),duration=Number(p[2]);
  if(names.has(name.normalize('NFC').toLowerCase())||arrival<prior||arrival>1440||duration<1||duration>240)throw Error('Use distinct labels, sorted arrivals from 0 to 1,440 and service times from 1 to 240 minutes.');
  prior=arrival;names.add(name.normalize('NFC').toLowerCase());
  const earliest=Math.min(...available),start=Math.max(arrival,earliest);
  const desk=available.findIndex(t=>t<=start);
  const end=start+duration;available[desk]=end;
  return {name,desk:desk+1,arrival,start,end,wait:start-arrival};
 });
 return {jobs,waited:jobs.filter(j=>j.wait>0).length,maxWait:Math.max(...jobs.map(j=>j.wait)),finish:Math.max(...available)};
}
