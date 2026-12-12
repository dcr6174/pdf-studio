import {auditPngMetadata} from './png-metadata-audit.ts';

const maxPixels=4_194_304;
function surface(width:number,height:number){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d',{willReadFrequently:true});
 if(!context)throw Error('This browser does not provide a local canvas.');
 return {canvas,context};
}
async function decode(file:File,limit=maxPixels){
 if(file.size>8*1024*1024)throw Error('Choose a PNG up to 8 MiB.');
 const {width,height,trailingBytes,animationChunks,exifChunks}=await auditPngMetadata(file);
 if(width<1||height<1||width>4096||height>4096||width*height>limit||trailingBytes||animationChunks||exifChunks)
  throw Error('Choose a still PNG without EXIF or appended bytes, with at most '+limit.toLocaleString('en-US')+' pixels and 4,096 pixels per side.');
 let bitmap:ImageBitmap;
 try{bitmap=await createImageBitmap(file);}catch{throw Error('This PNG could not be decoded.');}
 try{
  if(bitmap.width!==width||bitmap.height!==height)throw Error('The decoded dimensions do not match the stored PNG size.');
  const {canvas,context}=surface(width,height);
  context.drawImage(bitmap,0,0);
  const pixels=context.getImageData(0,0,width,height);
  canvas.width=0;
  return pixels;
 }finally{bitmap.close();}
}
async function png(pixels:ImageData){
 const {canvas,context}=surface(pixels.width,pixels.height);
 context.putImageData(pixels,0,0);
 try{return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b&&b.type==='image/png'?resolve(b):reject(Error('Could not encode the resulting PNG.')),'image/png'));}
 finally{canvas.width=0;}
}

export function maskPixels(base:Uint8ClampedArray,mask:Uint8ClampedArray){
 if(base.length!==mask.length||base.length%4)throw Error('The source and mask must have the same pixel dimensions.');
 let changed=0;
 for(let i=0;i<base.length;i+=4){
  if(mask[i+3]!==255||mask[i]!==mask[i+1]||mask[i]!==mask[i+2])throw Error('Use an opaque grayscale mask: black, white or neutral gray, with no transparency.');
  const alpha=Math.round(base[i+3]*mask[i]/255);
  if(alpha!==base[i+3])changed++;
  base[i+3]=alpha;
 }
 return changed;
}
export async function applyRasterMask(baseFile:File,maskFile:File){
 const base=await decode(baseFile),mask=await decode(maskFile);
 if(base.width!==mask.width||base.height!==mask.height)throw Error('The source and mask must have the same pixel dimensions.');
 const changed=maskPixels(base.data,mask.data);
 return {summary:base.width+' × '+base.height+' pixels · '+changed+' alpha values changed',download:await png(base),filename:'pdf-studio-opacity-mask.png'};
}
export function mirrorPixels(input:Uint8ClampedArray,w:number,h:number){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>2048||h>2048||w*h>maxPixels/4||input.length!==w*h*4)
  throw Error('Use up to 2,048 pixels per side and 1,048,576 source pixels for this 2 × 2 repeat.');
 const output=new Uint8ClampedArray(w*h*16);
 for(let y=0;y<h*2;y++)for(let x=0;x<w*2;x++){
  const sx=x<w?x:2*w-1-x,sy=y<h?y:2*h-1-y;
  const from=(sx+sy*w)*4,to=(x+y*w*2)*4;
  for(let k=0;k<4;k++)output[to+k]=input[from+k];
 }
 return output;
}
export async function makeMirrorTile(file:File){
 const input=await decode(file,maxPixels/4);
 const output=mirrorPixels(input.data,input.width,input.height);
 const image=new ImageData(output,input.width*2,input.height*2);
 return {summary:input.width+' × '+input.height+' → '+image.width+' × '+image.height+' pixels · four reflected copies',download:await png(image),filename:'pdf-studio-mirror-tile.png'};
}

export function brightnessStats(data:Uint8ClampedArray,matte:0|255){
 if(!data.length||data.length%4)throw Error('No pixels were available.');
 const histogram=Array<number>(256).fill(0);
 const mix=(n:number,a:number)=>Math.round((n*a+matte*(255-a))/255);
 let total=0;
 for(let i=0;i<data.length;i+=4){
  const a=data[i+3],r=mix(data[i],a),g=mix(data[i+1],a),b=mix(data[i+2],a);
  const value=Math.round((2126*r+7152*g+722*b)/10000);
  histogram[value]++;total+=value;
 }
 const pixels=data.length/4;
 return {pixels,mean:Number((total/pixels).toFixed(2)),blackPixels:histogram[0],whitePixels:histogram[255],histogram};
}
export async function auditRasterBrightness(file:File,matte:0|255){
 const image=await decode(file);
 const values=brightnessStats(image.data,matte);
 const json=JSON.stringify({width:image.width,height:image.height,matte:matte?'white':'black',...values},null,2)+'\n';
 return {summary:values.pixels+' pixels · mean brightness '+values.mean+' · '+values.blackPixels+' black-bin · '+values.whitePixels+' white-bin\n\n'+json,download:new Blob([json],{type:'application/json'}),filename:'pdf-studio-brightness-histogram.json'};
}

