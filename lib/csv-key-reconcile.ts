const maxBytes=2*1024*1024, maxRows=10000, maxColumns=50, maxField=4096, maxKey=256;
export const csvReconcileLimits={maxBytes,maxRows,maxColumns,maxKey};

export function parseReconcileCsv(input:string,allowRepairableHeaders=false,delimiter=','){
 if(input.length>maxBytes||new TextEncoder().encode(input).byteLength>maxBytes)throw Error('Choose a UTF-8 CSV up to 2 MiB.');
 const rows:string[][]=[];
 let values:string[]=[],value='',state:'open'|'quote'|'closed'='open',used=false;
 const field=()=>{
  values.push(value);value='';state='open';
  if(values.length>maxColumns)throw Error('Use at most 50 columns.');
 };
 const record=()=>{
  if(used){field();rows.push(values);}
  if(rows.length>maxRows+1)throw Error('Use at most 10,000 data records.');
  values=[];value='';state='open';used=false;
 };
 const source=input.replace(/^\uFEFF/,'');
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(state==='quote'){
   if(c==='"'){
    if(source[i+1]==='"'){value+='"';i++;}
    else state='closed';
   }else value+=c;
  }else if(c===delimiter){used=true;field();}
  else if(c==='\n'||c==='\r'){
   record();
   if(c==='\r'&&source[i+1]==='\n')i++;
  }else if(c==='"'&&state==='open'&&!value){state='quote';used=true;}
  else if(state==='closed'||c==='"')throw Error('Check CSV quoting near record '+(rows.length+1)+'.');
  else{value+=c;used=true;}
  if(value.length>maxField)throw Error('Use no more than 4,096 characters per field.');
 }
 if(state==='quote')throw Error('A CSV quote was not closed.');
 record();
 const headers=rows.shift();
 if(!headers||headers.some(h=>h.length>maxKey)||!allowRepairableHeaders&&(headers.some(h=>!h.trim())||new Set(headers).size!==headers.length))throw Error('Use a header row with nonblank, unique names up to 256 characters.');
 const uneven=rows.findIndex(row=>row.length!==headers.length);
 if(uneven>=0)throw Error('Data record '+(uneven+1)+' does not have the same columns as the header.');
 return {headers,rows};
}
export type ParsedCsv=ReturnType<typeof parseReconcileCsv>;
export async function readReconcileCsv(file:File){
 if(file.size>maxBytes)throw Error('Choose a UTF-8 CSV up to 2 MiB.');
 let text:string;
 try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Save the file as UTF-8 CSV before comparing.');}
 return parseReconcileCsv(text);
}
function counts(csv:ParsedCsv,column:number,side:string){
 if(!Number.isInteger(column)||csv.headers[column]===undefined)throw Error('Choose a '+side.toLowerCase()+' key column.');
 const result=new Map<string,number>();
 csv.rows.forEach((row,index)=>{
  const key=row[column];
  if(!key.trim()||key.length>maxKey)throw Error(side+' data record '+(index+1)+' needs a nonblank key of at most 256 characters.');
  result.set(key,(result.get(key)??0)+1);
 });
 return result;
}
export function reconcileCsv(reference:ParsedCsv,referenceKey:number,observed:ParsedCsv,observedKey:number){
 const r=counts(reference,referenceKey,'Expected'),o=counts(observed,observedKey,'Observed');
 const differences:{key:string;expected:number;observed:number;delta:number}[]=[];
 let matchedRows=0,shortRows=0,extraRows=0;
 for(const key of new Set([...r.keys(),...o.keys()])){
  const expected=r.get(key)??0,observed=o.get(key)??0,delta=observed-expected;
  matchedRows+=Math.min(expected,observed);
  if(delta<0)shortRows-=delta;
  if(delta>0)extraRows+=delta;
  if(delta)differences.push({key,expected,observed,delta});
 }
 return {expectedRows:reference.rows.length,observedRows:observed.rows.length,matchedRows,shortRows,extraRows,differences};
}
