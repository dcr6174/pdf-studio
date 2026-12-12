export const interactiveB25Slugs=['metronome','frequency-sweep','keyboard-inspector'] as const;
export function isInteractiveB25(slug:string):slug is typeof interactiveB25Slugs[number]{return (interactiveB25Slugs as readonly string[]).includes(slug);}
function number(value:unknown,name:string,min:number,max:number,whole=false){
 if(typeof value!=='string'||!/^\d{1,5}(?:\.\d{1,3})?$/.test(value))throw Error(name+' must be a number.');
 const parsed=Number(value);
 if(parsed<min||parsed>max||(whole&&!Number.isInteger(parsed)))throw Error(name+' must be '+(whole?'a whole number ':'')+'from '+min+' to '+max+'.');
 return parsed;
}
export const defaultMeter={bpm:'120',beats:'4'};
export function meterSettings(bpm:unknown,beats:unknown){return {bpm:number(bpm,'Tempo',30,260,true),beats:number(beats,'Beats per bar',1,12,true)};}
export function meterBeat(index:number,settings:ReturnType<typeof meterSettings>){
 return {seconds:index*60/settings.bpm,beat:index%settings.beats+1,accent:index%settings.beats===0};
}
export function meterReport(input:string){
 const v=JSON.parse(input);const s=meterSettings(v.bpm,v.beats);
 return JSON.stringify(Array.from({length:s.beats+1},(_,i)=>meterBeat(i,s)),null,2);
}
export const rateB25=44100;
export const defaultSweep={start:'200',end:'1200',duration:'4',curve:'Linear'};
export function sweepSettings(start:unknown,end:unknown,duration:unknown,curve:unknown){
 const first=number(start,'Start frequency',40,8000),last=number(end,'End frequency',40,8000);
 if(first===last)throw Error('Choose two different frequencies.');
 if(curve!=='Linear'&&curve!=='Logarithmic')throw Error('Choose Linear or Logarithmic.');
 return {first,last,seconds:number(duration,'Duration',1,15),curve};
}
export function frequencyAt(s:ReturnType<typeof sweepSettings>,ratio:number){
 return s.curve==='Linear'?s.first+(s.last-s.first)*ratio:s.first*(s.last/s.first)**ratio;
}
export function sweepSamples(s:ReturnType<typeof sweepSettings>){
 const endF=Math.round(s.seconds*rateB25),output=new Float32Array(endF);
 const wave=Math.log(s.last/s.first),ramp=Math.round(rateB25*.025);
 for(let i=0;i<endF;i++){
  const t=i/rateB25,cycles=s.curve==='Linear'?s.first*t+.5*(s.last-s.first)*t*t/s.seconds:s.first*s.seconds*Math.expm1(wave*t/s.seconds)/wave;
  const envelope=Math.min(i/ramp,(endF-1-i)/ramp,1);
  output[i]=Math.sin(2*Math.PI*cycles)*.08*envelope;
 }
 return output;
}
export function sweepWav(samples:Float32Array){
 if(!samples.length||samples.length>15*rateB25)throw Error('Choose a sweep up to 15 seconds.');
 const out=new Uint8Array(44+samples.length*2),data=new DataView(out.buffer);
 function tag(offset:number,value:string){for(let i=0;i<value.length;i++)out[offset+i]=value.charCodeAt(i);}
 tag(0,'RIFF');data.setUint32(4,out.length-8,true);tag(8,'WAVE');tag(12,'fmt ');
 data.setUint32(16,16,true);data.setUint16(20,1,true);data.setUint16(22,1,true);data.setUint32(24,rateB25,true);
 data.setUint32(28,rateB25*2,true);data.setUint16(32,2,true);data.setUint16(34,16,true);
 tag(36,'data');data.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++)data.setInt16(44+i*2,Math.round(Math.max(-.08,Math.min(.08,samples[i]))*32767),true);
 return out;
}
export function sweepReport(input:string){
 const v=JSON.parse(input);const s=sweepSettings(v.start,v.end,v.duration,v.curve);
 return JSON.stringify({rate:rateB25,frames:Math.round(s.seconds*rateB25),midpointHz:Number(frequencyAt(s,.5).toFixed(3))},null,2);
}
type KeyInfo={key:string;code:string;location:number;shiftKey:boolean;ctrlKey:boolean;altKey:boolean;metaKey:boolean;repeat:boolean};
export function keyFacts(event:KeyInfo){
 if(typeof event.key!=='string'||typeof event.code!=='string'||event.key.length>50||event.code.length>50)throw Error('Use one keyboard event.');
 const where=['Standard','Left','Right','Numeric keypad'][event.location]??'Unknown';
 const modifiers=[event.shiftKey?'Shift':'',event.ctrlKey?'Control':'',event.altKey?'Alt':'',event.metaKey?'Meta':''].filter(Boolean).join(', ')||'None';
 return {key:event.key===' '?'Space':event.key||'Unavailable',code:event.code||'Unavailable',location:where,modifiers,repeat:event.repeat?'Yes':'No'};
}
export function keyReport(input:string){return JSON.stringify(keyFacts(JSON.parse(input)),null,2);}
