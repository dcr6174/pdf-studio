export const practicalB40Slugs=['printer-scale-margin-check-sheet','race-pace-checkpoint-planner','bakers-formula-scaler'] as const;
export type PracticalB40Slug=typeof practicalB40Slugs[number];
export const isPracticalB40=(s:string):s is PracticalB40Slug=>(practicalB40Slugs as readonly string[]).includes(s);
const pt=(mm:number)=>mm*72/25.4;
export async function printerCheckSheet(paper:string,orientation:string){
 if(!['A4','Letter'].includes(paper)||!['Portrait','Landscape'].includes(orientation))throw Error('Choose A4 or US Letter and a page orientation.');
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
 const [w,h]=paper==='A4'?[210,297]:[215.9,279.4];
 const [width,height]=orientation==='Portrait'?[w,h]:[h,w];
 const pdf=await PDFDocument.create(),page=pdf.addPage([pt(width),pt(height)]),f=await pdf.embedFont(StandardFonts.Helvetica);
 pdf.setTitle('Printer scale and margin check');
 const draw=(x:number,y:number,u:number,v:number,thickness=.45)=>page.drawLine({start:{x:pt(x),y:pt(y)},end:{x:pt(u),y:pt(v)},thickness,color:rgb(0,0,0)});
 const label=(text:string,x:number,y:number,size=9)=>page.drawText(text,{x:pt(x),y:pt(y),size,font:f,color:rgb(0,0,0)});
 label('Printer scale and margin check',26,height-27,17);
 label(paper+' / '+orientation+' - Print at Actual Size or 100%. Disable Fit to Page.',26,height-34);
 label('Measure between the centres of the end ticks. Each ruler should read 100 mm.',26,height-40);
 label('At each edge, count inward to the first unbroken black mark.',26,30);
 label('Short marks are 1 mm apart; longer marks are 5, 10, 15 and 20 mm.',26,24);
 const left=(width-100)/2,base=(height-100)/2,top=base+100;
 draw(left,top,left+100,top,.8);draw(left,base,left,top,.8);
 for(let i=0;i<=100;i+=10){
  draw(left+i,top-2,left+i,top+2);draw(left-2,base+i,left+2,base+i);
 }
 label('100 mm horizontal',left+34,top+5);label('100 mm vertical',left+5,base+42);
 for(let i=1;i<=20;i++){
  const offset=i%5===0?5:2.5, x=width/2,y=height/2;
  draw(x-offset,i,x+offset,i);draw(x-offset,height-i,x+offset,height-i);
  draw(i,y-offset,i,y+offset);draw(width-i,y-offset,width-i,y+offset);
 }
 return {width,height,bytes:await pdf.save({useObjectStreams:false})};
}
function readThousandths(raw:string,label:string,max:number){
 const m=/^(\d{1,7})(?:\.(\d{1,3}))?$/.exec(raw.trim());
 if(!m)throw Error(label+' needs up to three decimal places.');
 const n=Number(m[1])*1000+Number((m[2]??'').padEnd(3,'0'));
 if(n<=0||n>max)throw Error(label+' is outside the supported range.');
 return n;
}
export function raceCheckpoints(distance:string,interval:string,duration:string,unit:string){
 if(!['km','mi'].includes(unit))throw Error('Choose kilometres or miles.');
 const total=readThousandths(distance,'Course distance',1000000),step=readThousandths(interval,'Checkpoint interval',total);
 if(Math.ceil(total/step)>100)throw Error('Use an interval that creates no more than 100 checkpoints.');
 const m=/^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(duration.trim());
 if(!m)throw Error('Enter the finish time as hours:minutes:seconds.');
 const seconds=Number(m[1])*3600+Number(m[2])*60+Number(m[3]);
 if(seconds<=0)throw Error('Enter a finish time greater than zero.');
 const checkpoints=Array.from({length:Math.ceil(total/step)},(_,i)=>{
  const at=Math.min(total,(i+1)*step);
  return {distance:at/1000,seconds:Math.floor((seconds*at+Math.floor(total/2))/total),finish:at===total};
 });
 return {unit,checkpoints};
}
export function clockText(seconds:number){
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
}
export function bakersFormula(source:string,mass:string){
 if(source.length>2000)throw Error('Enter no more than 2,000 characters.');
 const m=/^(\d{1,5})(?:\.(\d))?$/.exec(mass.trim()),tenths=m?Number(m[1])*10+Number(m[2]??'0'):0;
 if(!tenths)throw Error('Enter a batch weight from 0.1 to 99,999.9 g, with at most one decimal place.');
 const lines=source.trim().split(/\r\n|\n|\r/);
 if(lines.length<2||lines.length>20)throw Error('Enter 2 to 20 ingredients, starting with flour at 100%.');
 const used=new Set<string>();
 const rows=lines.map((line,index)=>{
  const parts=line.split('|'),name=parts[0]?.trim().normalize('NFC')??'';
  const pct=/^(\d{1,3})(?:\.(\d{1,2}))?\s*%?$/.exec(parts[1]?.trim()??'');
  if(parts.length!==2||!name||name.length>50||/[\p{C}\u2028\u2029]/u.test(name)||!pct)throw Error('Line '+(index+1)+' needs a plain ingredient name and a percentage: Name | 15.5.');
  const key=name.toLowerCase();
  if(used.has(key))throw Error('Ingredient names must be unique.');
  used.add(key);
  const share=Number(pct[1])*100+Number((pct[2]??'').padEnd(2,'0'));
  if(share>50000||(index===0&&share!==10000))throw Error('Enter flour first at 100%; keep other shares from 0 to 500%.');
  return {name,share};
 });
 const scale=rows.reduce((s,x)=>s+x.share,0);
 const amounts=rows.map((x,i)=>({...x,index:i,units:Math.floor(tenths*x.share/scale),remainder:(tenths*x.share)%scale}));
 const spare=tenths-amounts.reduce((s,x)=>s+x.units,0);
 [...amounts].sort((a,b)=>b.remainder-a.remainder||a.index-b.index).slice(0,spare).forEach(x=>x.units++);
 return {grams:tenths/10,ingredients:amounts.map(({name,share,units})=>({name,percentage:share/100,grams:units/10}))};
}
