import a from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {wavToPcmAiff,srtToPlainTtml,bandSnapshot} from '../lib/media-b40.ts';
import {decodeWav} from '../lib/wav-audio.ts';
import {aiffToWav} from '../lib/media-b33.ts';
const fixture=(f)=>readFileSync(new URL('../public/samples/media-b40/'+f,import.meta.url));
const buf=(b)=>Uint8Array.from(b).buffer;
const dir=mkdtempSync(join(tmpdir(),'media-b40-'));
try{
 for(const [asset,rate,channels,values] of [
  ['voice-pcm.wav',22050,1,[-32768,-17,0,19,32767]],
  ['stereo-master.wav',48000,2,[123,-234,1024,-2048,32767,-32768]],
 ]){
  const src=fixture(asset),r=wavToPcmAiff(buf(src)),o=Buffer.from(r.buffer);
  a.deepEqual([r.rate,r.channels,r.frames],[rate,channels,values.length/channels]);
  a.equal(o.toString('ascii',8,16),'AIFFCOMM');
  a.equal(o.toString('ascii',38,42),'SSND');a.equal(o.length,54+2*values.length);
  const output=join(dir,asset+'.aiff');writeFileSync(output,o);
  const back=aiffToWav(r.buffer);a.deepEqual(Buffer.from(back.output),src);
  const tool=(cmd,...args)=>execFileSync(cmd,args,{maxBuffer:1<<20});
  const probe=JSON.parse(tool('ffprobe','-v','error','-show_streams','-of','json',output));
  a.deepEqual(probe.streams.map(s=>[Number(s.sample_rate),s.channels,s.codec_name]),[[rate,channels,'pcm_s16be']]);
  a.deepEqual(tool('ffmpeg','-v','error','-i',output,'-f','s16le','-'),src.subarray(44));
 }
 const museum=srtToPlainTtml(fixture('museum-caption.srt').toString('utf8'),'en');
 const lesson=srtToPlainTtml(fixture('telugu-lesson.srt').toString('utf8'),'te');
 const xml=join(dir,'check.py');
 writeFileSync(xml,`import sys, xml.etree.ElementTree as ET
for expected,f in [('museum',sys.argv[1]),('lesson',sys.argv[2])]:
 tt=ET.parse(f).getroot()
 ns='http://www.w3.org/ns/ttml'
 assert tt.tag == '{'+ns+'}tt'
 assert tt.attrib['{http://www.w3.org/XML/1998/namespace}lang']==('en' if expected=='museum' else 'te')
 p=tt.findall('.//{'+ns+'}p')
 data=[(x.attrib['begin'],x.attrib['end'],list(x.itertext())) for x in p]
 assert data==([('125ms','1700ms',['Entry & exit','Use door < 3']),('2050ms','3000ms',['Lighting > normal'])] if expected=='museum' else [('10999ms','12035ms',['తెలుగు']),('12035ms','13000ms',['మరో పాఠం'])])
 if expected=='museum': assert p[0].find('{'+ns+'}br') is not None
`);
 const x=join(dir,'m.ttml'),y=join(dir,'l.ttml');writeFileSync(x,museum.text);writeFileSync(y,lesson.text);execFileSync('python',[xml,x,y]);
 const split=bandSnapshot(decodeWav(buf(fixture('split-spectrum.wav'))),0),late=decodeWav(buf(fixture('later-mid-tone.wav')));
 a.equal(split.binWidthHz,4);
 a.deepEqual(split.reports.map(c=>c.bandPercent.map(b=>b.percent)),[[100,0,0],[0,0,100]]);
 a.deepEqual(bandSnapshot(late,0).reports[0].bandPercent.map(b=>b.percent),[null,null,null]);
 const moved=bandSnapshot(late,256);
 a.equal(moved.startFrame,4096);a.deepEqual(moved.reports[0].bandPercent.map(b=>b.percent),[0,100,0]);

 // Explicit rejection, byte bounds, exact integer timing and escaping.
 a.throws(()=>wavToPcmAiff(new ArrayBuffer(1)));
 a.throws(()=>wavToPcmAiff(new ArrayBuffer(8388609)));
 a.throws(()=>bandSnapshot(late,257),/2,048/);
 a.throws(()=>bandSnapshot({...late,rate:96000},0),/48/);
 const good='1\n00:00:00,010 --> 00:00:00,900\na & b <c>\n';
 a.match(srtToPlainTtml(good,'en-IN').text,/a &amp; b &lt;c&gt;/);
 for(const c of ['',good.replace('900','000'),good.replace('a & b <c>','<i>no</i>'),good+'\n01\n00:00:00,500 --> 00:00:02,000\nno\n',good.replace(' --> ',' - > '),good.replace('900','900 X1:1'),good+'\u0000'])a.throws(()=>srtToPlainTtml(c,'en'));
 a.throws(()=>srtToPlainTtml(good,'en"evil'));
 console.log('PASS B40 media: six worked fixtures, FFmpeg bit-exact mono/stereo native AIFF, XML namespace/language/cue oracle, exact Hann-band tests and malformed/size rejection.');
} finally {rmSync(dir,{recursive:true,force:true});}
