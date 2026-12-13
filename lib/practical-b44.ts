export const practicalB44Slugs=['css-flex-layout-builder','calibrated-screen-ruler','post-hook-fold-preview'] as const;
export type PracticalB44Slug=typeof practicalB44Slugs[number];
export const isPracticalB44=(s:string):s is PracticalB44Slug=>practicalB44Slugs.includes(s as PracticalB44Slug);
export const flexDirections=['row','column','row-reverse','column-reverse'] as const;
export const flexWraps=['nowrap','wrap','wrap-reverse'] as const;
export const flexJustify=['flex-start','center','flex-end','space-between','space-around','space-evenly'] as const;
export const flexAlign=['stretch','flex-start','center','flex-end','baseline'] as const;
function choose<T extends string>(value:string,options:readonly T[],label:string):T{
 const match=options.find(option=>option===value);
 if(match===undefined)throw Error('Choose a valid '+label+'.');
 return match;
}
function integer(raw:string,min:number,max:number,label:string){
 if(!/^[0-9]{1,4}$/.test(raw)||Number(raw)<min||Number(raw)>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
 return Number(raw);
}
export function flexLayout(direction:string,wrap:string,justify:string,align:string,gap:string){
 const style={display:'flex' as const,flexDirection:choose(direction,flexDirections,'direction'),flexWrap:choose(wrap,flexWraps,'wrapping mode'),justifyContent:choose(justify,flexJustify,'main-axis alignment'),alignItems:choose(align,flexAlign,'cross-axis alignment'),gap:integer(gap,0,80,'Gap')+'px'};
 const css='.flex-layout {\n  display: flex;\n  flex-direction: '+style.flexDirection+';\n  flex-wrap: '+style.flexWrap+';\n  justify-content: '+style.justifyContent+';\n  align-items: '+style.alignItems+';\n  gap: '+style.gap+';\n}\n';
 return {style,css};
}
function decimal(raw:string,label:string){
 const n=Number(raw);
 if(!/^\d{1,5}(?:\.\d{1,3})?$/.test(raw)||n<.001||n>10000)throw Error(label+' must be between 0.001 and 10,000 (up to three decimal places).');
 return n;
}
export function calibrateRuler(referencePixels:string,knownLength:string,targetPixels:string){
 const reference=integer(referencePixels,10,4000,'Reference span'),known=decimal(knownLength,'Known length'),target=integer(targetPixels,1,4000,'Measured span');
 return {reference,known,target,scale:known/reference,distance:target*known/reference};
}
const format=(n:number,places:number)=>n.toLocaleString('en-US',{minimumFractionDigits:places,maximumFractionDigits:places});
export const rulerDistance=(n:number)=>n<.005?format(n,9).replace(/0+$/,''):format(n,2);
export const rulerScale=(n:number)=>format(n,9).replace(/0+$/,'').replace(/\.$/,'');
export function postFold(source:string,narrow:string,wide:string,lines:string){
 if(source.length>6000||!source.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(source))throw Error('Enter a post up to 6,000 characters without control codes.');
 if(typeof Intl.Segmenter!=='function')throw Error('Use a current browser for whole-character previews.');
 const budgets=[integer(narrow,1,1000,'Compact character budget'),integer(wide,1,1000,'Roomy character budget')];
 if(budgets[0]>budgets[1])throw Error('The compact budget cannot exceed the roomy budget.');
 const maxLines=integer(lines,1,20,'Explicit line limit'),normalized=source.replace(/\r\n?/g,'\n');
 const units=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(normalized)].map(x=>x.segment);
 const previews=budgets.map(budget=>{
  let text='',count=0,line=1;
  for(const unit of units){
   if(count===budget)break;
   if(unit==='\n'&&line===maxLines)break;
   if(unit==='\n')line++;
   text+=unit;count++;
  }
  return {text,count,remaining:units.length-count};
 });
 return {total:units.length,compact:previews[0],roomy:previews[1]};
}
