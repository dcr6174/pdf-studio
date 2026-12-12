"""Independent WAV/NumPy/FFprobe oracle for B38 generated native outputs."""
from pathlib import Path
from io import BytesIO
import json,math,re,subprocess,tempfile,wave
import numpy as np

ASSETS=Path(__file__).resolve().parents[1]/'public/samples/media-b38'
CASES=[
 ('wav-align-named-cue','align-a-delayed-rehearsal-take-to-its-clap','clap-reference.wav','clap-target.wav','','align'),
 ('wav-align-named-cue','trim-a-stereo-entrance-to-the-beat-marker','beat-reference.wav','beat-target.wav','Beat','trim'),
 ('word-times-csv-to-webvtt','put-explicit-word-timing-inside-a-reading-caption','paced-reading.csv',None,None,'caption'),
 ('word-times-csv-to-webvtt','preserve-telugu-and-literal-symbols-in-word-timed-vtt','bilingual-cues.csv',None,None,'bilingual'),
 ('wav-estimate-sustained-note','check-a-synthetic-a440-rehearsal-reference','a440-practice.wav',None,None,'a'),
 ('wav-estimate-sustained-note','measure-a-sharp-c-with-a-weak-octave-harmonic','sharp-c-practice.wav',None,None,'c'),
]
def wav(blob):
 with wave.open(BytesIO(blob)) as w:
  rate,n,ch=w.getframerate(),w.getnframes(),w.getnchannels()
  assert w.getsampwidth()==2
  return rate,np.frombuffer(w.readframes(n),dtype='<i2').reshape(n,ch)

def check(out,case,original,donor=None,ffprobe=False):
 if case in ('align','trim'):
  rate,ref=wav(original)
  donor_rate,target=wav(donor)
  new_rate,actual=wav(out)
  assert rate==donor_rate==new_rate
  expected=np.zeros_like(ref)
  if case=='align':
   expected[600:]=target[:7400]
   assert actual[1200,0]==20000
  else:
   expected[:]=target[1000:]
   np.testing.assert_array_equal(actual[2000],[19000,-19000])
  np.testing.assert_array_equal(actual,expected)
  assert b'cue ' not in out[:44] and b'LIST' not in out[:44]
  return len(expected)/rate
 if case in ('caption','bilingual'):
  text=out.decode('utf-8'); blocks=text.strip().split('\n\n')
  assert blocks[0]=='WEBVTT'
  payloads=blocks[1:]
  if case=='caption':
   assert payloads==['00:00:00.200 --> 00:00:01.750\nSet <00:00:00.680>the <00:00:01.110>pace.']
   when=[(200,1750)]
  else:
   assert len(payloads)==2 and 'తెలుగు <00:00:00.700>A&amp;B' in payloads[0]
   assert 'Look, <00:00:02.250>&lt;left&gt; <00:00:02.700>now.' in payloads[1]
   when=[(0,1600),(1900,3400)]
  assert all(re.fullmatch(r'\d{2}:\d{2}:\d{2}\.\d{3}',v) for v in re.findall(r'<([^>]+)>',text))
  if ffprobe:
   with tempfile.NamedTemporaryFile(suffix='.vtt') as f:
    f.write(out);f.flush()
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_packets','-of','json',f.name]))
    assert [(round(float(v['pts_time'])*1000),round((float(v['pts_time'])+float(v['duration_time']))*1000)) for v in info['packets']]==when
  return
 report=json.loads(out)
 rate,samples=wav(original)
 s=samples[:,0].astype(float); spectrum=np.abs(np.fft.rfft(s-s.mean()))
 true_hz=np.argmax(spectrum)*rate/len(s)
 assert true_hz in (440,266) and abs(report['frequencyHz']-true_hz)<.5
 nearest=440 if case=='a' else 440*2**((60-69)/12)
 cents=round(1200*math.log2(true_hz/nearest))
 assert abs(report['centsFromNearest']-cents)<=1 and report['note']==('A4' if case=='a' else 'C4')
 assert report['minimumPeriodicity']>.98 and report['referenceA4Hz']==440

if __name__=='__main__':
 import sys
 folder=Path(sys.argv[1])
 for _,_,a,b,_,k in CASES:
  suffix='.wav' if b else '.vtt' if a.endswith('.csv') else '.json'
  check((folder/(k+suffix)).read_bytes(),k,(ASSETS/a).read_bytes(),(ASSETS/b).read_bytes() if b else None,True)
 print('PASS independent PCM frame/channel, FFprobe VTT timeline, and FFT pitch checks')
