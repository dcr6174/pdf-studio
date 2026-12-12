import {encodeRgba} from './b35-raster-archive.ts';
import {openBoundedRgbPng} from './raster-b38.ts';

type Raster = {width:number;height:number;data:Uint8Array};
type Color = [number,number,number];

function whole(n:number,min:number,max:number,label:string){
 if(!Number.isInteger(n)||n<min||n>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
}

export function thinAlpha(src:Raster,threshold:number){
 whole(threshold,1,255,'Alpha threshold');
 if(src.width>384||src.height>384)throw Error('Use a skeleton source up to 384 pixels per side.');
 const {width:w,height:h,data}=src,stride=w+2;
 // Leave a one-pixel transparent frame so edge-touching strokes can thin.
 const mask=new Uint8Array(stride*(h+2)),pending=new Uint32Array(w*h);
 let before=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const value=Number(data[(y*w+x)*4+3]>=threshold);
  mask[(y+1)*stride+x+1]=value;before+=value;
 }
 if(!before)throw Error('No pixels reached the alpha threshold. Lower it or choose another PNG.');
 const n=new Uint8Array(8);
 let remaining=before,settled=false;
 for(let pass=0;pass<192&&!settled;pass++){
  settled=true;
  for(let stage=0;stage<2;stage++){
   let len=0;
   for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){
    const i=y*stride+x;
    if(!mask[i])continue;
    n[0]=mask[i-stride];n[1]=mask[i-stride+1];n[2]=mask[i+1];n[3]=mask[i+stride+1];
    n[4]=mask[i+stride];n[5]=mask[i+stride-1];n[6]=mask[i-1];n[7]=mask[i-stride-1];
    const degree=n[0]+n[1]+n[2]+n[3]+n[4]+n[5]+n[6]+n[7];
    if(degree<2||degree>6)continue;
    // Zhang–Suen alternating octant constraints.
    if(stage===0?(n[0]&&n[2]&&n[4])||(n[2]&&n[4]&&n[6]):(n[0]&&n[2]&&n[6])||(n[0]&&n[4]&&n[6]))continue;
    let transitions=0;
    for(let k=0;k<8;k++)transitions+=Number(!n[k]&&!!n[(k+1)%8]);
    if(transitions===1)pending[len++]=i;
   }
   if(len)settled=false;
   remaining-=len;
   for(let j=0;j<len;j++)mask[pending[j]]=0;
  }
 }
 if(!settled)throw Error('This mask did not finish thinning within the iteration limit. Try a smaller or simpler mask.');
 if(!remaining)throw Error('The input shape vanished while thinning. Try a wider or longer source stroke.');
 const out=new Uint8Array(data.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(mask[(y+1)*stride+x+1])out.fill(255,(y*w+x)*4,(y*w+x+1)*4);
 }
 return {out,before,remaining};
}

export function twirlPixels(src:Raster,cx:number,cy:number,radius:number,degrees:number){
 const {width:w,height:h,data}=src;
 whole(cx,0,w-1,'Center X');whole(cy,0,h-1,'Center Y');
 whole(radius,1,768,'Radius');whole(degrees,-720,720,'Angle');
 const radiusSquared=radius*radius,turn=degrees*Math.PI/180;
 const out=new Uint8Array(data);
 for(let y=Math.max(0,cy-radius);y<=Math.min(h-1,cy+radius);y++)
  for(let x=Math.max(0,cx-radius);x<=Math.min(w-1,cx+radius);x++){
   const dx=x-cx,dy=y-cy,d2=dx*dx+dy*dy;
   if(d2>=radiusSquared||d2===0)continue;
   // Inverse sample preserves the target footprint; angle falls off to zero at the rim.
   const angle=-turn*(1-Math.sqrt(d2)/radius),c=Math.cos(angle),s=Math.sin(angle);
   const fromX=Math.round(cx+c*dx-s*dy),fromY=Math.round(cy+s*dx+c*dy),target=(y*w+x)*4;
   if(fromX<0||fromX>=w||fromY<0||fromY>=h)out.fill(0,target,target+4);
   else{
    const p=(fromY*w+fromX)*4;
    out.set(data.subarray(p,p+4),target);
   }
  }
 return out;
}

export function parseFogColor(raw:string):Color{
 if(!/^#[0-9a-f]{6}$/i.test(raw))throw Error('Enter a fog color as #RRGGBB.');
 return [1,3,5].map(i=>parseInt(raw.slice(i,i+2),16)) as Color;
}

export function depthFog(src:Raster,depth:Raster,color:Color,strength:number,far:string){
 whole(strength,0,100,'Maximum fog');
 if(far!=='White'&&far!=='Black')throw Error('Choose white or black for distant areas.');
 if(src.width!==depth.width||src.height!==depth.height)throw Error('The scene and depth PNGs must have identical dimensions.');
 const out=new Uint8Array(src.data);
 for(let i=0;i<out.length;i+=4){
  const d=depth.data[i];
  if(d!==depth.data[i+1]||d!==depth.data[i+2]||depth.data[i+3]!==255)throw Error('The depth PNG must be opaque and have equal red, green and blue values at every pixel.');
  if(out[i+3]===0)continue;
  const weight=(far==='White'?d:255-d)*strength;
  for(let c=0;c<3;c++)out[i+c]=Math.round((out[i+c]*(25500-weight)+color[c]*weight)/25500);
 }
 return out;
}

async function png(src:Raster,out:Uint8Array,name:string,summary:string){
 return {summary,download:new Blob([await encodeRgba(src.width,src.height,out)],{type:'image/png'}),filename:'pdf-studio-'+name+'.png'};
}
export async function makeSkeleton(file:File,threshold:number){
 const src=await openBoundedRgbPng(file),r=thinAlpha(src,threshold);
 return png(src,r.out,'alpha-skeleton',r.remaining+' centerline pixel(s) from '+r.before+' above threshold · transparent background.');
}
export async function makeTwirl(file:File,x:number,y:number,radius:number,angle:number){
 const src=await openBoundedRgbPng(file),out=twirlPixels(src,x,y,radius,angle);
 return png(src,out,'radial-twirl',src.width+' × '+src.height+' PNG · '+angle+'° at the center, tapering to no rotation at the '+radius+' px rim.');
}
export async function makeDepthFog(source:File,depthFile:File,rawColor:string,strength:number,far:string){
 const color=parseFogColor(rawColor),[src,depth]=await Promise.all([openBoundedRgbPng(source),openBoundedRgbPng(depthFile,true)]);
 return png(src,depthFog(src,depth,color,strength,far),'depth-fog',src.width+' × '+src.height+' PNG · up to '+strength+'% fog where the depth image is '+far.toLowerCase()+'. Scene opacity is unchanged.');
}
