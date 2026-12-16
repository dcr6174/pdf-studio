export const angleLimit = 12;
export type SkewReading = {angle:number; state:'detected'|'straight'|'uncertain'|'protected'};
const uncertain:SkewReading={angle:0,state:'uncertain'};

/** Measure the angle that best aligns rows of ink. Page coordinates here are
 * screen coordinates, so a positive correction turns the preview clockwise. */
export function detectSkew({data,width,height}:Pick<ImageData,'data'|'width'|'height'>):SkewReading {
  if(width<80||height<80)return uncertain;
  const marginX=Math.ceil(width*.04),marginY=Math.ceil(height*.04);
  const histogram=new Uint32Array(256);
  const gray=new Uint8Array(width*height);
  let samples=0;
  for(let y=marginY;y<height-marginY;y++)for(let x=marginX;x<width-marginX;x++){
    const i=y*width+x, p=4*i;
    const value=data[p+3]<128?255:(data[p]*77+data[p+1]*150+data[p+2]*29)>>>8;
    gray[i]=value;
    histogram[value]++;
    samples++;
  }
  let paper=255,light=0;
  while(paper>0&&(light+=histogram[paper])<samples*.25)paper--;
  if(paper<120)return uncertain;
  const threshold=paper-Math.max(36,Math.round(paper*.22));
  const dark=histogram.subarray(0,threshold).reduce((a,b)=>a+b,0);
  if(dark<100||dark>samples*.32)return uncertain;
  // Uniform deterministic sampling bounds work even on dense book pages.
  const stride=Math.max(1,Math.ceil(dark/26000));
  const xs=new Float32Array(Math.ceil(dark/stride)),ys=new Float32Array(xs.length);
  let count=0,seen=0;
  for(let y=marginY;y<height-marginY;y++)for(let x=marginX;x<width-marginX;x++){
    if(gray[y*width+x]>=threshold||seen++%stride)continue;
    xs[count]=x-width/2;ys[count++]=y;
  }
  const pad=Math.ceil(width*.13)+2;
  const bins=new Float32Array(height+2*pad);
  function score(angle:number){
    const slope=Math.tan(angle*Math.PI/180);
    bins.fill(0);
    for(let i=0;i<count;i++){
      const y=ys[i]+pad+xs[i]*slope;
      const row=Math.floor(y),fraction=y-row;
      bins[row]+=1-fraction;
      bins[row+1]+=fraction;
    }
    let sum=0;
    for(let j=1;j<bins.length-1;j++){
      // Smooth subpixel sampling noise before measuring line concentration.
      const value=bins[j-1]+2*bins[j]+bins[j+1];
      sum+=value*value;
    }
    return sum;
  }
  const scores=[];
  let best=0,peak=0;
  for(let a=-angleLimit;a<=angleLimit;a+=.5){
    const value=score(a);
    scores.push({angle:a,value});
    if(value>peak){best=a;peak=value;}
  }
  if(Math.abs(best)===angleLimit)return uncertain;
  const runnerUp=Math.max(...scores.filter(s=>Math.abs(s.angle-best)>=2).map(s=>s.value));
  const center=best;
  for(let i=-10;i<=10;i++){
    const a=center+i*.05,value=score(a);
    if(value>peak){best=a;peak=value;}
  }
  if(peak<runnerUp*1.095)return uncertain;
  const angle=Math.round(best*20)/20;
  if(Math.abs(angle)<.15)return {angle:0,state:'straight'};
  return {angle,state:'detected'};
}

/** Uniform fit about the crop center keeps all four corners on the same sheet. */
export function deskewScale(width:number,height:number,angle:number){
  const a=Math.abs(angle)*Math.PI/180;
  return 1/(Math.cos(a)+Math.max(width/height,height/width)*Math.sin(a));
}

export function deskewMatrix(box:{x:number;y:number;width:number;height:number},angle:number){
  const {x,y,width,height}=box, cx=x+width/2,cy=y+height/2;
  if(![x,y,width,height,angle].every(Number.isFinite)||width<=0||height<=0||Math.abs(angle)>angleLimit)
    throw Error('Invalid page dimensions or correction angle.');
  const scale=deskewScale(width,height,angle);
  // PDF user space points up. The page's quarter-turn /Rotate stays untouched.
  const a=-angle*Math.PI/180, c=scale*Math.cos(a),s=scale*Math.sin(a);
  return [c,s,-s,c,cx-c*cx+s*cy,cy-s*cx-c*cy] as const;
}
