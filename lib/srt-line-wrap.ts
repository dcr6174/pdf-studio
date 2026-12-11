type Cue={id?:string;start:number;end:number;text:string};

/** Wrap single-line plain cues without dividing words, subtitle marks or grapheme clusters. */
export function wrapSrtLines(cues:Cue[],limit:number,stamp:(time:number)=>string){
 if(!Number.isSafeInteger(limit)||limit<10||limit>100)throw Error('Choose a target line length of 10 to 100.');
 const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
 const width=(text:string)=>{
  let count=0;
  for(const _segment of segmenter.segment(text)){ void _segment; if(++count>limit)break; }
  return count;
 };
 let wrapped=0,skipped=0,overlong=0;
 const blocks=cues.map(cue=>{
  let text=cue.text;
  if(/[\n<>&{}\t]/u.test(text)||text.trim()!==text||/ {2,}/.test(text)){skipped++;}
  else{
   const words=text.split(' '),lines:string[]=[];
   let current:string[]=[],length=0,hasLongWord=false;
   for(const word of words){
    const n=width(word);
    if(current.length&&length+1+n>limit){
     lines.push(current.join(' '));current=[];length=0;
    }
    length+=n+Number(current.length>0);
    current.push(word);
    if(n>limit)hasLongWord=true;
   }
   if(current.length)lines.push(current.join(' '));
   if(hasLongWord)overlong++;
   if(lines.length>1){wrapped++;text=lines.join('\n');}
  }
  return cue.id+'\n'+stamp(cue.start)+' --> '+stamp(cue.end)+'\n'+text;
 });
 return {output:blocks.join('\n\n')+'\n',wrapped,skipped,overlong};
}
