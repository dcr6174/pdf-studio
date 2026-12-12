const maxPixels=4_194_304;
function bounded(n:number,lo:number,hi:number,label:string){
 if(!Number.isInteger(n)||n<lo||n>hi)throw Error(label+' must be a whole number from '+lo+' to '+hi+'.');
 return n;
}
function size(w:number,h:number){
 if(w<1||h<1||w>4096||h>4096||w*h>maxPixels)throw Error('Keep the result within 4,096 pixels per side and 4,194,304 pixels.');
}
function source(input:Uint8ClampedArray,w:number,h:number){
 size(w,h);
 if(!Number.isInteger(w)||!Number.isInteger(h)||input.length!==w*h*4)throw Error('Use a valid still PNG.');
}
function integral(w:number,h:number,pixel:(i:number)=>number){
 const stride=w+1,table=new Float64Array(stride*(h+1));
 for(let y=0;y<h;y++){
  let row=0;
  for(let x=0;x<w;x++){
   row+=pixel(y*w+x);
   table[(y+1)*stride+x+1]=table[y*stride+x+1]+row;
  }
 }
 return (x0:number,y0:number,x1:number,y1:number)=>
  table[y1*stride+x1]-table[y0*stride+x1]-table[y1*stride+x0]+table[y0*stride+x0];
}
export function adaptiveThreshold(input:Uint8ClampedArray,w:number,h:number,radius:number,contrast:number){
 source(input,w,h);bounded(radius,1,96,'Local radius');bounded(contrast,0,64,'Minimum contrast');
 const luminance=new Uint8Array(w*h);
 for(let i=0;i<luminance.length;i++){
  const p=i*4;
  luminance[i]=Math.round((2126*input[p]+7152*input[p+1]+722*input[p+2])/10000);
 }
 const weighted=integral(w,h,i=>luminance[i]*input[i*4+3]);
 const alpha=integral(w,h,i=>input[i*4+3]);
 const output=input.slice();let dark=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,p=i*4;
  if(!input[p+3])continue;
  const a=Math.max(0,x-radius),b=Math.max(0,y-radius),c=Math.min(w,x+radius+1),d=Math.min(h,y+radius+1);
  const coverage=alpha(a,b,c,d);
  const ink=(luminance[i]+contrast)*coverage<weighted(a,b,c,d);
  output[p]=output[p+1]=output[p+2]=ink?0:255;
  if(ink)dark++;
 }
 return {output,dark};
}
function rgb(value:string){
 if(!/^#[0-9a-f]{6}$/i.test(value))throw Error('Choose a six-digit RGB color.');
 return [1,3,5].map(i=>Number.parseInt(value.slice(i,i+2),16));
}
export function cropMarks(input:Uint8ClampedArray,w:number,h:number,length:number,gap:number,color:string){
 source(input,w,h);bounded(length,1,128,'Mark length');bounded(gap,0,128,'Gap');
 const ink=rgb(color),pad=length+gap,width=w+2*pad,height=h+2*pad;
 size(width,height);
 const output=new Uint8ClampedArray(width*height*4).fill(255);
 for(let y=0;y<h;y++)output.set(input.subarray(y*w*4,(y+1)*w*4),((pad+y)*width+pad)*4);
 const mark=(x:number,y:number)=>output.set(ink,(y*width+x)*4);
 for(let n=0;n<length;n++){
  for(const y of [pad,pad+h-1]){mark(n,y);mark(width-1-n,y);}
  for(const x of [pad,pad+w-1]){mark(x,n);mark(x,height-1-n);}
 }
 return {output,width,height,pad};
}
export function shadowLayer(input:Uint8ClampedArray,w:number,h:number,blur:number,x:number,y:number,opacity:number,color:string){
 source(input,w,h);
 bounded(blur,0,64,'Blur radius');bounded(x,-128,128,'Horizontal offset');bounded(y,-128,128,'Vertical offset');bounded(opacity,1,100,'Opacity');
 const tint=rgb(color),width=w+blur*2+Math.abs(x),height=h+blur*2+Math.abs(y);
 size(width,height);
 const offsetX=blur+Math.max(0,x),offsetY=blur+Math.max(0,y),area=(2*blur+1)**2;
 const alpha=integral(w,h,i=>input[i*4+3]),output=new Uint8ClampedArray(width*height*4);
 for(let yy=0;yy<height;yy++)for(let xx=0;xx<width;xx++){
  const sx=xx-offsetX,sy=yy-offsetY;
  const x1=Math.max(0,sx-blur),y1=Math.max(0,sy-blur),x2=Math.min(w,sx+blur+1),y2=Math.min(h,sy+blur+1);
  if(x2<=x1||y2<=y1)continue;
  const a=Math.round(alpha(x1,y1,x2,y2)*opacity/(area*100));
  if(a){const p=(yy*width+xx)*4;output[p]=tint[0];output[p+1]=tint[1];output[p+2]=tint[2];output[p+3]=a;}
 }
 return {output,width,height,sourceX:blur+Math.max(0,-x),sourceY:blur+Math.max(0,-y)};
}
