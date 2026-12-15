/**
 * One DOCX upload, seventeen stored-property checks, one report.
 * These are the same audits the separate Word pages ran, run on one file so a
 * reader gets the whole picture from a single upload. Nothing here reads
 * document text, comment names or rendered layout: every section reports
 * stored structure only, and a check that cannot run says so without stopping
 * the other sixteen.
 */

type Check={key:string;label:string;run:(input:Uint8Array)=>Promise<unknown>};
export type WordCheckSection={key:string;label:string;report?:unknown;error?:string};

const inspections=()=>import('./office-local-inspections');
const setup=()=>import('./docx-page-setup');

/** Page order first, then structure, then content, then review marks. */
const checks:Check[]=[
 {key:'page-setup',label:'Page setup',run:async input=>(await setup()).auditDocxPageSetup(input)},
 {key:'sections',label:'Sections, headers and footers',run:async input=>(await inspections()).docxSectionStories(input)},
 {key:'page-breaks',label:'Explicit page breaks',run:async input=>(await inspections()).docxExplicitPageBreakAudit(input)},
 {key:'line-numbering',label:'Line numbering',run:async input=>(await inspections()).docxLineNumberingAudit(input)},
 {key:'paragraph-borders',label:'Paragraph borders',run:async input=>(await inspections()).docxParagraphBorderAudit(input)},
 {key:'tab-stops',label:'Direct tab stops',run:async input=>(await inspections()).docxDirectTabStopAudit(input)},
 {key:'lists',label:'List instances',run:async input=>(await inspections()).docxListInstanceAudit(input)},
 {key:'table-headers',label:'Repeating table headers',run:async input=>(await inspections()).docxTableHeaderAudit(input)},
 {key:'table-grids',label:'Table grids',run:async input=>(await inspections()).docxTableGridAudit(input)},
 {key:'content-controls',label:'Content controls',run:async input=>(await inspections()).docxContentControlAudit(input)},
 {key:'fields',label:'Field types',run:async input=>(await inspections()).wordFieldTypeMap(input)},
 {key:'bookmarks',label:'Bookmarks',run:async input=>(await inspections()).documentBookmarkMap(input)},
 {key:'hyperlinks',label:'Hyperlink destinations',run:async input=>(await inspections()).wordHyperlinkInventory(input)},
 {key:'comments',label:'Comment anchors',run:async input=>(await inspections()).docxCommentAnchorAudit(input)},
 {key:'revisions',label:'Tracked revisions',run:async input=>(await inspections()).wordRevisionAudit(input)},
 {key:'hidden-runs',label:'Hidden runs',run:async input=>(await inspections()).docxDirectHiddenRunAudit(input)},
 {key:'proofing-language',label:'Proofing language',run:async input=>(await inspections()).docxProofingLanguageAudit(input)},
];

/** Audits return either a JSON string or an object; keep both readable. */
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

/** Readable lines for one section; the JSON download keeps every entry. */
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

export function summarizeWordFileCheck(sections:WordCheckSection[]){
 const done=sections.filter(section=>!section.error).length;
 const out=[done+' of '+sections.length+' checks completed on this DOCX.',
  'Stored properties only: no document text, comment names or rendered pages.',''];
 sections.forEach((section,index)=>{
  out.push((index+1)+'. '+section.label);
  if(section.error)out.push('   Could not check: '+section.error);
  else out.push(...lines(section.report,'   '));
  out.push('');
 });
 return out.join('\n').trimEnd()+'\n';
}

export async function wordFileCheck(input:Uint8Array){
 const sections:WordCheckSection[]=[];
 for(const check of checks){
  try{sections.push({key:check.key,label:check.label,report:normalize(await check.run(input))});}
  catch(error){sections.push({key:check.key,label:check.label,error:error instanceof Error?error.message:'This property could not be read from the file.'});}
 }
 return {summary:summarizeWordFileCheck(sections),json:JSON.stringify({checks:sections},null,2)};
}
