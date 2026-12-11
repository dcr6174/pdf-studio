type SpeechCue={id?:string;text:string};
export function inventorySrtSpeakerLabels(cues:SpeechCue[]){
 // Require explicit, uppercase-labelled dialogue at the beginning of a line.
 // Unicode letters with case are supported. Non-letter labels and markup are not.
 const totals=new Map<string,{cues:number;lines:number;firstCue:string}>();
 const unlabelled:string[]=[],mixed:string[]=[],seenCueIds=new Set<string>();
 for(const [i,cue] of cues.entries()){
  const names=new Set<string>(),id=cue.id??String(i+1);
  if(seenCueIds.has(id))throw Error('Use unique SRT cue numbers to identify speaker labels.');
  seenCueIds.add(id);
  for(const line of cue.text.split('\n')){
   const raw=/^[ \t]*(?:-[ \t]+)?([\p{L}\p{M}\p{N} ._'-]{1,40}):[ \t]+\S/u.exec(line)?.[1].trim();
   if(!raw||!(/\p{Lu}/u.test(raw))||/\p{Ll}/u.test(raw))continue;
   const name=raw.normalize('NFC').replace(/ +/g,' ');
   const current=totals.get(name)??{cues:0,lines:0,firstCue:id};
   if(!names.has(name))current.cues++;
   current.lines++;
   totals.set(name,current);names.add(name);
  }
  if(names.size===0)unlabelled.push(id);
  if(names.size>1)mixed.push(id);
 }
 return {cueCount:cues.length,labels:[...totals].map(([label,entry])=>({label,...entry})),unlabelledCueIds:unlabelled,multipleLabelCueIds:mixed};
}
