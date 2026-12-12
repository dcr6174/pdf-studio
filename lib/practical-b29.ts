export const practicalB29Slugs=['tiered-sales-commission','savings-goal-timeline','touch-target-spacing-check'] as const;
export const isPracticalB29=(slug:string)=>practicalB29Slugs.some(x=>x===slug);
export function hundredths(raw:string,label:string,max:number){
 const s=raw.trim(), m=/^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(s);
 if(!m)throw Error(label+': enter a nonnegative amount with up to two decimal places.');
 const n=Number(m[1])*100+Number((m[2]??'').padEnd(2,'0'));
 if(n>max)throw Error(label+': use no more than '+amount(max)+'.');
 return n;
}
const maxMoney=99_999_999_999;
export function amount(cents:number){return Math.floor(cents/100)+'.'+String(cents%100).padStart(2,'0');}
const money=(raw:string,label:string)=>hundredths(raw,label,maxMoney);
export function commission(sales:string,base:string,tiers:{upTo:string;rate:string}[]){
 const sold=money(sales,'Sales'),fixed=money(base,'Base earning');
 if(tiers.length<1||tiers.length>8)throw Error('Use one to eight tiers.');
 let floor=0;
 const parts=tiers.map(({upTo,rate},i)=>{
  const last=i===tiers.length-1;
  const ceiling=last?null:money(upTo,'Tier '+(i+1)+' cumulative limit');
  if(ceiling!==null&&ceiling<=floor)throw Error('Tier limits must increase.');
  const mark=hundredths(rate,'Tier '+(i+1)+' rate (%)',10000);
  const eligible=Math.max(0,Math.min(sold,ceiling??sold)-floor);
  const result={floor,ceiling,eligible,mark};
  if(ceiling!==null)floor=ceiling;
  return result;
 });
 const numerator=parts.reduce((n,p)=>n+BigInt(p.eligible)*BigInt(p.mark),BigInt(0));
 const earned=Number((numerator+BigInt(5000))/BigInt(10000));
 return {parts,sold,fixed,earned,total:fixed+earned};
}
function monthCount(s:string){if(!/^\d{1,3}$/.test(s.trim())||Number(s)<1||Number(s)>600)throw Error('Use 1 to 600 months.');return Number(s);}
function ceilRatio(n:number,d:number){return Math.floor((n+d-1)/d);}
export function savings(goalText:string,startText:string,plan:string,mode:'months'|'deposit'){
 const goal=money(goalText,'Goal'),start=money(startText,'Saved now'),gap=Math.max(0,goal-start);
 if(mode==='deposit'){
  const months=monthCount(plan),contribution=gap?ceilRatio(gap,months):0,ending=start+contribution*months;
  return {reached:!gap,months:gap?months:0,contribution,ending,extra:ending-goal,last:contribution};
 }
 const contribution=money(plan,'Monthly addition');
 if(!gap)return {reached:true,months:0,contribution,ending:start,extra:start-goal,last:0};
 if(!contribution)throw Error('Enter a positive monthly addition to reach this goal.');
 const months=ceilRatio(gap,contribution);
 if(months>600)throw Error('This would take more than 600 months. Enter a larger addition.');
 const ending=start+contribution*months;
 return {reached:false,months,contribution,ending,extra:ending-goal,last:gap-contribution*(months-1)};
}
type RawTarget={x:string;y:string;width:string;height:string};
function whole(s:string,min:number,tag:string){
 if(!/^-?\d{1,4}$/.test(s.trim()))throw Error(tag+': enter a whole CSS pixel measurement.');
 const n=Number(s);
 if(n<min||n>9999)throw Error(tag+': choose '+min+' to 9,999 CSS pixels.');
 return n;
}
function gapClass(d2:number,r:number){return d2<r*r?'Overlap':d2===r*r?'Touch':'Clear';}
export function targetSpacing(raw:RawTarget[]){
 if(raw.length<2||raw.length>16)throw Error('Use two to sixteen rectangles.');
 const targets=raw.map((v,i)=>{
  const t=i+1,x=whole(v.x,-9999,'Target '+t+' x'),y=whole(v.y,-9999,'Target '+t+' y'),width=whole(v.width,1,'Target '+t+' width'),height=whole(v.height,1,'Target '+t+' height');
  return {t,x,y,width,height,cx:x+width/2,cy:y+height/2,small:width<24||height<24};
 });
 type Pair={a:number;b:number;kind:string;state:string;gap:number};
 const pairs:Pair[]=[];
 for(const a of targets){
  if(!a.small)continue;
  for(const b of targets){
   if(a.t===b.t)continue;
   const dx=Math.max(b.x-a.cx,0,a.cx-(b.x+b.width)),dy=Math.max(b.y-a.cy,0,a.cy-(b.y+b.height)),d2=dx*dx+dy*dy;
   pairs.push({a:a.t,b:b.t,kind:'Circle to target',state:gapClass(d2,12),gap:Math.sqrt(d2)-12});
   if(b.small&&a.t<b.t){
    const d2=(a.cx-b.cx)**2+(a.cy-b.cy)**2;
    pairs.push({a:a.t,b:b.t,kind:'Circle to circle',state:gapClass(d2,24),gap:Math.sqrt(d2)-24});
   }
  }
 }
 return {targets,pairs,overlaps:pairs.filter(p=>p.state==='Overlap').length,touches:pairs.filter(p=>p.state==='Touch').length};
}
// Compact catalogue samples use the same locally checked calculation as the form.
export function runPracticalB29(slug:string,input:string){
 if(input.length>3000)throw Error('Sample input is too long.');
 const [first,...lines]=input.trim().split(/\r?\n/),v=first.trim().split(/\s+/);
 if(slug==='savings-goal-timeline'&&v.length===4&&(v[0]==='months'||v[0]==='deposit')){
  const r=savings(v[1],v[2],v[3],v[0]);
  return r.months+' months · Monthly addition '+amount(r.contribution)+' · Ending balance '+amount(r.ending);
 }
 if(slug==='tiered-sales-commission'&&v.length===2&&lines.length){
  const t=lines.map(x=>x.trim().split(/\s+/));
  if(t.some((x,i)=>x.length!==(i===t.length-1?1:2)))throw Error('Enter each cumulative limit and rate on a line; the last line has only the rate.');
  const r=commission(v[0],v[1],t.map(x=>({upTo:x.length===2?x[0]:'',rate:x[x.length-1]})));
  return 'Commission '+amount(r.earned)+' · Combined earnings '+amount(r.total);
 }
 if(slug==='touch-target-spacing-check'){
  const areas=[first,...lines].map(x=>x.trim().split(/\s+/));
  if(areas.some(x=>x.length!==4))throw Error('Enter x y width height per target, one target per line.');
  const r=targetSpacing(areas.map(([x,y,width,height])=>({x,y,width,height})));
  return r.overlaps+' overlaps · '+r.touches+' touches';
 }
 throw Error('Use the tool form or a completed sample.');
}
