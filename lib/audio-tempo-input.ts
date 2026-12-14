import {openTempoWav,tempoMaxBytes,tempoMaxSeconds,tempoMinSeconds} from './audio-tempo';

export const tempoInputFormats='.wav,.mp3,.m4a,.ogg,.opus,audio/wav,audio/mpeg,audio/mp4,audio/ogg,audio/opus';
const inputSizeError='Choose an audio file of 8 MiB or smaller.';
const durationError='Choose a recording from 0.25 to 90 seconds.';

async function inspectDuration(file:File):Promise<number>{
 const audio=document.createElement('audio');
 const url=URL.createObjectURL(file);
 audio.preload='metadata';
 try{
  return await new Promise<number>((resolve,reject)=>{
   function finish(error?:Error){
    window.clearTimeout(timer);
    audio.onloadedmetadata=null;
    audio.onerror=null;
    if(error)reject(error);else resolve(audio.duration);
   }
   const timer=window.setTimeout(()=>finish(Error('Reading the audio took too long. Try a short WAV instead.')),5000);
   audio.onloadedmetadata=()=>finish();
   audio.onerror=()=>finish(Error('This browser could not open the audio. Try a 16-bit PCM WAV instead.'));
   audio.src=url;
  });
 }finally{audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);}
}

export async function openTempoInput(file:File):Promise<ReturnType<typeof openTempoWav>>{
 if(file.size>tempoMaxBytes)throw Error(inputSizeError);
 const extension=file.name.split('.').at(-1)?.toLowerCase();
 if(extension==='wav')return openTempoWav(await file.arrayBuffer());
 if(!extension||!['mp3','m4a','ogg','opus'].includes(extension))throw Error('Choose a WAV, MP3, M4A or Ogg/Opus audio file.');
 if(typeof OfflineAudioContext==='undefined')throw Error('This browser does not support local audio decoding.');
 const duration=await inspectDuration(file);
 if(!Number.isFinite(duration)||duration<tempoMinSeconds||duration>tempoMaxSeconds)throw Error(durationError);

 // A fixed, widely supported PCM rate keeps the render budget predictable.
 const rate=48000;
 const context=new OfflineAudioContext(1,1,rate);
 let decoded:AudioBuffer;
 try{decoded=await context.decodeAudioData(await file.arrayBuffer());}
 catch{throw Error('This browser could not decode the audio. Try a 16-bit PCM WAV instead.');}
 if(decoded.duration<tempoMinSeconds||decoded.duration>tempoMaxSeconds)throw Error(durationError);
 if(decoded.numberOfChannels!==1&&decoded.numberOfChannels!==2)throw Error('Choose a mono or stereo recording.');
 if(decoded.length*decoded.numberOfChannels*2>tempoMaxBytes)throw Error('The decoded clip is too large. Trim it and try again.');
 const channels=decoded.numberOfChannels;
 const samples=new Int16Array(decoded.length*channels);
 for(let channel=0;channel<channels;channel++){
  const signal=decoded.getChannelData(channel);
  for(let frame=0;frame<decoded.length;frame++){
   const value=signal[frame];
   if(!Number.isFinite(value))throw Error('The decoded clip contains invalid samples.');
   samples[frame*channels+channel]=Math.round(Math.max(-1,Math.min(32767/32768,value))*32768);
  }
 }
 return {rate,channels,samples};
}
