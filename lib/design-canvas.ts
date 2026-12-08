export type DesignMode='screenshot-studio'|'social-image-maker';
export const profiles=[
 ['square','Square',1080,1080],
 ['portrait','Portrait',1080,1350],
 ['story','Story',1080,1920],
 ['wide','Landscape',1280,720],
 ['link','Link preview',1200,630],
] as const;
export const palettes=[
 ['midnight','Midnight','#213048','#6947a8'],
 ['ocean','Ocean','#183755','#186c74'],
 ['peach','Peach','#802d48','#d16b53'],
 ['ink','Ink','#171a28','#323c54'],
] as const;
export type DesignOptions={profile:typeof profiles[number][0];palette:typeof palettes[number][0];padding:number;title:string;subtitle:string;frame:boolean};
export type Artwork={source:CanvasImageSource;width:number;height:number};
export const defaults=(mode:DesignMode):DesignOptions=>({profile:mode==='screenshot-studio'?'wide':'square',palette:'midnight',padding:8,title:'',subtitle:'',frame:true});
export function designSize(profile:DesignOptions['profile']){const p=profiles.find(row=>row[0]===profile)??profiles[0];return [p[2],p[3]] as const;}

export function placeImage(sourceWidth:number,sourceHeight:number,width:number,height:number,fit:'contain'|'cover'){
 if([sourceWidth,sourceHeight,width,height].some(x=>!Number.isFinite(x)||x<=0))throw Error('Image sizes must be positive.');
 const scale=(fit==='cover'?Math.max:Math.min)(width/sourceWidth,height/sourceHeight);
 const w=sourceWidth*scale,h=sourceHeight*scale;
 return {x:(width-w)/2,y:(height-h)/2,width:w,height:h};
}

export function designHeader(input:Uint8Array){
 const n=input.length,v=new DataView(input.buffer,input.byteOffset,n);
 const sig=(...a:number[])=>a.every((b,i)=>input[i]===b);
 const four=(i:number)=>String.fromCharCode(...input.subarray(i,i+4));
 let w=0,h=0;
 if(n>=33&&sig(137,80,78,71,13,10,26,10)&&four(12)==='IHDR'&&v.getUint32(8)===13){w=v.getUint32(16);h=v.getUint32(20);}
 else if(sig(255,216,255)){
  for(let i=2;i+4<n&&input[i]===255;){
   while(i<n&&input[i]===255)i++;
   const m=input[i++];if(m===0xda||m===0xd9||i+2>n)break;
   const len=v.getUint16(i);if(len<2||i+len>n)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)&&len>=11){w=v.getUint16(i+5);h=v.getUint16(i+3);break;}
   i+=len;
  }
 }else if(n>=30&&four(0)==='RIFF'&&four(8)==='WEBP'){
  const chunk=four(12);
  if(chunk==='VP8X'){if(input[20]&2)throw Error('Choose a still image, not an animated WebP.');w=1+input[24]+(input[25]<<8)+(input[26]<<16);h=1+input[27]+(input[28]<<8)+(input[29]<<16);}
  else if(chunk==='VP8L'&&input[20]===47){const a=v.getUint32(21,true);w=(a&16383)+1;h=((a>>>14)&16383)+1;}
  else if(chunk==='VP8 '&&input[23]===157&&input[24]===1&&input[25]===42){w=v.getUint16(26,true)&16383;h=v.getUint16(28,true)&16383;}
 }
 if(!w||!h)throw Error('Choose a supported still PNG, JPG or WebP image.');
 if(w>8192||h>8192||w*h>16000000)throw Error('Choose an image below 16 megapixels and at most 8,192 pixels per side.');
 return {width:w,height:h};
}