const luma=(r:number,g:number,b:number)=>(2126*r+7152*g+722*b)/10000;
function parseColor(value:string){
 if(!/^#[0-9A-Fa-f]{6}$/.test(value))throw Error('Choose a six-digit HEX color such as #173568.');
 return [1,3,5].map(start=>parseInt(value.slice(start,start+2),16));
}
export function applyDuotone(data:Uint8ClampedArray,shadow:string,highlight:string){
 const dark=parseColor(shadow),bright=parseColor(highlight);
 for(let i=0;i<data.length;i+=4){
  const t=luma(data[i],data[i+1],data[i+2])/255;
  for(let channel=0;channel<3;channel++)data[i+channel]=Math.round(dark[channel]+(bright[channel]-dark[channel])*t);
 }
}
export async function pngDuotone(file:File,shadow:string,highlight:string){
 const image=await decode(file);
 applyDuotone(image.data,shadow,highlight);
 return {summary:image.width+' × '+image.height+' pixels · '+shadow.toUpperCase()+' shadows → '+highlight.toUpperCase()+' highlights',download:await png(image),filename:'pdf-studio-duotone.png'};
}

// Supersample just the four radius squares. Leave the rest of the source untouched.
export function roundRasterCorners(data:Uint8ClampedArray,w:number,h:number,radius:number){
 const max=Math.min(512,Math.floor(Math.min(w,h)/2));
 if(!Number.isInteger(radius)||radius<0||radius>max)throw Error('Use a whole radius from 0 to '+max+' px for this image.');
 const rr=(radius*8)**2;
 for(let y=0;y<radius;y++)for(let x=0;x<radius;x++){
  let samples=0;
  for(let sy=1;sy<8;sy+=2)for(let sx=1;sx<8;sx+=2)
   if((radius*8-x*8-sx)**2+(radius*8-y*8-sy)**2<=rr)samples++;
  if(samples===16)continue;
  for(const dy of [y,h-1-y])for(const dx of [x,w-1-x]){
   const alpha=(dy*w+dx)*4+3;data[alpha]=Math.round(data[alpha]*samples/16);
  }
 }
}
export async function pngRoundedCorners(file:File,input:string){
 if(!/^\d+$/.test(input))throw Error('Use a whole corner radius in pixels.');
 const image=await decode(file),radius=Number(input);
 roundRasterCorners(image.data,image.width,image.height,radius);
 return {summary:image.width+' × '+image.height+' pixels · '+radius+' px corner radius',download:await png(image),filename:'pdf-studio-rounded-corners.png'};
}

export function sobelEdgeMap(data:Uint8ClampedArray,w:number,h:number,matte:0|255,gain:number){
 if(![1,2,4].includes(gain))throw Error('Choose 1×, 2× or 4× edge strength.');
 if(w<3||h<3)throw Error('Choose a PNG at least 3 × 3 pixels for an edge map.');
 const tones=new Float32Array(w*h);
 for(let i=0;i<tones.length;i++){
  const k=i*4,a=data[k+3]/255;
  tones[i]=a*luma(data[k],data[k+1],data[k+2])+(1-a)*matte;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;
  let value=0;
  if(y>0&&y<h-1&&x>0&&x<w-1){
   const a=tones[i-w-1],b=tones[i-w],c=tones[i-w+1],d=tones[i-1],f=tones[i+1],g=tones[i+w-1],j=tones[i+w],k=tones[i+w+1];
   value=Math.min(255,Math.round(Math.hypot(c+2*f+k-a-2*d-g,g+2*j+k-a-2*b-c)*gain/4));
  }
  data[4*i]=value;data[4*i+1]=value;data[4*i+2]=value;data[4*i+3]=255;
 }
}
export async function pngEdgeMap(file:File,matteName:string,strength:string){
 if(!['Black','White'].includes(matteName)||!['1×','2×','4×'].includes(strength))throw Error('Choose a matte and edge strength from the list.');
 const image=await decode(file,2_097_152);
 sobelEdgeMap(image.data,image.width,image.height,matteName==='Black'?0:255,Number(strength[0]));
 return {summary:image.width+' × '+image.height+' pixels · Sobel edges · '+matteName.toLowerCase()+' matte · '+strength+' strength',download:await png(image),filename:'pdf-studio-edge-map.png'};
}

export function rotateRasterHue(data:Uint8ClampedArray, angle:number){
 if(!Number.isInteger(angle)||angle<-360||angle>360)throw Error('Choose a whole number from −360° to 360°.');
 const shift=((angle%360)+360)%360;
 if(!shift)return;
 for(let i=0;i<data.length;i+=4){
  const r=data[i],g=data[i+1],b=data[i+2],low=Math.min(r,g,b),high=Math.max(r,g,b),span=high-low;
  if(!span)continue;
  const base=60*(r===high?(g-b)/span:g===high?(b-r)/span+2:(r-g)/span+4);
  const h=((base+shift+360)%360)/60,cross=span*(1-Math.abs(h%2-1));
  const x=h<1?[span,cross,0]:h<2?[cross,span,0]:h<3?[0,span,cross]:h<4?[0,cross,span]:h<5?[cross,0,span]:[span,0,cross];
  data[i]=Math.round(low+x[0]);data[i+1]=Math.round(low+x[1]);data[i+2]=Math.round(low+x[2]);
 }
}

export async function pngHueShift(file:File,degrees:string){
 if(!/^[+-]?\d+$/.test(degrees))throw Error('Use a whole number of degrees.');
 const image=await decode(file,2_097_152);
 rotateRasterHue(image.data,Number(degrees));
 return {summary:image.width+' × '+image.height+' pixels · '+Number(degrees)+'° hue shift · same alpha values',download:await png(image),filename:'pdf-studio-hue-shift.png'};
}

export function makeRasterHalftone(data:Uint8ClampedArray,w:number,h:number,pitch:number){
 if(!Number.isInteger(pitch)||pitch<4||pitch>64)throw Error('Use a whole dot spacing from 4 to 64 px.');
 // Tiles don't overlap. Accumulate the current tile before rewriting it.
 for(let top=0;top<h;top+=pitch)for(let left=0;left<w;left+=pitch){
  const tw=Math.min(w-left,pitch),th=Math.min(h-top,pitch);
  let darkness=0;
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
   const i=((y+top)*w+x+left)*4;
   darkness+=(255-luma(data[i],data[i+1],data[i+2]))*data[i+3]/65025;
  }
  const radius=Math.min(tw,th)*Math.sqrt(darkness/(tw*th))/2;
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
   const i=((y+top)*w+x+left)*4;
   // One-pixel antialias coverage approximation at the circle boundary.
   const coverage=radius?Math.min(1,Math.max(0,radius+0.5-Math.hypot(x+0.5-tw/2,y+0.5-th/2))):0;
   const shade=Math.round(255*(1-coverage));
   data[i]=shade;data[i+1]=shade;data[i+2]=shade;data[i+3]=255;
  }
 }
}
export async function pngHalftone(file:File,spacing:string){
 if(!/^\d+$/.test(spacing))throw Error('Use a whole dot spacing in pixels.');
 const image=await decode(file,2_097_152);
 makeRasterHalftone(image.data,image.width,image.height,Number(spacing));
 return {summary:image.width+' × '+image.height+' pixels · '+Number(spacing)+' px dot spacing · white background',download:await png(image),filename:'pdf-studio-halftone.png'};
}

export function extractRasterChannel(data:Uint8ClampedArray,channel:string){
 const index=['Red','Green','Blue'].indexOf(channel);
 if(index<0)throw Error('Choose Red, Green or Blue.');
 for(let i=0;i<data.length;i+=4){
  const value=data[i+index];data[i]=value;data[i+1]=value;data[i+2]=value;
 }
}
export async function pngChannelPlate(file:File,channel:string){
 const image=await decode(file,2_097_152);
 extractRasterChannel(image.data,channel);
 return {summary:image.width+' × '+image.height+' pixels · '+channel.toLowerCase()+' channel as grayscale',download:await png(image),filename:'pdf-studio-'+channel.toLowerCase()+'-channel.png'};
}
export function addRasterGrain(data:Uint8ClampedArray,seed:number,strength:number){
 if(!Number.isInteger(seed)||seed<1||seed>4_294_967_295)throw Error('Use a whole seed from 1 to 4,294,967,295.');
 if(!Number.isInteger(strength)||strength<0||strength>100)throw Error('Use whole grain strength from 0 to 100.');
 if(strength===0)return;
 let state=seed>>>0;
 for(let i=0;i<data.length;i+=4){
  state^=state<<13;state^=state>>>17;state^=state<<5;
  if(!data[i+3])continue;
  const delta=(state>>>0)%(2*strength+1)-strength;
  data[i]+=delta;data[i+1]+=delta;data[i+2]+=delta;
 }
}
export async function pngSeededGrain(file:File,seed:number,strength:number){
 const image=await decode(file,2_097_152);
 addRasterGrain(image.data,seed,strength);
 return {summary:image.width+' × '+image.height+' pixels · grain strength '+strength+' · seed '+seed,download:await png(image),filename:'pdf-studio-seeded-grain.png'};
}

