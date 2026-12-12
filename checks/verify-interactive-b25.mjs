import assert from 'node:assert/strict';
import {interactiveB25Guides} from '../lib/interactive-b25-guides.ts';
import {meterSettings,meterBeat,meterReport,sweepSettings,sweepReport,sweepSamples,sweepWav,frequencyAt,rateB25,keyFacts,keyReport} from '../lib/interactive-b25.ts';
assert.equal(interactiveB25Guides.length,6);
assert.equal(new Set(interactiveB25Guides.map(g=>g.slug)).size,6);
for(const [bpm,beats,expected] of [['120','4',[0,.5,1,1.5,2]],['60','3',[0,1,2,3]]]){
 const s=meterSettings(bpm,beats),bar=JSON.parse(meterReport(JSON.stringify({bpm,beats})));
 assert.deepEqual(bar.map(x=>x.seconds),expected);
 assert.deepEqual(bar.map(x=>x.accent),expected.map((_,i)=>i===0||i===expected.length-1));
 assert.deepEqual(meterBeat(Number(beats)*3+1,s),{seconds:(Number(beats)*3+1)*60/Number(bpm),beat:2,accent:false});
}
for(const [first,last,seconds,curve,mid] of [['200','1200','4','Linear',700],['200','3200','6','Logarithmic',800]]){
 const s=sweepSettings(first,last,seconds,curve),samples=sweepSamples(s),wav=sweepWav(samples),view=new DataView(wav.buffer);
 assert.equal(sweepReport(JSON.stringify({start:first,end:last,duration:seconds,curve})),JSON.stringify({rate:44100,frames:Number(seconds)*44100,midpointHz:mid},null,2));
 assert.equal(frequencyAt(s,.5),mid);assert.equal(samples.length,Number(seconds)*44100);
 assert.equal(new TextDecoder().decode(wav.slice(0,4)),'RIFF');assert.equal(view.getUint16(22,true),1);assert.equal(view.getUint32(24,true),44100);
 assert.equal(view.getUint16(34,true),16);assert.equal(view.getUint32(40,true),samples.length*2);assert.equal(view.getUint32(4,true),wav.length-8);
 assert.equal(view.getInt16(44,true),0);assert.equal(view.getInt16(wav.length-2,true),0);
 let count=0,peak=0;
 for(let i=1;i<samples.length;i++){
  peak=Math.max(peak,Math.abs(view.getInt16(44+i*2,true)));
  const offset=i/rateB25-Number(seconds)/2;
  if(Math.abs(offset)<.1&&samples[i-1]<=0&&samples[i]>0)count++;
 }
 assert(peak>2200&&peak<=2622);
 assert(Math.abs(count-mid*.2)<3,`Zero crossing midpoint oracle: ${count}`);
 assert.deepEqual(sweepWav(sweepSamples(s)),wav);
}
const plain={key:'a',code:'KeyA',location:0,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,repeat:false};
assert.deepEqual(keyFacts(plain),{key:'a',code:'KeyA',location:'Standard',modifiers:'None',repeat:'No'});
assert.deepEqual(JSON.parse(keyReport(JSON.stringify({...plain,key:'A',shiftKey:true}))),{key:'A',code:'KeyA',location:'Standard',modifiers:'Shift',repeat:'No'});
assert.deepEqual(keyFacts({...plain,key:'Enter',code:'Enter'}),{key:'Enter',code:'Enter',location:'Standard',modifiers:'None',repeat:'No'});
assert.deepEqual(keyFacts({...plain,key:'Enter',code:'NumpadEnter',location:3}),{key:'Enter',code:'NumpadEnter',location:'Numeric keypad',modifiers:'None',repeat:'No'});
assert.equal(keyFacts({...plain,key:'a',code:'',repeat:true}).code,'Unavailable');
assert.throws(()=>keyFacts({...plain,key:'a'.repeat(51)}),/keyboard event/);
assert.throws(()=>meterSettings('29','4'),/30 to 260/);
assert.throws(()=>meterSettings('120','3.2'),/whole number/);
assert.throws(()=>sweepSettings('200','200','3','Linear'),/different/);
assert.throws(()=>sweepSettings('200','1200','15.01','Linear'),/1 to 15/);
assert.throws(()=>sweepSettings('200','9000','3','Logarithmic'),/40 to 8000/);
assert.throws(()=>sweepSettings('','1000','3','Logarithmic'),/number/);
assert.throws(()=>sweepWav(new Float32Array(661501)),/up to 15/);
console.log('PASS 6 batch25 interactive guide vectors, independent audio zero crossings, exact deterministic WAV, bounded settings and keyboard facts');
