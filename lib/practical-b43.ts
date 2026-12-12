export const practicalB43Slugs=['word-bingo-call-and-check','reserved-seat-plan','css-role-token-kit'] as const;
export type PracticalB43Slug=typeof practicalB43Slugs[number];
export const isPracticalB43=(s:string):s is PracticalB43Slug=>practicalB43Slugs.includes(s as PracticalB43Slug);

function oneLine(s:string){
 if(s.length>44||/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(s))throw Error('Use single-line labels up to 44 characters.');
 return s;
}
function lines(s:string){
 if(s.length>5000)throw Error('Use at most 5,000 characters.');
 return s.split(/\r?\n/).map(v=>v.trim()).filter(Boolean).map(oneLine);
}
function distinct(xs:string[],name:string){
 if(new Set(xs).size!==xs.length)throw Error('Remove duplicate '+name+'.');
 return xs;
}
export function wordPool(source:string){
 const values=distinct(lines(source),'pool entries');
 if(values.length<3||values.length>60||values.some(v=>v==='*'||v.includes('|')))throw Error('Enter 3–60 distinct call words, without | or *.');
 return values;
}
function checkedCalls(calls:string){
 const ordered=distinct(lines(calls),'calls');
 if(ordered.length>60||ordered.includes('*')||ordered.some(v=>v.includes('|')))throw Error('Enter up to 60 calls, without | or *.');
 return ordered;
}
export function bingoResult(card:string,calls:string){
 if(card.length>3000)throw Error('Use at most 3,000 characters on the card.');
 const rows=card.trim().split(/\r?\n/).map(r=>r.split('|').map(c=>oneLine(c.trim())));
 const n=rows.length;
 if(!(n===3||n===5)||rows.some(r=>r.length!==n||r.some(x=>!x)))throw Error('Enter a 3 × 3 or 5 × 5 card. Separate cells with |.');
 const middle=(n-1)/2;
 if(rows.some((row,y)=>row.some((x,i)=>x==='*'&&(i!==middle||y!==middle))))throw Error('A free space (*) is allowed only in the center.');
 distinct(rows.flat().filter(v=>v!=='*'),'card entries');
 const seen=new Set(checkedCalls(calls));const patterns:{line:string;cells:string[]}[]=[];
 for(let i=0;i<n;i++)patterns.push({line:'Row '+(i+1),cells:rows[i]},{line:'Column '+(i+1),cells:rows.map(r=>r[i])});
 patterns.push({line:'Diagonal ↘',cells:rows.map((r,i)=>r[i])},{line:'Diagonal ↙',cells:rows.map((r,i)=>r[n-1-i])});
 return patterns.map(({line,cells})=>({line,missing:cells.filter(v=>v!=='*'&&!seen.has(v))}));
}
export function nextWord(source:string,calls:string){
 const history=checkedCalls(calls);
 if(history.length>=60)throw Error('The call history already contains 60 words.');
 const remaining=wordPool(source).filter(x=>!history.includes(x));
 if(!remaining.length)throw Error('Every pool word has been called.');
 const range=0x100000000,limit=range-range%remaining.length;
 let value:number;do{value=crypto.getRandomValues(new Uint32Array(1))[0];}while(value>=limit);
 return [...history,remaining[value%remaining.length]].join('\n');
}

function smallInt(s:string,max:number,name:string){
 if(!/^[1-9][0-9]?$/.test(s)||Number(s)>max)throw Error(name+' must be a whole number from 1 to '+max+'.');
 return Number(s);
}
export function seatPlan(people:string,blocks:string,rowText:string,colText:string){
 const rows=smallInt(rowText,12,'Rows'),cols=smallInt(colText,12,'Seats per row');
 const names=new Set<string>(),occupied=new Map<string,{state:'blocked'}|{state:'assigned';name:string}>();
 const seats=Array.from({length:rows*cols},(_,i)=>String.fromCharCode(65+Math.floor(i/cols))+(i%cols+1));
 const valid=new Set(seats);
 for(const coord of lines(blocks)){
  const seat=coord.toUpperCase();
  if(!valid.has(seat)||occupied.has(seat))throw Error('Check the blocked seat: '+coord+'.');
  occupied.set(seat,{state:'blocked'});
 }
 const pending:string[]=[];
 let reserved=0;
 for(const item of lines(people)){
  const nodes=item.split('|').map(v=>v.trim());
  const [name,coord]=nodes;
  if(nodes.length>2||!name||names.has(name)||nodes.length===2&&!coord)throw Error('Use distinct names and, if needed, one valid reserved seat after |.');
  names.add(name);
  if(coord){
   const seat=coord.toUpperCase();
   if(!valid.has(seat)||occupied.has(seat))throw Error('Seat '+seat+' is unavailable.');
   occupied.set(seat,{state:'assigned',name});reserved++;
  }else pending.push(name);
 }
 if(!names.size)throw Error('Enter at least one person.');
 const available=seats.filter(k=>!occupied.has(k));if(pending.length>available.length)throw Error('There are more people than available seats.');
 pending.forEach((name,i)=>occupied.set(available[i],{state:'assigned',name}));
 return {rows,cols,reserved,assigned:names.size,open:available.length-pending.length,seats:seats.map(seat=>{
  const place=occupied.get(seat);
  if(!place)return {seat,state:'open' as const,label:'Open'};
  if(place.state==='blocked')return {seat,state:place.state,label:'Blocked'};
  const label=/^(open|blocked)$/i.test(place.name)?place.name+' (participant)':place.name;
  return {seat,state:place.state,label,name:place.name};
 })};
}

const roleNames=['background','text','accent','accent-text'] as const;
function palette(source:string,name:string){
 const values=source.trim().split(/\s+/).map(v=>v.toLowerCase());
 if(values.length!==4||values.some(v=>!/^#[0-9a-f]{6}$/.test(v)))throw Error(name+' needs four six-digit HEX colors.');
 return values;
}
function luminance(h:string){
 const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function ratio(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function cssRoleTokens(light:string,dark:string){
 const a=palette(light,'Light theme'),b=palette(dark,'Dark theme');
 const tests=[a,b].flatMap((colors,i)=>[[colors[1],colors[0],'body'],[colors[3],colors[2],'accent label']].map(([ink,base,role])=>{
  const score=ratio(ink,base);
  return {theme:i===0?'Light':'Dark',role,score,normal:score>=4.5};
 }));
 const vars=(colors:string[],indent:string)=>colors.map((c,i)=>indent+'--kit-'+roleNames[i]+': '+c+';').join('\n');
 const css=':root {\n  color-scheme: light;\n'+vars(a,'  ')+'\n}\n\n@media (prefers-color-scheme: dark) {\n  :root {\n    color-scheme: dark;\n'+vars(b,'    ')+'\n  }\n}\n';
 return {css,tests};
}
