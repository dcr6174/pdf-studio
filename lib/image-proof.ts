// End-point coefficients from the authors' supplemental table (severity 1.0).
// Machado, Oliveira & Fernandes (2009), DOI 10.1109/TVCG.2009.113.
const matrices={
 protanopia:[0.152286,1.052583,-0.204868,0.114503,0.786281,0.099216,-0.003882,-0.048116,1.051998],
 deuteranopia:[0.367322,0.860646,-0.227968,0.280085,0.672501,0.047413,-0.011820,0.042940,0.968881],
 tritanopia:[1.255528,-0.076749,-0.178779,-0.078411,0.930809,0.147602,0.004733,0.691367,0.303900],
} as const;
export type VisionModel=keyof typeof matrices;
const linear=Array.from({length:256},(_,n)=>{const s=n/255;return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4;});
function encode(n:number){
 const s=Math.max(0,Math.min(1,n));
 return Math.round(255*(s<=0.0031308?12.92*s:1.055*s**(1/2.4)-0.055));
}
export function simulationSize(w:number,h:number):[number,number]{
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1)throw Error('Image dimensions must be positive.');
 const factor=Math.min(1,800/Math.max(w,h));
 return [Math.max(1,Math.round(w*factor)),Math.max(1,Math.round(h*factor))];
}
export function simulateVision(rgba:Uint8ClampedArray,model:VisionModel){
 if(!Object.hasOwn(matrices,model)||!rgba.length||rgba.length%4||rgba.length>4*800*800)throw Error('Choose a valid preview and vision model.');
 const m=matrices[model],out=new Uint8ClampedArray(rgba.length);
 for(let i=0;i<rgba.length;i+=4){
  const [r,g,b]=[linear[rgba[i]],linear[rgba[i+1]],linear[rgba[i+2]]];
  out[i]=encode(m[0]*r+m[1]*g+m[2]*b);out[i+1]=encode(m[3]*r+m[4]*g+m[5]*b);out[i+2]=encode(m[6]*r+m[7]*g+m[8]*b);
  out[i+3]=rgba[i+3];
 }
 return out;
}
export function asciiSize(w:number,h:number,columns:number):[number,number]{
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||![24,48,72,96].includes(columns))throw Error('Choose a valid image and column width.');
 return [columns,Math.min(120,Math.max(1,Math.round(h/w*columns/2)))];
}
const ramp='@%#*+=-:. ';
export function imageAscii(rgba:Uint8ClampedArray,columns:number,rows:number,lightOnDark:boolean){
 if(!Number.isSafeInteger(columns)||!Number.isSafeInteger(rows)||columns<1||columns>96||rows<1||rows>120||rgba.length!==columns*rows*4)throw Error('Image does not fit the text grid.');
 const out=[];
 for(let y=0;y<rows;y++){
  let line='';
  for(let x=0;x<columns;x++){
   const i=(y*columns+x)*4,alpha=rgba[i+3]/255;
   const luma=(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2])/255;
   const tone=lightOnDark?1-luma*alpha:luma*alpha+1-alpha;
   line+=ramp[Math.round(tone*9)];
  }
  out.push(line);
 }
 return out.join('\n')+'\n';
}