function sampleCard(){
 const c=document.createElement('canvas'); c.width=1080;c.height=660;
 const t=c.getContext('2d');if(!t)throw Error('A canvas could not be opened.');
 t.fillStyle='#f3f4ff';t.fillRect(0,0,1080,660);
 t.fillStyle='#22214a';t.fillRect(0,0,1080,83);
 t.fillStyle='#fff';t.font='700 35px system-ui';t.fillText('Field notes',56,58);
 t.fillStyle='#252345';t.font='750 66px system-ui';t.fillText('Ideas for the next trip',58,211);
 for(let i=0;i<3;i++){
  t.fillStyle=['#d4d2fd','#c7eeea','#f9dbe5'][i];t.beginPath();t.roundRect(58+i*323,274,283,295,27);t.fill();
  t.fillStyle='#252345';t.font='700 29px system-ui';t.fillText(['The route','Things to pack','A slower day'][i],80+i*323,472);
 }
 return {source:c,width:c.width,height:c.height};
}
export function createDesignSample(){return sampleCard();}
function round(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 ctx.beginPath();ctx.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)));
}
function bg(ctx:CanvasRenderingContext2D,w:number,h:number,options:DesignOptions){
 const [, ,a,b]=palettes.find(p=>p[0]===options.palette)??palettes[0];
 const blend=ctx.createLinearGradient(0,0,w,h);blend.addColorStop(0,a);blend.addColorStop(1,b);
 ctx.fillStyle=blend;ctx.fillRect(0,0,w,h);
 const haze=ctx.createRadialGradient(w*.75,h*.18,0,w*.75,h*.18,w*.8);haze.addColorStop(0,'#f1ceff2f');haze.addColorStop(1,'#f1ceff00');
 ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
}
function wraps(ctx:CanvasRenderingContext2D,value:string,limit:number,maxLines:number){
 const clusters=new Intl.Segmenter('und',{granularity:'grapheme'});
 const result:string[]=[];
 let line='';
 for(const word of value.trim().split(/\s+/g)){
  const spaced=line?line+' '+word:word;
  if(ctx.measureText(spaced).width<=limit){line=spaced;continue;}
  if(line){result.push(line);line='';}
  for(const {segment} of clusters.segment(word)){
   if(line&&ctx.measureText(line+segment).width>limit){result.push(line);line='';}
   line+=segment;
  }
 }
 if(line)result.push(line);
 if(result.length<=maxLines)return result;
 const visible=result.slice(0,maxLines),last=Array.from(clusters.segment(visible[maxLines-1]),x=>x.segment);
 while(last.length&&ctx.measureText(last.join('')+'…').width>limit)last.pop();
 visible[maxLines-1]=last.join('')+'…';
 return visible;
}
export function paintDesign(canvas:HTMLCanvasElement,mode:DesignMode,options:DesignOptions,image:Artwork|null,preview=false){
 const [width,height]=designSize(options.profile);
 const scale=preview?Math.min(1,680/Math.max(width,height)):1;
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Your browser could not start the design canvas.');
 ctx.save();
 try{
  ctx.scale(canvas.width/width,canvas.height/height);bg(ctx,width,height,options);
  const short=Math.min(width,height),pad=short*Math.max(4,Math.min(18,options.padding))/100;
  if(mode==='screenshot-studio'){
   if(!image)return;
   const toolbar=options.frame?short*.055:0,outerW=width-pad*2,outerH=height-pad*2-toolbar;
   const dims=placeImage(image.width,image.height,outerW,outerH,'contain'),w=dims.width,h=dims.height;
   const x=(width-w)/2,y=(height-h-toolbar)/2;
   const radius=short*.022;
   round(ctx,x,y,w,h+toolbar,radius);ctx.shadowBlur=short*.065;ctx.shadowOffsetY=short*.028;ctx.shadowColor='#0e0d2559';ctx.fillStyle='#f7f8ff';ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
   round(ctx,x,y,w,h+toolbar,radius);ctx.clip();
   if(toolbar){
    ctx.fillStyle='#f7f8ff';ctx.fillRect(x,y,w,toolbar);
    for(const [i,color] of ['#f07687','#d3a969','#66aa9f'].entries()){ctx.beginPath();ctx.arc(x+toolbar*(.34+i*.29),y+toolbar/2,toolbar*.081,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
    ctx.fillStyle='#353756';ctx.font='650 '+Math.floor(toolbar*.38)+'px system-ui';ctx.textBaseline='middle';
    ctx.fillText(options.title,x+toolbar*1.25,y+toolbar/2,Math.max(1,w-toolbar*1.5));
   }
   ctx.drawImage(image.source,x,y+toolbar,w,h);return;
  }
  if(image){
   const fit=placeImage(image.width,image.height,width,height,'cover'); ctx.drawImage(image.source,fit.x,fit.y,fit.width,fit.height);
   const shade=ctx.createLinearGradient(0,height*.22,0,height);shade.addColorStop(0,'#14152900');shade.addColorStop(.54,'#141529a8');shade.addColorStop(1,'#141529f2');ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
  }
  const measure=width-pad*2,large=short*.103,small=short*.043;
  ctx.font='780 '+large+'px system-ui'; const titles=wraps(ctx,options.title,measure,3);
  ctx.font='550 '+small+'px system-ui'; const subs=wraps(ctx,options.subtitle,measure,2);
  const textHeight=titles.length*large*1.08+(subs.length?(titles.length?short*.032:0)+subs.length*small*1.34:0);
  let y=image?height-pad-textHeight:Math.max(pad,(height-textHeight)/2);
  ctx.textBaseline='top';
  ctx.font='780 '+large+'px system-ui';ctx.fillStyle='#fff';
  for(const t of titles){ctx.fillText(t,pad,y);y+=large*1.08;}
  if(titles.length&&subs.length)y+=short*.032;
  ctx.font='550 '+small+'px system-ui';ctx.fillStyle='#f8f0ff';
  for(const s of subs){ctx.fillText(s,pad,y);y+=small*1.34;}
 }finally{ctx.restore();}
}