export function extrudePngEdgePixels(input:Uint8ClampedArray,w:number,h:number,inset:number){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||input.length!==4*w*h||!Number.isInteger(inset)||inset<1||inset>64)
  throw Error('Use a whole gutter width from 1 to 64 pixels.');
 const width=w+2*inset,height=h+2*inset;
 if(width>4096||height>4096||width*height>maxPixels)throw Error('The padded PNG would exceed 4,096 pixels per side or 4,194,304 pixels total.');
 const data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++){
  const row=Math.max(0,Math.min(h-1,y-inset))*w;
  for(let x=0;x<width;x++){
   const a=(row+Math.max(0,Math.min(w-1,x-inset)))*4,b=(y*width+x)*4;
   data[b]=input[a];data[b+1]=input[a+1];data[b+2]=input[a+2];data[b+3]=input[a+3];
  }
 }
 return {data,width,height};
}
export async function pngEdgeExtrude(file:File,value:string){
 if(!/^\d{1,2}$/.test(value)||Number(value)<1||Number(value)>64)throw Error('Use a whole gutter width from 1 to 64 pixels.');
 const inset=Number(value),source=await decode(file);
 const {data,width,height}=extrudePngEdgePixels(source.data,source.width,source.height,inset);
 return {summary:source.width+' × '+source.height+' → '+width+' × '+height+' pixels · '+inset+' px replicated on every side',download:await png(new ImageData(data,width,height)),filename:'pdf-studio-extruded-edges.png'};
}
export function thresholdPngAlpha(data:Uint8ClampedArray,threshold:number){
 if(!data.length||data.length%4||!Number.isInteger(threshold)||threshold<1||threshold>255)throw Error('Enter a whole alpha threshold from 1 to 255.');
 let opaque=0;
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]>=threshold){data[i+3]=255;opaque++;}
  else{data[i]=data[i+1]=data[i+2]=data[i+3]=0;}
 }
 return {opaque,transparent:data.length/4-opaque};
}
export async function pngAlphaThreshold(file:File,value:string){
 if(!/^\d{1,3}$/.test(value)||Number(value)<1||Number(value)>255)throw Error('Enter a whole alpha threshold from 1 to 255.');
 const threshold=Number(value),source=await decode(file);
 const {opaque,transparent}=thresholdPngAlpha(source.data,threshold);
 return {summary:source.width+' × '+source.height+' pixels · '+opaque+' opaque · '+transparent+' transparent · threshold '+threshold,download:await png(source),filename:'pdf-studio-alpha-threshold.png'};
}

// Analyze the fixed grid without extracting or copying artwork into the report.
export function gridAlphaOccupancy(data:Uint8ClampedArray,w:number,h:number,tileW:number,tileH:number,alpha:number){
 if(data.length!==w*h*4||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1)throw Error('No valid PNG pixels were available.');
 if([tileW,tileH].some(v=>!Number.isInteger(v)||v<1||v>512))throw Error('Use whole tile sizes from 1 to 512 pixels.');
 if(!Number.isInteger(alpha)||alpha<1||alpha>255)throw Error('Use a whole alpha threshold from 1 to 255.');
 if(w%tileW||h%tileH)throw Error('Tile width and height must divide the PNG dimensions exactly.');
 const columns=w/tileW,rows=h/tileH;
 if(columns*rows>4096)throw Error('Use at most 4,096 tile positions.');
 const tiles=[];
 let empty=0;
 for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
  let coveredPixels=0;
  const x=column*tileW,y=row*tileH;
  for(let dy=0;dy<tileH;dy++){
   const base=((y+dy)*w+x)*4+3;
   for(let dx=0;dx<tileW;dx++)if(data[base+4*dx]>=alpha)coveredPixels++;
  }
  if(!coveredPixels)empty++;
  tiles.push({row,column,x,y,coveredPixels});
 }
 return {width:w,height:h,tileWidth:tileW,tileHeight:tileH,columns,rows,minimumAlpha:alpha,occupied:tiles.length-empty,empty,tiles};
}
const unsignedRasterSetting=(s:string)=>/^\d{1,3}$/.test(s)?Number(s):NaN;

export async function pngTileOccupancy(file:File,tileW:string,tileH:string,alpha:string){
 const source=await decode(file);
 const report=gridAlphaOccupancy(source.data,source.width,source.height,unsignedRasterSetting(tileW),unsignedRasterSetting(tileH),unsignedRasterSetting(alpha));
 const summary=JSON.stringify(report,null,2)+'\n';
 return {summary,download:new Blob([summary],{type:'application/json'}),filename:'pdf-studio-png-tile-occupancy.json'};
}

export function exactPngColorCoverage(data:Uint8ClampedArray,target:string,alpha:number){
 if(!data.length||data.length%4)throw Error('No valid PNG pixels were available.');
 if(!Number.isInteger(alpha)||alpha<1||alpha>255)throw Error('Use a whole alpha threshold from 1 to 255.');
 const [r,g,b]=parseColor(target);
 let eligible=0,matches=0;
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]<alpha)continue;
  eligible++;
  if(data[i]===r&&data[i+1]===g&&data[i+2]===b)matches++;
 }
 const total=data.length/4;
 return {targetHex:target.toLowerCase(),minimumAlpha:alpha,totalPixels:total,eligiblePixels:eligible,excludedPixels:total-eligible,matchingPixels:matches,percentOfEligible:eligible?Number((100*matches/eligible).toFixed(4)):null};
}
export async function pngExactColorCoverage(file:File,target:string,alpha:string){
 const source=await decode(file);
 const report=exactPngColorCoverage(source.data,target,unsignedRasterSetting(alpha));
 const summary=JSON.stringify({width:source.width,height:source.height,...report},null,2)+'\n';
 return {summary,download:new Blob([summary],{type:'application/json'}),filename:'pdf-studio-png-exact-color-coverage.json'};
}

/** Translate without rescaling; pixels that leave one side re-enter at the opposite side. */
export function wrapPngPixels(input:Uint8ClampedArray,w:number,h:number,dx:number,dy:number){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>4096||h>4096||w*h>maxPixels||input.length!==w*h*4)throw Error('No valid PNG pixels were available.');
 if(![dx,dy].every(v=>Number.isInteger(v)&&Math.abs(v)<=4096))throw Error('Enter whole offsets from −4,096 to 4,096 pixels.');
 const mx=((dx%w)+w)%w,my=((dy%h)+h)%h,split=(w-mx)*4;
 const output=new Uint8ClampedArray(input.length);
 for(let y=0;y<h;y++){
  const offset=y*w*4,target=((y+my)%h)*w*4;
  output.set(input.subarray(offset,offset+split),target+mx*4);
  output.set(input.subarray(offset+split,offset+w*4),target);
 }
 return output;
}
export async function pngWrapOffset(file:File,x:string,y:string){
 if(![x,y].every(v=>/^-?\d{1,4}$/.test(v)))throw Error('Enter two whole pixel offsets.');
 const source=await decode(file),{width,height}=source;
 const data=wrapPngPixels(source.data,width,height,Number(x),Number(y));
 return {summary:width+' × '+height+' pixels · offset '+Number(x)+' px horizontally, '+Number(y)+' px vertically · opposite edges wrap',download:await png(new ImageData(data,width,height)),filename:'pdf-studio-wrap-offset.png'};
}

export function alphaIslandInventory(input:Uint8ClampedArray,w:number,h:number,threshold:number){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>4096||h>4096||w*h>1_048_576||input.length!==w*h*4)throw Error('Use up to 1,048,576 total pixels.');
 if(!Number.isInteger(threshold)||threshold<1||threshold>255)throw Error('Use a whole alpha threshold from 1 to 255.');
 const count=w*h,seen=new Uint8Array(count),queue=new Uint32Array(count);
 const islands:{left:number;top:number;width:number;height:number;pixels:number}[]=[];
 let coveredPixels=0;
 for(let start=0;start<count;start++){
  if(seen[start]||input[start*4+3]<threshold) continue;
  if(islands.length>=4096)throw Error('More than 4,096 islands were found. Choose a smaller image or change the threshold.');
  let head=0,tail=1,left=start%w,right=left,top=Math.floor(start/w),bottom=top;
  queue[0]=start;seen[start]=1;
  const add=(i:number)=>{
   if(!seen[i]&&input[i*4+3]>=threshold){seen[i]=1;queue[tail++]=i;}
  };
  while(head<tail){
   const i=queue[head++],x=i%w,y=Math.floor(i/w);
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   if(x>0)add(i-1);
   if(x+1<w)add(i+1);
   if(y>0)add(i-w);
   if(y+1<h)add(i+w);
  }
  islands.push({left,top,width:right-left+1,height:bottom-top+1,pixels:tail});
  coveredPixels+=tail;
 }
 return {width:w,height:h,threshold,coveredPixels,islands};
}
export async function pngAlphaIslands(file:File,value:string){
 if(!/^\d{1,3}$/.test(value))throw Error('Use a whole alpha threshold from 1 to 255.');
 const source=await decode(file,1_048_576);
 const result=alphaIslandInventory(source.data,source.width,source.height,Number(value));
 const json=JSON.stringify(result,null,2)+'\n';
 return {summary:result.islands.length+' separate alpha island(s) · '+result.coveredPixels+' covered pixel(s)\n\n'+json,download:new Blob([json],{type:'application/json'}),filename:'pdf-studio-alpha-islands.json'};
}

