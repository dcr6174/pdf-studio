export type FitUnit='cm'|'in';
export type Passage={label:string;width:string;height:string;reserve:string};
export type DoorwayDraft={unit:FitUnit;length:string;width:string;height:string;openings:Passage[]};
type Axis='length'|'width'|'height';
export type FitState='clear'|'exact'|'blocked';
const arrangements: [Axis,Axis,Axis][]=[
 ['width','height','length'],['length','height','width'],['height','width','length'],
 ['height','length','width'],['length','width','height'],['width','length','height'],
];
export const doorwayFitLimit=8;
export const blankPassage=(index=0):Passage=>({label:index===0?'First doorway':'Opening '+(index+1),width:'',height:'',reserve:'0'});
export const blankDoorway=():DoorwayDraft=>({unit:'cm',length:'',width:'',height:'',openings:[blankPassage()]});
export function doorwaySample(which:'shared'|'different'):DoorwayDraft{
 return which==='shared'?{
  unit:'cm',length:'140',width:'82',height:'64',openings:[
   {label:'Building entry',width:'86',height:'90',reserve:'1'},
   {label:'Storage doorway',width:'69',height:'150',reserve:'1'},
  ],
 }:{
  unit:'cm',length:'200',width:'80',height:'60',openings:[
   {label:'Narrow upright opening',width:'63',height:'88',reserve:'0'},
   {label:'Low wide opening',width:'88',height:'64',reserve:'0'},
  ],
 };
}

function measure(raw:string,label:string,allowZero=false){
 if(typeof raw!=='string'||!/^\d{1,4}(?:\.\d{1,2})?$/.test(raw.trim()))throw Error(label+': use a number with up to two decimal places.');
 const [a,b='']=raw.trim().split('.');
 const n=Number(a)*100+Number(b.padEnd(2,'0'));
 if(n>100_000||(!allowZero&&n===0))throw Error(label+': enter '+(allowZero?'between 0 and 1,000.':'more than 0 and no more than 1,000.'));
 return n;
}
export function fitMeasure(centi:number){return String(centi/100);}
export function statusFor(remaining:number):FitState{return remaining>0?'clear':remaining===0?'exact':'blocked';}
export const fitStateLabel:Record<FitState,string>={
 clear:'Clear in this model',exact:'Exact fit: no extra room',blocked:'Too small in this orientation',
};

export function planDoorwayFit(draft:DoorwayDraft){
 if(draft.unit!=='cm'&&draft.unit!=='in')throw Error('Choose centimeters or inches.');
 const dims={length:measure(draft.length,'Item length'),width:measure(draft.width,'Item width'),height:measure(draft.height,'Item height')};
 if(!Array.isArray(draft.openings)||!draft.openings.length||draft.openings.length>doorwayFitLimit)throw Error('Check between one and eight openings.');
 const openings=draft.openings.map((p,index)=>{
  const label=p.label?.trim().replace(/\s+/gu,' ')||'Opening '+(index+1);
  if(label.length>48||/[\u0000-\u001f\u007f]/u.test(label))throw Error('Keep opening labels to 48 printable characters.');
  const width=measure(p.width,label+' width'),height=measure(p.height,label+' height');
  const reserve=measure(p.reserve.trim()||'0',label+' clearance per side',true);
  const usableWidth=width-reserve*2,usableHeight=height-reserve*2;
  if(usableWidth<=0||usableHeight<=0)throw Error(label+': clearance per side leaves no usable opening.');
  return {index,label,width,height,reserve,usableWidth,usableHeight};
 });
 const distinct=new Set<string>();
 const options=arrangements.flatMap(([across,up,along])=>{
  const projectedWidth=dims[across],projectedHeight=dims[up],projectedLength=dims[along];
  const key=[projectedWidth,projectedHeight,projectedLength].join(':');
  if(distinct.has(key))return [];
  distinct.add(key);
  const checks=openings.map(opening=>{
   const widthRemaining=opening.usableWidth-projectedWidth,heightRemaining=opening.usableHeight-projectedHeight;
   const margin=Math.min(widthRemaining,heightRemaining);
   return {opening,widthRemaining,heightRemaining,margin,state:statusFor(margin)};
  });
  let narrowest=checks[0];
  for(const c of checks)if(c.margin<narrowest.margin)narrowest=c;
  return [{across,up,along,checks,projectedWidth,projectedHeight,projectedLength,margin:narrowest.margin,limiting:narrowest.opening,state:statusFor(narrowest.margin)}];
 }).sort((a,b)=>b.margin-a.margin);
 const each=openings.map(opening=>{
  const checks=options.map(o=>o.checks[opening.index]);
  const best=Math.max(...checks.map(c=>c.margin));
  return {opening,possible:checks.filter(c=>c.margin>=0).length,state:statusFor(best)};
 });
 return {unit:draft.unit,options,each,dims,top:options[0],allIndividuallyPossible:each.every(o=>o.possible>0)};
}
export type FitPlan=ReturnType<typeof planDoorwayFit>;
export const modelNote='Measurement check only. Assumes a rigid rectangle and a straight path. Does not model pivots, stairs, angled moves, room to turn, or safe handling.';
export function formatFitChecklist(plan:FitPlan){
 const {unit,dims,top,each}=plan;
 const v=(n:number)=>fitMeasure(n)+' '+unit;
 const overall=top.state==='clear'?'One orientation clears every opening':
  top.state==='exact'?'One orientation just matches the measurements (zero extra room)':
  plan.allIndividuallyPossible?'Openings fit individually, but no single orientation clears all of them':'No single orientation fits the measurements';
 const line=[
  'DOORWAY FIT CHECKLIST','',overall,
  'Item: '+v(dims.length)+' length × '+v(dims.width)+' width × '+v(dims.height)+' height',
  'Best tested orientation: '+top.across+' across, '+top.up+' up, '+top.along+' along the path.',
  'Smallest clearance after reserve: '+v(top.margin)+' at '+top.limiting.label+'.','',
  ...top.checks.flatMap((c,index)=>[
   (index+1)+'. '+c.opening.label,
   '   Opening: '+v(c.opening.width)+' wide × '+v(c.opening.height)+' high; reserve '+v(c.opening.reserve)+' on each side.',
   '   Leftover in this orientation: '+v(c.widthRemaining)+' width and '+v(c.heightRemaining)+' height.',
   '   Individual orientations matching measurements: '+each[index].possible+'.',
  ]),'',modelNote,
 ];
 return line.join('\n')+'\n';
}
