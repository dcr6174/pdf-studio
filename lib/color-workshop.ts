type Rgb=[number,number,number];
export type Swatch={hex:string;label:string;share?:number};
const hex=(rgb:Rgb)=>'#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
export const schemes=['Complementary','Analogous','Triadic','Split complementary','Tetradic'] as const;
export type Scheme=typeof schemes[number];
const shifts:Record<Scheme,number[]>={
 Complementary:[0,180],Analogous:[0,-30,30],Triadic:[0,120,240],
 'Split complementary':[0,150,210],Tetradic:[0,60,180,240],
};
export function colorHarmony(input:string,scheme:Scheme){
 const m=/^#?([\da-f]{3}|[\da-f]{6})$/i.exec(input.trim());
 if(!m)throw Error('Enter a three- or six-digit HEX color, such as #336699.');
 if(!schemes.includes(scheme))throw Error('Choose one of the listed color harmonies.');
 const raw=m[1].toLowerCase(),value=raw.length===3?[...raw].map(c=>c+c).join(''):raw;
 const channels=[0,2,4].map(i=>parseInt(value.slice(i,i+2),16)) as Rgb;
 const [r,g,b]=channels.map(v=>v/255),lo=Math.min(r,g,b),hi=Math.max(r,g,b),span=hi-lo;
 const l=(hi+lo)/2,s=span===0?0:span/(1-Math.abs(2*l-1));
 if(span===0)throw Error('A gray has no hue to rotate. Choose a color with unequal RGB channels.');
 const h=60*(hi===r?(g-b)/span:hi===g?(b-r)/span+2:(r-g)/span+4);
 return shifts[scheme].map((shift,i):Swatch=>{
  const rotated=((h+shift)%360+360)%360,c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((rotated/60)%2-1)),m=l-c/2;
  const rgb=([[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]] as Rgb[])[Math.floor(rotated/60)];
  return {hex:i===0?'#'+value:hex(rgb.map(n=>255*(n+m)) as Rgb),label:i===0?'Base color':(shift>0?'+':'')+shift+'° hue'};
 });
}
export function imageSwatches(data:Uint8ClampedArray,limit:number):Swatch[]{
 if(!data.length||data.length%4||data.length>256*256*4||![3,5,8].includes(limit))throw Error('Invalid palette sample.');
 const bins=new Map<number,{n:number;rgb:Rgb}>();
 let included=0;
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]<128)continue;
  const [r,g,b]=[data[i],data[i+1],data[i+2]],key=((r>>4)<<8)|((g>>4)<<4)|(b>>4);
  const bucket=bins.get(key)??{n:0,rgb:[0,0,0]};
  bucket.n++;bucket.rgb[0]+=r;bucket.rgb[1]+=g;bucket.rgb[2]+=b;bins.set(key,bucket);included++;
 }
 if(!included)throw Error('No sampled pixels meet 50% opacity. Use artwork with visible pixels or a smaller image.');
 return [...bins].sort((a,b)=>b[1].n-a[1].n||a[0]-b[0]).slice(0,limit).map(([,v],i)=>({hex:hex(v.rgb.map(sum=>sum/v.n) as Rgb),label:'Color '+(i+1),share:v.n/included*100}));
}
export function paletteCss(swatches:readonly Swatch[]){
 if(!swatches.length||swatches.length>8||swatches.some(v=>!/^#[\da-f]{6}$/.test(v.hex)))throw Error('A palette needs one to eight valid colors.');
 return ':root {\n'+swatches.map((v,i)=>'  --palette-'+(i+1)+': '+v.hex+';').join('\n')+'\n}\n';
}
