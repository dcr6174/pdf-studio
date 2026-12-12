const zero=BigInt(0),one=BigInt(1);
const ids=['css-button-state-builder','ad-campaign-metrics','sampling-without-replacement'] as const;
export function isPracticalB30(v:string){return (ids as readonly string[]).includes(v);}
export function whole(raw:string,label:string,min:number,max:number){
 const s=raw.trim(); if(!/^\d{1,9}$/.test(s))throw Error(label+' must be a whole number.');
 const n=Number(s); if(n<min||n>max)throw Error(label+' must be between '+min+' and '+max+'.');return n;
}
function hex(raw:string){
 const s=raw.trim().toLowerCase();if(!/^#[\da-f]{6}$/.test(s))throw Error('Enter each color as # followed by six hex digits.');
 return s;
}
function luminance(s:string){
 return [.2126,.7152,.0722].reduce((sum,weight,i)=>{
  const x=parseInt(s.slice(1+i*2,3+i*2),16)/255;
  return sum+weight*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
 },0);
}
function contrast(a:string,b:string){
 const l1=luminance(a)+.05,l2=luminance(b)+.05;
 return (Math.max(l1,l2)/Math.min(l1,l2)).toFixed(2);
}
export function buttonStates(entries:Record<string,string>){
 const fore=hex(entries.fore),surface=hex(entries.surface),bg=hex(entries.bg),hover=hex(entries.hover),ring=hex(entries.ring);
 const pad=whole(entries.pad,'Vertical padding',0,40),wide=whole(entries.wide,'Horizontal padding',0,80),radius=whole(entries.radius,'Corner radius',0,40);
 const outline=entries.style==='outline'; if(!outline&&entries.style!=='solid')throw Error('Choose solid or outline.');
 const normal=outline?surface:bg;
 const css=['.state-button {','  font: inherit;','  cursor: pointer;',`  padding: ${pad}px ${wide}px;`,`  border-radius: ${radius}px;`,`  border: 2px solid ${bg};`,`  color: ${fore};`,`  background-color: ${outline?'transparent':bg};`,'}', '.state-button:hover {',`  background-color: ${hover};`,'}', '.state-button:focus-visible {',`  outline: 3px solid ${ring};`,'  outline-offset: 3px;','}'].join('\n')+'\n';
 return {fore,surface,bg,hover,ring,pad,wide,radius,outline,normalContrast:contrast(fore,normal),hoverContrast:contrast(fore,hover),ringContrast:contrast(ring,surface),css};
}
function scaled(raw:string){
 const m=/^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(raw.trim());
 if(!m)throw Error('Spend needs a nonnegative number with up to two decimal places.');
 return BigInt(m[1])*BigInt(100)+BigInt((m[2]??'').padEnd(2,'0'));
}
function roundedRatio(n:bigint,d:bigint){return (n*BigInt(2)+d)/(d*BigInt(2));}
function fixed(c:bigint, digits:number){
 const s=c.toString().padStart(digits+1,'0');
 return s.slice(0,-digits)+'.'+s.slice(-digits);
}
export function adMetrics(entries:Record<string,string>){
 const spend=scaled(entries.spend),impressions=whole(entries.impressions,'Impressions',1,999999999),clicks=whole(entries.clicks,'Clicks',0,999999999);
 if(clicks>impressions)throw Error('Enter at most one counted click per impression for this report.');
 const m=BigInt(impressions),c=BigInt(clicks);
 return {costPerThousand:fixed(roundedRatio(spend*BigInt(1000),m),2),costPerClick:c===zero?null:fixed(roundedRatio(spend,c),2),clickThroughPercent:fixed(roundedRatio(c*BigInt(10000),m),2)};
}
function choose(n:number,k:number){
 let v=one; for(let t=1,s=Math.min(k,n-k);t<=s;t++)v=v*BigInt(n-t+1)/BigInt(t);
 return v;
}
function gcd(a:bigint,b:bigint){while(b!==zero){const r=a%b;a=b;b=r;}return a;}
export function sampling(entries:Record<string,string>){
 const N=whole(entries.population,'Population',1,500),K=whole(entries.marked,'Marked items',0,N),n=whole(entries.draws,'Items drawn',0,N),x=whole(entries.target,'Target marked count',0,n);
 const mode=entries.mode;
 if(mode!=='exact'&&mode!=='at-least'&&mode!=='at-most')throw Error('Choose a matching rule.');
 const lo=Math.max(0,n-N+K),hi=Math.min(n,K),total=choose(N,n);
 let hits=zero;
 for(let i=lo;i<=hi;i++){
  if((mode==='exact'&&x===i)||(mode==='at-least'&&i>=x)||(mode==='at-most'&&i<=x))hits+=choose(K,i)*choose(N-K,n-i);
 }
 const g=gcd(hits,total);
 return {mode,possibleMinimum:lo,possibleMaximum:hi,favorable:hits.toString(),total:total.toString(),fraction:(hits/g).toString()+'/'+(total/g).toString(),percent:fixed(roundedRatio(hits*BigInt(1000000),total),4)};
}
