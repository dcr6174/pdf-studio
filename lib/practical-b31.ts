const ids=['css-container-query-builder','significant-figures-rounding','line-segment-intersection'] as const;
export function isPracticalB31(slug:string){return (ids as readonly string[]).includes(slug);}
function integer(raw:string,label:string,min:number,max:number){
 const s=(raw??'').trim();if(!/^-?\d{1,8}$/.test(s)||Number(s)<min||Number(s)>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');return Number(s);
}
export function layout31(input:Readonly<Record<string,string>>){
 const start=integer(input.start,'Starting columns',1,8), first=integer(input.first,'First breakpoint',160,1000), after=integer(input.after,'First column count',1,8);
 const hasSecond=Boolean(input.second?.trim()||input.end?.trim());
 const later=hasSecond?integer(input.second,'Second breakpoint',first+1,1200):null;
 const final=later===null?null:integer(input.end,'Second column count',1,8);
 const gap=integer(input.gap,'Gap',0,40);
 const rules=[{minimum:0,columns:start},{minimum:first,columns:after},...(later!==null&&final!==null?[{minimum:later,columns:final}]:[])];
 const columns=(n:number)=>`repeat(${n}, minmax(0, 1fr))`;
 const css=['.cq-shell {','  container: card-layout / inline-size;','}','.cq-grid {','  display: grid;',`  gap: ${gap}px;`,`  grid-template-columns: ${columns(start)};`,'}',...rules.slice(1).flatMap(r=>[`@container card-layout (inline-size >= ${r.minimum}px) {`,'  .cq-grid {',`    grid-template-columns: ${columns(r.columns)};`,'  }','}'])].join('\n')+'\n';
 return {rules,gap,css};
}
export function columns31(rules:ReadonlyArray<{minimum:number;columns:number}>,width:number){
 return rules.reduce((n,r)=>width>=r.minimum?r.columns:n,1);
}
export function figures31(raw:string,rawDigits:string){
 const s=(raw??'').trim(), places=integer(rawDigits,'Significant figures',1,30);
 if(s.length>96)throw Error('Use at most 80 coefficient digits and a bounded exponent.');
 const m=/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d{1,3}))?$/.exec(s);
 if(!m)throw Error('Enter one decimal number, optionally followed by e and an exponent.');
 const left=m[2]??'',right=m[3]??m[4]??'',explicitExponent=Number(m[5]??'0');
 if(left.length+right.length>80||Math.abs(explicitExponent)>300)throw Error('Use at most 80 coefficient digits and an exponent between −300 and 300.');
 const all=left+right, index=all.search(/[1-9]/);
 if(index===-1)return {rounded:'0',places,observed:null,ambiguous:false,zero:true,padded:false,tie:false};
 let exponent=left.length-index-1+explicitExponent;
 const digits=all.slice(index);
 const ambiguous=!s.includes('.')&&m[5]===undefined&&digits.endsWith('0');
 const observed=ambiguous?digits.replace(/0+$/,'').length:digits.length;
 let kept=digits.slice(0,places).padEnd(places,'0');
 const discarded=digits.slice(places), head=discarded[0]??'0';
 const tie=head==='5'&&!/[1-9]/.test(discarded.slice(1));
 const increase=head>'5'||(head==='5'&&(!tie||Number(kept.at(-1))%2===1));
 if(increase){
  kept=(BigInt(kept)+BigInt(1)).toString();
  if(kept.length>places){kept=kept.slice(0,places);exponent++;}
 }
 const rounded=(m[1]==='-'?'-':'')+kept[0]+(places>1?'.'+kept.slice(1):'')+'e'+(exponent>=0?'+':'')+exponent;
 return {rounded,places,observed,ambiguous,zero:false,padded:places>observed,tie};
}
type P={x:bigint;y:bigint};
type N={x:number;y:number};
const zero=BigInt(0), one=BigInt(1);
const abs=(n:bigint)=>n<zero?-n:n;
const equal=(a:P,b:P)=>a.x===b.x&&a.y===b.y;
const delta=(a:P,b:P)=>({x:a.x-b.x,y:a.y-b.y});
const cross=(a:P,b:P)=>a.x*b.y-a.y*b.x;
const inside=(v:bigint,a:bigint,b:bigint)=>a<=b?v>=a&&v<=b:v>=b&&v<=a;
const contains=(p:P,a:P,b:P)=>cross(delta(p,a),delta(b,a))===zero&&inside(p.x,a.x,b.x)&&inside(p.y,a.y,b.y);
const num=(p:P):N=>({x:Number(p.x),y:Number(p.y)});
const literal=(p:P)=>({x:p.x.toString(),y:p.y.toString()});
function ratio(n:bigint,d:bigint){
 if(d<zero){n=-n;d=-d;}
 let a=abs(n),b=d;while(b){const t=b;b=a%b;a=t;}
 return d/a===one?(n/a).toString():`${n/a}/${d/a}`;
}
export function segment31(input:Readonly<Record<string,string>>){
 const pos=(id:string)=>({x:BigInt(integer(input[id+'x'],id.toUpperCase()+' x',-1000000,1000000)),y:BigInt(integer(input[id+'y'],id.toUpperCase()+' y',-1000000,1000000))});
 const a=pos('a'),b=pos('b'),c=pos('c'),d=pos('d'), lines=[num(a),num(b),num(c),num(d)];
 const none=()=>({kind:'none' as const,lines});
 const point=(p:P)=>({kind:'point' as const,point:literal(p),marker:num(p),lines});
 if(equal(a,b))return contains(a,c,d)?point(a):none();
 if(equal(c,d))return contains(c,a,b)?point(c):none();
 const r=delta(b,a),s=delta(d,c),w=delta(c,a),det=cross(r,s);
 if(det===zero){
  if(cross(w,r)!==zero)return none();
  const hits=[a,b,c,d].filter((p,i,all)=>all.findIndex(q=>equal(p,q))===i&&contains(p,a,b)&&contains(p,c,d)).sort((p,q)=>Number(p.x-q.x)||Number(p.y-q.y));
  if(!hits.length)return none();
  if(hits.length===1)return point(hits[0]);
  const low=hits[0],high=hits[hits.length-1];
  return {kind:'overlap' as const,overlap:[literal(low),literal(high)],highlight:[num(low),num(high)],lines};
 }
 const t=cross(w,s),u=cross(w,r);if(!inside(t,zero,det)||!inside(u,zero,det))return none();
 const px=a.x*det+r.x*t,py=a.y*det+r.y*t;
 return {kind:'point' as const,point:{x:ratio(px,det),y:ratio(py,det)},marker:{x:Number(px)/Number(det),y:Number(py)/Number(det)},lines};
}
