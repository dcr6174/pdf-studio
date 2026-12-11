const stack={
 sans:'system-ui, sans-serif', humanist:'Verdana, Geneva, sans-serif', serif:'Georgia, serif',
 book:'"Times New Roman", Times, serif', mono:'ui-monospace, monospace',
} as const;
export type Stack=keyof typeof stack;
export const stacks:Record<Stack,string>={sans:'System sans',humanist:'Verdana style',serif:'Georgia style',book:'Times style',mono:'System monospace'};
export function pairingCss(heading:Stack,body:Stack,bodyPx:number,ratio:number,leading:number){
 if(!Object.hasOwn(stack,heading)||!Object.hasOwn(stack,body)||!Number.isInteger(bodyPx)||bodyPx<12||bodyPx>28||
   ![1.25,1.5,1.75,2,2.5].includes(ratio)||![1.35,1.5,1.65,1.8].includes(leading))throw Error('Choose supported families and valid sizes.');
 const headingPx=Number((bodyPx*ratio).toFixed(2));
 return {heading:stack[heading],body:stack[body],headingPx,css:
 `/* Uses fonts already on the device; exact appearance may vary. */\n.specimen-heading {\n  font-family: ${stack[heading]};\n  font-size: ${headingPx}px;\n  font-weight: 700;\n  line-height: 1.15;\n}\n.specimen-body {\n  font-family: ${stack[body]};\n  font-size: ${bodyPx}px;\n  line-height: ${leading};\n}\n`};
}
const badFont=()=>Error('Choose a conventional, single-face TTF or OTF font with a valid table directory.');
const clean=(s:string)=>s.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,'�').trim();
export function inspectFont(bytes:Uint8Array){
 if(bytes.length<12||bytes.length>8*1024*1024)throw badFont();
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const kind=v.getUint32(0),format=kind===0x4f54544f?'OpenType CFF':kind===0x10000?'TrueType':null;
 const tags=new Map<string,{start:number;length:number}>();
 const count=v.getUint16(4),dir=12+count*16;
 if(!format||count<1||count>128||dir>bytes.length)throw badFont();
 for(let p=12;p<dir;p+=16){
  const name=String.fromCharCode(...bytes.subarray(p,p+4)),start=v.getUint32(p+8),length=v.getUint32(p+12);
  if(!/^[\x20-\x7e]{4}$/.test(name)||tags.has(name)||(length&&start<dir)||start+length>bytes.length)throw badFont();
  tags.set(name,{start,length});
 }
 const ranges=[...tags.values()].filter(t=>t.length).sort((a,b)=>a.start-b.start);
 if(ranges.some((t,i)=>i>0&&t.start<ranges[i-1].start+ranges[i-1].length))throw badFont();
 const names=tags.get('name'),head=tags.get('head'),maxp=tags.get('maxp'),os2=tags.get('OS/2');
 if(!names||names.length<6||!head||head.length<54||!maxp||maxp.length<6||v.getUint32(head.start+12)!==0x5f0f3cf5)throw badFont();
 const records=v.getUint16(names.start+2),storage=v.getUint16(names.start+4),nameVersion=v.getUint16(names.start);
 if(nameVersion>1||records>1024||storage<6+12*records||storage>names.length)throw badFont();
 if(nameVersion===1){
  const end=6+records*12;
  if(end+2>storage||end+2+4*v.getUint16(names.start+end)>storage)throw badFont();
 }
 const output=new Map<number,{priority:number;value:string}>();
 for(let i=0;i<records;i++){
  const pos=names.start+6+12*i,platform=v.getUint16(pos),encoding=v.getUint16(pos+2),language=v.getUint16(pos+4),id=v.getUint16(pos+6),length=v.getUint16(pos+8),offset=v.getUint16(pos+10);
  if(storage+offset+length>names.length)throw badFont();
  if((platform===0||(platform===3&&[0,1,10].includes(encoding)))&&length>0&&length<=512&&length%2===0&&[1,2,4,6,16,17].includes(id)){
   const priority=platform===3&&language===0x0409?3:platform===0?2:1;
   if((output.get(id)?.priority??0)>=priority)continue;
   try{
    const value=clean(new TextDecoder('utf-16be',{fatal:true}).decode(bytes.subarray(names.start+storage+offset,names.start+storage+offset+length)));
    if(value)output.set(id,{priority,value});
   }catch{ /* Unsupported or malformed string. */ }
  }
 }
 const value=(...ids:number[])=>ids.map(id=>output.get(id)?.value).find(Boolean)??null;
 const unitsPerEm=v.getUint16(head.start+18),declaredGlyphs=v.getUint16(maxp.start+4);
 if(unitsPerEm<16||unitsPerEm>16384||!declaredGlyphs)throw badFont();
 return {format,family:value(16,1),style:value(17,2),fullName:value(4),postScriptName:value(6),unitsPerEm,declaredGlyphs,
  weightClass:os2&&os2.length>=6?v.getUint16(os2.start+4):null,hasVariationTable:tags.has('fvar'),tableTags:[...tags.keys()].sort()};
}