/** Export alpha as an independent opaque grayscale mask. No source RGB is retained. */
export function exportOpacityPixels(data:Uint8ClampedArray){
 if(!data.length||data.length%4)throw Error('No valid PNG pixels were available.');
 for(let i=0;i<data.length;i+=4){
  data[i]=data[i+1]=data[i+2]=data[i+3];data[i+3]=255;
 }
 return data;
}
export async function pngExportOpacityMask(file:File){
 const source=await decode(file);
 exportOpacityPixels(source.data);
 return {summary:source.width+' × '+source.height+' pixels · black = transparent, white = opaque',download:await png(source),filename:'pdf-studio-extracted-opacity-mask.png'};
}

const remapChannels=['Red','Green','Blue','Black (0)','White (255)'];
/** Repack decoded bytes without treating them as a color-managed texture format. */
export function remapRgbChannels(data:Uint8ClampedArray,red:string,green:string,blue:string){
 const channels=[red,green,blue].map(s=>remapChannels.indexOf(s));
 if(!data.length||data.length%4||channels.includes(-1))throw Error('Choose Red, Green, Blue, Black (0) or White (255) for each output channel.');
 for(let i=0;i<data.length;i+=4){
  const r=data[i],g=data[i+1],b=data[i+2];
  for(let c=0;c<3;c++){
   const channel=channels[c];
   data[i+c]=channel===0?r:channel===1?g:channel===2?b:channel===3?0:255;
  }
 }
 return data;
}
export async function pngRemapRgb(file:File,red:string,green:string,blue:string){
 const source=await decode(file);
 remapRgbChannels(source.data,red,green,blue);
 return {summary:source.width+' × '+source.height+' pixels · output RGB: '+[red,green,blue].join(' / ')+' · alpha unchanged',download:await png(source),filename:'pdf-studio-remapped-rgb.png'};
}

/** Fill only fully clear components with no four-edge path to the canvas perimeter. */
export function fillEnclosedAlpha(data:Uint8ClampedArray,width:number,height:number,color:string){
 const count=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||count>1_048_576||data.length!==4*count)throw Error('Use up to 1,048,576 total pixels.');
 const [r,g,b]=parseColor(color),seen=new Uint8Array(count),queue=new Uint32Array(count);
 let head=0,tail=0;
 const add=(i:number)=>{if(!seen[i]&&data[4*i+3]===0){seen[i]=1;queue[tail++]=i;}};
 for(let x=0;x<width;x++){add(x);add((height-1)*width+x);}
 for(let y=0;y<height;y++){add(y*width);add((y+1)*width-1);}
 while(head<tail){
  const i=queue[head++],x=i%width;
  if(x>0)add(i-1);if(x+1<width)add(i+1);
  if(i>=width)add(i-width);if(i+width<count)add(i+width);
 }
 let filled=0;
 for(let i=0;i<count;i++)if(!seen[i]&&data[4*i+3]===0){
  const p=4*i;data[p]=r;data[p+1]=g;data[p+2]=b;data[p+3]=255;filled++;
 }
 return filled;
}

export async function pngFillEnclosedAlpha(file:File,color:string){
 const source=await decode(file,1_048_576);
 const filled=fillEnclosedAlpha(source.data,source.width,source.height,color);
 return {summary:source.width+' × '+source.height+' pixels · '+filled+' enclosed transparent pixel(s) filled',download:await png(source),filename:'pdf-studio-enclosed-transparency-fill.png'};
}

export function pngAlphaCounts(data:Uint8ClampedArray){
 if(!data.length||data.length%4)throw Error('No valid PNG pixels were available.');
 const bins=new Uint32Array(256);
 for(let i=3;i<data.length;i+=4)bins[data[i]]++;
 const total=data.length/4;
 return {total,transparent:bins[0],partlyTransparent:total-bins[0]-bins[255],opaque:bins[255],bins:Array.from(bins,(pixels,alpha)=>({alpha,pixels})).filter(x=>x.pixels>0)};
}

export async function pngAlphaHistogram(file:File){
 const source=await decode(file);
 const counts=pngAlphaCounts(source.data);
 const report=JSON.stringify({width:source.width,height:source.height,...counts},null,2)+'\n';
 return {summary:counts.transparent+' transparent · '+counts.partlyTransparent+' partly transparent · '+counts.opaque+' opaque\n\n'+report,download:new Blob([report],{type:'application/json'}),filename:'pdf-studio-png-alpha-histogram.json'};
}

export function alphaWeightedCenter(data:Uint8ClampedArray,width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096||width*height>maxPixels||data.length!==4*width*height)
  throw Error('Use valid PNG dimensions within the local pixel limit.');
 let sum=0,xTotal=0,yTotal=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const alpha=data[4*(y*width+x)+3];
  sum+=alpha;xTotal+=x*alpha;yTotal+=y*alpha;
 }
 return {width,height,alphaWeight:sum,center:sum?{x:Number((xTotal/sum).toFixed(6)),y:Number((yTotal/sum).toFixed(6))}:null};
}
export async function pngAlphaCenter(file:File){
 const source=await decode(file);
 const result=alphaWeightedCenter(source.data,source.width,source.height);
 const report=JSON.stringify(result,null,2)+'\n';
 return {summary:(result.center?'Center: ('+result.center.x+', '+result.center.y+') in zero-based pixel coordinates':'The layer is completely transparent; there is no alpha center.')+'\n\n'+report,download:new Blob([report],{type:'application/json'}),filename:'pdf-studio-png-alpha-center.json'};
}

export function replaceOpaqueRgb(data:Uint8ClampedArray,from:string,to:string){
 if(!data.length||data.length%4)throw Error('No valid PNG pixels were available.');
 const [r,g,b]=parseColor(from),[nr,ng,nb]=parseColor(to);
 let changed=0;
 if(r===nr&&g===ng&&b===nb)return 0;
 for(let i=0;i<data.length;i+=4)if(data[i+3]===255&&data[i]===r&&data[i+1]===g&&data[i+2]===b){
  data[i]=nr;data[i+1]=ng;data[i+2]=nb;changed++;
 }
 return changed;
}
export async function pngReplaceExactRgb(file:File,from:string,to:string){
 const source=await decode(file);
 const changed=replaceOpaqueRgb(source.data,from,to);
 return {summary:source.width+' × '+source.height+' pixels · '+changed+' fully opaque pixel(s) changed',download:await png(source),filename:'pdf-studio-replaced-exact-color.png'};
}

