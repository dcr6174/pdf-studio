/** Extract bounded slide text from a local PPTX. No Office engine or remote rendering. */
import JSZip from 'jszip';

const MiB=1024*1024, maxPart=512*1024, maxXML=8*MiB;
// JSZip's browser streaming method is present at runtime but missing from its typings.
interface ByteStream {
 on(event:'data',f:(bytes:Uint8Array)=>void):ByteStream;
 on(event:'error',f:(error:unknown)=>void):ByteStream;
 on(event:'end',f:()=>void):ByteStream;
 pause():ByteStream;
 resume():ByteStream;
}
const xmlType='application/xml';
const presentationNS=new Set(['http://schemas.openxmlformats.org/presentationml/2006/main','http://purl.oclc.org/ooxml/presentationml/main']);
const drawingNS=new Set(['http://schemas.openxmlformats.org/drawingml/2006/main','http://purl.oclc.org/ooxml/drawingml/main']);
const relationshipNS=new Set(['http://schemas.openxmlformats.org/officeDocument/2006/relationships','http://purl.oclc.org/ooxml/officeDocument/relationships']);
const nsElements=(parent:Document|Element,name:string,namespaces:Set<string>)=>Array.from(parent.getElementsByTagNameNS('*',name)).filter(el=>namespaces.has(el.namespaceURI??''));
const xmlDecoder=new TextDecoder('utf-8',{fatal:true});

function boundedArchive(bytes:Uint8Array){
 if(bytes.length>8*MiB)throw Error('Choose a PPTX file no larger than 8 MiB.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){
  if(view.getUint32(i,true)!==0x06054b50||i+22+view.getUint16(i+20,true)!==bytes.length)continue;
  const count=view.getUint16(i+10,true),centralSize=view.getUint32(i+12,true),centralOffset=view.getUint32(i+16,true);
  if(view.getUint16(i+4,true)!==0||view.getUint16(i+6,true)!==0||view.getUint16(i+8,true)!==count||count>1200||centralSize+centralOffset!==i)throw Error('Use a standard PPTX archive with at most 1,200 components.');
  return;
 }
 throw Error('Choose a valid PPTX archive. Legacy .ppt is not supported.');
}

export async function readPowerPointText(input:Uint8Array){
 boundedArchive(input);
 const zip=await JSZip.loadAsync(input);
 let total=0;
 async function part(path:string){
  const entry=zip.file(path);
  if(!entry)throw Error('A required PPTX component is missing: '+path+'.');
  const data=await new Promise<Uint8Array>((resolve,reject)=>{
   const stream=(entry as typeof entry&{internalStream(type:'uint8array'): ByteStream}).internalStream('uint8array'),chunks:Uint8Array[]=[];let size=0;
   stream.on('data',chunk=>{
    size+=chunk.length;total+=chunk.length;
    if(size>maxPart||total>maxXML){stream.pause();reject(Error('The PPTX slide text exceeds the local processing limit. Split the deck.'));return;}
    chunks.push(chunk);
   }).on('error',reject).on('end',()=>{
    const merged=new Uint8Array(size);let at=0;for(const chunk of chunks){merged.set(chunk,at);at+=chunk.length;}resolve(merged);
   }).resume();
  });
  const raw=xmlDecoder.decode(data);
  if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('Unsupported XML declarations in the PPTX.');
  const doc=new DOMParser().parseFromString(raw,xmlType);
  if(doc.getElementsByTagNameNS('*','parsererror').length)throw Error('The PPTX contains malformed slide data.');
  return doc;
 }
 const presentation=await part('ppt/presentation.xml');
 const rels=await part('ppt/_rels/presentation.xml.rels');
 const slideList=nsElements(presentation,'sldId',presentationNS);
 if(!slideList.length||slideList.length>150)throw Error('Choose a PPTX with 1 to 150 slides.');
 const targets=new Map<string,string>();
 for(const el of Array.from(rels.getElementsByTagNameNS('http://schemas.openxmlformats.org/package/2006/relationships','Relationship'))){
  const id=el.getAttribute('Id'),target=el.getAttribute('Target');
  if(!id||!target||!(el.getAttribute('Type')??'').endsWith('/slide')||el.getAttribute('TargetMode')==='External')continue;
  const path=target.startsWith('/ppt/')?target.slice(1):'ppt/'+target;
  if(!/^ppt\/slides\/[A-Za-z0-9_-]+\.xml$/.test(path)||targets.has(id))throw Error('The PPTX references an unsupported or duplicate slide path.');
  targets.set(id,path);
 }
 const slides:string[]=[];let textSize=0;
 for(const item of slideList){
  const id=Array.from(item.attributes).find(a=>a.localName==='id'&&relationshipNS.has(a.namespaceURI??''))?.value;
  const path=id&&targets.get(id);
  if(!path)throw Error('A slide listed in the presentation has no supported internal relationship.');
  const slide=await part(path);
  if(!presentationNS.has(slide.documentElement.namespaceURI??'')||slide.documentElement.localName!=='sld')throw Error('A PPTX component is not a slide.');
  const lines=nsElements(slide,'p',drawingNS).map(p=>nsElements(p,'t',drawingNS).map(node=>node.textContent??'').join('')).filter(s=>s.trim());
  const text=lines.join('\n');
  textSize+=text.length;
  if(textSize>120000)throw Error('The slide text is too long. Split the deck into smaller files.');
  slides.push(text);
 }
 if(!slides.some(s=>s.trim()))throw Error('No readable slide text was found. Use PowerPoint’s PDF export to preserve slide pictures or appearance.');
 return slides;
}
