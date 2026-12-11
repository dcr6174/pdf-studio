type Range={start:number;end:number};
type Cue=Range&{text:string};
export function compareSrtCoverage(a:Range[],b:Range[]){
 // Sweep grouped start/end events rather than walking cue pairs. Multiple
 // overlapping cues from a single track count once, as do touching cues.
 const events=[...a.flatMap(({start,end})=>[{time:start,a:1,b:0},{time:end,a:-1,b:0}]),
  ...b.flatMap(({start,end})=>[{time:start,a:0,b:1},{time:end,a:0,b:-1}])].sort((x,y)=>x.time-y.time);
 const firstOnly:Range[]=[],secondOnly:Range[]=[];
 let first=0,second=0,bothMs=0,firstOnlyMs=0,secondOnlyMs=0;
 for(let i=0;i<events.length;){
  const current=events[i].time;
  do{first+=events[i].a;second+=events[i].b;i++;}
  while(i<events.length&&events[i].time===current);
  if(i===events.length)break;
  const end=events[i].time;
  if(first>0&&second>0)bothMs+=end-current;
  else if(first>0||second>0){
   const list=first>0?firstOnly:secondOnly,last=list.at(-1);
   if(last?.end===current)last.end=end;
   else list.push({start:current,end});
   if(first>0)firstOnlyMs+=end-current;
   else secondOnlyMs+=end-current;
  }
 }
 return {firstCueCount:a.length,secondCueCount:b.length,firstOnlyMs,secondOnlyMs,bothMs,firstOnly,secondOnly};
}

export function mergeRepeatedSrt(cues:Cue[],gapMs:number){
 const merged:Cue[]=[];
 let filledGapMs=0;
 for(const cue of cues){
  const preceding=merged.at(-1);
  if(preceding&&cue.start<preceding.end)throw Error('Use cues in chronological order without overlaps. Repair the timing first.');
  if(preceding&&cue.text===preceding.text&&cue.start-preceding.end<=gapMs){
   filledGapMs+=cue.start-preceding.end;
   preceding.end=cue.end;
  }else merged.push({start:cue.start,end:cue.end,text:cue.text});
 }
 return {merged,filledGapMs};
}
