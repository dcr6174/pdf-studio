export const practicalB39Slugs=['round-robin-round-planner','linear-stock-cut-planner','two-rater-agreement-report'] as const;
export type PracticalB39Slug=typeof practicalB39Slugs[number];
export function isPracticalB39(slug:string):slug is PracticalB39Slug {
 return (practicalB39Slugs as readonly string[]).includes(slug);
}
function rows(source:string,max:number){
 if(source.length>32_000)throw new Error('Keep input under 32,000 characters.');
 const lines=source.trim().split(/\r\n|\n|\r/);
 if(lines.length>max)throw new Error('Use at most '+max+' lines.');
 if(lines.some(s=>!s.trim()))throw new Error('Remove blank lines between entries.');
 return lines.map(s=>s.trim());
}
function label(value:string){
 if(!value||value.length>60||/[\p{C}\u2028\u2029]/u.test(value))throw new Error('Use plain labels of 1 to 60 characters.');
 return value;
}
export function roundRobin(source:string){
 const names=rows(source,24).map(label);
 if(names.length<2)throw new Error('Enter at least two participants.');
 if(new Set(names.map(n=>n.normalize('NFC').toLowerCase())).size!==names.length)throw new Error('Give every participant a unique name.');
 const ring:Array<string|null>=[...names];
 if(ring.length%2)ring.push(null);
 const rounds=Array.from({length:ring.length-1},(_,index)=>{
  const matches:Array<[string,string]>=[];let bye:string|null=null;
  for(let left=0;left<ring.length/2;left++){
   const a=ring[left],b=ring[ring.length-1-left];
   if(a===null||b===null)bye=a??b;
   else matches.push([a,b]);
  }
  ring.splice(1,0,ring.pop()!);
  return {round:index+1,matches,bye};
 });
 return {participants:names.length,matches:names.length*(names.length-1)/2,rounds};
}
function millimetres(source:string,name:string,allowZero=false){
 if(!/^\d{1,6}(?:\.\d{1,2})?$/.test(source))throw new Error(name+' needs a length in millimetres, with up to two decimal places.');
 const [whole,fraction='']=source.split('.');
 const amount=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if((!allowZero&&amount===0)||amount>10_000_000)throw new Error(name+' must be '+(allowZero?'0':'0.01')+' to 100,000 mm.');
 return amount;
}
export const mmText=(amount:number)=>Number((amount/100).toFixed(2))+' mm';
export function stockCuts(source:string,stock:string,cut:string){
 const length=millimetres(stock,'Stock length'),allowance=millimetres(cut,'Cut allowance',true);
 const pieces:Array<{id:number,length:number}>=[];
 rows(source,100).forEach((row,index)=>{
  const match=/^(\d{1,6}(?:\.\d{1,2})?)(?:\s*[x×]\s*(\d{1,3}))?$/i.exec(row);
  if(!match)throw new Error('Line '+(index+1)+': enter a length or length x quantity.');
  const part=millimetres(match[1],'Piece on line '+(index+1));
  const qty=Number(match[2]??1);
  if(!qty||pieces.length+qty>200)throw new Error('Enter 1 to 200 pieces in total, with no zero quantities.');
  if(part+allowance>length)throw new Error('Line '+(index+1)+': the piece and allowance do not fit on one stock length.');
  for(let i=0;i<qty;i++)pieces.push({id:pieces.length+1,length:part});
 });
 const boards:Array<{pieces:typeof pieces,remaining:number}>=[];
 for(const piece of pieces.sort((a,b)=>b.length-a.length||a.id-b.id)){
  const need=piece.length+allowance;
  let board=boards.find(b=>b.remaining>=need);
  if(!board){board={pieces:[],remaining:length};boards.push(board);}
  board.pieces.push(piece);board.remaining-=need;
 }
 return {boards,pieces:pieces.length,minimumByLength:Math.ceil(pieces.reduce((n,p)=>n+p.length+allowance,0)/length),
  totalRemaining:boards.reduce((n,b)=>n+b.remaining,0),totalAllowance:pieces.length*allowance};
}
export function raterAgreement(source:string){
 const items=rows(source,500).map((row,i)=>{
  const pair=row.split('|');
  if(pair.length!==2)throw new Error('Line '+(i+1)+': use one vertical bar between the two labels.');
  return [label(pair[0].trim().normalize('NFC')),label(pair[1].trim().normalize('NFC'))] as const;
 });
 if(items.length<2)throw new Error('Enter at least two independently rated items.');
 const categories=[...new Set(items.flat())];
 if(categories.length>20)throw new Error('Use at most 20 distinct labels. Labels are case-sensitive.');
 const totals=categories.map(name=>({name,left:0,right:0,matched:0}));
 const lookup=new Map(totals.map(item=>[item.name,item]));
 let matches=0;
 for(const [a,b] of items){
  lookup.get(a)!.left++;lookup.get(b)!.right++;
  if(a===b){matches++;lookup.get(a)!.matched++;}
 }
 const count=items.length,expectNumerator=totals.reduce((sum,t)=>sum+t.left*t.right,0),denominator=count*count-expectNumerator;
 return {count,matches,observed:matches/count,expected:expectNumerator/(count*count),kappa:denominator===0?null:(matches*count-expectNumerator)/denominator,totals};
}
