export const practicalB38Slugs=['fraction-strip-practice-sheet','printable-paired-term-matching-worksheet','printable-coordinate-graph-paper'] as const;
export type PracticalB38Slug=typeof practicalB38Slugs[number];
export const isPracticalB38=(slug:string):slug is PracticalB38Slug=>(practicalB38Slugs as readonly string[]).includes(slug);
export const papers={A4:[210*72/25.4,297*72/25.4],Letter:[612,792]} as const;
export type Paper=keyof typeof papers;
export function paperSize(value:string):Paper{if(value!=='A4'&&value!=='Letter')throw Error('Choose A4 or US Letter.');return value;}
function integer(raw:string,min:number,max:number,label:string){
 if(!/^\d{1,10}$/.test(raw)||Number(raw)<min||Number(raw)>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
 return Number(raw);
}
export function fractionSheet(input:string){
 if(input.length>120)throw Error('Use up to eight fractions.');
 const lines=input.replace(/\r\n/g,'\n').split('\n').map(v=>v.trim()).filter(Boolean);
 if(lines.length<1||lines.length>8)throw Error('Use 1–8 fractions, one per line.');
 return lines.map(value=>{
  const match=/^(\d{1,2})\s*\/\s*(\d{1,2})$/.exec(value);
  if(!match)throw Error('Enter each fraction as numerator/denominator, such as 3/4.');
  const numerator=integer(match[1],0,24,'Numerator'),denominator=integer(match[2],2,24,'Denominator');
  if(numerator>denominator)throw Error('Use fractions from zero to one.');
  return {numerator,denominator};
 });
}
export function matchingSheet(input:string,seedText:string){
 if(input.length>540)throw Error('Use up to eight term pairs.');
 const seed=integer(seedText,1,9999,'Shuffle seed');
 const lines=input.replace(/\r\n/g,'\n').split('\n').map(v=>v.trim()).filter(Boolean);
 if(lines.length<2||lines.length>8)throw Error('Enter 2–8 term pairs, one pair per line.');
 const pairs=lines.map(line=>{
  const terms=line.split('|').map(term=>term.trim());
  if(terms.length!==2||terms.some(t=>!(/^[A-Za-z0-9][A-Za-z0-9 .,'()\-/:]{0,27}$/).test(t)))throw Error('Use Left | Right, with up to 28 basic Latin letters, numbers or common punctuation per side.');
  return terms as [string,string];
 });
 for(const side of [0,1] as const)if(new Set(pairs.map(p=>p[side].toLowerCase().replace(/ +/g,' '))).size!==pairs.length)throw Error('Use unique terms on each side.');
 const order=pairs.map((_,i)=>i);
 let state=seed;
 for(let i=order.length-1;i>0;i--){
  state=(Math.imul(1664525,state)+1013904223)>>>0;
  const j=Math.floor(state/4294967296*(i+1));
  [order[i],order[j]]=[order[j],order[i]];
 }
 if(order.every((value,i)=>value===i))order.push(order.shift()!);
 return {left:pairs.map(r=>r[0]),right:order.map(i=>pairs[i][1]),answers:pairs.map((_,i)=>String.fromCharCode(65+order.indexOf(i)))};
}
export function coordinateGraph(paperText:string,spacingText:string,intervalText:string){
 const paper=paperSize(paperText),spacing=integer(spacingText,4,12,'Grid spacing'),interval=integer(intervalText,2,5,'Major interval');
 const [w,h]=papers[paper], step=spacing*72/25.4;
 const halfX=Math.floor((w/2-43)/step),halfY=Math.floor((h/2-52)/step);
 return {paper,spacing,interval,w,h,step,halfX,halfY};
}
