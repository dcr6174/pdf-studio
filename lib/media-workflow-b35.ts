import type {WavAudio} from './wav-audio.ts';

export function mainsNotch(audio:WavAudio,hz:number) {
 const {rate,channels,samples}=audio,frames=samples.length/channels;
 if((hz!==50&&hz!==60)||rate>48000||rate<8000||frames<1||frames>30*rate||!Number.isInteger(frames)||![1,2].includes(channels))throw Error('Use 50 or 60 Hz and a mono or stereo PCM16 WAV no longer than 30 seconds at 8–48 kHz.');
 // Bilinear-transform second-order band-stop at Q=30, with independent channel histories.
 const w=2*Math.PI*hz/rate,beta=Math.tan(w/60),g=1/(1+beta),b1=-2*g*Math.cos(w),a2=2*g-1;
 const result=new Int16Array(samples.length);let clipped=0;
 for(let c=0;c<channels;c++){
  let x1=0,x2=0,y1=0,y2=0;
  for(let p=c;p<samples.length;p+=channels){
   const x=samples[p],y=g*(x+x2)+b1*(x1-y1)-a2*y2;
   x2=x1;x1=x;y2=y1;y1=y;
   const rounded=Math.round(y);if(rounded>32767||rounded< -32768)clipped++;
   result[p]=Math.min(32767,Math.max(-32768,rounded));
  }
 }
 return {audio:{rate,channels,samples:result},frames,clipped};
}

export function spreadsheetCaptions(input:string){
 if(input.length>524288)throw Error('Use a CSV of 512 KiB or less.');
 const source=input.replace(/^\ufeff/u,'').replace(/\r\n?/gu,'\n');
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false,ended=false;
 const push=()=>{row.push(cell);cell='';ended=false;if(row.length>3)throw Error('Use exactly three CSV columns: start_ms,end_ms,text.');};
 const finish=()=>{push();rows.push(row);row=[];if(rows.length>2001)throw Error('Use at most 2,000 cues.');};
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(quoted){if(c==='"'){if(source[i+1]==='"'){cell+='"';i++;}else {quoted=false;ended=true;}}else cell+=c;}
  else if(c===',')push();
  else if(c==='\n')finish();
  else if(c==='"'&&!ended&&!cell)quoted=true;
  else if(c==='"'||ended)throw Error('Check CSV quotation and separators.');
  else cell+=c;
 }
 if(quoted)throw Error('A quoted cell is not closed.');
 if(cell||row.length||ended)finish();
 const head=rows.shift();
 if(!head||head.join(',')!=='start_ms,end_ms,text'||!rows.length)throw Error('Start with start_ms,end_ms,text and include at least one cue.');
 const ts=(v:number)=>[Math.floor(v/3600000),Math.floor(v/60000)%60,Math.floor(v/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(v%1000).padStart(3,'0');
 let previous=-1;
 const cues=rows.map(([a,b,t],i)=>{
  const s=Number(a),e=Number(b),f='Cue '+(i+1)+': ';
  if(!/^\d{1,8}$/u.test(a??'')||!/^\d{1,8}$/u.test(b??'')||s<previous||e<=s||e>86400000)throw Error(f+'use ordered whole-millisecond starts and an end after its start, within 24 hours.');
  if(!t||t.length>2000||/[\u0000-\u0008\u000b-\u001f\u007f]/u.test(t)||t.split('\n').some(line=>!line.trim()))throw Error(f+'use 1–2,000 characters without blank lines or control characters.');
  previous=s;
  return ts(s)+' --> '+ts(e)+'\n'+t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 });
 return {text:'WEBVTT\n\n'+cues.join('\n\n')+'\n',count:cues.length};
}