const svgNs='http://www.w3.org/2000/svg';
const elementFlags=new Set(['script','foreignobject','image','use','style','animate','animatemotion','animatetransform','set','a','iframe','audio','video','filter','feimage']);
export function inspectSvg(source:string){
 if(!source.trim()||source.length>524288||/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source))throw Error('Use UTF-8 SVG up to 512 KiB without a DTD or entities.');
 const document=new DOMParser().parseFromString(source,'application/xml'),root=document.documentElement;
 if(root.namespaceURI!==svgNs||root.localName!=='svg'||document.getElementsByTagName('parsererror').length)throw Error('Choose well-formed SVG XML with the standard SVG namespace.');
 let count=0,externalReferences=0,inlineHandlers=0,inlineStyles=0,nonSvg=0,processingInstructions=0;
 const tags=new Map<string,number>(),flags=new Map<string,number>();
 const walk=document.createTreeWalker(document,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_PROCESSING_INSTRUCTION);
 for(let n=walk.nextNode();n;n=walk.nextNode()){
  if(n.nodeType===7){processingInstructions++;continue;}
  const e=n as Element;
  if(++count>5000||e.attributes.length>100)throw Error('This SVG exceeds 5,000 elements or 100 attributes per element.');
  const key=e.namespaceURI===svgNs?clean(e.localName).slice(0,50):'(other namespace)';
  tags.set(key,(tags.get(key)??0)+1);
  if(e.namespaceURI!==svgNs)nonSvg++;
  if(e.namespaceURI===svgNs&&elementFlags.has(key.toLowerCase()))flags.set(key,(flags.get(key)??0)+1);
  for(const a of Array.from(e.attributes)){
   if(a.namespaceURI==='http://www.w3.org/2000/xmlns/')continue;
   const local=a.localName.toLowerCase(),value=a.value.trim();
   if(/^on[a-z]/.test(local))inlineHandlers++;
   if(local==='style')inlineStyles++;
   const linked=(local==='href'||local==='src'||local==='base')&&!!value&&!value.startsWith('#');
   const cssLink=[...value.matchAll(/url\s*\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)].some(match=>{
    const target=(match[1]??match[2]??match[3]).trim();
    return !!target&&!target.startsWith('#');
   });
   if(linked||cssLink)externalReferences++;
  }
 }
 const attrs=(name:string)=>{const raw=root.getAttribute(name);return raw===null?null:clean(raw).slice(0,150);};
 return {width:attrs('width'),height:attrs('height'),viewBox:attrs('viewBox'),elementCount:count,elements:Object.fromEntries([...tags.entries()].sort()),
  elementsToReview:Object.fromEntries([...flags.entries()].sort()),potentialExternalReferenceAttributes:externalReferences,
  inlineEventAttributes:inlineHandlers,styleAttributes:inlineStyles,foreignNamespaceElements:nonSvg,processingInstructions,
  scope:'Structural indicators only; no rendering, fetch, validation or guarantee of safety.'};
}
