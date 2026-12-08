import {analyzeSpectrum,type Spectrogram,type SpectrumChannel} from './spectrogram';
import {decodeWav} from './wav-audio';

export type SpectrogramJob={bytes:ArrayBuffer;size:number;channel:SpectrumChannel};
export type SpectrogramReply={result:Spectrogram;channels:1|2}|{error:string};
self.onmessage=({data}:MessageEvent<SpectrogramJob>)=>{
 try{
  const audio=decodeWav(data.bytes),result=analyzeSpectrum(audio,data.size,data.channel);
  self.postMessage({result,channels:audio.channels} satisfies SpectrogramReply,{transfer:[result.levels.buffer]});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not analyze the recording.'} satisfies SpectrogramReply);}
};
