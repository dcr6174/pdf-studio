const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5] as const;
const byte=(n:number)=>Number.isInteger(n)&&n>=0&&n<=255;
function check(pixels:Uint8ClampedArray){
 if(!pixels.length||pixels.length%4||pixels.length>16_777_216)throw Error('Use a nonempty RGBA image of at most 4,194,304 pixels.');
}
export function whiteKnockout(input:Uint8ClampedArray,minimum:number){
 check(input);
 if(!byte(minimum)||minimum<180)throw Error('Choose a white cutoff from 180 to 255.');
 const output=input.slice();let removed=0;
 for(let i=0;i<output.length;i+=4){
  if(output[i+3]&&Math.min(output[i],output[i+1],output[i+2])>=minimum){
   output.fill(0,i,i+4);removed++;
  }
 }
 return {output,removed};
}
export function orderedGray(input:Uint8ClampedArray,width:number,levels:number){
 check(input);
 if(!Number.isInteger(width)||width<1||width>4096||input.length%(width*4))throw Error('Choose a valid still image.');
 if(!Number.isInteger(levels)||levels<2||levels>8)throw Error('Choose 2 to 8 gray levels.');
 const output=input.slice();
 for(let p=0;p<input.length/4;p++){
  const i=p*4;if(!output[i+3])continue;
  const q=(2126*input[i]+7152*input[i+1]+722*input[i+2])*(levels-1)/2550000;
  const base=Math.floor(q),x=p%width,y=Math.floor(p/width);
  const gray=Math.round((base+Number(q-base>(bayer[(y%4)*4+x%4]+.5)/16))*255/(levels-1));
  output[i]=output[i+1]=output[i+2]=gray;
 }
 return output;
}
export function gifMatte(input:Uint8ClampedArray,color:string){
 check(input);
 if(!/^#[\da-f]{6}$/i.test(color))throw Error('Choose a six-digit matte color.');
 const target=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 const output=input.slice();
 for(let i=0;i<input.length;i+=4){
  const a=input[i+3];
  for(let k=0;k<3;k++)output[i+k]=Math.round((input[i+k]*a+target[k]*(255-a))/255);
  output[i+3]=255;
 }
 return output;
}
export function gifRecipe(count:number,delay:number,mode:string){
 if(!Number.isInteger(count)||count<2||count>12)throw Error('Choose 2–12 PNG frames.');
 if(!Number.isInteger(delay)||delay<50||delay>3000||delay%10)throw Error('Choose 50–3000 ms per frame in steps of 10 ms.');
 if(mode!=='Loop'&&mode!=='Play once')throw Error('Choose a valid playback mode.');
 return {delay,loop:mode==='Loop'};
}
