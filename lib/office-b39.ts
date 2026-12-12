import {readSimpleWordBodies} from './office-b38.ts';

/** Deterministic exact paragraph matching. Only changed body text is written. */
export async function compareWordParagraphs(inputs:Uint8Array[]){
 if(inputs.length!==2)throw Error('Choose the earlier DOCX and then the revised DOCX.');
 const {documents:[first,second]}=await readSimpleWordBodies(inputs);
 const left=first.map(v=>v.text),right=second.map(v=>v.text);
 const interned=new Map<string,number>();
 const token=(text:string)=>{
  const old=interned.get(text);
  if(old!==undefined)return old;
  const id=interned.size;
  interned.set(text,id);
  return id;
 };
 const before=left.map(token),after=right.map(token);
 const m=left.length,n=right.length,stride=n+1,table=new Uint16Array((m+1)*stride);
 for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--){
  const k=i*stride+j;
  table[k]=before[i]===after[j]?1+table[k+stride+1]:Math.max(table[k+stride],table[k+1]);
 }
 let i=0,j=0,matched=0,added=0,removed=0;
 const rows:string[]=[];
 while(i<m||j<n){
  if(i<m&&j<n&&before[i]===after[j]){i++;j++;matched++;continue;}
  if(i<m&&(j===n||table[(i+1)*stride+j]>=table[i*stride+j+1])){
   rows.push('− Earlier paragraph '+(i+1)+': '+JSON.stringify(left[i++]));removed++;
  }else{rows.push('+ Revised paragraph '+(j+1)+': '+JSON.stringify(right[j++]));added++;}
 }
 const summary=matched+' matching, '+removed+' removed and '+added+' added paragraph(s). Replacements appear as one removed and one added paragraph.';
 const report=['Word paragraph changes',summary,'Only changed body paragraphs are shown; formatting and other document parts are not compared.',...rows].join('\n')+'\n';
 return {summary:summary+(rows.length?'\n\n'+rows.slice(0,8).map(row=>row.length>280?row.slice(0,280)+'…':row).join('\n')+(rows.length>8?'\nDownload the text report for all changes.':''):''),report};
}
