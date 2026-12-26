/** One-shot, browser-local file transfers. The file is keyed by a random ID in
 * shared IndexedDB; only the sending tab's session keeps its destination and ID.
 */
import {canonicalPublicPath} from './canonical-routes';

const DB='pdf-studio-handoff', STORE='f', FLAG='pdf-studio.handoff', TTL=3*60*1000;
export const HANDOFF_READY='pdf-studio:handoff-ready';
type Ticket={id:string;path:string;expiresAt:number;extension?:string;mime?:string};
type Row={file:File;additional?:File[];expiresAt:number};

function open():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB,2);
  let blocked=false;
  req.onupgradeneeded=()=>{
   const store=req.result.objectStoreNames.contains(STORE)
    ? req.transaction!.objectStore(STORE) : req.result.createObjectStore(STORE);
   store.delete('next'); // A legacy shared transfer cannot be safely assigned to any tab.
   store.createIndex('expiresAt','expiresAt');
  };
  req.onsuccess=()=>{if(blocked)req.result.close();else resolve(req.result);};
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>{blocked=true;reject(new Error('PDF transfer storage is busy'));};
 });
}

// Expiry is independent of a future upload. Sweep again on the next visit
// because browsers may suspend timers or close every tab.
export async function purgeExpiredTransfers(){
 if (typeof indexedDB.databases === 'function' && !(await indexedDB.databases()).some(d=>d.name===DB))return;
 const db=await open();
 try {
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
   tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
   const expired=store.index('expiresAt').openKeyCursor(IDBKeyRange.upperBound(Date.now()));
   expired.onsuccess=()=>{const row=expired.result;if(row){store.delete(row.primaryKey);row.continue();}};
  });
 } finally {db.close();}
}
export async function putHandoff(file:File,destination:string, mime=file.type, additional:File[]=[]):Promise<Ticket>{
 const ticket={extension:file.name.match(/\.[a-z0-9]+$/i)?.[0].toLowerCase() ?? '',mime:mime.toLowerCase(),id:crypto.randomUUID(),path:canonicalPublicPath(destination.split(/[?#]/,1)[0]),expiresAt:Date.now()+TTL};
 const db=await open();
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
   tx.oncomplete=()=>resolve();
   tx.onabort=()=>reject(tx.error);
   const expired=store.index('expiresAt').openKeyCursor(IDBKeyRange.upperBound(Date.now()));
   expired.onsuccess=()=>{const cursor=expired.result;if(cursor){store.delete(cursor.primaryKey);cursor.continue();}};
   store.add({file,additional,expiresAt:ticket.expiresAt} satisfies Row,ticket.id);
  });
 }finally{db.close();}
 if(typeof window!=='undefined')window.setTimeout(()=>void purgeExpiredTransfers().catch(()=>{}),TTL+100);
 return ticket;
}

/** Remove every transfer this browser is holding. Used when the reader clears a
 * profile: a transfer is a whole document, and leaving one behind is exactly the
 * kind of copy a privacy clear is supposed to remove. */
export async function clearHandoffs():Promise<void>{
 if (typeof indexedDB.databases === 'function' && !(await indexedDB.databases()).some(d=>d.name===DB))return;
 const db=await open();
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');
   tx.objectStore(STORE).clear();
   tx.oncomplete=()=>resolve();
   tx.onerror=tx.onabort=()=>reject(tx.error);
  });
 }finally{db.close();}
}

export function activateHandoff(ticket:Ticket, storage:Storage=sessionStorage){
 if(ticket.expiresAt<=Date.now())return;
 storage.setItem(FLAG,JSON.stringify(ticket));
}

export function notifyHandoffReady(){
 window.dispatchEvent(new Event(HANDOFF_READY));
}

function pendingTicket(includeExpired=false):Ticket|null{
 try{
  const ticket=JSON.parse(sessionStorage.getItem(FLAG)??'null') as Ticket|null;
  return ticket&&typeof ticket.id==='string'&&typeof ticket.path==='string'&&Number.isFinite(ticket.expiresAt)&&(includeExpired||ticket.expiresAt>Date.now())?ticket:null;
 }catch{return null;}
}

export function discardExpiredHandoff(path:string) {
 const ticket=pendingTicket(true);
 if(!ticket||ticket.path!==canonicalPublicPath(path)||ticket.expiresAt>Date.now())return false;
 try {sessionStorage.removeItem(FLAG);} catch { /* Access may have been revoked. */ }
 return true;
}

export function handoffForPath(path:string):Ticket|null{
 const ticket=pendingTicket();
 return ticket?.path===canonicalPublicPath(path)?ticket:null;
}

export async function takeHandoff(ticket:Ticket):Promise<File|null>{
 return (await takeHandoffFiles(ticket))?.[0] ?? null;
}

export async function takeHandoffFiles(ticket:Ticket):Promise<File[]|null>{
 if(pendingTicket()?.id!==ticket.id)return null;
 const db=await open();
 try{
  const row=await new Promise<Row|undefined>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
   const get=store.get(ticket.id);
   get.onsuccess=()=>{if(get.result)store.delete(ticket.id);};
   tx.oncomplete=()=>resolve(get.result);
   tx.onabort=()=>reject(tx.error);
  });
  if(pendingTicket()?.id!==ticket.id)return null;
  sessionStorage.removeItem(FLAG);
  return row&&row.expiresAt>Date.now()?[row.file,...(row.additional??[])]:null;
 }finally{db.close();}
}
