import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';
import {decodeWav} from '../lib/wav-audio.ts';
import {mainsNotch,spreadsheetCaptions} from '../lib/media-workflow-b35.ts';
import {mediaB35Guides} from '../lib/media-b35-guides.ts';

const docs=mediaB35Guides.map(x=>x.tool);
assert.equal(docs.length,6);
assert.equal(new Set(mediaB35Guides.map(x=>x.slug)).size,6);
const cases=(name,type)=>new File([readFileSync(new URL('../public/samples/media-b35/'+name,import.meta.url))],name,{type});
const wav=async(name,hz,rate,channels,tones)=>{
 const input=cases(name,'audio/wav');
 const out=await runFileTool('wav-mains-hum-notch',[input],{frequency:String(hz)});
 const a=decodeWav(await input.arrayBuffer()),b=decodeWav(await out.download.arrayBuffer());
 assert.equal(out.filename,'pdf-studio-hum-notch.wav');
 assert.equal(b.rate,rate);assert.equal(b.channels,channels);assert.equal(b.samples.length,10*rate*channels);
 function power(x,h,c){
  let re=0,im=0;
  for(let f=5*rate;f<10*rate;f++){const v=x[f*channels+c],ang=2*Math.PI*h*f/rate;re+=v*Math.cos(ang);im+=v*Math.sin(ang);}
  return Math.hypot(re,im);
 }
 for(let c=0;c<channels;c++){
  assert.ok(power(b.samples,hz,c)<=power(a.samples,hz,c)/100);
  assert.ok(Math.abs(20*Math.log10(power(b.samples,tones[c],c)/power(a.samples,tones[c],c)))<.1);
 }
};
await wav('hum-mono.wav',50,16000,1,[440]);
await wav('hum-stereo.wav',60,24000,2,[880,1000]);
assert.throws(()=>mainsNotch({rate:8000,channels:1,samples:new Int16Array(30*8000+1)},50),/30 seconds/);
assert.throws(()=>mainsNotch({rate:8000,channels:1,samples:new Int16Array(8)},55),/50 or 60/);
const hdr='start_ms,end_ms,text\n';
for(const [name,want] of [
 ['training.csv','WEBVTT\n\n00:00:00.000 --> 00:00:01.220\nWelcome, class\n\n00:00:01.220 --> 00:00:02.300\nOpen your workbook\n'],
 ['bilingual.csv','WEBVTT\n\n01:02:03.004 --> 01:02:04.500\nవచ్చారు\nStay &lt;here&gt; &amp; wait\n\n01:02:03.250 --> 01:02:04.000\nRoom 2\n'],
]){
 const result=await runFileTool('caption-spreadsheet-to-webvtt',[cases(name,'text/csv')],{});
 assert.equal(result.filename,'pdf-studio-timed-captions.vtt');
 assert.equal(await result.download.text(),want);
}
for(const malformed of ['0,10,"unfinished','1,0,wrong','2,3,aaa\n1,4,bbb','0,3,"first\n\nthird"','0,86400001,too long','0,3,"after quote"outside','0,3,one,two'])assert.throws(()=>spreadsheetCaptions(hdr+malformed));
assert.equal(spreadsheetCaptions('\ufeff'+hdr.replaceAll('\n','\r\n')+'0,3,"quote ""here"""\r\n').count,1);
const aac=getFileTool('mp4-aac-to-wav');
for(const name of ['lecture.mp4','interview.mp4']){
 const fixture=cases(name,'video/mp4');
 await assert.rejects(()=>runFileTool(aac.slug,[fixture],{}),/This browser does not provide local AAC decoding/);
 const data=new Uint8Array(await fixture.arrayBuffer());
 // Turn the audio edit into an unsupported edit by changing its normal rate.
 const indices=[];
 for(let i=8;i<data.length-24;i++)if(String.fromCharCode(...data.subarray(i,i+4))==='elst')indices.push(i);
 assert.equal(indices.length,2);
 data[indices.at(-1)+20]=0;
 data[indices.at(-1)+21]=2;
 await assert.rejects(()=>runFileTool(aac.slug,[new File([data],name)],{}),/complex edit list/);
}
console.log('PASS B35 media PCM spectral/frame tests, CSV exact bytes and recovery, AAC metadata/edit/no-codec rejection. Native decode verified separately in Chromium against FFmpeg.');
