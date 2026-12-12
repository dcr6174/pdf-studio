const maxFile=16*1024*1024;
const word=(b:Uint8Array,p:number,n=4)=>String.fromCharCode(...b.subarray(p,p+n));
const label=(b:Uint8Array,p:number,s:string)=>{for(let i=0;i<s.length;i++)b[p+i]=s.charCodeAt(i);};
export function aiffToWav(src:ArrayBuffer){
 const a=new Uint8Array(src),v=new DataView(src);
 const fail=()=>{throw Error('Use a complete, uncompressed 16-bit AIFF file (not AIFC).');};
 if(a.length<46||a.length>maxFile||word(a,0)!=='FORM'||word(a,8)!=='AIFF'||v.getUint32(4)+8!==a.length)fail();
 let p=12,common=-1,sound=-1,soundSize=0;
 while(p<a.length){
  if(p+8>a.length)fail();
  const tag=word(a,p),n=v.getUint32(p+4),end=p+8+n+(n%2);
  if(end>a.length)fail();
  if(tag==='COMM'){if(common!==-1||n!==18)fail();common=p+8;}
  if(tag==='SSND'){if(sound!==-1||n<8)fail();sound=p+8;soundSize=n;}
  p=end;
 }
 if(common<0||sound<0)fail();
 const channels=v.getUint16(common),frames=v.getUint32(common+2),bits=v.getUint16(common+6),exp=v.getUint16(common+8);
 const mantissa=v.getBigUint64(common+10);
 if(exp<16392||exp>16400)fail();
 const scale=BigInt(1)<<BigInt(16446-exp),rate=Number(mantissa/scale);
 const offset=v.getUint32(sound),block=v.getUint32(sound+4),n=frames*channels*2;
 if(bits!==16||channels<1||channels>2||!frames||exp<1||exp>=32767||!(a[common+10]&128)||mantissa%scale!==BigInt(0)||rate<1000||rate>192000||block!==0||8+offset+n!==soundSize)fail();
 const output=new Uint8Array(44+n),o=new DataView(output.buffer);
 label(output,0,'RIFF');o.setUint32(4,36+n,true);label(output,8,'WAVEfmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,channels,true);o.setUint32(24,rate,true);o.setUint32(28,rate*channels*2,true);o.setUint16(32,channels*2,true);o.setUint16(34,16,true);label(output,36,'data');o.setUint32(40,n,true);
 for(let i=0;i<n;i+=2){output[44+i]=a[sound+9+offset+i];output[45+i]=a[sound+8+offset+i];}
 return {output,rate,frames,channels};
}
export function sbvToSrt(text:string){
 const fail=()=>{throw Error('Use plain SBV cues with valid, ordered time ranges and at least one caption line.');};
 if(!text.trim()||text.length>512*1024||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text))fail();
 const timing=/^(\d{1,2}):([0-5]\d):([0-5]\d)\.(\d{3}),(\d{1,2}):([0-5]\d):([0-5]\d)\.(\d{3})$/;
 const cues=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g,'').split(/\n[ \t]*\n(?:[ \t]*\n)*/);
 if(cues.length>5000)fail();
 let previous=-1;
 const out=cues.map((cue,i)=>{
  const [line,...caption]=cue.split('\n'),m=timing.exec(line);
  if(!m||!caption.length||caption.some(l=>!l.trim()||timing.test(l)||l.includes('-->')))throw Error('Use plain SBV cues with valid, ordered time ranges and at least one caption line.');
  const ms=(j:number)=>((Number(m[j])*60+Number(m[j+1]))*60+Number(m[j+2]))*1000+Number(m[j+3]);
  if(ms(1)<previous||ms(5)<=ms(1))fail();
  previous=ms(1);
  const ts=(j:number)=>m[j].padStart(2,'0')+':'+m[j+1]+':'+m[j+2]+','+m[j+3];
  return (i+1)+'\n'+ts(1)+' --> '+ts(5)+'\n'+caption.join('\n');
 });
 return {output:out.join('\n\n')+'\n',cues:cues.length};
}
export function flacTextTags(input:ArrayBuffer){
 const a=new Uint8Array(input),v=new DataView(input);
 const fail=()=>{throw Error('Use a complete native FLAC file with a valid metadata header.');};
 if(a.length>maxFile||a.length<42||word(a,0)!=='fLaC')fail();
 let p=4,end=false,comments=-1,commentEnd=-1,blocks=0;
 while(!end){
  if(p+4>a.length||++blocks>256)fail();
  const type=a[p]&127,n=a[p+1]*65536+a[p+2]*256+a[p+3];
  end=Boolean(a[p]&128);p+=4;
  if(p+n>a.length||type===127||blocks===1&&(type!==0||n!==34)||blocks>1&&type===0)fail();
  if(type===4){if(comments>=0||n>512*1024)fail();comments=p;commentEnd=p+n;}
  p+=n;
 }
 if(p>=a.length||a[p]!==255||(a[p+1]&254)!==248)fail();
 let vendor:string|null=null;
 const tags:{name:string,value:string}[]=[];
 if(comments>=0){
  let q=comments;
  const num=()=>{if(q+4>commentEnd)fail();const n=v.getUint32(q,true);q+=4;return n;};
  const string=()=>{const n=num();if(n>64*1024||q+n>commentEnd)fail();const s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(a.subarray(q,q+n));q+=n;return s;};
  vendor=string();const total=num();if(total>1024)fail();
  for(let i=0;i<total;i++){const s=string(),eq=s.indexOf('=');if(eq<1||!/^[\x20-\x3c\x3e-\x7d]+$/.test(s.slice(0,eq)))fail();tags.push({name:s.slice(0,eq),value:s.slice(eq+1)});}
  if(q!==commentEnd)fail();
 }
 return {output:JSON.stringify({vendor,tags},null,2)+'\n',count:tags.length};
}
