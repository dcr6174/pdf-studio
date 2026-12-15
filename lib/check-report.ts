/**
 * Shared text rendering for the "one file, several stored-property checks" pages.
 * Each check reports an object or fails with a sentence; the summary keeps both readable
 * and never prints sample values or file contents.
 */
export type CheckSection={key:string;label:string;report?:unknown;error?:string};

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

export function reportLines(value:unknown,indent:string,depth=0):string[]{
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
    if(depth<1)out.push(...reportLines(entry,indent+'  ',depth+1));
   }else if(entry&&typeof entry==='object'){
    out.push(indent+key+':');
    if(depth<2)out.push(...reportLines(entry,indent+'  ',depth+1));
   }else out.push(indent+key+': '+scalar(entry));
  }
  return out;
 }
 return [indent+scalar(value)];
}

export function summarizeChecks(sections:CheckSection[],note:string){
 const done=sections.filter(section=>!section.error).length;
 const out=[done+' of '+sections.length+' checks completed on this file.',note,''];
 sections.forEach((section,index)=>{
  out.push((index+1)+'. '+section.label);
  if(section.error)out.push('   Could not check: '+section.error);
  else out.push(...reportLines(section.report,'   ',0));
  out.push('');
 });
 return out.join('\n').trimEnd()+'\n';
}
