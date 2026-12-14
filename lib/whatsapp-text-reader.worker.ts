import {filterChatEntries,MAX_CHAT_BYTES,parseChatArchive,readChatEntries,type ChatDateOrder,type ChatFilter,type ChatMessage,type ChatSource} from './whatsapp-text-reader-core.ts';

type Ask={id:number}&(
 {kind:'open';file:File}|
 {kind:'date-order';order:ChatDateOrder}|
 {kind:'page';filters:ChatFilter;offset:number}|
 {kind:'export';filters:ChatFilter}|
 {kind:'clear'}
);
const PAGE_LENGTH=32, MAX_EXPORT_ROWS=5_000, MAX_EXPORT_BYTES=8*1024*1024;
let epoch=0;
let source:ChatSource|null=null;
let records:ChatMessage[]|null=null;
let order:ChatDateOrder|null=null;
let cachedRows:ChatMessage[]|null=null, cachedKey:string|null=null;

function reset(){
 source=null;records=null;order=null;cachedRows=null;cachedKey=null;
}
function readDate(chosen:ChatDateOrder){
 if(!source)throw Error('Open a chat export first.');
 const next=readChatEntries(source,chosen);
 order=chosen;records=next;cachedRows=null;cachedKey=null;
}
function info(){
 if(!source)throw Error('Open a chat export first.');
 const senders=records?[...new Set(records.flatMap(record=>record.sender?[record.sender]:[]))].sort((a,b)=>a.localeCompare(b)):null;
 return {format:source.format,entries:source.messages.length,needsDateOrder:order===null,
  dateChoices:source.dateChoices,order,hasUnparsedIntro:Boolean(source.unparsedPrefix),senders:senders?.slice(0,250)??null,senderCount:senders?.length??null};
}
function select(filters:ChatFilter){
 if(!records)throw Error('Open an archive and confirm its date order first.');
 const serialized=JSON.stringify(filters);
 if(cachedRows&&serialized===cachedKey)return cachedRows;
 const selections=filterChatEntries(records,filters);
 cachedRows=selections;cachedKey=serialized;
 return selections;
}
self.onmessage=async({data}:MessageEvent<Ask>)=>{
 const job=data.kind==='open'||data.kind==='clear'?++epoch:epoch;
 try{
  if(data.kind==='clear'){reset();self.postMessage({id:data.id,kind:'cleared'});return;}
  if(data.kind==='open'){
   reset();
   if(data.file.size>MAX_CHAT_BYTES)throw Error('Choose a text export up to 8 MiB.');
   const buffer=await data.file.arrayBuffer();
   if(job!==epoch)return;
   source=parseChatArchive(new Uint8Array(buffer));
   if(!source.ambiguous)readDate(source.dateChoices[0]);
   self.postMessage({id:data.id,kind:'archive',...info()});
   return;
  }
  if(data.kind==='date-order'){readDate(data.order);self.postMessage({id:data.id,kind:'archive',...info()});return;}
  if(data.kind==='page'){
   const rows=select(data.filters);
   if(!Number.isSafeInteger(data.offset)||data.offset<0||data.offset>50_000)throw Error('Choose a valid result page.');
   const start=Math.min(data.offset,Math.max(0,rows.length-1));
   const offset=start-start%PAGE_LENGTH;
   self.postMessage({id:data.id,kind:'page',total:rows.length,offset,pageLength:PAGE_LENGTH,rows:rows.slice(offset,offset+PAGE_LENGTH)});
   return;
  }
  if(data.kind==='export'){
   const rows=select(data.filters);
   if(!rows.length||rows.length>MAX_EXPORT_ROWS)throw Error('Select 1–5,000 entries. Narrow the search or date range and try again.');
   const blob=new Blob([JSON.stringify({source:'WhatsApp text export',dateOrder:order,localArchiveSubset:true,entries:rows},null,2)],{type:'application/json'});
   if(blob.size>MAX_EXPORT_BYTES)throw Error('The selected export is larger than 8 MiB. Narrow the date range before saving.');
   self.postMessage({id:data.id,kind:'export',blob,entries:rows.length});
  }
 }catch(error){if(job===epoch)self.postMessage({id:data.id,kind:'error',message:error instanceof Error?error.message:'The text archive could not be read.'});}
};
