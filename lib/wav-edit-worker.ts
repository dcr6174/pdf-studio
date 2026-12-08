import {processWav,encodeWav,wavInfo,type WavAudio} from './wav-audio';
export type WavJob={audio:WavAudio;slug:string;values:Record<string,string>};
export type WavReply={ok:true;bytes:ArrayBuffer;info:ReturnType<typeof wavInfo>;clipped:number;note?:string}|{ok:false;error:string};
const scope=self as unknown as {onmessage:((event:MessageEvent<WavJob>)=>void)|null;postMessage:(message:WavReply,transfer?:Transferable[])=>void};
scope.onmessage=event=>{
 try{
  const {audio,slug,values}=event.data;
  const edited=processWav(audio,slug,values),info=wavInfo(edited.audio),bytes=encodeWav(edited.audio);
  scope.postMessage({ok:true,bytes,info,clipped:edited.clipped,note:edited.note},[bytes]);
 }catch(e){scope.postMessage({ok:false,error:e instanceof Error?e.message:'Audio processing failed.'});}
};