function channelGeometry(data:Uint8ClampedArray,width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096||width*height>maxPixels||data.length!==4*width*height)
  throw Error('Use valid PNG dimensions within the local pixel limit.');
}
export function auditAlphaMirrorPixels(data:Uint8ClampedArray,width:number,height:number,flip:string,tolerance:number){
 channelGeometry(data,width,height);
 if(flip!=='Left / right'&&flip!=='Top / bottom')throw Error('Choose a mirror direction.');
 if(!Number.isInteger(tolerance)||tolerance<0||tolerance>255)throw Error('Use a whole alpha tolerance from 0 to 255.');
 const horizontal=flip==='Left / right';
 let pairs=0,mismatches=0,maxDelta=0,minX=width,minY=height,maxX=-1,maxY=-1;
 for(let y=0;y<(horizontal?height:Math.floor(height/2));y++)for(let x=0;x<(horizontal?Math.floor(width/2):width);x++){
  const mx=horizontal?width-1-x:x,my=horizontal?y:height-1-y;
  const delta=Math.abs(data[4*(y*width+x)+3]-data[4*(my*width+mx)+3]);
  pairs++;maxDelta=Math.max(maxDelta,delta);
  if(delta<=tolerance)continue;
  mismatches++;
  minX=Math.min(minX,x,mx);minY=Math.min(minY,y,my);maxX=Math.max(maxX,x,mx);maxY=Math.max(maxY,y,my);
 }
 return {width,height,mirror:horizontal?'left-right':'top-bottom',tolerance,pairs,mismatches,maxDelta,
  mismatchBounds:mismatches?{left:minX,top:minY,right:maxX,bottom:maxY}:null};
}
export async function pngAlphaMirrorAudit(file:File,flip:string,tolerance:number){
 const input=await decode(file);
 const result=auditAlphaMirrorPixels(input.data,input.width,input.height,flip,tolerance);
 const report=JSON.stringify(result,null,2)+'\n';
 return {summary:result.mismatches+' of '+result.pairs+' reflected pixel pairs exceed tolerance.\n\n'+report,download:new Blob([report],{type:'application/json'}),filename:'pdf-studio-png-alpha-mirror.json'};
}
export function offsetRgbPixels(data:Uint8ClampedArray,width:number,height:number,shifts:readonly [number,number,number]){
 channelGeometry(data,width,height);
 if(!shifts.every(s=>Number.isInteger(s)&&Math.abs(s)<=256))throw Error('Use whole horizontal offsets from −256 to 256.');
 const result=new Uint8ClampedArray(data.length);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const at=4*(y*width+x);result[at+3]=data[at+3];
  if(!result[at+3])continue;
  for(let i=0;i<3;i++){
   const from=x-shifts[i];
   if(from>=0&&from<width)result[at+i]=data[4*(y*width+from)+i];
  }
 }
 return result;
}
export async function pngRgbChannelOffset(file:File,shifts:readonly [number,number,number]){
 const input=await decode(file);
 input.data.set(offsetRgbPixels(input.data,input.width,input.height,shifts));
 return {summary:input.width+' × '+input.height+' pixels · RGB horizontal offsets '+shifts.join(', ')+' px · opacity kept in place',download:await png(input),filename:'pdf-studio-png-rgb-channel-offset.png'};
}

export function fadeAlphaEdge(data:Uint8ClampedArray,w:number,h:number,edge:string,length:number){
 channelGeometry(data,w,h);
 if(!['Left','Right','Top','Bottom'].includes(edge)||!Number.isInteger(length)||length<1||length>4096)
  throw Error('Choose an edge and use a whole fade length from 1 to 4096 pixels.');
 let changed=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const d=edge==='Left'?x:edge==='Right'?w-1-x:edge==='Top'?y:h-1-y;
  if(d>=length)continue;
  const i=4*(y*w+x)+3,a=Math.round(data[i]*d/length);
  if(a!==data[i])changed++;
  data[i]=a;
  if(a===0)data[i-3]=data[i-2]=data[i-1]=0;
 }
 return changed;
}
export async function pngAlphaEdgeFade(file:File,edge:string,length:number){
 const source=await decode(file);
 const changed=fadeAlphaEdge(source.data,source.width,source.height,edge,length);
 return {summary:source.width+' × '+source.height+' pixels · '+changed+' alpha values changed',download:await png(source),filename:'pdf-studio-png-alpha-edge-fade.png'};
}
export function rgbClipCounts(data:Uint8ClampedArray,w:number,h:number,low:number,high:number){
 channelGeometry(data,w,h);
 if(!Number.isInteger(low)||!Number.isInteger(high)||low<0||high>255||low>=high)throw Error('Choose whole thresholds with 0 ≤ low < high ≤ 255.');
 const channels={red:{low:0,high:0},green:{low:0,high:0},blue:{low:0,high:0}};
 const rgb=Object.values(channels);
 let visiblePixels=0;
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  visiblePixels++;
  for(let c=0;c<3;c++){
   const v=data[i+c];
   if(v<=low)rgb[c].low++;
   else if(v>=high)rgb[c].high++;
  }
 }
 return {width:w,height:h,visiblePixels,transparentPixels:w*h-visiblePixels,thresholds:{low,high},channels};
}
export async function pngChannelClippingAudit(file:File,low:number,high:number){
 const source=await decode(file);
 const report=rgbClipCounts(source.data,source.width,source.height,low,high);
 const json=JSON.stringify(report,null,2)+'\n';
 return {summary:report.visiblePixels+' eligible pixels · '+report.transparentPixels+' fully transparent pixels skipped\n\n'+json,download:new Blob([json],{type:'application/json'}),filename:'pdf-studio-png-channel-clipping.json'};
}

export function alphaMorphology(data:Uint8ClampedArray,w:number,h:number,operation:string){
 channelGeometry(data,w,h);
 if(operation!=='Expand'&&operation!=='Contract')throw Error('Choose Expand or Contract.');
 const out=new Uint8ClampedArray(data.length);
 const sample=(x:number,y:number)=>x>=0&&x<w&&y>=0&&y<h?data[4*(y*w+x)+3]:0;
 const reduce=operation==='Expand'?Math.max:Math.min;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)
  out[4*(y*w+x)+3]=reduce(sample(x,y),sample(x-1,y),sample(x+1,y),sample(x,y-1),sample(x,y+1));
 return out;
}
export function lumaAlpha(data:Uint8ClampedArray,w:number,h:number){
 channelGeometry(data,w,h);
 const out=new Uint8ClampedArray(data.length);
 for(let i=0;i<data.length;i+=4)
  out[i+3]=Math.round((2126*data[i]+7152*data[i+1]+722*data[i+2])*data[i+3]/2_550_000);
 return out;
}
export async function pngAlphaMorphology(file:File,operation:string){
 const src=await decode(file);
 const output=new ImageData(alphaMorphology(src.data,src.width,src.height,operation),src.width,src.height);
 return {summary:src.width+' × '+src.height+' pixels · '+operation.toLowerCase()+' by one cross-neighborhood pixel',download:await png(output),filename:'pdf-studio-png-alpha-morphology.png'};
}
export async function pngLumaToAlpha(file:File){
 const src=await decode(file);
 const output=new ImageData(lumaAlpha(src.data,src.width,src.height),src.width,src.height);
 return {summary:src.width+' × '+src.height+' pixels · brightness converted to opacity',download:await png(output),filename:'pdf-studio-png-luma-to-alpha.png'};
}

