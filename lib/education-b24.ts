export const educationB24Slugs=['typing-speed-test','random-name-picker','credit-weighted-gpa'] as const;
export type EducationB24Slug=typeof educationB24Slugs[number];
export function isEducationB24(value:string):value is EducationB24Slug{return educationB24Slugs.some(slug=>slug===value);}
export const sampleVolunteers='Asha\nDana\nMina\nAsha\nNoor';
export const samplePassage='Clear notes make it easier to hand work to a teammate. Write what changed, what you checked, and what should happen next.';
const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
const graphemes=(v:string)=>Array.from(segmenter.segment(v.normalize('NFC')),x=>x.segment);
export function typingPassage(value:string){
 if(value.length>5000)throw Error('Use a passage no longer than 5,000 characters.');
 if(!value.trim())throw Error('Enter a practice passage first.');
 return value.trim().replace(/\r\n?/g,'\n');
}
export function typingScore(passage:string,response:string,ms:number){
 if(response.length>5500||!Number.isFinite(ms)||ms<0||ms>120000)throw Error('Invalid typing attempt.');
 const target=graphemes(typingPassage(passage)),typed=graphemes(response);
 const correct=typed.reduce((sum,c,i)=>sum+Number(c===target[i]),0);
 const seconds=ms/1000;
 const scale=seconds>0?60/seconds:0;
 const r=(x:number)=>Math.round(x*10)/10;
 return {correct,typed:typed.length,mistakes:typed.length-correct,seconds:r(seconds),netWpm:r(correct*scale/5),rawWpm:r(typed.length*scale/5),accuracy:typed.length?r(correct*100/typed.length):0};
}
export function volunteerNames(value:string){
 if(value.length>7500)throw Error('Use at most 7,500 characters.');
 const map=new Map<string,string>();
 for(const line of value.split(/\r\n?|\n/)){
  const name=line.trim().normalize('NFC');
  if(!name)continue;
  if(name.length>80||/\p{Cc}/u.test(name))throw Error('Keep each name under 81 characters, without control characters.');
  const k=name.toLowerCase();
  if(!map.has(k))map.set(k,name);
 }
 if(map.size<2||map.size>100)throw Error('Enter 2 to 100 different names.');
 return [...map.values()];
}
export function uniformIndex(n:number,next=()=>crypto.getRandomValues(new Uint32Array(1))[0]){
 if(!Number.isInteger(n)||n<1||n>100)throw Error('No names available.');
 const ceiling=2**32-(2**32%n);
 for(let count=0;count<64;count++){
  const value=next();
  if(!Number.isInteger(value)||value<0||value>=2**32)throw Error('The browser did not provide a valid random value.');
  if(value<ceiling)return value%n;
 }
 throw Error('Could not pick a name. Try again.');
}
export type GradeRow={credits:string;points:string};
export const sampleGrades=[{credits:'4',points:'9'},{credits:'3',points:'8'},{credits:'2',points:'10'}];
function decimalMilli(raw:string,label:string,top:number){
 const t=raw.trim();
 if(!/^\d{1,4}(?:\.\d{1,3})?$/.test(t))throw Error(label+' must be a number with at most three decimal places.');
 const [whole,frac='']=t.split('.');
 const value=Number(whole)*1000+Number(frac.padEnd(3,'0'));
 if(value>top*1000)throw Error(label+' is outside the supported range.');
 return value;
}
export function creditWeightedGpa(rows:GradeRow[],limit:string){
 if(rows.length<1||rows.length>80)throw Error('Enter 1 to 80 rows.');
 const max=decimalMilli(limit,'Scale maximum',100);
 if(max===0)throw Error('Scale maximum must be above zero.');
 let credit=0,product=0;
 rows.forEach((row,i)=>{
  const c=decimalMilli(row.credits,'Credits on row '+(i+1),1000),p=decimalMilli(row.points,'Points on row '+(i+1),100);
  if(c===0)throw Error('Credits on row '+(i+1)+' must be above zero.');
  if(p>max)throw Error('Points on row '+(i+1)+' exceed the scale maximum.');
  credit+=c;product+=c*p;
 });
 // Round a ratio of integers to exactly two decimals, half up.
 const hundredths=Math.floor((product*2+credit*10)/(credit*20));
 return {gpa:(hundredths/100).toFixed(2),credits:credit/1000,weightedPoints:product/1000000,scale:max/1000,count:rows.length};
}
