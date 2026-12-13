export function describeCamera(width: number,height: number,frameRate?: number) {
 if (![width,height].every(v=>Number.isInteger(v)&&v>0&&v<=32768)) return null;
 let a=width,b=height;
 while(b){[a,b]=[b,a%b];}
 return {resolution:`${width} × ${height}`, ratio:`${width/a}:${height/a}`, pixels:width*height,
  rate:frameRate!==undefined&&Number.isFinite(frameRate)&&frameRate>0&&frameRate<=1000?Math.round(frameRate*100)/100:null};
}
