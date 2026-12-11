type Cue={id?:string;text:string};
function byNumber(cues:Cue[],name:string){
 const map=new Map<string,string>();
 for(const {id,text} of cues){
  if(!id||!/^[0-9]{1,10}$/.test(id))throw Error(name+' needs cue IDs of up to 10 decimal digits.');
  const key=String(Number(id));
  if(map.has(key))throw Error(name+' contains duplicate numeric cue IDs.');
  map.set(key,text);
 }
 return map;
}
export function compareSrtCueText(reference:Cue[],candidate:Cue[]){
 const a=byNumber(reference,'Reference'),b=byNumber(candidate,'Candidate');
 const changed:string[]=[],removed:string[]=[],added:string[]=[];
 let unchanged=0;
 for(const [id,text] of a){
  if(!b.has(id))removed.push(id);
  else if(b.get(id)!==text)changed.push(id);
  else unchanged++;
 }
 for(const id of b.keys())if(!a.has(id))added.push(id);
 const numericOrder=(x:string,y:string)=>Number(x)-Number(y);
 return {referenceCueCount:a.size,candidateCueCount:b.size,unchangedCueCount:unchanged,changedCueIds:changed.sort(numericOrder),removedCueIds:removed.sort(numericOrder),addedCueIds:added.sort(numericOrder)};
}
