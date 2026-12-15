/**
 * One XLSX upload, every stored-property check in one report.
 * Each section is the audit the separate page ran; a section that cannot run
 * says so without stopping the others. Nothing leaves the browser.
 */
type Check={key:string;label:string;run:(input:Uint8Array)=>Promise<unknown>};
export type ExcelCheckSection={key:string;label:string;report?:unknown;error?:string};

const inspections=()=>import('./office-local-inspections');

const checks:Check[]=[
 {key:'formulas',label:'Stored formulas',run:async input=>(await inspections()).spreadsheetFormulaInventory(input)},
 {key:'merged',label:'Merged ranges',run:async input=>(await inspections()).spreadsheetMergedRanges(input)},
 {key:'names',label:'Defined names',run:async input=>(await inspections()).excelNameScopeAudit(input)},
 {key:'panes',label:'Frozen and split panes',run:async input=>(await inspections()).xlsxViewPaneAudit(input)},
 {key:'conditional',label:'Conditional format scope',run:async input=>(await inspections()).xlsxConditionScopeAudit(input)},
 {key:'print-breaks',label:'Print breaks',run:async input=>(await inspections()).xlsxPrintBreakInventory(input)},
 {key:'custom-views',label:'Custom views',run:async input=>(await inspections()).xlsxCustomViewAudit(input)},
 {key:'print-margins',label:'Print margins',run:async input=>(await inspections()).xlsxPrintMarginsAudit(input)},
 {key:'hidden',label:'Hidden rows and columns',run:async input=>(await inspections()).xlsxHiddenDimensionAudit(input)},
 {key:'validation',label:'Data validation scope',run:async input=>(await inspections()).xlsxValidationScopeAudit(input)},
 {key:'protection',label:'Sheet protection',run:async input=>(await inspections()).xlsxSheetProtectionAudit(input)},
 {key:'tab-colors',label:'Sheet tab colours',run:async input=>(await inspections()).xlsxSheetTabColorAudit(input)},
 {key:'row-heights',label:'Row heights',run:async input=>(await inspections()).xlsxRowHeightAudit(input)},
 {key:'gridlines',label:'Gridline view',run:async input=>(await inspections()).xlsxGridlineViewAudit(input)},
 {key:'errors',label:'Error cells',run:async input=>(await inspections()).xlsxErrorCellAudit(input)},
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

export function summarizeExcelFileCheck(sections:ExcelCheckSection[]){
 const done=sections.filter(section=>!section.error).length;
 const out=[done+' of '+sections.length+' checks completed on this workbook.',
  'Stored properties only: no cell values, sheet text or rendered sheets.',''];
 sections.forEach((section,index)=>{
  out.push((index+1)+'. '+section.label);
  if(section.error)out.push('   Could not check: '+section.error);
  else out.push(...lines(section.report,'   '));
  out.push('');
 });
 return out.join('\n').trimEnd()+'\n';
}

export async function excelFileCheck(input:Uint8Array){
 const sections:ExcelCheckSection[]=[];
 for(const check of checks){
  try{sections.push({key:check.key,label:check.label,report:normalize(await check.run(input))});}
  catch(error){sections.push({key:check.key,label:check.label,error:error instanceof Error?error.message:'This property could not be read from the file.'});}
 }
 return {summary:summarizeExcelFileCheck(sections),json:JSON.stringify({checks:sections},null,2)};
}
