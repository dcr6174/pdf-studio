export const practicalB37Slugs=['cloze-worksheet-builder','web-figure-alt-caption-builder','multi-leg-clock-planner'] as const;
export type PracticalB37Slug=typeof practicalB37Slugs[number];
export const isPracticalB37=(s:string):s is PracticalB37Slug=>practicalB37Slugs.some(x=>x===s);
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function value(s:string,limit:number,label:string,multiline=false){
 s=s.replace(/\r\n/g,'\n').trim();
 if(!s||Array.from(s).length>limit||/[\u0000-\u0008\u000b-\u001f\u007f]/u.test(s)||(!multiline&&/[\n\t]/.test(s)))
  throw Error('Enter '+label+' using up to '+limit+' characters.');
 return s;
}
const printPage=(title:string,body:string)=>'<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+'</title><style>body{font:16px/1.7 system-ui,sans-serif;max-width:46em;margin:2em auto;padding:0 1em;overflow-wrap:anywhere}p,li{white-space:pre-wrap}.gap{display:inline-block;min-width:7ch;border-bottom:1px solid;margin-inline:.3em}li{break-inside:avoid}@media print{body{margin:0;max-width:none}}</style><main>'+body+'</main></html>\n';
export function clozeWorksheet(heading:string,marked:string){
 const title=value(heading,100,'a worksheet title');
 const s=value(marked,5000,'a passage',true);
 if(/\[\[\[|\]\]\]/.test(s))throw Error('Use exactly two brackets on each side of an answer.');
 const segments:{text:string;gap:boolean}[]=[],answers:string[]=[];
 let at=0;
 for(const m of s.matchAll(/\[\[([^\[\]\n]+)\]\]/gu)){
  const left=s.slice(at,m.index);
  if(/\[\[|\]\]/.test(left))throw Error('Start and end every answer with exactly two brackets.');
  const a=value(m[1],80,'an answer inside each gap');
  segments.push({text:left,gap:false},{text:a,gap:true});answers.push(a);at=m.index+m[0].length;
  if(answers.length>40)throw Error('Use at most 40 marked gaps.');
 }
 const rest=s.slice(at);
 if(!answers.length||/\[\[|\]\]/.test(rest))throw Error('Mark one or more answers as [[answer]]; close every pair.');
 segments.push({text:rest,gap:false});
 let i=0;
 const body=segments.map(x=>x.gap?'<span class="gap" aria-label="Gap '+(++i)+'">['+i+']</span>':escape(x.text)).join('');
 const worksheet=printPage(title,'<h1 dir="auto">'+escape(title)+'</h1><p dir="auto">'+body+'</p>');
 const key=printPage(title+' answer key','<h1 dir="auto">'+escape(title)+' · Answer key</h1><ol>'+answers.map(a=>'<li dir="auto">'+escape(a)+'</li>').join('')+'</ol>');
 return {title,segments,answers,worksheet,key};
}

export function webFigure(meaning:string,pathValue:string,altValue:string,captionValue:string){
 if(!['informative','decorative'].includes(meaning))throw Error('Choose whether the image conveys information.');
 const path=value(pathValue,140,'a relative image path');
 if(!/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|jpe?g|webp|avif)$/i.test(path))
  throw Error('Use a relative path like images/example.jpg with letters, numbers, dashes or underscores only.');
 if(meaning==='decorative'&&altValue.trim())throw Error('Clear alternative text, or mark the image informative.');
 const alt=meaning==='informative'?value(altValue,280,'your alternative text'):'';
 const caption=captionValue.trim()?value(captionValue,500,'a caption'):'';
 const output='<figure>\n  <img src="'+escape(path)+'" alt="'+escape(alt)+'">'+(caption?'\n  <figcaption>'+escape(caption)+'</figcaption>':'')+'\n</figure>\n';
 return {meaning,path,alt,caption,output};
}

// Validate dimensions before a local blob is exposed to the browser image decoder.
export function previewRasterType(b:Uint8Array){
 let w=0,h=0,type:'image/png'|'image/jpeg';
 const get16=(i:number)=>b[i]*256+b[i+1];
 const png=[137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82].every((n,i)=>b[i]===n);
 if(png&&b.length>=33){
   const view=new DataView(b.buffer,b.byteOffset,b.byteLength);
   w=view.getUint32(16);h=view.getUint32(20);type='image/png';
   let i=33,hasImageData=false;
   while(i+8<=b.length){
     const length=view.getUint32(i);
     const kind=String.fromCharCode(...b.subarray(i+4,i+8));
     if(kind==='acTL')throw Error('Animated PNG is not supported in this preview.');
     if(kind==='IDAT'){hasImageData=true;break;}
     if(length>b.length-i-12)break;
     i+=length+12;
   }
   if(!hasImageData)throw Error('Choose a PNG with a supported image header.');

 }else if(b[0]===255&&b[1]===216){
   type='image/jpeg';
   let i=2;
   while(i+3<b.length){
     if(b[i++]!==255)break;
     while(i<b.length&&b[i]===255)i++;
     const marker=b[i++],n=get16(i);
     if(!Number.isInteger(n)||n<2||i+n>b.length)break;
     if(marker===192||marker===193||marker===194){
       if(n<8)break;
       h=get16(i+3);w=get16(i+5);break;
     }
     if(marker===218||marker===217)break;
     i+=n;
   }
 }else throw Error('Choose a valid PNG or JPEG preview.');
 if(!w||!h||w>4096||h>4096||w*h>4000000)throw Error('Preview images need supported PNG or JPEG dimensions within 4 million pixels.');
 return type;
}

const clock=(n:number)=>String(Math.floor(n%1440/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const day=(n:number)=>Math.floor(n/1440)+1;
export function multiLegClock(start:string,steps:string){
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start))throw Error('Set a departure clock time in 24-hour HH:MM.');
 let minute=Number(start.slice(0,2))*60+Number(start.slice(3));
 let travel=0,breaks=0;
 const s=value(steps,3000,'one leg or break per line',true);
 const lines=s.split('\n').filter(l=>l.trim());
 if(lines.length>30)throw Error('Use at most 30 legs and breaks.');
 const rows=lines.map(line=>{
  const [kind,rawLabel,duration,...tail]=line.split('|').map(x=>x.trim());
  if(tail.length||!['travel','break'].includes(kind)||!duration||!/^[1-9]\d{0,3}$/.test(duration)||Number(duration)>1440)
   throw Error('Use travel | label | minutes or break | label | minutes (1–1440).');
  const label=value(rawLabel,80,'a leg or break name');
  const length=Number(duration),from=minute;
  minute+=length;
  if(kind==='travel')travel+=length;else breaks+=length;
  if(travel+breaks>10080)throw Error('Keep the whole timeline within seven days.');
  return {kind,label,length,start:clock(from),startDay:day(from),end:clock(minute),endDay:day(minute)};
 });
 if(!travel)throw Error('Include at least one travel leg.');
 const last=rows[rows.length-1];
 const output=['Multi-leg timeline','Same clock throughout; Day 1 is the departure day.',...rows.map(r=>'Day '+r.startDay+' '+r.start+' to Day '+r.endDay+' '+r.end+' | '+r.kind+' | '+r.label+' | '+r.length+' min'),'Travel '+travel+' min; breaks '+breaks+' min; elapsed '+(travel+breaks)+' min.'].join('\n')+'\n';
 return {rows,travel,breaks,last,output};
}
