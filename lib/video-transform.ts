import {clipDimensions} from './video-trim-engine.ts';

export type VideoTransform={x:number;y:number;sourceWidth:number;sourceHeight:number;width:number;height:number;rotation:0|90|180|270};
export function planVideoTransform(slug:string,width:number,height:number,values:Record<string,string>):VideoTransform{
 if(![width,height].every(n=>Number.isSafeInteger(n)&&n>=2))throw Error('Video dimensions need at least two pixels per edge.');
 const integer=(key:string,min:number,max:number)=>{
  const raw=values[key]?.trim(),n=Number(raw);
  if(!raw||!/^\d+$/.test(raw)||!Number.isSafeInteger(n)||n<min||n>max)throw Error('Enter a whole value for '+key+' from '+min+' to '+max+'.');
  return n;
 };
 let x=0,y=0,sourceWidth=width,sourceHeight=height,rotation:VideoTransform['rotation']=0,longest=1280;
 if(slug==='video-rotate'){
  const angle=integer('clockwise rotation',90,270);
  if(angle!==90&&angle!==180&&angle!==270)throw Error('Choose 90, 180 or 270 degrees clockwise.');
  rotation=angle;
 }else if(slug==='video-crop'){
  x=integer('left',0,width-2);y=integer('top',0,height-2);
  sourceWidth=width-x-integer('right',0,width-2);
  sourceHeight=height-y-integer('bottom',0,height-2);
  if(sourceWidth<2||sourceHeight<2)throw Error('The crop must leave at least two pixels per edge.');
 }else if(slug==='video-resize')longest=integer('longest edge',32,1280);
 else throw Error('Unknown video transform.');
 const swap=rotation===90||rotation===270;
 const size=clipDimensions(swap?sourceHeight:sourceWidth,swap?sourceWidth:sourceHeight,longest);
 return {x,y,sourceWidth,sourceHeight,rotation,...size};
}
export function paintVideoTransform(ctx:CanvasRenderingContext2D,video:HTMLVideoElement,plan:VideoTransform){
 const {x,y,sourceWidth,sourceHeight,width,height,rotation}=plan;
 ctx.save();
 try{
  const swap=rotation===90||rotation===270;
  if(rotation===90)ctx.setTransform(0,1,-1,0,width,0);
  if(rotation===180)ctx.setTransform(-1,0,0,-1,width,height);
  if(rotation===270)ctx.setTransform(0,-1,1,0,0,height);
  ctx.drawImage(video,x,y,sourceWidth,sourceHeight,0,0,swap?height:width,swap?width:height);
 }finally{ctx.restore();}
}
