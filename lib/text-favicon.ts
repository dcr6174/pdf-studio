export const faviconSizes=[16,32,48,256] as const;
export type FaviconStyle={glyph:string;ink:string;back:string;shape:'square'|'rounded'|'circle'};
const HEX=/^#[0-9a-f]{6}$/i;

export function validateFaviconStyle(style:FaviconStyle){
 const glyph=style.glyph.trim();
 if(glyph.length>32 || /[\p{Cc}\p{Bidi_Control}]/u.test(glyph))throw Error('Use one or two visible characters without control marks.');
 const segments=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(glyph)];
 if(segments.length<1 || segments.length>2 || segments.some(s=>!/[\p{L}\p{N}\p{S}]/u.test(s.segment)))throw Error('Use one or two visible letters, digits or symbols.');
 if(!HEX.test(style.ink)||!HEX.test(style.back))throw Error('Enter six-digit hex colors, for example #173554.');
 if(!['square','rounded','circle'].includes(style.shape))throw Error('Choose a valid icon shape.');
 return {...style,glyph};
}

export function renderFavicon(canvas:HTMLCanvasElement,size:number,style:FaviconStyle){
 const {glyph,ink,back,shape}=validateFaviconStyle(style);
 if(!Number.isInteger(size)||size<16||size>256)throw Error('Choose an icon size from 16 to 256 pixels.');
 canvas.width=size;
 canvas.height=size;
 const c=canvas.getContext('2d');
 if(!c)throw Error('This browser cannot draw the icon.');
 c.fillStyle=back;
 if(shape==='square')c.fillRect(0,0,size,size);
 else{
  c.beginPath();
  if(shape==='circle')c.arc(size/2,size/2,size/2,0,2*Math.PI);
  else c.roundRect(0,0,size,size,size/4);
  c.fill();
 }
 c.fillStyle=ink;
 c.direction='ltr';
 c.textBaseline='alphabetic';
 let em=size*.69;
 let m:TextMetrics;
 do{
  c.font=`700 ${em}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  m=c.measureText(glyph);
  if(m.actualBoundingBoxLeft+m.actualBoundingBoxRight<=size*.81 && m.actualBoundingBoxAscent+m.actualBoundingBoxDescent<=size*.76)break;
  em-=size*.035;
 }while(em>size*.14);
 c.fillText(glyph,(size+m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
  (size+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
}

export function makeFaviconIco(pngs:readonly Uint8Array[]){
 if(pngs.length!==faviconSizes.length)throw Error('Four PNG icons are required.');
 const payloadStart=6+16*pngs.length;
 const bytes=new Uint8Array(payloadStart+pngs.reduce((n,image)=>n+image.length,0));
 const view=new DataView(bytes.buffer);
 view.setUint16(2,1,true);
 view.setUint16(4,pngs.length,true);
 let offset=payloadStart;
 pngs.forEach((image,i)=>{
  const start=6+i*16;
  bytes[start]=bytes[start+1]=faviconSizes[i]===256?0:faviconSizes[i];
  view.setUint16(start+4,1,true);
  view.setUint16(start+6,32,true);
  view.setUint32(start+8,image.length,true);
  view.setUint32(start+12,offset,true);
  bytes.set(image,offset);
  offset+=image.length;
 });
 return bytes;
}
