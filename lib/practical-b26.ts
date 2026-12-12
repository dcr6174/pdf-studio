export const practicalB26=['audio-noise-generator','css-frosted-glass','duration-calculator'] as const;
export type PracticalB26=(typeof practicalB26)[number];
export function isPracticalB26(slug:string):slug is PracticalB26{return practicalB26.some(item=>item===slug);}
const whole=(value:string,min:number,max:number,label:string)=>{
 if(!/^\d{1,10}$/.test(value)||Number(value)<min||Number(value)>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
 return Number(value);
};
export function durationTotal(input:string){
 if(input.length>12000)throw Error('Use at most 12,000 characters.');
 const lines=input.split(/\r\n|\r|\n/).map((text,index)=>({text:text.trim(),line:index+1})).filter(v=>v.text);
 if(lines.length===0||lines.length>200)throw Error('Enter 1 to 200 time amounts, one per line.');
 let seconds=0;
 for(const {text,line} of lines){
  const colon=/^(\d{1,6}):([0-5]\d):([0-5]\d)$/.exec(text);
  const tagged=/^(?:(\d{1,6})\s*h\s*)?(?:(\d{1,6})\s*m\s*)?(?:(\d{1,6})\s*s)?$/i.exec(text);
  const iso=/^PT(?:(\d{1,6})H)?(?:(\d{1,6})M)?(?:(\d{1,6})S)?$/i.exec(text);
  const match=colon??tagged??iso;
  if(!match||!match.slice(1).some(v=>v!==undefined))throw Error('Check line '+line+'. Use 1h 30m, 02:20:00, or PT2H20M (whole nonnegative seconds only).');
  seconds+=Number(match[1]??0)*3600+Number(match[2]??0)*60+Number(match[3]??0);
 }
 const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;
 return {count:lines.length,seconds,clock:[h,m,s].map(v=>String(v).padStart(2,'0')).join(':'),iso:'PT'+([h?h+'H':'',m?m+'M':'',s?s+'S':''].join('')||'0S')};
}
export const glassDefault={tint:'#ffffff',opacity:'25',blur:'12',radius:'20',fallback:'#f8fafc'};
export type GlassRecipe=typeof glassDefault;
export function glassSettings(v:GlassRecipe){
 if(!/^#[\da-f]{6}$/i.test(v.tint)||!/^#[\da-f]{6}$/i.test(v.fallback))throw Error('Choose two six-digit hex colors.');
 const opacity=whole(v.opacity,0,100,'Tint opacity'),blur=whole(v.blur,0,32,'Backdrop blur'),radius=whole(v.radius,0,48,'Corner radius');
 const rgba='rgb('+[1,3,5].map(i=>parseInt(v.tint.slice(i,i+2),16)).join(' ')+' / '+opacity+'%)';
 return {rgba,opacity,blur,radius,fallback:v.fallback.toLowerCase()};
}
export function glassCss(v:GlassRecipe){
 const s=glassSettings(v);
 return '.frosted-panel {\n  background: '+s.fallback+';\n  border: 1px solid rgb(255 255 255 / 30%);\n  border-radius: '+s.radius+'px;\n}\n\n@supports (backdrop-filter: blur(1px)) {\n  .frosted-panel {\n    background: '+s.rgba+';\n    backdrop-filter: blur('+s.blur+'px);\n  }\n}\n';
}
export const noiseRate=44100;
export const noiseDefault={color:'White',seconds:'2',seed:'24'};
export type NoiseRecipe=typeof noiseDefault;
export function noiseSettings(v:NoiseRecipe){
 if(v.color!=='White'&&v.color!=='Brown')throw Error('Choose white or brown noise.');
 return {color:v.color,seconds:whole(v.seconds,1,15,'Duration'),seed:whole(v.seed,1,4294967295,'Seed')};
}
export function noiseSamples(v:ReturnType<typeof noiseSettings>){
 const data=new Float32Array(v.seconds*noiseRate),ramp=Math.round(noiseRate*.02);
 let state=v.seed,brown=0;
 for(let i=0;i<data.length;i++){
  state^=state<<13;state^=state>>>17;state^=state<<5;
  const white=(state>>>0)/2147483648-1;
  brown=.98*brown+.02*white;
  const env=Math.min(i/ramp,(data.length-1-i)/ramp,1);
  data[i]=(v.color==='White'?white:Math.max(-1,Math.min(1,brown*3)))*.08*env;
 }
 return data;
}
export function noiseWav(data:Float32Array){
 if(!data.length||data.length>15*noiseRate)throw Error('Use a limited 15-second sample.');
 const out=new Uint8Array(44+2*data.length),dv=new DataView(out.buffer);
 const tag=(offset:number,value:string)=>{for(let i=0;i<value.length;i++)out[offset+i]=value.charCodeAt(i);};
 tag(0,'RIFF');dv.setUint32(4,out.length-8,true);tag(8,'WAVE');tag(12,'fmt ');dv.setUint32(16,16,true);
 dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,noiseRate,true);dv.setUint32(28,noiseRate*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);
 tag(36,'data');dv.setUint32(40,2*data.length,true);for(let i=0;i<data.length;i++)dv.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,data[i]))*32767),true);
 return out;
}
export function noiseReport(v:NoiseRecipe){const s=noiseSettings(v);return s.color+' noise: '+s.seconds+' s, '+(s.seconds*noiseRate).toLocaleString('en-US')+' mono samples at 44,100 Hz; seed '+s.seed+'.';}
