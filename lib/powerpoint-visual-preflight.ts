/** Bounds apply to actual decompressed bytes, not untrusted ZIP directory sizes. */
import JSZip from 'jszip';
const MiB=1024*1024;
export const maxVisualPptxBytes=8*MiB;
export const maxVisualPptxSlides=24;
const maxExpanded=24*MiB;
const decoder=new TextDecoder('utf-8',{fatal:true});
export const P='http://schemas.openxmlformats.org/presentationml/2006/main';
export const A='http://schemas.openxmlformats.org/drawingml/2006/main';
export const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PR='http://schemas.openxmlformats.org/package/2006/relationships';
export const children=(p:Element,ns:string,tag?:string)=>Array.from(p.children).filter(e=>e.namespaceURI===ns&&(!tag||e.localName===tag));
export const child=(p:Element,ns:string,tag:string)=>children(p,ns,tag)[0];
export function required<T>(value:T|undefined|null,error='This deck uses unsupported slide features.'){if(value===undefined||value===null)throw Error(error);return value;}
interface Stream {
 on(e:'data',cb:(part:Uint8Array)=>void):Stream;
 on(e:'error',cb:(err:unknown)=>void):Stream;
 on(e:'end',cb:()=>void):Stream;
 pause():void;
 resume():void;
}
function checkDirectory(input:Uint8Array){
 if(input.length>maxVisualPptxBytes)throw Error('Choose a PPTX up to 8 MiB.');
 const v=new DataView(input.buffer,input.byteOffset,input.byteLength);
 for(let i=input.length-22;i>=Math.max(0,input.length-65557);i--){
  if(v.getUint32(i,true)!==0x06054b50||i+22+v.getUint16(i+20,true)!==input.length)continue;
  const count=v.getUint16(i+10,true),span=v.getUint32(i+12,true),offset=v.getUint32(i+16,true);
  if(v.getUint16(i+4,true)!==0||v.getUint16(i+6,true)!==0||v.getUint16(i+8,true)!==count||count>300||offset+span!==i)break;
  let pos=offset;
  for(let entry=0;entry<count;entry++){
   if(pos+46>i||v.getUint32(pos,true)!==0x02014b50)throw Error('Invalid PPTX directory record.');
   // Reject encryption, ZIP64 sentinel sizes, and non-Deflate/non-stored compression.
   if(v.getUint16(pos+8,true)&1||![0,8].includes(v.getUint16(pos+10,true))||v.getUint32(pos+24,true)===0xffffffff)throw Error('Encrypted or nonstandard PPTX ZIP entries are unsupported.');
   pos+=46+v.getUint16(pos+28,true)+v.getUint16(pos+30,true)+v.getUint16(pos+32,true);
  }
  if(pos===i)return count;
  break;
 }
 throw Error('Choose a standard PPTX archive with at most 300 components.');
}
type Rel={type:string;path:string};
export async function inspectVisualPptx(input:Uint8Array,signal?:AbortSignal){
 signal?.throwIfAborted();
 const count=checkDirectory(input),zip=await JSZip.loadAsync(input,{createFolders:false});
 const entries=Object.values(zip.files);
 if(entries.length!==count)throw Error('Duplicate or ambiguous ZIP entries are unsupported.');
 const parts=new Map<string,Uint8Array>(),docs=new Map<string,Document>();
 let expanded=0;
 for(const entry of entries){
  signal?.throwIfAborted();
  const plain=entry.name;
  if(entry.unsafeOriginalName&&entry.unsafeOriginalName!==plain||!/^[-._a-zA-Z0-9/\[\]]+$/.test(plain)||plain.split('/').some(x=>x==='..'||x==='.')||plain.startsWith('/'))throw Error('Unsafe PPTX component path.');
  if(entry.dir)continue;
  const harmlessPrinterPart=/^ppt\/printerSettings\/printerSettings[0-9]+\.bin$/i.test(plain);
  if(!harmlessPrinterPart&&/(?:^|\/)(?:embeddings|activeX|charts|diagrams|mediaClips)(?:\/|$)|(?:\.bin|\.vba|\.svg|\.gif|\.emf|\.wmf|\.mp4|\.wav)$/i.test(plain))throw Error('Charts, diagrams, embedded objects and nonstatic or unsupported media are not supported.');
  const xml=/\.(?:xml|rels)$/i.test(plain);
  const raster=/^ppt\/media\/.+\.(?:png|jpe?g)$/i.test(plain);
  if(!xml&&!raster&&!harmlessPrinterPart&&!/^docProps\/thumbnail\.jpe?g$/i.test(plain))throw Error('A PPTX asset type is unsupported.');
  const data=await new Promise<Uint8Array>((resolve,reject)=>{
   let size=0;const chunks:Uint8Array[]=[];
   const stream=(entry as typeof entry&{internalStream(type:'uint8array'):Stream}).internalStream('uint8array');
   stream.on('data',bytes=>{
    if(signal?.aborted){stream.pause();reject(signal.reason);return;}
    size+=bytes.length;expanded+=bytes.length;
    if(size>(xml?512*1024:4*MiB)||expanded>maxExpanded){stream.pause();reject(Error('This PPTX expands beyond the local processing limit. Split the deck.'));return;}
    chunks.push(bytes);
   }).on('error',reject).on('end',()=>{const merged=new Uint8Array(size);let i=0;for(const chunk of chunks){merged.set(chunk,i);i+=chunk.length;}resolve(merged);}).resume();
  });
  if(raster){parts.set(plain,data);continue;}
  if(!xml)continue;
  const raw=decoder.decode(data);
  if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('Unsupported XML declaration in PPTX.');
  const doc=new DOMParser().parseFromString(raw,'application/xml');
  if(doc.getElementsByTagNameNS('*','parsererror').length)throw Error('The PPTX contains malformed slide XML.');
  if(plain.endsWith('.rels')){
   if(doc.documentElement.namespaceURI!==PR||doc.documentElement.localName!=='Relationships')throw Error('Invalid relationship document.');
   for(const rel of children(doc.documentElement,PR,'Relationship')){
    if(rel.getAttribute('TargetMode')&&rel.getAttribute('TargetMode')!=='Internal')throw Error('External PPTX relationships are not supported.');
   }
  }
  docs.set(plain,doc);
 }
 function imagePart(path:string){return required(parts.get(path),'A slide picture is missing or unsupported.');}
 function root(path:string){return required(docs.get(path)?.documentElement,'A required PPTX component is missing.');}
 function relationships(owner:string){
  const folder=owner.split('/').slice(0,-1),name=owner.split('/').pop();
  const path=[...folder,'_rels',name+'.rels'].join('/');
  const map=new Map<string,Rel>();
  for(const node of docs.get(path)?children(root(path),PR,'Relationship'):[]){
   const id=node.getAttribute('Id'),target=node.getAttribute('Target'),type=node.getAttribute('Type');
   if(!id||!target||!type||map.has(id)||!/^[-._a-zA-Z0-9/]+$/.test(target))throw Error('Invalid or unsafe PPTX relationship.');
   const segments=target.startsWith('/')?[]:[...folder];
   for(const part of target.split('/').filter(Boolean)){
    if(part==='..'){if(!segments.length)throw Error('A PPTX relationship leaves its archive.');segments.pop();}
    else if(part!=='.')segments.push(part);
   }
   map.set(id,{type,path:segments.join('/')});
  }
  return map;
 }
 const p=root('ppt/presentation.xml');
 if(p.namespaceURI!==P||p.localName!=='presentation')throw Error('Only standard transitional PPTX packages are supported.');
 const ids=children(required(child(p,P,'sldIdLst')),P,'sldId');
 if(!ids.length||ids.length>maxVisualPptxSlides)throw Error('Choose a deck with 1 to 24 slides.');
 if(p.getElementsByTagNameNS(P,'embeddedFont').length)throw Error('Embedded font decks are unsupported.');
 const presRels=relationships('ppt/presentation.xml'),size=required(child(p,P,'sldSz'));
 const w=Number(size.getAttribute('cx'))/12700,h=Number(size.getAttribute('cy'))/12700;
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<144||h<144||w>1800||h>1800)throw Error('Use slide dimensions from 2 to 25 inches.');
 const seen=new Set<string>();
 const slides=ids.map(id=>{
  const rel=required(presRels.get(id.getAttributeNS(R,'id')??''));
  if(rel.type!==R+'/slide'||!/^ppt\/slides\/[a-zA-Z0-9_-]+\.xml$/.test(rel.path)||seen.has(rel.path))throw Error('Invalid or duplicated slide relationship.');
  seen.add(rel.path);
  const slide=root(rel.path),rels=relationships(rel.path);
  const layout=[...rels.values()].find(r=>r.type===R+'/slideLayout');
  if(!layout||root(layout.path).getAttribute('type')!=='blank'||slide.getAttribute('show')==='0'||slide.getAttribute('show')==='false')throw Error('Use visible slides built on the blank slide layout.');
  const layoutRoot=root(layout.path);
  const master=[...relationships(layout.path).values()].find(r=>r.type===R+'/slideMaster');
  for(const inherited of [layoutRoot,...(master?[root(master.path)]:[])]){
   const source=required(child(inherited,P,'cSld'));
   const tree=required(child(source,P,'spTree'));
   for(const shape of children(tree,P)){
    if(['nvGrpSpPr','grpSpPr'].includes(shape.localName))continue;
    const nv=child(shape,P,'nvSpPr'),properties=nv&&child(nv,P,'nvPr');
    if(shape.localName!=='sp'||!properties||!child(properties,P,'ph'))throw Error('Master and layout artwork are unsupported.');
   }
   if(inherited.getElementsByTagNameNS(P,'hf').length)throw Error('Master headers and footers are unsupported.');
  }
  if(slide.namespaceURI!==P||slide.localName!=='sld'||children(slide,P).some(el=>!['cSld','clrMapOvr'].includes(el.localName)))throw Error('Unsupported slide transition or layout feature.');
  return {slide,rels};
 });
 return {w,h,slides,imagePart};
}
