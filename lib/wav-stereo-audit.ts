import type {WavAudio} from './wav-audio';
export const maxStereoAuditBytes=16*1024*1024;
export function auditStereoWav({rate,channels,samples}:WavAudio){
 const frames=samples.length/2;
 if(channels!==2||!Number.isInteger(frames)||frames<2||samples.byteLength>maxStereoAuditBytes||!Number.isInteger(rate)||rate<8000||rate>192000)throw Error('Choose a stereo PCM16 WAV with at least two frames, up to 16 MiB.');
 let sumL=0,sumR=0,qL=0,qR=0,cross=0,mono=0;
 for(let i=0;i<samples.length;i+=2){
  const l=samples[i],r=samples[i+1],sum=(l+r)/2;
  sumL+=l;sumR+=r;qL+=l*l;qR+=r*r;cross+=l*r;mono+=sum*sum;
 }
 const variableL=qL-sumL*sumL/frames,variableR=qR-sumR*sumR/frames;
 const correlation=variableL>0&&variableR>0?Math.max(-1,Math.min(1,(cross-sumL*sumR/frames)/Math.sqrt(variableL*variableR))):null;
 const stereo=(qL+qR)/2;
 const rmsDbfs=(energy:number)=>energy>0?10*Math.log10(energy/frames/32768**2):null;
 return {sampleRate:rate,frames,correlation,leftRmsDbfs:rmsDbfs(qL),rightRmsDbfs:rmsDbfs(qR),
  stereoRmsDbfs:rmsDbfs(stereo),monoRmsDbfs:rmsDbfs(mono),monoChangeDb:mono>0&&stereo>0?Math.min(0,10*Math.log10(mono/stereo)):null,
  foldState:stereo===0?'silent-source':mono===0?'complete-cancellation':'measured'};
}