export function snapThreeColorPalette(data:Uint8ClampedArray,w:number,h:number,palette:readonly string[]){
 channelGeometry(data,w,h);
 if(palette.length!==3||palette.some(c=>!/^#[a-f\d]{6}$/i.test(c))||new Set(palette.map(c=>c.toLowerCase())).size!==3)
  throw Error('Choose three distinct six-digit RGB colors.');
 const colors=palette.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
 const counts=[0,0,0];
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]===0){data.fill(0,i,i+3);continue;}
  let best=0,score=Infinity;
  for(let n=0;n<3;n++){
   const [r,g,b]=colors[n],distance=(r-data[i])**2+(g-data[i+1])**2+(b-data[i+2])**2;
   if(distance<score){best=n;score=distance;}
  }
  data.set(colors[best],i); counts[best]++;
 }
 return counts;
}
export async function pngThreeColorPalette(file:File,palette:readonly string[]){
 const src=await decode(file);
 const counts=snapThreeColorPalette(src.data,src.width,src.height,palette);
 return {summary:src.width+' × '+src.height+' pixels · selected color assignments: '+counts.join(', ')+' · original alpha retained',download:await png(src),filename:'pdf-studio-png-three-color-palette.png'};
}

export function duplicatePngScanlines(data:Uint8ClampedArray,width:number,height:number,direction:string){
 channelGeometry(data,width,height);
 if(direction!=='Rows'&&direction!=='Columns')throw Error('Choose Rows or Columns.');
 const rows=direction==='Rows',lines=rows?height:width,length=rows?width:height;
 const groups:{first:number;last:number;lines:number}[]=[];
 let first=0;
 const append=(last:number)=>{if(last>first)groups.push({first,last,lines:last-first+1});};
 for(let line=1;line<lines;line++){
  let equal=true;
  for(let i=0;i<length;i++){
   const at=4*(rows?line*width+i:i*width+line),prev=at-4*(rows?width:1);
   if(data[prev+3]!==data[at+3]||(data[at+3]!==0&&(data[prev]!==data[at]||data[prev+1]!==data[at+1]||data[prev+2]!==data[at+2]))){equal=false;break;}
  }
  if(!equal){append(line-1);first=line;}
 }
 append(lines-1);
 return {width,height,axis:rows?'rows':'columns',groups};
}
export async function pngDuplicateScanlineReport(file:File,direction:string){
 const src=await decode(file);
 const report=duplicatePngScanlines(src.data,src.width,src.height,direction);
 const json=JSON.stringify(report,null,2)+'\n';
 return {summary:report.groups.length+' adjacent repeated '+report.axis+' group(s) · zero-based positions\n\n'+json,download:new Blob([json],{type:'application/json'}),filename:'pdf-studio-png-duplicate-scanline.json'};
}

export function samplePngAxis(data:Uint8ClampedArray,width:number,height:number,direction:string,line:number,start:number,end:number){
 channelGeometry(data,width,height);
 if(direction!=='Row'&&direction!=='Column')throw Error('Choose Row or Column.');
 const row=direction==='Row',lines=row?height:width,length=row?width:height;
 if(![line,start,end].every(Number.isInteger)||line<0||line>=lines||start<0||end<start||end>=length||end-start>=256)
  throw Error('Use in-image zero-based coordinates and select up to 256 pixels, inclusive.');
 const pixels=[];
 for(let i=start;i<=end;i++){
  const x=row?i:line,y=row?line:i,k=4*(y*width+x),a=data[k+3];
  pixels.push({x,y,r:a?data[k]:0,g:a?data[k+1]:0,b:a?data[k+2]:0,a});
 }
 return {width,height,pixels};
}
export async function pngPixelLineSampler(file:File,direction:string,line:number,start:number,end:number){
 const src=await decode(file);
 const report=samplePngAxis(src.data,src.width,src.height,direction,line,start,end);
 const json=JSON.stringify(report,null,2)+'\n';
 return {summary:report.pixels.length+' pixel(s) sampled · decoded RGBA values\n\n'+json,download:new Blob([json],{type:'application/json'}),filename:'pdf-studio-png-pixel-line.json'};
}

const b22ReliefDirections:Readonly<Record<string,readonly[number,number]>>={
 'Light from left':[1,0],'Light from right':[-1,0],'Light from top':[0,1],'Light from bottom':[0,-1],
};

const b22Luma=(data:Uint8ClampedArray,at:number)=>
 (2126*data[at]+7152*data[at+1]+722*data[at+2])/10000;

export function embossPngPixels(source:Uint8ClampedArray,width:number,height:number,direction:string,strength:number){
 channelGeometry(source,width,height);
 const d=b22ReliefDirections[direction];
 if(!Object.hasOwn(b22ReliefDirections,direction)||!d||!Number.isInteger(strength)||strength<1||strength>200)
  throw Error('Choose a light direction and whole relief strength from 1% to 200%.');
 const [dx,dy]=d, result=new Uint8ClampedArray(source.length);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=4*(y*width+x),alpha=source[i+3];
  if(!alpha)continue;
  const from=4*(Math.max(0,Math.min(height-1,y-dy))*width+Math.max(0,Math.min(width-1,x-dx)));
  const to=4*(Math.max(0,Math.min(height-1,y+dy))*width+Math.max(0,Math.min(width-1,x+dx)));
  const center=b22Luma(source,i),low=source[from+3]?b22Luma(source,from):center,high=source[to+3]?b22Luma(source,to):center;
  const gray=Math.round(128+(high-low)*strength/200);
  result[i]=result[i+1]=result[i+2]=gray;
  result[i+3]=alpha;
 }
 return result;
}

export function solarizePngPixels(data:Uint8ClampedArray,width:number,height:number,threshold:number){
 channelGeometry(data,width,height);
 if(!Number.isInteger(threshold)||threshold<0||threshold>255)throw Error('Use a whole brightness threshold from 0 to 255.');
 let count=0;
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3]){data.fill(0,i,i+3);continue;}
  if(b22Luma(data,i)<threshold)continue;
  data[i]=255-data[i];data[i+1]=255-data[i+1];data[i+2]=255-data[i+2];
  count++;
 }
 return count;
}

export function chromaKeyPngPixels(data:Uint8ClampedArray,width:number,height:number,key:string,tolerance:number,feather:number,spill:number){
 channelGeometry(data,width,height);
 if(key!=='Green screen'&&key!=='Blue screen')throw Error('Choose Green screen or Blue screen.');
 if(!Number.isInteger(tolerance)||tolerance<0||tolerance>240||
    !Number.isInteger(feather)||feather<0||feather>100||
    !Number.isInteger(spill)||spill<0||spill>100)
  throw Error('Use whole tolerances from 0 to 240, feather from 0 to 100, and spill reduction from 0% to 100%.');
 const channel=key==='Green screen'?1:2,alt=channel===1?2:1,cutoff=255-tolerance;
 let cleared=0,softened=0;
 for(let i=0;i<data.length;i+=4){
  const alpha=data[i+3];
  if(!alpha){data.fill(0,i,i+3);continue;}
  const neutral=Math.max(data[i],data[i+alt]);
  const excess=data[i+channel]-neutral;
  if(excess<=0)continue;
  const removal=excess>=cutoff?1:feather?Math.max(0,1-(cutoff-excess)/feather):0;
  if(!removal)continue;
  const nextAlpha=Math.round(alpha*(1-removal));
  if(nextAlpha===0){data.fill(0,i,i+4);cleared++;continue;}
  if(nextAlpha<alpha)softened++;
  data[i+channel]=Math.round(data[i+channel]-excess*removal*spill/100);
  data[i+3]=nextAlpha;
 }
 return {cleared,softened};
}

export async function pngDirectionalEmboss(file:File,direction:string,strength:number){
 const src=await decode(file);
 const result=embossPngPixels(src.data,src.width,src.height,direction,strength);
 const output=new ImageData(result,src.width,src.height);
 return {summary:src.width+' × '+src.height+' pixels · grayscale relief at '+strength+'% · original alpha retained',download:await png(output),filename:'pdf-studio-png-emboss.png'};
}

