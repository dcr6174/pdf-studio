/** Google Picker: the visitor picks a PDF in their own Drive and this tab
 * fetches it straight from Google, so no file bytes, names or links ever reach
 * our server.
 *
 * The client ID and the project number are public identifiers, and the API key
 * is a website-restricted browser key that ships in page JavaScript by design.
 * All three belong to the pdf-studio.in Cloud project. Never add the client
 * secret: web apps do not use one.
 */
const GOOGLE_CLIENT_ID='819985412330-294n3uruugcl6qi10qq7d1hcp966lenb.apps.googleusercontent.com';
const GOOGLE_PROJECT_NUMBER='819985412330';
const GOOGLE_API_KEY='AIzaSyBg1ep-al8jgQM3OVBOl3GqwnIPPeS1QOA';
const SCOPE='https://www.googleapis.com/auth/drive.file';
const MAX_BYTES=50*1024*1024;
const API_SRC='https://apis.google.com/js/api.js';
const IDENTITY_SRC='https://accounts.google.com/gsi/client';

type PickerDocument={id?:string;name?:string;mimeType?:string;sizeBytes?:number;isDirectory?:boolean};
type PickerResponse={action?:string;docs?:PickerDocument[]};
type PickerView={setIncludeFolders:(value:boolean)=>PickerView;setMimeTypes:(value:string)=>PickerView};
type PickerInstance={setVisible:(visible:boolean)=>void};
type PickerBuilder={
  setAppId:(value:string)=>PickerBuilder;
  setOAuthToken:(value:string)=>PickerBuilder;
  setDeveloperKey:(value:string)=>PickerBuilder;
  addView:(view:PickerView)=>PickerBuilder;
  enableFeature:(feature:string)=>PickerBuilder;
  setCallback:(callback:(response:PickerResponse)=>void)=>PickerBuilder;
  build:()=>PickerInstance;
};
type TokenResponse={access_token?:string;error?:string};
type TokenClient={requestAccessToken:(options?:{prompt?:string})=>void};
type GoogleApi={
  picker:{
    PickerBuilder:new()=>PickerBuilder;
    DocsView:new()=>PickerView;
    Action:{PICKED:string;CANCEL:string};
    Feature:{NAV_HIDDEN:string};
  };
  accounts:{oauth2:{initTokenClient:(config:{client_id:string;scope:string;callback:(response:TokenResponse)=>void})=>TokenClient}};
};
type GoogleWindow=Window&{gapi?:{load:(library:string,callback:()=>void)=>void};google?:GoogleApi};

/** The visitor closed the Picker without choosing a file. Not an error. */
export class GoogleCancelled extends Error {
  constructor(){super('Google Drive selection cancelled');this.name='GoogleCancelled';}
}

let loading:Promise<GoogleApi>|null=null;
let pickerLoaded=false;
let token='';

function googleWindow(){return window as GoogleWindow;}

function loadScript(id:string,src:string):Promise<void>{
  return new Promise((resolve,reject)=>{
    const existing=document.getElementById(id) as HTMLScriptElement|null;
    if(existing){
      if(existing.dataset.loaded==='true')return resolve();
      existing.addEventListener('load',()=>resolve(),{once:true});
      existing.addEventListener('error',()=>reject(new Error('Google could not load. Check your connection and try again.')),{once:true});
      return;
    }
    const script=document.createElement('script');
    script.id=id;
    script.src=src;
    script.async=true;
    script.defer=true;
    script.onload=()=>{script.dataset.loaded='true';resolve();};
    script.onerror=()=>reject(new Error('Google could not load. Check your connection and try again.'));
    document.head.appendChild(script);
  });
}

