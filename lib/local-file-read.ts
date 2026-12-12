/** Keep file handles out of application state. Re-open a local copy on retry. */
export function unavailableFile(error:unknown){
 return typeof error==='object' && error!==null && 'name' in error &&
  ['NotFoundError','NotReadableError','SecurityError','NotAllowedError'].includes(String(error.name));
}
export const chooseAgain='This file is no longer available. Choose it again or select a local copy.';
export async function readLocalBytes(file:File){
 let bytes:Uint8Array<ArrayBuffer>;
 try { bytes=new Uint8Array(await file.arrayBuffer()); }
 catch(error){if(unavailableFile(error))throw new Error(chooseAgain);throw error;}
 if(!bytes.length)throw new Error('This file is empty. Choose a file that contains data.');
 return bytes;
}