export async function pngSolarize(file:File,threshold:number){
 const src=await decode(file);
 const count=solarizePngPixels(src.data,src.width,src.height,threshold);
 return {summary:src.width+' × '+src.height+' pixels · '+count+' visible pixel(s) inverted · original alpha retained',download:await png(src),filename:'pdf-studio-png-solarize.png'};
}

export async function pngChromaKey(file:File,key:string,tolerance:number,feather:number,spill:number){
 const src=await decode(file);
 const result=chromaKeyPngPixels(src.data,src.width,src.height,key,tolerance,feather,spill);
 return {summary:src.width+' × '+src.height+' pixels · '+result.cleared+' cleared · '+result.softened+' softened',download:await png(src),filename:'pdf-studio-png-chroma-key.png'};
}

/** White paper with dark graphite where nearby pixels are brighter. */
export function pngPencilPixels(src:Uint8ClampedArray,width:number,height:number,strength:number,baseTone:number){
 channelGeometry(src,width,height);
 if(!Number.isInteger(strength)||strength<1||strength>400||!Number.isInteger(baseTone)||baseTone<0||baseTone>100)
  throw Error('Use graphite strength from 1% to 400% and paper shading from 0% to 100%.');
 const total=width*height,luma=new Uint8Array(total),out=new Uint8ClampedArray(src.length);
 for(let i=0;i<total;i++)luma[i]=Math.round((54*src[i*4]+183*src[i*4+1]+19*src[i*4+2])/256);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x,j=i*4,a=src[j+3]; if(!a)continue;
  let sum=0,weight=0;
  for(let yy=Math.max(0,y-1);yy<=Math.min(height-1,y+1);yy++)
   for(let xx=Math.max(0,x-1);xx<=Math.min(width-1,x+1);xx++){
    const k=yy*width+xx,alpha=src[k*4+3];weight+=alpha;sum+=luma[k]*alpha;
   }
  const shade=Math.round(Math.max(0,255-(255-luma[i])*baseTone/100-Math.max(0,sum/weight-luma[i])*strength/100));
  out[j]=out[j+1]=out[j+2]=shade;out[j+3]=a;
 }
 return out;
}
export async function pngPencilSketch(file:File,strength:number,tone:number){
 const src=await decode(file,1_048_576);
 const out=new ImageData(pngPencilPixels(src.data,src.width,src.height,strength,tone),src.width,src.height);
 return {summary:src.width+' × '+src.height+' pixels · grayscale pencil shades, original alpha retained',download:await png(out),filename:'pdf-studio-png-pencil-sketch.png'};
}

/** Circle coverage at 4×4 regular subpixel centers; retains source-size sampling. */
export function pngCirclePixels(src:Uint8ClampedArray,width:number,height:number,side:number,horizontal:number,vertical:number){
 channelGeometry(src,width,height);
 if(!Number.isInteger(side)||side<2||side>Math.min(width,height,2048))
  throw Error('Use a diameter between 2 and the shorter image side (maximum 2,048 pixels).');
 if([horizontal,vertical].some(p=>!Number.isInteger(p)||p<0||p>100))
  throw Error('Use framing positions from 0% to 100%.');
 const left=Math.round((width-side)*horizontal/100),top=Math.round((height-side)*vertical/100);
 const data=new Uint8ClampedArray(side*side*4),r=side/2;
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const dist=Math.hypot(x+.5-r,y+.5-r);
  let count=dist<=r-Math.SQRT1_2?16:0;
  if(!count&&dist<r+Math.SQRT1_2)
   for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++)
    if((x+(sx+.5)/4-r)**2+(y+(sy+.5)/4-r)**2<=r*r)count++;
  if(!count)continue;
  const from=((top+y)*width+left+x)*4,to=(y*side+x)*4;
  const alpha=Math.round(src[from+3]*count/16); if(!alpha)continue;
  data.set(src.subarray(from,from+3),to);data[to+3]=alpha;
 }
 return {data,left,top};
}
export async function pngCircleAvatar(file:File,side:number,horizontal:number,vertical:number){
 const src=await decode(file);
 side=side===0?Math.min(src.width,src.height,2048):side;
 const {data,left,top}=pngCirclePixels(src.data,src.width,src.height,side,horizontal,vertical);
 return {summary:side+' × '+side+' pixels · source starts at x '+left+', y '+top+' (zero-based) · transparent corners',download:await png(new ImageData(data,side,side)),filename:'pdf-studio-png-circle-avatar.png'};
}

export function pngStitchPixels(a:Uint8ClampedArray,aw:number,ah:number,b:Uint8ClampedArray,bw:number,bh:number,direction:string,align:string,gap:number){
 channelGeometry(a,aw,ah);channelGeometry(b,bw,bh);
 if(direction!=='Side by side'&&direction!=='Top to bottom')throw Error('Choose a stitching direction.');
 if(!['Start','Center','End'].includes(align)||!Number.isInteger(gap)||gap<0||gap>512)
  throw Error('Choose an alignment and a gap between 0 and 512 pixels.');
 const horizontal=direction==='Side by side';
 const width=horizontal?aw+gap+bw:Math.max(aw,bw),height=horizontal?Math.max(ah,bh):ah+gap+bh;
 if(width>4096||height>4096||width*height>maxPixels)throw Error('The combined image must fit within 4,096 pixels per side and 4,194,304 pixels total.');
 const offset=(extra:number)=>align==='End'?extra:align==='Center'?Math.floor(extra/2):0;
 const data=new Uint8ClampedArray(width*height*4);
 function paste(src:Uint8ClampedArray,w:number,h:number,left:number,top:number){
  for(let y=0;y<h;y++)data.set(src.subarray(y*w*4,(y+1)*w*4),((top+y)*width+left)*4);
 }
 paste(a,aw,ah,horizontal?0:offset(width-aw),horizontal?offset(height-ah):0);
 paste(b,bw,bh,horizontal?aw+gap:offset(width-bw),horizontal?offset(height-bh):ah+gap);
 return {data,width,height};
}
export async function stitchPngPair(first:File,second:File,direction:string,align:string,gap:number){
 const a=await decode(first),b=await decode(second);
 const {data,width,height}=pngStitchPixels(a.data,a.width,a.height,b.data,b.width,b.height,direction,align,gap);
 return {summary:width+' × '+height+' pixels · two PNGs at original scale · '+gap+' px transparent gap',download:await png(new ImageData(data,width,height)),filename:'pdf-studio-stitch-two-pngs.png'};
}

