import JSZip from 'jszip';
import {apngFrames,encodeRgba,extractThumbnail,IMAGE_FILE_CAP,mergeLayers,type Layer} from './b35-raster-archive.ts';
import {auditPngMetadata} from './png-metadata-audit.ts';
import {openStillPng} from './raster-b28.ts';

export async function makeFrameZip(file:File){
 if(file.size>IMAGE_FILE_CAP)throw Error('Choose an APNG up to 8 MiB.');
 const {width,height,plays,frames}=await apngFrames(new Uint8Array(await file.arrayBuffer()));
 const zip=new JSZip(), timing=[];
 for(const [i,{image,numerator,denominator}] of frames.entries()){
  const filename='frame-'+String(i+1).padStart(2,'0')+'.png';
  zip.file(filename,await encodeRgba(width,height,image));
  timing.push({filename,delayNumerator:numerator,delayDenominator:denominator,delayMilliseconds:numerator*1000/denominator});
 }
 zip.file('timing.json',JSON.stringify({width,height,plays,frames:timing},null,2)+'\n');
 return {summary:frames.length+' animation frames · '+width+' × '+height+' pixels · '+(plays===0?'loops indefinitely':plays+' total plays')+'. Any separate cover image is excluded.',download:await zip.generateAsync({type:'blob',mimeType:'application/zip'}),filename:'pdf-studio-apng-frames.zip'};
}
export async function makeExifThumbnail(file:File){
 if(file.size>IMAGE_FILE_CAP)throw Error('Choose a JPEG up to 8 MiB.');
 const {pixels,width,height}=extractThumbnail(new Uint8Array(await file.arrayBuffer()));
 const download=new Blob([pixels],{type:'image/jpeg'});
 try {
  const decoded=await createImageBitmap(download);
  decoded.close();
 } catch {throw Error('The embedded JPEG thumbnail could not be decoded.');}
 return {summary:'Original embedded JPEG · '+width+' × '+height+' stored pixels · '+pixels.length.toLocaleString()+' bytes. The preview may be older than the full image.',download,filename:'pdf-studio-exif-thumbnail.jpg'};
}
export function parsePositions(text:string,count:number) {
 if(!text.trim())return Array.from({length:count},()=>({x:0,y:0}));
 const pairs=text.split(';').map(p=>p.trim());
 if(pairs.length!==count)throw Error('Enter one x,y pair for each overlay, separated by semicolons, or leave the field blank.');
 return pairs.map(pair=>{
  const match=/^([0-9]{1,4}) *, *([0-9]{1,4})$/.exec(pair);
  if(!match)throw Error('Enter offsets as nonnegative whole-pixel x,y pairs, for example 12,8.');
  return {x:Number(match[1]),y:Number(match[2])};
 });
}
function escapeXml(value:string){
 return Array.from(value).filter(c=>{
  const p=c.codePointAt(0)!;
  return (p>=32&&p<=0xd7ff)||(p>=0xe000&&p<=0xfffd)||p>=0x10000;
 }).slice(0,80).join('').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]!);
}
async function thumbRaster({width:w,height:h,data}:ReturnType<typeof mergeLayers>){
 const scale=Math.min(1,256/Math.max(w,h)),width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
 const pixels=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const si=(Math.floor((y+.5)*h/height)*w+Math.floor((x+.5)*w/width))*4;
  pixels.set(data.subarray(si,si+4),(y*width+x)*4);
 }
 return encodeRgba(width,height,pixels);
}
export async function writeOpenRaster(layers:Layer[]){
 const raster=mergeLayers(layers), {width,height}=raster;
 const zip=new JSZip(), mimetype='image/openraster';
 zip.file('mimetype',mimetype,{compression:'STORE',createFolders:false});
 const elements=[];
 for(let i=layers.length-1;i>=0;i--){
  const {name,x,y,data,width:w,height:h}=layers[i],src='data/layer-'+String(i+1)+'.png';
  elements.push('<layer name="'+(escapeXml(name)||'Layer '+(i+1))+'" src="'+src+'" x="'+x+'" y="'+y+'" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>');
  zip.file(src,await encodeRgba(w,h,data),{createFolders:false});
 }
 zip.file('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image version="0.0.3" w="'+width+'" h="'+height+'" name="PNG Layer Stack"><stack>'+elements.join('')+'</stack></image>\n');
 zip.file('mergedimage.png',await encodeRgba(width,height,raster.data));
 zip.file('Thumbnails/thumbnail.png',await thumbRaster(raster),{createFolders:false});
 return zip.generateAsync({type:'blob',mimeType:mimetype,streamFiles:false});
}
export async function makeOpenRaster(files:File[],offsets:string,nameTop:string){
 if(files.length<2||files.length>6)throw Error('Choose 2–6 PNGs, from the bottom layer to the top.');
 const positions=[{x:0,y:0},...parsePositions(offsets,files.length-1)];
 let area=0, dims:{width:number;height:number}|undefined;
 const layers:Layer[]=[];
 for(const [i,file] of files.entries()){
  if(!file.size||file.size>4*1024*1024)throw Error('Choose nonempty still PNG files up to 4 MiB each.');
  const meta=await auditPngMetadata(file), {width,height}=meta, {x,y}=positions[i];
  if(!dims)dims={width,height};
  area+=width*height;
  if(width>1024||height>1024||area>4_000_000)throw Error('Use at most 1,024 pixels per side and 4 million total layer pixels.');
  if(width+x>dims.width||height+y>dims.height)throw Error('Every overlay must fit within the first PNG, which defines the canvas.');
  if(meta.bitDepth!==8||meta.exifChunks||meta.trailingBytes||meta.animationChunks||
     meta.ancillaryChunks.some(c=>['gAMA','iCCP','cHRM','cICP','mDCV','cLLI','sBIT'].includes(c.type)))
   throw Error('Use still 8-bit PNGs without embedded color profiles, gamma, HDR, EXIF or appended data.');
  const {data}=await openStillPng(file,1024,1_048_576);
  layers.push({width,height,x,y,data:new Uint8Array(data),name:i===files.length-1&&nameTop.trim()?nameTop.trim():file.name.replace(/\.png$/i,'')});
 }
 return {summary:layers.length+' editable raster layers · '+layers[0].width+' × '+layers[0].height+' pixels · includes flattened preview.',download:await writeOpenRaster(layers),filename:'pdf-studio-png-stack.ora'};
}
