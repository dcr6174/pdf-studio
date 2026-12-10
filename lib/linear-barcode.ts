// EAN/UPC guard and data structures: GS1 General Specifications, section 5.2.
const LEFT=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const PARITY=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const invert=(bits:string)=>bits.replace(/[01]/g,byte=>byte==='0'?'1':'0');
const leftEven=(digit:string)=>[...invert(LEFT[Number(digit)])].reverse().join('');
export const formats={
  ean13:{name:'EAN-13',length:13,sample:'400638133393',lead:11},
  upca:{name:'UPC-A',length:12,sample:'036000291452',lead:9},
} as const;
export type BarcodeFormat=keyof typeof formats;
export const MODULES=113;
export const HEIGHT=81;
export const SCALE_MM=.33;

export function makeBarcode(format:BarcodeFormat,input:string){
  const profile=formats[format];
  const value=input.trim();
  if(!/^\d+$/.test(value)||(value.length!==profile.length-1&&value.length!==profile.length)){
    throw Error('Enter '+(profile.length-1)+' or '+profile.length+' digits, including any leading zeroes.');
  }
  const base=value.slice(0,profile.length-1);
  const weight=[...base].reverse().reduce((total,digit,index)=>total+Number(digit)*(index%2===0?3:1),0);
  const check=String((10-weight%10)%10);
  if(value.length===profile.length&&value.at(-1)!==check)throw Error('The check digit should be '+check+'. Verify the original number, or enter its first '+base.length+' digits.');
  const digits=base+check, ean=format==='upca'?'0'+digits:digits;
  const parity=PARITY[Number(ean[0])],left=[...ean.slice(1,7)].map((digit,i)=>parity[i]==='L'?LEFT[Number(digit)]:leftEven(digit)).join('');
  const right=[...ean.slice(7)].map(digit=>invert(LEFT[Number(digit)])).join('');
  const modules='101'+left+'01010'+right+'101';
  const x0=profile.lead;
  const guards=new Set([0,2,46,48,92,94]);
  // UPC-A's number-system and check digits are rendered outside the bar groups.
  const bars=[...modules].flatMap((bit,i)=>bit==='1'?[{
    x:x0+i,y:1,height:guards.has(i)||(format==='upca'&&((i>=3&&i<=9)||(i>=85&&i<=91)))?75:70,
  }]:[]);
  const positions=format==='upca'
    ? [x0-4,...Array.from({length:5},(_,i)=>x0+13.5+i*7),...Array.from({length:5},(_,i)=>x0+53.5+i*7),x0+99]
    : [x0-6,...Array.from({length:6},(_,i)=>x0+6.5+i*7),...Array.from({length:6},(_,i)=>x0+53.5+i*7)];
  const text=[...digits].map((digit,i)=>({digit,x:positions[i],y:78}));
  return {format,digits,check,modules,bars,text,autoCompleted:value.length<profile.length};
}
export type LinearBarcode=ReturnType<typeof makeBarcode>;

export function linearBarcodeSvg(barcode:LinearBarcode){
 const svgHeader='<svg xmlns="http://www.w3.org/2000/svg" width="'+(MODULES*SCALE_MM).toFixed(2)+'mm" height="'+(HEIGHT*SCALE_MM).toFixed(2)+'mm" viewBox="0 0 '+MODULES+' '+HEIGHT+'">';
 const bars=barcode.bars.map(({x,y,height})=>'<rect x="'+x+'" y="'+y+'" width="1" height="'+height+'"/>').join('');
 const digits=barcode.text.map(({digit,x,y})=>'<text x="'+x+'" y="'+y+'">'+digit+'</text>').join('');
 return svgHeader+'<title>'+formats[barcode.format].name+' '+barcode.digits+'</title><rect width="'+MODULES+'" height="'+HEIGHT+'" fill="#fff"/><g fill="#000" shape-rendering="crispEdges">'+bars+'</g><g fill="#000" text-anchor="middle" font-family="monospace" font-size="7">'+digits+'</g></svg>';
}

export async function linearBarcodePng(barcode:LinearBarcode){
 const scale=6,canvas=document.createElement('canvas');
 canvas.width=MODULES*scale;canvas.height=HEIGHT*scale;
 const context=canvas.getContext('2d');
 if(!context)throw Error('Canvas is unavailable. Download the SVG instead.');
 context.scale(scale,scale);
 context.fillStyle='#fff';context.fillRect(0,0,MODULES,HEIGHT);
 context.fillStyle='#000';
 barcode.bars.forEach(({x,y,height})=>context.fillRect(x,y,1,height));
 context.font='7px monospace';context.textAlign='center';
 barcode.text.forEach(({x,y,digit})=>context.fillText(digit,x,y));
 return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>{if(blob)resolve(blob);else reject(Error('The PNG could not be created.'));},'image/png'));
}
