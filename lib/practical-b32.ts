export const practicalB32Slugs=['css-keyframe-timeline','coordinate-polygon-measurements','translucent-text-contrast'] as const;
type Slug=typeof practicalB32Slugs[number];
export const isPracticalB32=(s:string):s is Slug=>(practicalB32Slugs as readonly string[]).includes(s);
export const timelineSample='0, 0, 0, 1\n30, 1, 0, 1\n100, 0, 0, 1';
export const polygonSample='0, 0\n6, 0\n0, 3';
const units=(s:string,min:number,max:number)=>{if(!/^-?\d{1,8}(?:\.\d{1,4})?$/.test(s.trim()))throw Error('Enter a plain number with up to four decimal places.');const n=Number(s);if(n<min||n>max)throw Error('Enter a number between '+min+' and '+max+'.');return n;};
const rows=(s:string,min:number,max:number)=>{if(s.length>4096)throw Error('The input is too long.');const list=s.trim().split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split(',').map(y=>y.trim()));if(list.length<min||list.length>max)throw Error('Enter '+min+' to '+max+' rows.');return list;};
type Stop={percent:number;opacity:number;x:number;scale:number};
export const transformB32=(x:number,scale:number)=>`translateX(${x}px) scale(${scale})`;
export function timelineB32(input:string,ms:string){
 const stops=rows(input,2,12).map((r):Stop=>{if(r.length!==4)throw Error('Use four comma-separated values per row.');return {percent:units(r[0],0,100),opacity:units(r[1],0,1),x:units(r[2],-160,160),scale:units(r[3],.25,2)};});
 const duration=units(ms,250,10000);
 if(!Number.isInteger(duration))throw Error('Enter a whole number of milliseconds.');
 if(stops[0].percent!==0||stops.at(-1)?.percent!==100||stops.some((s,i)=>i>0&&s.percent<=stops[i-1].percent))throw Error('Start at 0%, end at 100%, and put distinct stops in increasing order.');
 const css=`@keyframes ps-timeline-motion {
${stops.map(s=>`  ${s.percent}% { opacity: ${s.opacity}; transform: ${transformB32(s.x,s.scale)}; }`).join('\n')}
}
.ps-timeline-motion {
  animation: ps-timeline-motion ${duration}ms linear both;
}
@media (prefers-reduced-motion: reduce) {
  .ps-timeline-motion {
    animation: none;
    opacity: ${stops.at(-1)!.opacity};
    transform: ${transformB32(stops.at(-1)!.x,stops.at(-1)!.scale)};
  }
}
`;
 return {css,stops,duration};
}
export function timelineAtB32(stops:Stop[],p:number){
 const i=Math.max(1,stops.findIndex(x=>x.percent>=p)),a=stops[i-1],b=stops[i];
 const t=(p-a.percent)/(b.percent-a.percent),lerp=(u:number,v:number)=>Number((u+t*(v-u)).toFixed(8));
 return {opacity:lerp(a.opacity,b.opacity),x:lerp(a.x,b.x),scale:lerp(a.scale,b.scale)};
}
type Pair=[bigint,bigint];
const orient=(a:Pair,b:Pair,c:Pair)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const bounded=(v:bigint,a:bigint,b:bigint)=>(a<=v&&v<=b)||(b<=v&&v<=a);
const liesOn=(p:Pair,a:Pair,b:Pair)=>bounded(p[0],a[0],b[0])&&bounded(p[1],a[1],b[1]);
const oppose=(v:bigint,w:bigint)=>(v<BigInt(0)&&w>BigInt(0))||(v>BigInt(0)&&w<BigInt(0));
function meet(a:Pair,b:Pair,c:Pair,d:Pair){
 const ac=orient(a,b,c),ad=orient(a,b,d),ca=orient(c,d,a),cb=orient(c,d,b);
 return (ac===BigInt(0)&&liesOn(c,a,b))||(ad===BigInt(0)&&liesOn(d,a,b))||(ca===BigInt(0)&&liesOn(a,c,d))||(cb===BigInt(0)&&liesOn(b,c,d))||(oppose(ac,ad)&&oppose(ca,cb));
}
const abs=(n:bigint)=>n<BigInt(0)?-n:n;
function ratio(a:bigint,b:bigint){
 if(b<BigInt(0)){a=-a;b=-b;}let g=abs(a),h=b;
 while(h){const r=g%h;g=h;h=r;}
 a/=g;b/=g;return b===BigInt(1)?String(a):a+'/'+b;
}
export function polygonB32(input:string){
 const points=rows(input,3,64).map((r):Pair=>{if(r.length!==2||r.some(s=>!(/^-?\d{1,7}$/.test(s))||Math.abs(Number(s))>1e6))throw Error('Enter two integers per row from −1,000,000 to 1,000,000.');return [BigInt(r[0]),BigInt(r[1])];});
 const n=points.length;
 if(new Set(points.map(p=>p.join(','))).size!==n)throw Error('Each vertex must be unique. The polygon closes automatically.');
 for(let i=0;i<n;i++){
  const a=points[i],b=points[(i+1)%n],c=points[(i+2)%n];
  if(orient(a,b,c)===BigInt(0)&&!liesOn(b,a,c))throw Error('Adjacent edges cannot double back.');
  for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;if(meet(a,b,points[j],points[(j+1)%n]))throw Error('Nonadjacent edges cannot cross or touch.');}
 }
 let d=BigInt(0),sx=BigInt(0),sy=BigInt(0),perimeter=0;
 for(let i=0;i<n;i++){const [x,y]=points[i],[u,v]=points[(i+1)%n],cross=x*v-u*y;d+=cross;sx+=(x+u)*cross;sy+=(y+v)*cross;perimeter+=Math.hypot(Number(u-x),Number(v-y));}
 if(d===BigInt(0))throw Error('The polygon must have a nonzero area.');
 return {points:points.map(([x,y])=>[Number(x),Number(y)] as [number,number]),area:ratio(abs(d),BigInt(2)),centroid:[ratio(sx,BigInt(3)*d),ratio(sy,BigInt(3)*d)],perimeter:Number(perimeter.toFixed(6))};
}
const color=(s:string,n:number)=>{
 if(!(new RegExp('^#[0-9a-fA-F]{'+n+'}$')).test(s.trim()))throw Error('Use a #RRGGBBAA foreground and #RRGGBB backdrops.');
 return s.trim().slice(1).match(/../g)!.map(x=>parseInt(x,16));
};
function luminance(rgb:number[]){return rgb.map(v=>v/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);}
const hex=(c:number[])=>'#'+c.map(x=>x.toString(16).padStart(2,'0')).join('');
export function contrastB32(foreground:string,first:string,second:string){
 const fore=color(foreground,8),a=fore[3];return [first,...(second.trim()?[second]:[])].map(s=>{
  const bg=color(s,6),out=bg.map((b,i)=>Math.round((fore[i]*a+b*(255-a))/255)),l1=luminance(out),l2=luminance(bg);
  return {backdrop:hex(bg),composite:hex(out),ratio:Number(((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(6))};
 });
}
