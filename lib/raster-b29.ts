import {openStillPng,encodePng} from './raster-b28.ts';
type Raster={width:number;height:number;data:Uint8ClampedArray};
function bounded(r:Raster,side=2048,area=1_048_576){
 if(!Number.isInteger(r.width)||!Number.isInteger(r.height)||r.width<1||r.height<1||r.width>side||r.height>side||r.width*r.height>area||r.data.length!==r.width*r.height*4)
  throw Error('Use a PNG within this tool’s pixel limits.');
}
function hex(input:string){if(!/^#[0-9a-f]{6}$/i.test(input))throw Error('Use a six-digit HEX color such as #FFFFFF.');return Number.parseInt(input.slice(1),16);}
export function correctMatte(src:Raster,value:string){
 bounded(src);
 const matte=hex(value), tones=[matte>>16,(matte>>8)&255,matte&255],data=src.data.slice();
 let partial=0,clipped=0;
 for(let i=0;i<data.length;i+=4){
  const a=data[i+3];if(a===255||a===0)continue;
  partial++;
  let clippedPixel=false;
  for(let c=0;c<3;c++){
   const recovered=(255*data[i+c]-(255-a)*tones[c])/a;
   clippedPixel ||= recovered<0||recovered>255;
   data[i+c]=Math.min(255,Math.max(0,Math.round(recovered)));
  }
  if(clippedPixel)clipped++;
 }
 if(!partial)throw Error('No partly transparent pixels were found. This tool cannot recover an alpha channel from an opaque export.');
 return {image:{...src,data},partial,clipped};
}
export function opacityAlign(reference:Raster,moving:Raster,radius:number,minimum:number,allowClip:boolean){
 bounded(reference,256,65_536);bounded(moving,256,65_536);
 const {width,height}=reference;
 if(width!==moving.width||height!==moving.height)throw Error('Choose two PNGs with exactly the same dimensions.');
 if(!Number.isInteger(radius)||radius<1||radius>8)throw Error('Search within 1–8 pixels in each direction.');
 if(!Number.isInteger(minimum)||minimum<1||minimum>255)throw Error('Use a whole alpha threshold from 1 to 255.');
 const movingPoints:number[]=[],ref=new Uint8Array(width*height);
 let referenceCount=0;
 for(let i=0;i<ref.length;i++){
  if(reference.data[i*4+3]>=minimum){ref[i]=1;referenceCount++;}
  if(moving.data[i*4+3]>=minimum)movingPoints.push(i);
 }
 if(!referenceCount||!movingPoints.length)throw Error('Both PNGs need a visible silhouette at that alpha threshold.');
 if(referenceCount===ref.length||movingPoints.length===ref.length)throw Error('Use shapes with transparent background; a full-canvas silhouette is not an alignment reference.');
 let best=-1,ties:number[][]=[];
 for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
  let intersection=0;
  for(const i of movingPoints){
   const a=i%width+x,b=Math.floor(i/width)+y;
   if(a>=0&&a<width&&b>=0&&b<height)intersection+=ref[b*width+a];
  }
  if(intersection>best){best=intersection;ties=[[x,y]];}
  else if(intersection===best)ties.push([x,y]);
 }
 if(best===0)throw Error('No silhouettes overlap within that search radius. Try a larger radius or check the two images.');
 if(ties.length>1)throw Error('No unique alignment: '+ties.length+' shifts tie for best overlap. Change the threshold or use a less repetitive shape.');
 const [dx,dy]=ties[0],data=new Uint8ClampedArray(moving.data.length);
 let clipped=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4, a=x+dx,b=y+dy;
  if(a<0||a>=width||b<0||b>=height){if(moving.data[i+3])clipped++;continue;}
  const j=(b*width+a)*4;
  data[j]=moving.data[i];data[j+1]=moving.data[i+1];data[j+2]=moving.data[i+2];data[j+3]=moving.data[i+3];
 }
 if(clipped&&!allowClip)throw Error('Best shift ('+dx+', '+dy+') would clip '+clipped+' visible pixels. Choose Allow clipping only if that loss is acceptable.');
 return {image:{width,height,data},dx,dy,overlap:best,union:referenceCount+movingPoints.length-best,clipped};
}
export function spotPlates(src:Raster,raw:string){
 bounded(src,1024,524_288);
 if(raw.length>143)throw Error('Enter 2–8 comma-separated HEX colors.');
 const colors=raw.split(',').map(x=>x.trim());
 if(colors.length<2||colors.length>8)throw Error('Enter 2–8 comma-separated HEX colors.');
 const ids=colors.map(hex);
 if(new Set(ids).size!==ids.length)throw Error('Enter each plate color only once.');
 const index=new Map(ids.map((id,i)=>[id,i]));
 const plates=ids.map(id=>({name:'plate-'+id.toString(16).padStart(6,'0')+'.png',count:0,image:{...src,data:new Uint8ClampedArray(src.data.length)}}));
 let unassigned=0;
 for(let i=0;i<src.data.length;i+=4){
  const a=src.data[i+3];if(!a)continue;
  if(a!==255)throw Error('Use flat artwork with fully opaque or fully transparent pixels. Smooth semi-transparent edges are not separable here.');
  const r=src.data[i],g=src.data[i+1],b=src.data[i+2],idx=index.get((r<<16)|(g<<8)|b);
  if(idx===undefined){unassigned++;continue;}
  const p=plates[idx];p.count++;p.image.data[i]=r;p.image.data[i+1]=g;p.image.data[i+2]=b;p.image.data[i+3]=255;
 }
 if(plates.some(p=>!p.count))throw Error('No matching opaque pixels for '+plates.filter(p=>!p.count).map(p=>'#'+p.name.slice(6,12).toUpperCase()).join(', ')+'. Choose colors from the decoded artwork.');
 return {plates,unassigned};
}
export async function makeMatteCorrection(file:File,color:string){
 const x=correctMatte(await openStillPng(file),color);
 return {summary:x.partial+' partly transparent pixels processed · '+x.clipped+' pixels clipped to the RGB range. Opacity unchanged.',download:await encodePng(x.image),filename:'pdf-studio-matte-fringe-correction.png'};
}
export async function makeOpacityAlignment(files:File[],radius:number,minimum:number,allowClip:boolean){
 if(files.length!==2)throw Error('Choose the reference PNG, then the moving PNG.');
 const r=await openStillPng(files[0],256,65_536),m=await openStillPng(files[1],256,65_536);
 const x=opacityAlign(r,m,radius,minimum,allowClip);
 return {summary:'Shift moving PNG: x '+x.dx+', y '+x.dy+' px. Overlap: '+x.overlap+' of '+x.union+' silhouette pixels ('+(100*x.overlap/x.union).toFixed(1)+'%). Visible pixels clipped: '+x.clipped+'.',download:await encodePng(x.image),filename:'pdf-studio-opacity-aligned.png'};
}
export async function makeSpotPlates(file:File,colors:string){
 const {plates,unassigned}=spotPlates(await openStillPng(file,1024,524_288),colors);
 const {createZip}=await import('./local-archive.ts');
 const items:{file:File;name:string}[]=[];
 let total=0;
 for(const plate of plates){
  const bytes=await encodePng(plate.image);
  total+=bytes.size;
  if(total>12*1024*1024)throw Error('The plates exceed the 12 MiB ZIP limit. Try smaller artwork or fewer plates.');
  items.push({file:new File([bytes],plate.name,{type:'image/png'}),name:plate.name});
 }
 const zip=await createZip(items);
 if(zip.size>12*1024*1024)throw Error('The final archive exceeds 12 MiB. Try smaller artwork or fewer plates.');
 return {summary:plates.map(p=>'#'+p.name.slice(6,12).toUpperCase()+': '+p.count+' pixels').join(' · ')+'. Opaque pixels not assigned to a plate: '+unassigned+'.',download:zip,filename:'pdf-studio-png-spot-color-plates.zip'};
}
