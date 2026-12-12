export const practicalB34Slugs=['local-teleprompter','music-manuscript-pdf','youtube-embed-snippet'] as const;
export type PracticalB34Slug=(typeof practicalB34Slugs)[number];
export const isPracticalB34=(s:string):s is PracticalB34Slug=>(practicalB34Slugs as readonly string[]).includes(s);

const integer=(raw:string,min:number,max:number,name:string)=>{
 if(!/^\d{1,6}$/.test(raw)||Number(raw)<min||Number(raw)>max)throw Error(name+' must be a whole number from '+min+' to '+max+'.');
 return Number(raw);
};

export function prompterPlan(text:string,wpm:string){
 if(new TextEncoder().encode(text).length>65536||/[\u0000\p{Surrogate}]/u.test(text))throw Error('Use valid text up to 64 KiB, without null characters.');
 const words=Array.from(new Intl.Segmenter(undefined,{granularity:'word'}).segment(text)).filter(v=>v.isWordLike).length;
 if(words<1||words>5000)throw Error('Use a script with 1 to 5,000 words.');
 return {words,seconds:words*60/integer(wpm,40,300,'Speed')};
}
export function prompterOffset(seconds:number,duration:number,travel:number){
 return Math.min(1,Math.max(0,seconds/duration))*Math.max(0,travel);
}

const pt=72/25.4;
export function staffPlan(size:string,kind:string,rows:string,gap:string,pages:string){
 if(size!=='A4'&&size!=='Letter')throw Error('Choose A4 or US Letter.');
 if(kind!=='staff'&&kind!=='tab')throw Error('Choose a five-line staff or six-line guitar TAB.');
 const n=integer(rows,2,12,'Systems per page'), pageCount=integer(pages,1,20,'Pages');
 if(!/^[1-4](?:\.\d{1,2})?$/.test(gap)||Number(gap)>4)throw Error('Line spacing must be 1 to 4 mm.');
 const height=size==='A4'?297*pt:792,width=size==='A4'?210*pt:612, margin=(kind==='staff'?15:17)*pt;
 const lineCount=kind==='staff'?5:6,distance=Number(gap)*pt,inner=(lineCount-1)*distance;
 const step=(height-2*margin-inner)/(n-1);
 if(step<inner+distance*2)throw Error('These systems will be too close. Reduce their count or line spacing.');
 return {height,width,margin,lineCount,distance,pageCount,anchors:Array.from({length:n},(_,i)=>height-margin-i*step)};
}

const hostSet=new Set(['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com']);
const attr=(s:string)=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function embedSnippet(url:string,title:string,width:string,height:string,start:string,end:string,loop:boolean){
 let u:URL;
 const clean=url.trim();
 if(clean.length>2048||!/^[\x21-\x7e]+$/.test(clean)||!/^https:\/\/[a-z0-9.-]+\//i.test(clean))throw Error('Enter a complete HTTPS YouTube video URL.');
 try{u=new URL(clean);}catch{throw Error('Enter a complete HTTPS YouTube video URL.');}
 if(u.protocol!=='https:'||!hostSet.has(u.hostname)||u.username||u.password||u.port)throw Error('Use an HTTPS link on a supported YouTube host, without credentials or a port.');
 let id='';
 if(u.hostname==='youtu.be')id=/^\/([A-Za-z0-9_-]{11})\/?$/.exec(u.pathname)?.[1]??'';
 else if(u.pathname==='/watch'&&u.hostname!=='www.youtube-nocookie.com'&&u.searchParams.getAll('v').length===1)id=u.searchParams.get('v')??'';
 else id=/^\/(?:embed|shorts)\/([A-Za-z0-9_-]{11})\/?$/.exec(u.pathname)?.[1]??'';
 if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Use one video link, not a channel, playlist or invalid video ID.');
 const label=title.trim();
 if(!label||Array.from(label).length>120||/[\p{Cc}\p{Surrogate}]/u.test(label))throw Error('Enter a short player title, up to 120 characters.');
 const w=integer(width,200,1920,'Width'),h=integer(height,200,1080,'Height');
 const params=new URLSearchParams();
 if(start!=='')params.set('start',String(integer(start,0,86400,'Start')));
 if(end!==''){
  const e=integer(end,1,86400,'End');
  if(e<=Number(start||0))throw Error('End must be after start.');
  params.set('end',String(e));
 }
 if(loop){params.set('loop','1');params.set('playlist',id);}
 const src='https://www.youtube-nocookie.com/embed/'+id+(params.size?'?'+params:'');
 return '<iframe width="'+w+'" height="'+h+'" src="'+attr(src)+'" title="'+attr(label)+'" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
}
