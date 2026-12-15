import {PDFArray,PDFBool,PDFContext,PDFDict,PDFName,PDFNull,PDFNumber,PDFObject,PDFObjectParser,PDFRef,PDFHexString,PDFString} from 'pdf-lib';

export const pdfResourceMaxBytes=8*1024*1024;
const maxObjects=4000,maxTokens=180_000;
const decoder=new TextDecoder('latin1');
const decode=(v:Uint8Array)=>decoder.decode(v);
const key=(s:string)=>PDFName.of(s);
type Entry={ref:PDFRef;offset:number;object:PDFObject;stream?:number};
type Pending=Entry&{remainder:Uint8Array};
type Book={fileBytes:number;entries:Entry[];byRef:Map<PDFRef,Entry>;root:PDFDict};
const invalid=()=>Error('This PDF has an unsupported or inconsistent object layout. Use an unlocked PDF with one classic cross-reference table.');
type ParserBridge={bytes:{offset():number};parseDict:()=>PDFDict;parseDictOrStream:()=>PDFDict;skipWhitespaceAndComments:()=>void};
const ws=(c:number)=>c===0||c===9||c===10||c===12||c===13||c===32;
function skip(buf:Uint8Array,i:number){
 while(i<buf.length){if(ws(buf[i]))i++;else if(buf[i]===37){while(i<buf.length&&buf[i]!==10&&buf[i]!==13)i++;}else break;}
 return i;
}
function at(buf:Uint8Array,i:number,word:string){return i>=0&&i+word.length<=buf.length&&[...word].every((c,j)=>buf[i+j]===c.charCodeAt(0));}
function parseBody(bytes:Uint8Array,context:PDFContext,step:()=>void){
 // PDF-lib handles primitive/object syntax. Override nested stream discovery;
 // our xref framing validates encoded stream lengths without inflating anything.
 const parser=PDFObjectParser.forBytes(bytes,context), bridge=parser as unknown as ParserBridge;
 const original=parser.parseObject.bind(parser);
 let depth=0;
 bridge.parseDictOrStream=()=>bridge.parseDict();
 parser.parseObject=()=>{step();if(++depth>35)throw invalid();try{return original();}finally{depth--;}};
 bridge.skipWhitespaceAndComments();
 const object=parser.parseObject();
 return {object,after:bridge.bytes.offset()};
}
/** One parse per file: the combined inspector runs every audit on the same bytes. */
const bookCache=new WeakMap<Uint8Array,Book>();
function readIndexed(bytes:Uint8Array):Book{
 const cached=bookCache.get(bytes);
 if(cached)return cached;
 if(bytes.length<50||bytes.length>pdfResourceMaxBytes||!/^%PDF-[12]\.\d/.test(decode(bytes.subarray(0,10))))throw Error('Choose a PDF up to 8 MiB with a valid PDF header.');
 const tail=decode(bytes.subarray(Math.max(0,bytes.length-512)));
 const final=tail.match(/(?:^|[\r\n])startxref[ \t]*[\r\n][ \t\r\n]*(\d{1,8})[ \t\r\n]+%%EOF[ \t\r\n\f\0]*$/);
 if(!final)throw invalid();
 const xref=Number(final[1]), footerStart=bytes.length-tail.length+(final.index??0)+(final[0].startsWith('startxref')?0:1);
 if(xref<9||footerStart-xref>180_000||xref>=footerStart)throw invalid();
 const header=decode(bytes.subarray(xref,footerStart));
 const marker=header.match(/^xref[ \t]*[\r\n]+/);
 if(!marker)throw Error('Cross-reference streams are not supported. Use a PDF with a classic cross-reference table.');
 const lines=header.slice(marker[0].length).split(/\r\n|\n|\r/);
 let line=0,count=0,tokenCount=0;
 const xrefs:{ref:PDFRef;offset:number}[]=[],ids=new Set<number>(),positions=new Set<number>();
 for(;line<lines.length;){
  if(lines[line].trim()==='') {line++;continue;}
  if(/^trailer(?:\s|<|$)/.test(lines[line]))break;
  const subsection=lines[line++].match(/^[ \t]*(\d{1,7})[ \t]+(\d{1,5})[ \t]*$/);
  if(!subsection)throw invalid();
  const first=Number(subsection[1]),length=Number(subsection[2]);
  if(!length||(count+=length)>maxObjects||first+length>1_000_001)throw Error('Use at most 4,000 cross-reference entries.');
  for(let j=0;j<length;j++){
   const rec=lines[line++]?.match(/^(\d{10}) (\d{5}) ([nf])[ \t]*$/), id=first+j;
   if(!rec||ids.has(id))throw invalid();
   ids.add(id);
   if(rec[3]==='f')continue;
   const offset=Number(rec[1]),gen=Number(rec[2]);
   if(!id||gen>65534||offset<9||offset>=xref||positions.has(offset))throw invalid();
   positions.add(offset);
   xrefs.push({ref:PDFRef.of(id,gen),offset});
  }
 }
 if(!xrefs.length||line>=lines.length)throw invalid();
 const trailerBytes=new TextEncoder().encode(lines.slice(line).join('\n').replace(/^trailer/,''));
 const context=PDFContext.create();
 const step=()=>{if(++tokenCount>maxTokens)throw Error('This PDF has too many nested values to inspect.');};
 const parsed=parseBody(trailerBytes,context,step);
 const trailer=parsed.object;
 if(!(trailer instanceof PDFDict)||skip(trailerBytes,parsed.after)!==trailerBytes.length)throw invalid();
 if(trailer.get(key('Encrypt'))&&trailer.get(key('Encrypt'))!==PDFNull)throw Error('Unlock the PDF before inspecting its resources.');
 if(trailer.has(key('Prev'))||trailer.has(key('XRefStm')))throw Error('Incremental or hybrid PDFs are not supported. Use a freshly exported classic PDF.');
 const size=trailer.get(key('Size'));
 if(!(size instanceof PDFNumber)||!Number.isInteger(size.asNumber())||xrefs.some(v=>v.ref.objectNumber>=size.asNumber()))throw invalid();
 xrefs.sort((a,b)=>a.offset-b.offset);
 const pending:Pending[]=xrefs.map((entry,i)=>{
  const section=bytes.subarray(entry.offset,xrefs[i+1]?.offset??xref);
  const start=decode(section.subarray(0,72)).match(/^(\d{1,7})[ \t\n\r]+(\d{1,5})[ \t\n\r]+obj(?=[\s<\[{(/%])/);
  if(!start||Number(start[1])!==entry.ref.objectNumber||Number(start[2])!==entry.ref.generationNumber)throw invalid();
  const body=section.subarray(start[0].length);
  const {object,after}=parseBody(body,context,step);
  return {...entry,object,remainder:body.subarray(after)};
 });
 const byRef=new Map(pending.map(e=>[e.ref,e]));
 for(const entry of pending){
  const body=entry.remainder;
  let i=skip(body,0);
  if(at(body,i,'stream')){
   if(!(entry.object instanceof PDFDict))throw invalid();
   const rawType=entry.object.get(key('Type'));
   const type=rawType instanceof PDFRef?byRef.get(rawType)?.object:rawType;
   if(type===key('ObjStm')||type===key('XRef'))throw invalid();
   i+=6;
   if(body[i]===13&&body[i+1]===10)i+=2;
   else if(body[i]===10)i++;
   else throw invalid();
   const lengthVal=entry.object.get(key('Length'));
   const lengthObject=lengthVal instanceof PDFRef?byRef.get(lengthVal)?.object:lengthVal;
   const length=lengthObject instanceof PDFNumber?lengthObject.asNumber():NaN;
   if(!Number.isSafeInteger(length)||length<0||length>body.length-i)throw invalid();
   i+=length;
   if(body[i]===13)i++;
   if(body[i]===10)i++;
   if(!at(body,i,'endstream'))throw invalid();
   i=skip(body,i+9);
   entry.stream=length;
  }
  if(!at(body,i,'endobj')||skip(body,i+6)!==body.length||i+6<body.length&&!ws(body[i+6])&&body[i+6]!==37)throw invalid();
 }
 const rootRef=trailer.get(key('Root')),root=rootRef instanceof PDFRef?byRef.get(rootRef)?.object:undefined;
 if(!(root instanceof PDFDict)||root.get(key('Type'))!==key('Catalog'))throw invalid();
 const book={fileBytes:bytes.length,entries:pending,byRef,root};
 bookCache.set(bytes,book);
 return book;
}
const resolved=(book:Book,value:PDFObject|undefined)=>{
 if(!(value instanceof PDFRef))return value;
 const entry=book.byRef.get(value);
 if(!entry)throw invalid();
 return entry.object;
};
const lookup=(book:Book,dict:PDFDict,name:string)=>resolved(book,dict.get(key(name)));
const named=(o:PDFObject|undefined)=>o instanceof PDFName?o.decodeText():undefined;
const clean=(s:string|undefined)=>s?.slice(0,140).replace(/[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,'�');
function fontInfo(book:Book,font:PDFDict){
 const subtype=named(lookup(book,font,'Subtype'));
 const descendants=lookup(book,font,'DescendantFonts');
 const primary=subtype==='Type0'&&descendants instanceof PDFArray&&descendants.size()===1?resolved(book,descendants.get(0)):font;
 const desc=primary instanceof PDFDict?lookup(book,primary,'FontDescriptor'):undefined;
 const indications=desc instanceof PDFDict?['FontFile','FontFile2','FontFile3'].filter(k=>desc.has(key(k))):[];
 const real=desc instanceof PDFDict?indications.filter(k=>{const ref=desc.get(key(k));return ref instanceof PDFRef&&(book.byRef.get(ref)?.stream??0)>0;}):[];
 const embedding=subtype==='Type3'?'Type 3 glyph programs':real.length?'Embedded stream present':indications.length?'Unconfirmed declaration':subtype==='Type0'&&primary===font?'Unconfirmed declaration':'No embedded stream';
 const name=clean(named(lookup(book,font,'BaseFont'))??(desc instanceof PDFDict?named(lookup(book,desc,'FontName')):undefined))||'Unnamed font';
 return {name,subtype:clean(subtype)||'Unknown',embedding,programKeys:real,subsetName:/^[A-Z]{6}\+/.test(name)};
}
export function inspectPdfFontResources(bytes:Uint8Array){
 const book=readIndexed(bytes), pageNodes=new Set<PDFDict>();
 const fontMap=new Map<PDFDict,ReturnType<typeof fontInfo>&{pages:number[]}>();
 let pages=0,walkCount=0;
 function resources(node:PDFDict,page:number,seen:Set<PDFDict>,depth:number){
  if(seen.has(node))return;
  if(++walkCount>20_000||depth>24)throw Error('The PDF resource tree is too large or deeply nested.');
  seen.add(node);
  const fonts=lookup(book,node,'Font');
  if(fonts!==undefined&&!(fonts instanceof PDFDict))throw invalid();
  if(fonts instanceof PDFDict)for(const [,entry] of fonts.entries()){
   if(++walkCount>20_000)throw invalid();
   const font=resolved(book,entry);
   if(!(font instanceof PDFDict))throw invalid();
   let info=fontMap.get(font);
   if(!info){
    if(fontMap.size>=500)throw Error('Use at most 500 different font resources.');
    info={...fontInfo(book,font),pages:[]};fontMap.set(font,info);
   }
   if(info.pages.at(-1)!==page)info.pages.push(page);
  }
  const xobjects=lookup(book,node,'XObject');
  if(xobjects!==undefined&&!(xobjects instanceof PDFDict))throw invalid();
  if(xobjects instanceof PDFDict)for(const [,obj] of xobjects.entries()){
   if(++walkCount>20_000)throw invalid();
   const child=resolved(book,obj);
   if(child instanceof PDFDict&&lookup(book,child,'Subtype')===key('Form')){
    const inner=lookup(book,child,'Resources');
    if(inner instanceof PDFDict)resources(inner,page,seen,depth+1);
    else if(inner!==undefined)throw invalid();
   }
  }
 }
 function visit(node:PDFObject|undefined,inherited:PDFDict|undefined,depth:number){
  if(!(node instanceof PDFDict)||pageNodes.has(node)||depth>28||pageNodes.size>=2000)throw invalid();
  pageNodes.add(node);
  const current=lookup(book,node,'Resources');
  if(current!==undefined&&!(current instanceof PDFDict))throw invalid();
  const visible=current??inherited;
  const type=lookup(book,node,'Type');
  if(type===key('Page')){
   if(++pages>300)throw Error('Choose a PDF with at most 300 pages.');
   if(visible)resources(visible,pages,new Set(),0);
  }else if(type===key('Pages')){
   const kids=lookup(book,node,'Kids');
   if(!(kids instanceof PDFArray)||kids.size()>2000)throw invalid();
   for(let i=0;i<kids.size();i++)visit(resolved(book,kids.get(i)),visible,depth+1);
  }else throw invalid();
 }
 visit(lookup(book,book.root,'Pages'),undefined,0);
 if(!pages)throw invalid();
 return {pageCount:pages,uniqueFontResources:fontMap.size,fonts:[...fontMap.values()]};
}
export function inspectPdfEncodedSizes(bytes:Uint8Array){
 const book=readIndexed(bytes),pagePayloads=new Set<PDFRef>(),fontPayloads=new Set<PDFRef>();
 const addRef=(target:Set<PDFRef>,v:PDFObject)=>{if(!(v instanceof PDFRef)||book.byRef.get(v)?.stream===undefined)throw invalid();target.add(v);};
 for(const entry of book.entries){
  const object=entry.object;
  if(!(object instanceof PDFDict))continue;
  const type=lookup(book,object,'Type');
  if(type===key('Page')){
   const common=object.get(key('Contents'));
   if(!common||common===PDFNull)continue;
   const content=resolved(book,common);
   if(content instanceof PDFArray){
    for(let j=0;j<content.size();j++)addRef(pagePayloads,content.get(j));
   }else addRef(pagePayloads,common);
  }
  if(type===key('FontDescriptor'))for(const k of ['FontFile','FontFile2','FontFile3']){
   const obj=object.get(key(k));if(obj&&obj!==PDFNull)addRef(fontPayloads,obj);
  }
 }
 const categories={
  images:{streams:0,bytes:0},fontPrograms:{streams:0,bytes:0},attachments:{streams:0,bytes:0},
  pageContents:{streams:0,bytes:0},formResources:{streams:0,bytes:0},other:{streams:0,bytes:0},
 };
 let encodedStreamBytes=0;
 const largest:{object:number;generation:number;group:keyof typeof categories;bytes:number}[]=[];
 for(const {ref,object,stream} of book.entries){
  if(stream===undefined||!(object instanceof PDFDict))continue;
  const group=lookup(book,object,'Type')===key('EmbeddedFile')?'attachments':lookup(book,object,'Subtype')===key('Image')?'images':fontPayloads.has(ref)?'fontPrograms':pagePayloads.has(ref)?'pageContents':lookup(book,object,'Subtype')===key('Form')?'formResources':'other';
  categories[group].streams++;categories[group].bytes+=stream;encodedStreamBytes+=stream;
  largest.push({object:ref.objectNumber,generation:ref.generationNumber,group,bytes:stream});
 }
 if(encodedStreamBytes>book.fileBytes)throw invalid();
 return {fileBytes:book.fileBytes,indexedObjects:book.entries.length,encodedStreams:largest.length,encodedStreamBytes,otherFileBytes:book.fileBytes-encodedStreamBytes,categories,largest:largest.sort((a,b)=>b.bytes-a.bytes||a.object-b.object).slice(0,10)};
}

const rootError=(topic:string)=>Error('This PDF contains invalid or unsupported '+topic+' entries.');
function declarationArray(value:PDFObject|undefined,topic:string,limit:number){
 if(value===undefined)return [];
 if(!(value instanceof PDFArray)||value.size()>limit)throw rootError(topic);
 return Array.from({length:value.size()},(_,i)=>value.get(i));
}
function declarationText(value:PDFObject|undefined,topic:string){
 if(value===undefined)return undefined;
 if(!(value instanceof PDFString||value instanceof PDFHexString))throw rootError(topic);
 const decoded=value.decodeText();
 if(decoded.length>320||Array.from(decoded).length>160)throw rootError(topic);
 return decoded.replace(/[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,'�');
}
function declarativeInt(value:PDFObject|undefined,min:number,max:number,topic:string){
 const num=value instanceof PDFNumber?value.asNumber():NaN;
 if(!Number.isInteger(num)||num<min||num>max)throw rootError(topic);
 return num;
}
function countOrderedPages(book:Book){
 const seen=new Set<PDFDict>();
 function walk(node:PDFObject|undefined,depth:number):number{
  if(!(node instanceof PDFDict)||seen.has(node)||depth>28||seen.size>=2000)throw invalid();
  seen.add(node);
  const type=lookup(book,node,'Type');
  if(type===key('Page'))return 1;
  if(type!==key('Pages'))throw invalid();
  const kids=declarationArray(lookup(book,node,'Kids'),'page tree',2000);
  if(!kids.length)throw invalid();
  let count=0;
  for(const child of kids){
   count+=walk(resolved(book,child),depth+1);
   if(count>300)throw Error('Choose a PDF with at most 300 pages.');
  }
  if(declarativeInt(lookup(book,node,'Count'),1,300,'page tree')!==count)throw invalid();
  return count;
 }
 return walk(lookup(book,book.root,'Pages'),0);
}
function romanLabel(value:number){
 const symbols=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']] as const;
 let result='';
 for(const [n,label] of symbols)while(value>=n){result+=label;value-=n;}
 return result;
}
export function inspectPdfViewerLabels(bytes:Uint8Array){
 const book=readIndexed(bytes),pageCount=countOrderedPages(book),topic='viewer page label';
 const tree=lookup(book,book.root,'PageLabels');
 const seen=new Set<PDFDict>();
 const rules=new Map<number,{style:string;start:number;prefix:string}>();
 function visit(node:PDFObject|undefined,depth:number):[number,number]{
  if(!(node instanceof PDFDict)||seen.has(node)||depth>20||seen.size>=600)throw rootError(topic);
  seen.add(node);
  const kids=lookup(book,node,'Kids'),nums=lookup(book,node,'Nums');
  if((kids===undefined)===(nums===undefined))throw rootError(topic);
  let low=-1,high=-1;
  if(nums!==undefined){
   const values=declarationArray(nums,topic,pageCount*2);
   if(!values.length||values.length%2)throw rootError(topic);
   for(let i=0;i<values.length;i+=2){
    const position=declarativeInt(resolved(book,values[i]),0,pageCount-1,topic);
    if(position<=high||rules.has(position))throw rootError(topic);
    if(low===-1)low=position;
    high=position;
    const rule=resolved(book,values[i+1]);
    if(!(rule instanceof PDFDict))throw rootError(topic);
    const raw=lookup(book,rule,'S'),style=raw===undefined?'':named(raw);
    if(style===undefined||!['','D','R','r','A','a'].includes(style))throw rootError(topic);
    const st=lookup(book,rule,'St');
    const start=st===undefined?1:declarativeInt(st,1,style.toUpperCase()==='R'?3999:1_000_000,topic);
    rules.set(position,{style,start,prefix:declarationText(lookup(book,rule,'P'),topic)??''});
   }
  }else{
   const children=declarationArray(kids,topic,pageCount);
   if(!children.length)throw rootError(topic);
   for(const child of children){
    const [from,to]=visit(resolved(book,child),depth+1);
    if(from<=high)throw rootError(topic);
    if(low===-1)low=from;
    high=to;
   }
  }
  const rawLimits=lookup(book,node,'Limits');
  if(rawLimits!==undefined){
   const limits=declarationArray(rawLimits,topic,2);
   if(limits.length!==2||declarativeInt(resolved(book,limits[0]),0,pageCount-1,topic)!==low||declarativeInt(resolved(book,limits[1]),0,pageCount-1,topic)!==high)throw rootError(topic);
  }
  return [low,high];
 }
 if(tree!==undefined&&visit(tree,0)[0]!==0)throw rootError(topic);
 let active={style:'D',start:1,prefix:''},offset=0;
 const positionsByLabel=new Map<string,number[]>();
 const pages=Array.from({length:pageCount},(_,i)=>{
  const next=rules.get(i);
  if(next){active=next;offset=i;}
  const n=active.start+i-offset;
  if((active.style.toUpperCase()==='R'&&n>3999)||(active.style.toUpperCase()==='A'&&n>26*32))throw rootError(topic);
  const suffix=active.style==='D'?String(n):active.style==='R'?romanLabel(n):active.style==='r'?romanLabel(n).toLowerCase():active.style==='A'||active.style==='a'?String.fromCharCode((active.style==='A'?65:97)+(n-1)%26).repeat(Math.ceil(n/26)):'';
  const label=active.prefix+suffix;
  const positions=positionsByLabel.get(label)??[];
  positions.push(i+1);positionsByLabel.set(label,positions);
  return {position:i+1,label};
 });
 return {pageCount,usesViewerLabels:tree!==undefined,pages,duplicateLabels:[...positionsByLabel].filter(([,positions])=>positions.length>1).map(([label,positions])=>({label,positions}))};
}

export function inspectPdfLayerDefaults(bytes:Uint8Array){
 const book=readIndexed(bytes),topic='layer';
 const properties=lookup(book,book.root,'OCProperties');
 if(properties===undefined)return {layerCount:0,baseState:null,automaticRules:0,alternateConfigurations:0,layers:[]};
 if(!(properties instanceof PDFDict))throw rootError(topic);
 const config=lookup(book,properties,'D');
 if(!(config instanceof PDFDict))throw rootError(topic);
 const declared=declarationArray(lookup(book,properties,'OCGs'),topic,500);
 const base=lookup(book,config,'BaseState'),baseState=base===undefined?'ON':named(base);
 if(baseState!=='ON'&&baseState!=='OFF'&&baseState!=='Unchanged')throw rootError(topic);
 const known=new Set<PDFRef>();
 for(const ref of declared){
  if(!(ref instanceof PDFRef)||known.has(ref))throw rootError(topic);
  known.add(ref);
 }
 function refs(config:PDFDict,prop:string){
  const result=new Set<PDFRef>();
  for(const ref of declarationArray(lookup(book,config,prop),topic,500)){
   if(!(ref instanceof PDFRef)||!known.has(ref)||result.has(ref))throw rootError(topic);
   result.add(ref);
  }
  return result;
 }
 const on=refs(config,'ON'),off=refs(config,'OFF'),locked=refs(config,'Locked');
 const layers=[...known].map(ref=>{
  const layer=resolved(book,ref);
  if(!(layer instanceof PDFDict)||lookup(book,layer,'Type')!==key('OCG'))throw rootError(topic);
  const name=declarationText(lookup(book,layer,'Name'),topic);
  if(name===undefined||on.has(ref)&&off.has(ref))throw rootError(topic);
  const override=on.has(ref)?'ON':off.has(ref)?'OFF':null;
  const defaultState=override??baseState;
  return {name,object:ref.objectNumber,generation:ref.generationNumber,defaultState,override,locked:locked.has(ref)};
 });
 return {layerCount:layers.length,baseState,automaticRules:declarationArray(lookup(book,config,'AS'),topic,500).length,alternateConfigurations:declarationArray(lookup(book,properties,'Configs'),topic,100).length,layers};
}

export function inspectPdfOutputIntents(bytes:Uint8Array){
 const book=readIndexed(bytes),topic='output intent';
 const list=declarationArray(lookup(book,book.root,'OutputIntents'),topic,50);
 const intents=list.map((item,i)=>{
  const obj=resolved(book,item);
  if(!(obj instanceof PDFDict))throw rootError(topic);
  const type=lookup(book,obj,'Type');
  if(type!==undefined&&type!==key('OutputIntent'))throw rootError(topic);
  const subtype=clean(named(lookup(book,obj,'S')));
  const conditionIdentifier=declarationText(lookup(book,obj,'OutputConditionIdentifier'),topic);
  if(!subtype||conditionIdentifier===undefined)throw rootError(topic);
  const profile=obj.get(key('DestOutputProfile')), external=lookup(book,obj,'DestOutputProfileRef');
  if(external!==undefined&&!(external instanceof PDFDict)||profile!==undefined&&external!==undefined)throw rootError(topic);
  const payload=profile instanceof PDFRef?book.byRef.get(profile):undefined;
  if(profile!==undefined&&(!(payload?.object instanceof PDFDict)||!payload.stream))throw rootError(topic);
  const profileDict=payload?.object;
  const channelValue=profileDict instanceof PDFDict?lookup(book,profileDict,'N'):undefined;
  return {index:i+1,subtype,conditionIdentifier,profile:payload?'Embedded stream present':external?'External profile declaration':'None declared',encodedBytes:payload?.stream??null,declaredChannels:channelValue===undefined?null:declarativeInt(channelValue,1,15,topic)};
 });
 return {intentCount:intents.length,intents};
}

// Perform bounded structure preflight before the general-purpose writer loads a file.
export function preflightPdfDeclarationEdit(bytes:Uint8Array){
 const book=readIndexed(bytes);
 if(skip(bytes.subarray(0,book.entries[0].offset),0)!==book.entries[0].offset)throw invalid();
 const pageCount=countOrderedPages(book);
 const pagesKey=key('Pages'), parentKey=key('Parent'), kidsKey=key('Kids'),typeKey=key('Type');
 const pageRoot=book.root.get(pagesKey);
 const root=resolved(book,pageRoot);
 if(!(pageRoot instanceof PDFRef)||!(root instanceof PDFDict)||root.has(parentKey))throw invalid();
 function verifyParents(node:PDFDict,reference:PDFRef){
  if(node.get(typeKey)!==pagesKey)return;
  const kids=resolved(book,node.get(kidsKey));
  if(!(kids instanceof PDFArray))throw invalid();
  for(let index=0;index<kids.size();index++){
   const ref=kids.get(index);
   const child=resolved(book,ref);
   if(!(child instanceof PDFDict)||!(ref instanceof PDFRef)||child.get(parentKey)!==reference)throw invalid();
   verifyParents(child,ref);
  }
 }
 verifyParents(root,pageRoot);
 if(book.root.has(key('Perms')))throw Error('Certified PDFs are not supported. Start with an unsigned source copy.');
 function checkSigned(o:PDFObject){
  if(o instanceof PDFArray){for(let i=0;i<o.size();i++)checkSigned(o.get(i));}
  else if(o instanceof PDFDict){
   if(o.has(key('ByteRange'))||o.has(key('XFA'))||o.get(key('Type'))===key('Sig'))throw Error('Signed or XFA PDFs are not supported. Start with an unsigned standard source copy.');
   for(const [,value] of o.entries())checkSigned(value);
  }
 }
 for(const entry of book.entries)checkSigned(entry.object);
 return pageCount;
}

type ReviewPage={dict:PDFDict;media:PDFObject|undefined;crop:PDFObject|undefined;resources:PDFObject|undefined};
function reviewPages(book:Book){
 const pages:ReviewPage[]=[],seen=new Set<PDFDict>();
 function walk(node:PDFObject|undefined,depth:number,media?:PDFObject,crop?:PDFObject,resources?:PDFObject):number{
  if(!(node instanceof PDFDict)||seen.has(node)||depth>28||seen.size>=2000)throw invalid();
  seen.add(node);
  media=lookup(book,node,'MediaBox')??media;
  crop=lookup(book,node,'CropBox')??crop;
  resources=node.get(key('Resources'))??resources;
  const type=lookup(book,node,'Type');
  if(type===key('Page')){
   if(pages.length>=300)throw Error('Choose a PDF with at most 300 pages.');
   pages.push({dict:node,media,crop,resources});
   return 1;
  }
  if(type!==key('Pages'))throw invalid();
  const kids=declarationArray(lookup(book,node,'Kids'),'page tree',2000);
  if(!kids.length)throw invalid();
  const count=kids.reduce((sum,child)=>sum+walk(resolved(book,child),depth+1,media,crop,resources),0);
  if(declarativeInt(lookup(book,node,'Count'),1,300,'page tree')!==count)throw invalid();
  return count;
 }
 walk(lookup(book,book.root,'Pages'),0);
 return pages;
}
function reviewPageAnnotations(book:Book,pages:ReviewPage[]){
 let seen=0;
 return pages.map(({dict})=>declarationArray(lookup(book,dict,'Annots'),'annotations',1200).map(ref=>{
  if(++seen>3000)throw Error('Use a PDF with at most 3,000 page annotation entries.');
  const annotation=resolved(book,ref);
  if(!(annotation instanceof PDFDict))throw rootError('annotation');
  return annotation;
 }));
}

export function inspectPdfAttachmentLocations(bytes:Uint8Array){
 const book=readIndexed(bytes),pages=reviewPages(book),annotations=reviewPageAnnotations(book,pages);
 type Source={source:'Attachment panel'|'Document associated files'|'Page associated files'|'Page attachment annotation';page?:number;entry:number};
 type Link=Source&{status:'Embedded'|'No embedded file declared'|'Unresolved embedded reference'|'Missing file specification';streams:number};
 const links:Link[]=[],embedded=new Set<PDFRef>(),specs=new Set<PDFDict>();
 function add(raw:PDFObject|undefined,source:Source){
  if(links.length>=1500)throw Error('Use a PDF with at most 1,500 attachment references.');
  const spec=raw instanceof PDFRef?book.byRef.get(raw)?.object:raw;
  if(!(spec instanceof PDFDict)){links.push({...source,status:'Missing file specification',streams:0});return;}
  specs.add(spec);
  // Do not inspect names, descriptions, paths, stream contents, or remote files.
  const rawEf=spec.get(key('EF'));
  const ef=rawEf instanceof PDFRef?book.byRef.get(rawEf)?.object:rawEf;
  const refs=new Set<PDFRef>();
  let unresolved=false;
  if(ef instanceof PDFDict)for(const format of ['F','UF','DOS','Mac','Unix']){
   const ref=ef.get(key(format));
   if(ref===undefined)continue;
   if(ref instanceof PDFRef&&book.byRef.get(ref)?.stream!==undefined){refs.add(ref);embedded.add(ref);}
   else unresolved=true;
  }
  else if(rawEf!==undefined)unresolved=true;
  links.push({...source,status:unresolved?'Unresolved embedded reference':refs.size?'Embedded':'No embedded file declared',streams:refs.size});
 }
 const seen=new Set<PDFDict>();
 let entry=0;
 function visit(node:PDFObject|undefined,depth:number){
  if(!(node instanceof PDFDict)||seen.has(node)||seen.size>=512||depth>18)throw rootError('embedded-files tree');
  seen.add(node);
  const values=declarationArray(lookup(book,node,'Names'),'embedded-files names',3000);
  if(values.length%2)throw rootError('embedded-files names');
  for(let i=1;i<values.length;i+=2)add(values[i],{source:'Attachment panel',entry:++entry});
  for(const child of declarationArray(lookup(book,node,'Kids'),'embedded-files tree',512))visit(resolved(book,child),depth+1);
 }
 const names=lookup(book,book.root,'Names');
 if(names!==undefined&&!(names instanceof PDFDict))throw rootError('catalog names');
 if(names instanceof PDFDict&&names.has(key('EmbeddedFiles')))visit(lookup(book,names,'EmbeddedFiles'),0);
 declarationArray(lookup(book,book.root,'AF'),'document associated files',1500).forEach((raw,i)=>add(raw,{source:'Document associated files',entry:i+1}));
 pages.forEach(({dict},i)=>{
  declarationArray(lookup(book,dict,'AF'),'page associated files',1500).forEach((raw,j)=>add(raw,{source:'Page associated files',page:i+1,entry:j+1}));
  annotations[i].forEach((annot,j)=>{
   if(lookup(book,annot,'Subtype')===key('FileAttachment'))add(annot.get(key('FS')),{source:'Page attachment annotation',page:i+1,entry:j+1});
  });
 });
 return {pageCount:pages.length,referenceCount:links.length,distinctSpecifications:specs.size,distinctEmbeddedStreams:embedded.size,links,
  scope:'Attachment panel, document/page associated files and page attachment annotations only. Names are omitted. No attachment payloads are decoded and no external targets are opened.'};
}

export function inspectPdfArtworkBounds(bytes:Uint8Array){
 const book=readIndexed(bytes);
 function rect(value:PDFObject|undefined){
  if(!(value instanceof PDFArray)||value.size()!==4)return null;
  const nums=Array.from({length:4},(_,i)=>{
   const item=resolved(book,value.get(i));
   return item instanceof PDFNumber?item.asNumber():NaN;
  });
  if(nums.some(n=>!Number.isFinite(n)||Math.abs(n)>1e7)||nums[0]>=nums[2]||nums[1]>=nums[3])return null;
  return nums as [number,number,number,number];
 }
 const pages=reviewPages(book).map(({dict,media,crop},i)=>{
  const raw=lookup(book,dict,'ArtBox'),artBox=rect(raw);
  const rawUnit=lookup(book,dict,'UserUnit');
  const defaultUnit=rawUnit===undefined||rawUnit instanceof PDFNumber&&rawUnit.asNumber()===1;
  const cropBox=rect(crop??media);
  const status=raw===undefined?'No explicit ArtBox':!artBox?'Invalid ArtBox':!cropBox?'Invalid visible bounds':
   artBox[0]<cropBox[0]||artBox[1]<cropBox[1]||artBox[2]>cropBox[2]||artBox[3]>cropBox[3]?'Extends beyond CropBox':'Within CropBox';
  return {page:i+1,status,artBox,cropBox,cropSource:crop===undefined?'MediaBox fallback':'CropBox',standardPoints:defaultUnit};
 });
 return {pageCount:pages.length,declaredPages:pages.filter(p=>p.status!=='No explicit ArtBox').length,pages,
  scope:'Unrotated stored PDF coordinates, not rendered artwork. The declared CropBox or MediaBox fallback is used; no print compliance or ink coverage checks.'};
}

export function inspectPdfWidgetAppearances(bytes:Uint8Array){
 const book=readIndexed(bytes),pages=reviewPages(book),annotations=reviewPageAnnotations(book,pages);
 const stream=(raw:PDFObject|undefined)=>raw instanceof PDFRef&&book.byRef.get(raw)?.stream!==undefined;
 const soft=(raw:PDFObject|undefined)=>raw instanceof PDFRef?book.byRef.get(raw)?.object:raw;
 let widgetCount=0,needsReview=0;
 const results=annotations.map((list,i)=>{
  const widgets=list.flatMap((annot,j)=>{
   if(lookup(book,annot,'Subtype')!==key('Widget'))return [];
   widgetCount++;
   const rawAp=annot.get(key('AP')),ap=soft(rawAp);
   const n=ap instanceof PDFDict?ap.get(key('N')):undefined,normal=soft(n);
   const state=soft(annot.get(key('AS')));
   let status:string,states=0;
   if(rawAp!==undefined&&(!(ap instanceof PDFDict)||stream(rawAp)))status='Invalid appearance dictionary';
   else if(n===undefined)status='No normal appearance';
   else if(stream(n))status='Normal stream present';
   else if(normal instanceof PDFDict){
    states=normal.entries().filter(([,item])=>stream(item)).length;
    if(!states||states!==normal.entries().length)status='Invalid normal state map';
    else if(!(state instanceof PDFName))status='No usable selected state';
    else if(!stream(normal.get(state)))status='Selected state has no stream';
    else status='Selected state stream present';
   }else status='Invalid normal appearance';
   if(status!=='Normal stream present'&&status!=='Selected state stream present')needsReview++;
   return [{entry:j+1,status,storedStateStreams:states}];
  });
  return {page:i+1,widgetCount:widgets.length,widgets};
 });
 return {pageCount:pages.length,widgetCount,needsReview,pages:results,
  scope:'Normal appearance declarations on page Widget annotations only. Streams, field names, answers and selected state names are not exported. Actual rendering is not checked.'};
}

function b23ImageInfo(book:Book,stream:PDFDict){
 const dim=(label:string)=>{
  const value=lookup(book,stream,label);
  const n=value instanceof PDFNumber?value.asNumber():0;
  return Number.isSafeInteger(n)&&n>0?n:null;
 };
 const w=dim('Width'),h=dim('Height');
 const bits=dim('BitsPerComponent');
 return {width:w,height:h,bitsPerComponent:bits!==null&&[1,2,4,8,16].includes(bits)?bits:null};
}
export function inspectPdfPageThumbnails(bytes:Uint8Array){
 const book=readIndexed(bytes);
 const pages=reviewPages(book).map(({dict},i)=>{
  const thumb=dict.get(key('Thumb')),entry=thumb instanceof PDFRef?book.byRef.get(thumb):undefined;
  const image=entry?.object instanceof PDFDict&&entry.stream!==undefined&&lookup(book,entry.object,'Subtype')===key('Image')?entry.object:undefined;
  const info=image?b23ImageInfo(book,image):null;
  const status=thumb===undefined?'Not declared':!image?'Not an indexed image stream':!info?.width||!info.height?'Invalid dimensions':'Declared';
  return {page:i+1,status,width:info?.width??null,height:info?.height??null};
 });
 return {pageCount:pages.length,declaredPages:pages.filter(p=>p.status!=='Not declared').length,pages,scope:'Page-level embedded thumbnail declarations only. A viewer can generate other previews. No pixels are decoded or checked.'};
}
export function inspectPdfPageImageDimensions(bytes:Uint8Array){
 const book=readIndexed(bytes),pages=reviewPages(book);
 const images=new Map<PDFRef,ReturnType<typeof b23ImageInfo>&{resource:number;pages:number[]}>();
 let visited=0;
 for(const [i,{resources}] of pages.entries()){
  const dict=resolved(book,resources);
  if(dict===undefined)continue;
  if(!(dict instanceof PDFDict))throw rootError('page resource');
  const xobjects=lookup(book,dict,'XObject');
  if(xobjects===undefined)continue;
  if(!(xobjects instanceof PDFDict))throw rootError('page XObject');
  for(const [,ref] of xobjects.entries()){
   if(++visited>12000)throw Error('Use at most 12,000 page resource references.');
   const entry=ref instanceof PDFRef?book.byRef.get(ref):undefined;
   if(!(ref instanceof PDFRef)||!entry)throw rootError('image resource reference');
   if(!(entry.object instanceof PDFDict)||entry.stream===undefined)throw rootError('XObject stream');
   if(lookup(book,entry.object,'Subtype')!==key('Image'))continue;
   let image=images.get(ref);
   if(!image){
    if(images.size>=500)throw Error('Use at most 500 distinct page image resources.');
    image={resource:images.size+1,...b23ImageInfo(book,entry.object),pages:[]};
    images.set(ref,image);
   }
   if(image.pages.at(-1)!==i+1)image.pages.push(i+1);
  }
 }
 return {pageCount:pages.length,uniqueImageResources:images.size,images:[...images.values()],scope:'Direct page image XObject declarations, including inherited page resources. No names, drawn placements, DPI, pixels, inline images or nested form images. A resource may be declared but not drawn.'};
}
type ImageSpace='Device RGB'|'Device CMYK'|'Device gray'|'Calibrated RGB'|'Calibrated gray'|'Lab'|'ICC profile'|'Indexed palette'|'Spot color'|'DeviceN'|'Image mask'|'Not declared'|'Unresolved';
type ColorDeclaration={space:ImageSpace;components:number|null;baseSpace?:ImageSpace};
type ImageColorRow={resource:number;pages:number[];declarations:(ColorDeclaration&{pages:number[]})[]};
export type PdfImageColorReport={pageCount:number;uniqueImageResources:number;counts:{space:ImageSpace;resources:number}[];images:ImageColorRow[];scope:string};
const imageDeviceSpaces:Readonly<Record<string,ColorDeclaration>>={
 DeviceRGB:{space:'Device RGB',components:3},
 DeviceCMYK:{space:'Device CMYK',components:4},
 DeviceGray:{space:'Device gray',components:1},
};
const unresolvedColor=():ColorDeclaration=>({space:'Unresolved',components:null});

/** Reads bounded PDF image declarations without decoding pixels, streams or profiles. */
export function inspectPdfImageColorSpaces(bytes:Uint8Array):PdfImageColorReport{
 const book=readIndexed(bytes),pages=reviewPages(book);
 const images=new Map<PDFRef,{resource:number;pages:Set<number>;declarations:Map<string,ColorDeclaration&{pages:number[]}>}>();
 const soft=(o:PDFObject|undefined)=>o instanceof PDFRef?book.byRef.get(o)?.object:o;
 const number=(o:PDFObject|undefined)=>{const v=soft(o);return v instanceof PDFNumber?v.asNumber():NaN;};
 const intBetween=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max;
 let references=0;

 function classify(raw:PDFObject|undefined,aliases:PDFDict|undefined,depth=0):ColorDeclaration{
  if(depth>10)return unresolvedColor();
  if(raw===undefined||raw===PDFNull)return {space:'Not declared',components:null};
  const value=soft(raw);
  if(value instanceof PDFName){
   const name=value.decodeText();
   if(Object.hasOwn(imageDeviceSpaces,name))return imageDeviceSpaces[name];
   const next=aliases?.get(value);
   return next===undefined?unresolvedColor():classify(next,aliases,depth+1);
  }
  if(!(value instanceof PDFArray)||value.size()<2)return unresolvedColor();
  const kind=named(soft(value.get(0))),argument=value.get(1);
  const params=soft(argument);
  switch(kind){
   case 'CalRGB':
   case 'CalGray':
   case 'Lab':
    if(value.size()!==2||!(params instanceof PDFDict))return unresolvedColor();
    if(kind==='CalRGB')return {space:'Calibrated RGB',components:3};
    if(kind==='CalGray')return {space:'Calibrated gray',components:1};
    return {space:'Lab',components:3};
   case 'ICCBased':{
    if(value.size()!==2||!(argument instanceof PDFRef)||book.byRef.get(argument)?.stream===undefined||!(params instanceof PDFDict))return unresolvedColor();
    const n=number(params.get(key('N')));
    return [1,3,4].includes(n)?{space:'ICC profile',components:n}:unresolvedColor();
   }
   case 'Indexed':{
    if(value.size()!==4||!intBetween(number(value.get(2)),0,255))return unresolvedColor();
    const tableRef=value.get(3),table=soft(tableRef);
    if(!(table instanceof PDFString)&&!(table instanceof PDFHexString)&&!(tableRef instanceof PDFRef&&book.byRef.get(tableRef)?.stream!==undefined))return unresolvedColor();
    const base=classify(argument,aliases,depth+1).space;
    return base==='Unresolved'||base==='Not declared'||base==='Indexed palette'||base==='Spot color'||base==='DeviceN'?unresolvedColor():{space:'Indexed palette',components:1,baseSpace:base};
   }
   case 'Separation':
    return value.size()===4&&params instanceof PDFName?{space:'Spot color',components:1}:unresolvedColor();
   case 'DeviceN':{
    if((value.size()!==4&&value.size()!==5)||!(params instanceof PDFArray)||!intBetween(params.size(),1,32))return unresolvedColor();
    return params.asArray().every(part=>soft(part) instanceof PDFName)?{space:'DeviceN',components:params.size()}:unresolvedColor();
   }
   default:return unresolvedColor();
  }
 }

 function walk(resources:PDFObject|undefined,page:number,seen:Set<PDFDict>,depth:number){
  if(resources===undefined||resources===PDFNull)return;
  const dict=soft(resources);
  if(!(dict instanceof PDFDict))throw rootError('image color resources');
  if(depth>20)throw Error('Image color resources are nested more than 20 levels deep.');
  if(seen.has(dict))return;
  seen.add(dict);
  const rawAliases=soft(dict.get(key('ColorSpace'))),aliases=rawAliases instanceof PDFDict?rawAliases:undefined;
  const rawObjects=dict.get(key('XObject')),objects=soft(rawObjects);
  if(rawObjects===undefined||rawObjects===PDFNull)return;
  if(!(objects instanceof PDFDict))throw rootError('image color XObject dictionary');
  for(const [,ref] of objects.entries()){
   if(++references>12000)throw Error('Use at most 12,000 image and form resource references.');
   const entry=ref instanceof PDFRef?book.byRef.get(ref):undefined;
   if(!(ref instanceof PDFRef)||!entry||!(entry.object instanceof PDFDict)||entry.stream===undefined)throw rootError('image color XObject stream');
   const subtype=named(soft(entry.object.get(key('Subtype'))));
   if(subtype==='Form'){
    const inner=entry.object.get(key('Resources'));
    if(inner!==undefined&&inner!==PDFNull)walk(inner,page,seen,depth+1);
    continue;
   }
   if(subtype!=='Image')continue;
   let row=images.get(ref);
   if(!row){
    if(images.size>=500)throw Error('Use at most 500 distinct image resources for color inspection.');
    row={resource:images.size+1,pages:new Set(),declarations:new Map()};
    images.set(ref,row);
   }
   row.pages.add(page);
   const mask=soft(entry.object.get(key('ImageMask')));
   const declaration:ColorDeclaration=mask===PDFBool.True?{space:'Image mask',components:null}:classify(entry.object.get(key('ColorSpace')),aliases);
   const id=JSON.stringify(declaration);
   let variant=row.declarations.get(id);
   if(!variant){variant={...declaration,pages:[]};row.declarations.set(id,variant);}
   if(variant.pages.at(-1)!==page)variant.pages.push(page);
  }
 }

 pages.forEach(({resources},i)=>walk(resources,i+1,new Set(),0));
 const counts=new Map<ImageSpace,number>();
 const rows=[...images.values()].map(({resource,pages,declarations})=>{
  const variants=[...declarations.values()];
  for(const space of new Set(variants.map(item=>item.space)))counts.set(space,(counts.get(space)??0)+1);
  return {resource,pages:[...pages],declarations:variants};
 });
 return {pageCount:pages.length,uniqueImageResources:rows.length,counts:[...counts].map(([space,resources])=>({space,resources})),images:rows,
  scope:'Stored image declarations in page resources and nested forms with explicit resources. One image may have different declarations on different pages. Does not decode pixels or ICC profiles, check output intents, evaluate default substitutions, inspect inline images or predict printed color. Declared images may never be drawn. Classic PDF up to 8 MiB.'};
}

export function inspectPdfTextMarkupGeometry(bytes:Uint8Array){
 const book=readIndexed(bytes),pages=reviewPages(book),annotations=reviewPageAnnotations(book,pages);
 const kinds=['Highlight','Underline','StrikeOut','Squiggly'];
 const numberList=(item:PDFObject|undefined)=>{
  if(!(item instanceof PDFArray)||item.size()>1024)return null;
  const numbers=item.asArray().map(x=>{const v=resolved(book,x);return v instanceof PDFNumber?v.asNumber():NaN;});
  return numbers.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e7)?numbers:null;
 };
 const marks=annotations.flatMap((entries,i)=>entries.flatMap((dict,j)=>{
  const kind=named(lookup(book,dict,'Subtype'));
  if(!kind||!kinds.includes(kind))return [];
  const r=numberList(lookup(book,dict,'Rect')),q=numberList(lookup(book,dict,'QuadPoints'));
  const rectOK=r?.length===4&&r[0]!==r[2]&&r[1]!==r[3];
  const validList=!!q?.length&&q.length%8===0;
  let degenerate=0,outside=0;
  if(q&&validList)for(let p=0;p<q.length;p+=8){
   const pts=[0,2,4,6].map(n=>[q[p+n],q[p+n+1]]);
   let straight=false;
   for(let a=0;a<2;a++)for(let b=a+1;b<3;b++)for(let c=b+1;c<4;c++){
    const [x,y]=pts[a], [u,v]=pts[b],[m,n]=pts[c];
    if((u-x)*(n-y)===(v-y)*(m-x))straight=true;
   }
   if(straight)degenerate++;
   if(rectOK&&pts.some(([x,y])=>x<Math.min(r[0],r[2])||x>Math.max(r[0],r[2])||y<Math.min(r[1],r[3])||y>Math.max(r[1],r[3])))outside++;
  }
  const status=!rectOK?'Invalid Rect':!validList?'Missing or invalid QuadPoints':degenerate?'Degenerate quad':outside?'Outside Rect':'No issue in checked geometry';
  return [{page:i+1,entry:j+1,kind,status,quadCount:q&&validList?q.length/8:0,degenerateQuads:degenerate,outsideRectQuads:outside}];
 }));
 return {pageCount:pages.length,totalMarks:marks.length,needsReview:marks.filter(x=>x.status!=='No issue in checked geometry').length,marks,scope:'Checks stored quad list shape, collinear or coincident corners, and rectangle enclosure. Does not check point order, appearance streams, selected text, or rendering.'};
}

const viewerLayouts={SinglePage:'Single page',OneColumn:'Continuous single column',TwoColumnLeft:'Continuous two columns, odd pages on left',TwoColumnRight:'Continuous two columns, odd pages on right',TwoPageLeft:'Two-page spread, odd pages on left',TwoPageRight:'Two-page spread, odd pages on right'} as const;
const viewerPanels={UseNone:'No panel',UseOutlines:'Bookmarks panel',UseThumbs:'Thumbnails panel',FullScreen:'Full screen',UseOC:'Layers panel',UseAttachments:'Attachments panel'} as const;
function fixedDeclaration<T extends Record<string,string>>(raw:PDFObject|undefined,allowed:T){
 if(raw===undefined)return 'Not declared';
 const n=named(raw);
 return n!==undefined&&Object.hasOwn(allowed,n)?allowed[n]:'Unrecognized declaration';
}
function declaredBoolean(raw:PDFObject|undefined){
 if(raw===undefined)return 'Not declared';
 if(raw===PDFBool.True)return 'Yes';
 if(raw===PDFBool.False)return 'No';
 return 'Invalid declaration';
}
export function inspectPdfInitialView(bytes:Uint8Array){
 const book=readIndexed(bytes),cat=book.root;
 const prefs=lookup(book,cat,'ViewerPreferences'),valid=prefs instanceof PDFDict;
 const flag=(n:string)=>valid?declaredBoolean(lookup(book,prefs,n)):(prefs===undefined?'Not declared':'Invalid preferences dictionary');
 const request=lookup(book,cat,'OpenAction');
 return {pageLayout:fixedDeclaration(lookup(book,cat,'PageLayout'),viewerLayouts),
  openingPanel:fixedDeclaration(lookup(book,cat,'PageMode'),viewerPanels),
  fitWindow:flag('FitWindow'),centerWindow:flag('CenterWindow'),displayTitle:flag('DisplayDocTitle'),
  openRequest:request===undefined?'Not declared':request instanceof PDFArray?'Destination array':request instanceof PDFDict?'Action dictionary':'Unrecognized declaration',
  scope:'Catalog declarations only. Reader behavior can differ. No opening action, view target, title or document data is used or displayed.'};
}
const blendSpaces={DeviceGray:'Device gray',DeviceRGB:'Device RGB',DeviceCMYK:'Device CMYK'} as const;
export function inspectPdfPageTransparencyGroups(bytes:Uint8Array){
 const book=readIndexed(bytes);
 const pages=reviewPages(book).map(({dict},i)=>{
  const group=lookup(book,dict,'Group');
  const valid=group instanceof PDFDict&&lookup(book,group,'S')===key('Transparency');
  const space=valid?lookup(book,group,'CS'):undefined;
  return {page:i+1,status:valid?'Transparency group':group===undefined?'Not declared':'Unrecognized group',
   blendingSpace:space instanceof PDFArray?'Array-based color space':fixedDeclaration(space,blendSpaces),
   isolated:declaredBoolean(valid?lookup(book,group,'I'):undefined),
   knockout:declaredBoolean(valid?lookup(book,group,'K'):undefined)};
 });
 return {pageCount:pages.length,transparencyGroups:pages.filter(p=>p.status==='Transparency group').length,pages,
  scope:'Reads direct page group declarations, not images, nested forms, actual transparency, print profiles or compliance.'};
}
export function inspectPdfLinkActionTypes(bytes:Uint8Array){
 const book=readIndexed(bytes),pages=reviewPages(book),annotations=reviewPageAnnotations(book,pages);
 const counts={internal:0,uri:0,externalDocument:0,other:0,missing:0,ambiguous:0};
 const links:{page:number;entry:number;kind:keyof typeof counts}[]=[];
 for(const [p,annots] of annotations.entries())for(const [i,annotation] of annots.entries()){
  if(lookup(book,annotation,'Subtype')!==key('Link'))continue;
  const dest=annotation.get(key('Dest')),action=lookup(book,annotation,'A');
  let kind:keyof typeof counts;
  if(dest!==undefined&&action!==undefined)kind='ambiguous';
  else if(dest!==undefined){
   const target=resolved(book,dest);
   kind=target instanceof PDFArray||target instanceof PDFName||target instanceof PDFString||target instanceof PDFHexString?'internal':'missing';
  }else if(action instanceof PDFDict){
   const actionType=lookup(book,action,'S');
   kind=actionType===key('GoTo')?'internal':actionType===key('URI')?'uri':
    actionType===key('GoToR')||actionType===key('GoToE')?'externalDocument':
    actionType===undefined?'missing':'other';
  }else kind=action===undefined?'missing':'other';
  counts[kind]++;
  links.push({page:p+1,entry:i+1,kind});
 }
 return {pageCount:pages.length,totalLinks:links.length,counts,links,
  scope:'Checks declaration categories on direct link annotations. It does not inspect target content, follow links, reveal addresses or test that destinations work.'};
}

const tabOrders={R:'Row order',C:'Column order',S:'Structure order',A:'Annotation array order',W:'Widget order'} as const;
export function inspectPdfTabOrder(bytes:Uint8Array){
 const book=readIndexed(bytes),pages=reviewPages(book),annotations=reviewPageAnnotations(book,pages);
 const results=pages.map(({dict},i)=>{
  let links=0,widgets=0;
  for(const annotation of annotations[i]){
   const kind=lookup(book,annotation,'Subtype');
   if(kind===key('Link'))links++;
   if(kind===key('Widget'))widgets++;
  }
  return {page:i+1,order:fixedDeclaration(lookup(book,dict,'Tabs'),tabOrders),links,widgets};
 });
 return {pageCount:pages.length,pages:results,scope:'Direct page Tabs declarations and page annotation counts only. Does not simulate focus, inspect names or targets, or certify accessibility.'};
}

const duplexModes={Simplex:'Single-sided',DuplexFlipShortEdge:'Double-sided, flip short edge',DuplexFlipLongEdge:'Double-sided, flip long edge'} as const;
function b25Number(raw:PDFObject|undefined){
 return raw instanceof PDFNumber&&Number.isFinite(raw.asNumber())?raw.asNumber():null;
}
export function inspectPdfPrintPresets(bytes:Uint8Array){
 const book=readIndexed(bytes),pageCount=reviewPages(book).length;
 const prefs=lookup(book,book.root,'ViewerPreferences'),dict=prefs instanceof PDFDict?prefs:undefined;
 const get=(name:string)=>dict?lookup(book,dict,name):undefined;
 const range=get('PrintPageRange'),number=get('NumCopies'),copies=b25Number(number);
 // PDF 32000-1 uses one-based inclusive page positions, not viewer labels.
 const values=range instanceof PDFArray&&range.size()<=600?range.asArray().map(v=>b25Number(resolved(book,v))):[];
 const ranges:{first:number;last:number}[]=[];
 let rangeValid=values.length>0&&values.length%2===0;
 for(let i=0;i+1<values.length&&rangeValid;i+=2){
  const first=values[i],last=values[i+1];
  if(first===null||last===null||!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||first<1||last<first||last>pageCount)rangeValid=false;
  else ranges.push({first,last});
 }
 return {pageCount,preferences:prefs===undefined?'Not declared':dict?'Dictionary present':'Invalid preferences dictionary',
  rangeStatus:range===undefined?'Not declared':rangeValid?'Declared':'Invalid page ranges',
  ranges:rangeValid?ranges:[],copies:copies!==null&&Number.isSafeInteger(copies)&&copies>=1?copies:null,
  copiesStatus:number===undefined?'Not declared':copies!==null&&Number.isSafeInteger(copies)&&copies>=1?'Declared':'Invalid copy count',
  duplex:fixedDeclaration(get('Duplex'),duplexModes),pickTrayBySize:declaredBoolean(get('PickTrayByPDFSize')),
  scope:'Print dialog declarations only. Ranges use one-based file positions, not page labels. Copy-count limits and preset support depend on the reader or printer. Nothing is printed.'};
}

const transitions={Split:'Split',Blinds:'Blinds',Box:'Box',Wipe:'Wipe',Dissolve:'Dissolve',Glitter:'Glitter',R:'Replace',Fly:'Fly',Push:'Push',Cover:'Cover',Uncover:'Uncover',Fade:'Fade'} as const;
export function inspectPdfPresentationTiming(bytes:Uint8Array){
 const book=readIndexed(bytes),pages=reviewPages(book);
 const seconds=(raw:PDFObject|undefined)=>{
  const value=b25Number(raw);
  return value!==null&&value>=0?value:null;
 };
 const results=pages.map(({dict},i)=>{
  const dur=lookup(book,dict,'Dur'),trans=lookup(book,dict,'Trans'),advanceSeconds=seconds(dur);
  const effect=trans instanceof PDFDict?fixedDeclaration(lookup(book,trans,'S'),transitions):trans===undefined?'Not declared':'Invalid transition dictionary';
  const time=trans instanceof PDFDict?lookup(book,trans,'D'):undefined,transitionSeconds=seconds(time);
  return {page:i+1,advanceStatus:dur===undefined?'Not declared':advanceSeconds===null?'Invalid duration':'Declared',
   advanceSeconds,effect,transitionDurationStatus:time===undefined?'Not declared':transitionSeconds===null?'Invalid duration':'Declared',transitionSeconds};
 });
 return {pageCount:pages.length,pages:results,scope:'Direct page presentation declarations only. Page advance time and transition duration are separate. No viewer defaults are inferred, no transitions are rendered, and nothing plays automatically.'};
}
