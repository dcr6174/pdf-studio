/** Dropbox Chooser: the visitor picks a file in Dropbox and this tab fetches it
 * straight from Dropbox, so no file bytes, names or links ever reach our server.
 *
 * DROPBOX_APP_KEY is the app's public key. The Chooser runs entirely in the
 * browser and needs no secret, so Dropbox expects this key to sit in page
 * JavaScript. Keep it here, in one place, and never add the app secret.
 */
const DROPBOX_APP_KEY='gumkvbsfcn5ksj8';
const SCRIPT_ID='dropboxjs';
const SCRIPT_SRC='https://www.dropbox.com/static/api/2/dropins.js';
const LOAD_TIMEOUT=15000;
const MAX_BYTES=50*1024*1024;

type Choice={name?:string;link?:string;bytes?:number;isDir?:boolean};
type Chooser={choose:(options:{linkType:'direct';multiselect:false;extensions:string[];success:(files:Choice[])=>void;cancel:()=>void})=>void};
type DropboxWindow=Window&{Dropbox?:Chooser};

/** The visitor closed the Chooser without picking a file. Not an error. */
export class DropboxCancelled extends Error {
  constructor(){super('Dropbox selection cancelled');this.name='DropboxCancelled';}
}

let pending:Promise<Chooser>|null=null;

function dropboxWindow(){return window as DropboxWindow;}

function load():Promise<Chooser>{
  const ready=dropboxWindow().Dropbox;
  if(ready)return Promise.resolve(ready);
  if(pending)return pending;
  pending=new Promise<Chooser>((resolve,reject)=>{
    let settled=false;
    const done=(chooser:Chooser)=>{if(settled)return;settled=true;pending=null;resolve(chooser);};
    const fail=(message:string)=>{if(settled)return;settled=true;pending=null;reject(new Error(message));};
    let script=document.getElementById(SCRIPT_ID) as HTMLScriptElement|null;
    if(!script){
      script=document.createElement('script');
      script.id=SCRIPT_ID;
      script.src=SCRIPT_SRC;
      script.async=true;
      script.setAttribute('data-app-key',DROPBOX_APP_KEY);
      script.onerror=()=>fail('Dropbox could not load. Check your connection and try again.');
      document.head.appendChild(script);
    }
    const started=Date.now();
    const poll=()=>{
      if(settled)return;
      const chooser=dropboxWindow().Dropbox;
      if(chooser)return done(chooser);
      if(Date.now()-started>LOAD_TIMEOUT)return fail('Dropbox is taking too long to load. Try again, or download the file and choose it from Downloads.');
      window.setTimeout(poll,150);
    };
    poll();
  });
  return pending;
}

/** Open the Chooser, then fetch the chosen PDF into this tab as a File. */
export async function chooseFromDropbox():Promise<File>{
  if(typeof window==='undefined'||typeof document==='undefined')throw new Error('Dropbox needs a browser.');
  const chooser=await load();
  const choice=await new Promise<Choice>((resolve,reject)=>{
    try{
      chooser.choose({
        linkType:'direct',
        multiselect:false,
        extensions:['.pdf'],
        success:files=>{
          const first=files&&files[0];
          if(first)resolve(first);else reject(new Error('Dropbox returned no file. Try again.'));
        },
        cancel:()=>reject(new DropboxCancelled()),
      });
    }catch{reject(new Error('Dropbox could not open. Try again, or download the file and choose it from Downloads.'));}
  });
  if(choice.isDir)throw new Error('That is a folder. Choose a PDF file.');
  if(typeof choice.bytes==='number'&&choice.bytes>MAX_BYTES)throw new Error('That file is over 50 MB. Download it and open it from your device instead.');
  if(!choice.link)throw new Error('Dropbox did not return a download link. Try again.');
  let response:Response;
  try{response=await fetch(choice.link,{mode:'cors',credentials:'omit',cache:'no-store'});}
  catch{throw new Error('Your browser could not download that file from Dropbox. Download it and choose it from Downloads.');}
  if(!response.ok)throw new Error('Dropbox refused the download. Try again, or download the file first.');
  const blob=await response.blob();
  if(!blob.size)throw new Error('That Dropbox file is empty.');
  return new File([blob],choice.name??'dropbox-document.pdf',{type:blob.type||'application/pdf',lastModified:Date.now()});
}
