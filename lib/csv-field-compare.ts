import {csvReconcileLimits,type ParsedCsv} from './csv-key-reconcile.ts';

export function sharedCsvFields(reference:ParsedCsv,keyA:number,candidate:ParsedCsv,keyB:number){
 return reference.headers.filter((name,index)=>index!==keyA&&candidate.headers.some((h,i)=>i!==keyB&&h===name));
}
function matchIndex(csv:ParsedCsv,col:number,side:string){
 if(!Number.isInteger(col)||col<0||col>=csv.headers.length)throw Error('Choose the '+side.toLowerCase()+' ID column.');
 const keys=new Map<string,number>();
 csv.rows.forEach((row,i)=>{
  const key=row[col];
  if(!key.trim()||key.length>csvReconcileLimits.maxKey)throw Error(side+' data record '+(i+1)+' needs a nonblank ID of at most 256 characters.');
  const previous=keys.get(key);
  if(previous!==undefined)throw Error(side+' has duplicate IDs at data records '+(previous+1)+' and '+(i+1)+'. Use a unique ID column or the CSV record-count tool.');
  keys.set(key,i);
 });
 return keys;
}
type Difference={kind:'Changed'|'Removed'|'Added';referenceRecord:number|null;candidateRecord:number|null;changedFieldNumbers:number[]};
export function compareCsvFields(reference:ParsedCsv,keyA:number,candidate:ParsedCsv,keyB:number,fields:readonly string[]){
 const a=matchIndex(reference,keyA,'Reference'),b=matchIndex(candidate,keyB,'Candidate');
 const available=new Set(sharedCsvFields(reference,keyA,candidate,keyB));
 if(!fields.length||new Set(fields).size!==fields.length||fields.some(f=>!available.has(f)))throw Error('Select one or more shared field names to compare.');
 const columns=fields.map(name=>({name,a:reference.headers.indexOf(name),b:candidate.headers.indexOf(name)}));
 const changedByColumn=columns.map(({name})=>({field:name,changedRecords:0}));
 const differences:Difference[]=[];
 let changed=0,unchanged=0,removed=0,added=0;
 for(const [key,i] of a){
  const j=b.get(key);
  if(j===undefined){removed++;differences.push({kind:'Removed',referenceRecord:i+1,candidateRecord:null,changedFieldNumbers:[]});continue;}
  const changedFieldNumbers:number[]=[];
  columns.forEach(({a,b},index)=>{
   if(reference.rows[i][a]!==candidate.rows[j][b]){changedByColumn[index].changedRecords++;changedFieldNumbers.push(index+1);}
  });
  if(changedFieldNumbers.length){changed++;differences.push({kind:'Changed',referenceRecord:i+1,candidateRecord:j+1,changedFieldNumbers});}
  else unchanged++;
 }
 for(const [key,j] of b){if(!a.has(key)){added++;differences.push({kind:'Added',referenceRecord:null,candidateRecord:j+1,changedFieldNumbers:[]});}}
 return {changed,unchanged,removed,added,changedByColumn,differences};
}