const b25MaxPixels=2_097_152;
function b25PixelShape(data:Uint8ClampedArray,w:number,h:number){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>4096||h>4096||w*h>b25MaxPixels||data.length!==w*h*4)
  throw Error('Use a still PNG with at most 2,097,152 pixels and 4,096 pixels per side.');
}
function b25Match(a:Uint8ClampedArray,b:Uint8ClampedArray,w:number,h:number){
 b25PixelShape(a,w,h);
 if(a.length!==b.length)throw Error('Choose two PNGs with the same width and height.');
}
export function redCyanComparisonPixels(a:Uint8ClampedArray,b:Uint8ClampedArray,w:number,h:number){
 b25Match(a,b,w,h);
 const data=new Uint8ClampedArray(a.length);
 let red=0,cyan=0;
 for(let i=0;i<a.length;i+=4){
  const r=a[i],c=b[i];
  if(a[i+3]!==255||b[i+3]!==255||r!==a[i+1]||r!==a[i+2]||c!==b[i+1]||c!==b[i+2])
   throw Error('Choose two opaque grayscale PNGs: every pixel needs equal red, green and blue values and no transparency.');
  data[i]=r;data[i+1]=data[i+2]=c;data[i+3]=255;
  if(r>c)red++;else if(c>r)cyan++;
 }
 return {data,red,cyan};
}
export function alphaDifferencePixels(a:Uint8ClampedArray,b:Uint8ClampedArray,w:number,h:number){
 b25Match(a,b,w,h);
 const data=new Uint8ClampedArray(a.length);
 let increased=0,decreased=0,max=0;
 for(let i=0;i<a.length;i+=4){
  const delta=b[i+3]-a[i+3],v=Math.abs(delta);
  data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
  if(delta>0)increased++;else if(delta<0)decreased++;
  max=Math.max(v,max);
 }
 return {data,increased,decreased,max};
}
const seamDirections=['Left and right','Top and bottom','Both axes'] as const;
export function equalizePngSeams(input:Uint8ClampedArray,w:number,h:number,axis:string,band:number){
 b25PixelShape(input,w,h);
 if(!seamDirections.some(x=>x===axis))throw Error('Choose which pair of edges to blend.');
 const horizontal=axis!=='Top and bottom',vertical=axis!=='Left and right';
 const maxBand=Math.min(128,horizontal?Math.floor(w/2):128,vertical?Math.floor(h/2):128);
 if(!Number.isInteger(band)||band<1||band>maxBand)throw Error('Blend width must be 1–128 px and no more than half of each selected dimension.');
 const data=new Uint8ClampedArray(input),ap=[0,0,0,0],bp=[0,0,0,0];
 function blend(a:number,b:number,d:number){
  for(let k=0;k<4;k++){ap[k]=data[a+k];bp[k]=data[b+k];}
  // Use alpha-weighted color so transparent margins cannot introduce dark halos.
  const other=band-d,keep=2*band-other;
  function write(i:number,first:number[],second:number[]){
   const wa=first[3]*keep,wb=second[3]*other,alpha=wa+wb;
   data[i+3]=Math.round(alpha/(2*band));
   for(let c=0;c<3;c++)data[i+c]=data[i+3]?Math.round((first[c]*wa+second[c]*wb)/alpha):0;
  }
  write(a,ap,bp);write(b,bp,ap);
 }
 if(horizontal)for(let y=0;y<h;y++)for(let d=0;d<band;d++)blend(4*(w*y+d),4*(w*y+w-1-d),d);
 if(vertical)for(let x=0;x<w;x++)for(let d=0;d<band;d++)blend(4*(w*d+x),4*(w*(h-1-d)+x),d);
 return data;
}
async function b25Pair(first:File,second:File){
 const a=await decode(first,b25MaxPixels),b=await decode(second,b25MaxPixels);
 if(a.width!==b.width||a.height!==b.height)throw Error('Choose two PNGs with the same width and height.');
 return [a,b] as const;
}
export async function makeRedCyanComparison(first:File,second:File){
 const [a,b]=await b25Pair(first,second),{width:w,height:h}=a;
 const r=redCyanComparisonPixels(a.data,b.data,w,h);
 return {summary:w+' × '+h+' · first brighter at '+r.red+' pixels · second brighter at '+r.cyan+' pixels · equal at '+(w*h-r.red-r.cyan)+' pixels',
  download:await png(new ImageData(r.data,w,h)),filename:'pdf-studio-png-red-cyan-comparison.png'};
}
export async function makeAlphaDifference(first:File,second:File){
 const [a,b]=await b25Pair(first,second),{width:w,height:h}=a;
 const r=alphaDifferencePixels(a.data,b.data,w,h);
 return {summary:w+' × '+h+' · alpha increased at '+r.increased+' pixels · decreased at '+r.decreased+' pixels · maximum difference '+r.max+' / 255',
  download:await png(new ImageData(r.data,w,h)),filename:'pdf-studio-png-alpha-difference-map.png'};
}
export async function makeWhiteKnockout(file:File,minimum:number){
 const image=await decode(file),{whiteKnockout}=await import('./raster-b26.ts');
 const {output,removed}=whiteKnockout(image.data,minimum);
 return {summary:image.width+' × '+image.height+' pixels · '+removed+' visible pixels cleared',download:await png(new ImageData(output,image.width,image.height)),filename:'pdf-studio-png-white-knockout.png'};
}
export async function makeOrderedGray(file:File,levels:number){
 const image=await decode(file),{orderedGray}=await import('./raster-b26.ts');
 return {summary:image.width+' × '+image.height+' pixels · '+levels+' gray levels · ordered 4 × 4 pattern',download:await png(new ImageData(orderedGray(image.data,image.width,levels),image.width,image.height)),filename:'pdf-studio-png-ordered-dither.png'};
}
export async function makePngFrameGif(files:File[],delay:number,mode:string,matte:string){
 const {gifRecipe,gifMatte}=await import('./raster-b26.ts');
 const recipe=gifRecipe(files.length,delay,mode);
 const {gifWorker}=await import('./lab-gif.ts');
 const controller=new AbortController(),encoder=gifWorker(controller.signal);
 const timer=window.setTimeout(()=>controller.abort(),25_000);
 let width=0,height=0;
 try{
  await encoder.start();
  for(const file of files){
   controller.signal.throwIfAborted();
   const frame=await decode(file,262144);
   if(frame.width>512||frame.height>512)throw Error('Use frames of at most 512 pixels on each side.');
   if(width&&(frame.width!==width||frame.height!==height))throw Error('All PNG frames must be the same size.');
   width=frame.width;height=frame.height;
   await encoder.frame(gifMatte(frame.data,matte),width,height,recipe.delay,recipe.loop);
  }
  return {summary:width+' × '+height+' pixels · '+files.length+' frames · '+recipe.delay+' ms each · '+mode,download:await encoder.finish(),filename:'pdf-studio-png-frames-to-gif.gif'};
 }finally{clearTimeout(timer);encoder.close();}
}

export async function makeSeamEqualizedPng(file:File,axis:string,band:number){
 const a=await decode(file,b25MaxPixels),{width:w,height:h}=a;
 const data=equalizePngSeams(a.data,w,h,axis,band);
 return {summary:w+' × '+h+' · '+axis+' · blended '+band+' px inward from each chosen edge',
  download:await png(new ImageData(data,w,h)),filename:'pdf-studio-png-seam-equalizer.png'};
}

export async function makeAdaptiveB27(file:File,radius:number,contrast:number){
 const src=await decode(file),{adaptiveThreshold}=await import('./raster-b27.ts');
 const r=adaptiveThreshold(src.data,src.width,src.height,radius,contrast);
 return {summary:src.width+' × '+src.height+' pixels · '+r.dark+' dark pixels',download:await png(new ImageData(r.output,src.width,src.height)),filename:'pdf-studio-png-adaptive-threshold.png'};
}
export async function makeCropMarksB27(file:File,length:number,gap:number,color:string){
 const src=await decode(file),{cropMarks}=await import('./raster-b27.ts');
 const r=cropMarks(src.data,src.width,src.height,length,gap,color);
 return {summary:r.width+' × '+r.height+' pixels · '+r.pad+' px margin per side',download:await png(new ImageData(r.output,r.width,r.height)),filename:'pdf-studio-png-crop-marks.png'};
}
export async function makeShadowLayerB27(file:File,blur:number,x:number,y:number,opacity:number,color:string){
 const src=await decode(file),{shadowLayer}=await import('./raster-b27.ts');
 const r=shadowLayer(src.data,src.width,src.height,blur,x,y,opacity,color);
 return {summary:r.width+' × '+r.height+' pixels · source placement: x '+r.sourceX+', y '+r.sourceY+' (zero-based)',download:await png(new ImageData(r.output,r.width,r.height)),filename:'pdf-studio-png-shadow-layer.png'};
}
