/**
 * One PPTX upload, every stored-property check in one report.
 * Each section is the audit the separate page ran; a section that cannot run
 * says so without stopping the others. Nothing leaves the browser.
 */
type Check={key:string;label:string;run:(input:Uint8Array)=>Promise<unknown>};
export type PowerpointCheckSection={key:string;label:string;report?:unknown;error?:string};

const inspections=()=>import('./office-local-inspections');

const checks:Check[]=[
 {key:'outline',label:'Slide outline',run:async input=>(await inspections()).powerpointOutline(input)},
 {key:'canvas',label:'Slide canvas',run:async input=>(await inspections()).deckCanvasInspector(input)},
 {key:'alt-text',label:'Picture alt text',run:async input=>(await inspections()).powerpointPictureAltAudit(input)},
 {key:'transitions',label:'Slide transitions',run:async input=>(await inspections()).pptxTransitionMap(input)},
 {key:'media',label:'Media relationships',run:async input=>(await inspections()).pptxMediaRelationshipAudit(input)},
 {key:'sections',label:'Deck sections',run:async input=>(await inspections()).pptxSectionInventory(input)},
 {key:'show-setup',label:'Show setup',run:async input=>(await inspections()).pptxShowSetupAudit(input)},
 {key:'comments',label:'Legacy comment count',run:async input=>(await inspections()).pptxLegacyCommentCount(input)},
 {key:'crops',label:'Picture crops',run:async input=>(await inspections()).pptxPictureCropAudit(input)},
 {key:'visibility',label:'Slide visibility',run:async input=>(await inspections()).pptxSlideVisibilityAudit(input)},
 {key:'charts',label:'Embedded charts',run:async input=>(await inspections()).pptxEmbeddedChartMap(input)},
 {key:'layouts',label:'Layout usage',run:async input=>(await inspections()).pptxLayoutUsageAudit(input)},
 {key:'placeholders',label:'Slide placeholders',run:async input=>(await inspections()).pptxSlidePlaceholderAudit(input)},
 {key:'master-artwork',label:'Master artwork',run:async input=>(await inspections()).pptxMasterArtworkAudit(input)},
 {key:'table-merges',label:'Table merges',run:async input=>(await inspections()).pptxTableMergeAudit(input)},
 {key:'animations',label:'Slide animations',run:async input=>(await inspections()).powerpointAnimationFinder(input)},
];

function normalize(raw:unknown){
 if(typeof raw!=='string')return raw;
 const text=raw.trim();
 if(!text)return {};
 try{return JSON.parse(text);}catch{return text;}
}

const scalar=(value:unknown):string=>{
 if(typeof value==='string')return value.length>200?value.slice(0,197)+'...':value;
 if(typeof value==='number'||typeof value==='boolean')return String(value);
 if(value===null)return 'null';
 if(Array.isArray(value))return value.length+(value.length===1?' item':' items');
 return '';
};

const oneLine=(record:Record<string,unknown>)=>Object.entries(record)
 .map(([key,value])=>{
  if(Array.isArray(value))return key+'='+value.length;
  if(value&&typeof value==='object')return key+'='+Object.entries(value as Record<string,unknown>).map(([inner,entry])=>Array.isArray(entry)?entry.length:scalar(entry)).join('/');
  return key+'='+scalar(value);
 })
 .join(' · ');

function lines(value:unknown,indent:string,depth=0):string[]{
 if(Array.isArray(value)){
  const shown=value.slice(0,5).map(item=>item&&typeof item==='object'&&!Array.isArray(item)
   ?indent+'- '+oneLine(item as Record<string,unknown>)
   :indent+'- '+scalar(item));
  if(value.length>5)shown.push(indent+'- '+(value.length-5)+' more in the JSON report');
  return shown;
 }
 if(value&&typeof value==='object'){
  const out:string[]=[];
  for(const [key,entry] of Object.entries(value as Record<string,unknown>)){
   if(Array.isArray(entry)){
    out.push(indent+key+': '+entry.length+(entry.length===1?' item':' items'));
    if(depth<1)out.push(...lines(entry,indent+'  ',depth+1));
   }else if(entry&&typeof entry==='object'){
    out.push(indent+key+':');
    if(depth<2)out.push(...lines(entry,indent+'  ',depth+1));
   }else out.push(indent+key+': '+scalar(entry));
  }
  return out;
 }
 return [indent+scalar(value)];
}

export function summarizePowerpointFileCheck(sections:PowerpointCheckSection[]){
 const done=sections.filter(section=>!section.error).length;
 const out=[done+' of '+sections.length+' checks completed on this deck.',
  'Stored properties only: no slide text, notes or rendered slides.',''];
 sections.forEach((section,index)=>{
  out.push((index+1)+'. '+section.label);
  if(section.error)out.push('   Could not check: '+section.error);
  else out.push(...lines(section.report,'   '));
  out.push('');
 });
 return out.join('\n').trimEnd()+'\n';
}

export async function powerpointFileCheck(input:Uint8Array){
 const sections:PowerpointCheckSection[]=[];
 for(const check of checks){
  try{sections.push({key:check.key,label:check.label,report:normalize(await check.run(input))});}
  catch(error){sections.push({key:check.key,label:check.label,error:error instanceof Error?error.message:'This property could not be read from the file.'});}
 }
 return {summary:summarizePowerpointFileCheck(sections),json:JSON.stringify({checks:sections},null,2)};
}