function load():Promise<GoogleApi>{
  if(loading)return loading;
  loading=(async()=>{
    await Promise.all([loadScript('google-api',API_SRC),loadScript('google-identity',IDENTITY_SRC)]);
    const scope=googleWindow();
    if(!scope.gapi||!scope.google)throw new Error('Google could not load. Check your connection and try again.');
    await new Promise<void>((resolve,reject)=>{
      try{scope.gapi!.load('picker',()=>{pickerLoaded=true;resolve();});}
      catch{reject(new Error('Google could not load. Check your connection and try again.'));}
    });
    return scope.google!;
  })();
  loading.catch(()=>{loading=null;});
  return loading;
}

function accessToken(api:GoogleApi):Promise<string>{
  if(token)return Promise.resolve(token);
  return new Promise<string>((resolve,reject)=>{
    const client=api.accounts.oauth2.initTokenClient({
      client_id:GOOGLE_CLIENT_ID,
      scope:SCOPE,
      callback:response=>{
        if(response.error||!response.access_token)return reject(new Error('Google sign-in did not finish. Try again.'));
        token=response.access_token;
        resolve(token);
      },
    });
    client.requestAccessToken({prompt:''});
  });
}

function showPicker(api:GoogleApi,access:string):Promise<PickerDocument>{
  return new Promise<PickerDocument>((resolve,reject)=>{
    const view=new api.picker.DocsView().setIncludeFolders(true).setMimeTypes('application/pdf');
    new api.picker.PickerBuilder()
      .setAppId(GOOGLE_PROJECT_NUMBER)
      .setOAuthToken(access)
      .setDeveloperKey(GOOGLE_API_KEY)
      .addView(view)
      .enableFeature(api.picker.Feature.NAV_HIDDEN)
      .setCallback(response=>{
        if(response.action===api.picker.Action.PICKED){
          const doc=response.docs&&response.docs[0];
          if(doc)resolve(doc);else reject(new Error('Google returned no file. Try again.'));
        }else if(response.action===api.picker.Action.CANCEL)reject(new GoogleCancelled());
      })
      .build()
      .setVisible(true);
  });
}

/** Warm the Google libraries up while the visitor is still reading the page,
 * so the click below can open its pop-ups inside the tap's own gesture. */
export function preloadGooglePicker(){
  if(typeof window==='undefined'||typeof document==='undefined')return;
  if(!GOOGLE_API_KEY)return;
  void load().catch(()=>{});
}

export function googlePickerReady(){
  return !!GOOGLE_API_KEY&&pickerLoaded&&typeof window!=='undefined';
}

/** Open the Picker, then fetch the chosen PDF into this tab as a File. */
export function chooseFromGoogleDrive():Promise<File>{
  if(typeof window==='undefined'||typeof document==='undefined')return Promise.reject(new Error('Google Drive needs a browser.'));
  if(!GOOGLE_API_KEY)return Promise.reject(new Error('Google Drive is not configured yet.'));
  return load()
    .then(async api=>{
      const access=await accessToken(api);
      const doc=await showPicker(api,access);
      if(doc.isDirectory)throw new Error('That is a folder. Choose a PDF file.');
      if(typeof doc.sizeBytes==='number'&&doc.sizeBytes>MAX_BYTES)throw new Error('That file is over 50 MB. Download it and open it from your device instead.');
      if(!doc.id)throw new Error('Google did not return a file id. Try again.');
      let response:Response;
      try{
        response=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(doc.id)+'?alt=media&supportsAllDrives=true',{headers:{Authorization:'Bearer '+access},cache:'no-store'});
      }catch{throw new Error('Your browser could not download that file from Google Drive. Download it and choose it from Downloads.');}
      if(response.status===401){token='';throw new Error('Your Google sign-in expired. Try again.');}
      if(!response.ok)throw new Error('Google Drive refused the download. Try again, or download the file first.');
      const blob=await response.blob();
      if(!blob.size)throw new Error('That Drive file is empty.');
      return new File([blob],doc.name??'drive-document.pdf',{type:blob.type||'application/pdf',lastModified:Date.now()});
    });
}
