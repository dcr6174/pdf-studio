import type {Artwork} from './design-canvas';

export type CaptionPosition='bar-top'|'bar-bottom'|'overlay-top'|'overlay-center'|'overlay-bottom';
export type CaptionOptions={text:string;position:CaptionPosition;tone:'ink'|'paper';align:'start'|'center'|'end';size:number};
export const captionDefaults:CaptionOptions={text:'',position:'bar-bottom',tone:'ink',align:'center',size:5};
export const captionPositions=[['bar-top','Caption bar above photo'],['bar-bottom','Caption bar below photo'],['overlay-top','Over photo: top'],['overlay-center','Over photo: center'],['overlay-bottom','Over photo: bottom']] as const;

export function wrapCaption(text:string,width:number,measure:(text:string)=>number){
 const lines:string[]=[];
 const segments=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
 for(const paragraph of text.trim().split(/\r?\n/u)){
  let line='';
  for(const word of paragraph.trim().split(/\s+/u)){
   if(!word)continue;
   const next=line?line+' '+word:word;
   if(measure(next)<=width){line=next;continue;}
   if(line){lines.push(line);line='';}
   if(measure(word)<=width){line=word;continue;}
   for(const piece of segments?Array.from(segments.segment(word),v=>v.segment):Array.from(word)){
    if(measure(piece)>width)throw Error('Make the text smaller to fit this image.');
    if(line&&measure(line+piece)>width){lines.push(line);line='';}
    line+=piece;
   }
  }
  lines.push(line);
  if(lines.length>64)throw Error('Use fewer lines or a smaller caption.');
 }
 return lines;
}

export function planCaption(width:number,height:number,options:CaptionOptions,measure:(text:string,font:string)=>number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<96||height<48||width>8192||height>8192||width*height>16000000)throw Error('Choose an image at least 96 × 48 and within 16 megapixels.');
 if(!Number.isFinite(options.size)||options.size<2||options.size>9)throw Error('Choose a supported text size.');
 if(options.text.length>400)throw Error('Use no more than 400 characters.');
 const fontSize=Math.max(10,Math.round(width*options.size/100));
 const font=`700 ${fontSize}px system-ui, sans-serif`,pad=Math.max(5,Math.round(width*.025)),lineHeight=Math.ceil(fontSize*1.5);
 const overlay=options.position.startsWith('overlay-'),margin=overlay?pad:0;
 const lines=options.text.trim()?wrapCaption(options.text,width-2*(pad+margin),s=>measure(s,font)):[];
 const blockHeight=lines.length?2*pad+lines.length*lineHeight:0;
 if(overlay&&blockHeight+2*margin>height)throw Error('Text does not fit over this photo. Try smaller text or use a separate caption bar.');
 const total=height+(overlay?0:blockHeight);
 if(width*total>16000000||total>8192)throw Error('The caption makes the PNG too large. Resize the photo or use a shorter caption.');
 const blockY=options.position==='bar-bottom'?height:options.position==='overlay-bottom'?height-margin-blockHeight:options.position==='overlay-center'?Math.round((height-blockHeight)/2):margin;
 return {width,height:total,photoY:options.position==='bar-top'?blockHeight:0,blockY,blockHeight,blockX:margin,blockWidth:width-2*margin,pad,lineHeight,font,lines};
}

export function paintCaption(canvas:HTMLCanvasElement,art:Artwork,options:CaptionOptions,preview=false){
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('The image canvas could not be opened.');
 const l=planCaption(art.width,art.height,options,(text,font)=>{ctx.font=font;return ctx.measureText(text).width;});
 const scale=preview?Math.min(1,880/Math.max(l.width,l.height)):1;
 canvas.width=Math.max(1,Math.round(l.width*scale));canvas.height=Math.max(1,Math.round(l.height*scale));
 ctx.setTransform(canvas.width/l.width,0,0,canvas.height/l.height,0,0);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(art.source,0,l.photoY,art.width,art.height);
 if(l.lines.length){
  ctx.fillStyle=options.tone==='ink'?'#1d233a':'#fff4df';
  ctx.fillRect(l.blockX,l.blockY,l.blockWidth,l.blockHeight);
  ctx.font=l.font;ctx.textBaseline='middle';ctx.direction=/^[\s\p{P}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(options.text)?'rtl':'ltr';
  ctx.fillStyle=options.tone==='ink'?'#ffffff':'#231d32';
  const alignment=options.align==='center'?'center':options.align==='start'?ctx.direction==='rtl'?'right':'left':ctx.direction==='rtl'?'left':'right';
  ctx.textAlign=alignment;
  const x=alignment==='center'?l.width/2:alignment==='left'?l.blockX+l.pad:l.blockX+l.blockWidth-l.pad;
  l.lines.forEach((line,i)=>ctx.fillText(line,x,l.blockY+l.pad+(i+.5)*l.lineHeight));
 }
 return l;
}
