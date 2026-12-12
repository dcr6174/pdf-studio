"""Run with the built PDF Studio Worker URL and CHROMIUM_PATH."""
import io, math, os, re, subprocess, sys, wave
from pathlib import Path
from urllib.parse import unquote, urlsplit
import numpy as np
from playwright.sync_api import expect, sync_playwright

base=sys.argv[1].rstrip('/')
assets=Path(__file__).resolve().parents[1]/'public/samples/media-b35'
cases=[
 ('mp4-aac-to-wav','extract-mono-lecture-audio-for-local-editing','lecture.mp4',44100,1,44100,[440]),
 ('mp4-aac-to-wav','keep-stereo-channels-separate-when-extracting-video-audio','interview.mp4',48000,2,96000,[600,900]),
 ('wav-mains-hum-notch','reduce-fifty-hertz-hum-in-a-mono-wav','hum-mono.wav',16000,1,160000,[50,440]),
 ('wav-mains-hum-notch','notch-sixty-hertz-hum-without-collapsing-stereo','hum-stereo.wav',24000,2,240000,[60,880,1000]),
 ('caption-spreadsheet-to-webvtt','turn-timed-training-caption-rows-into-webvtt','training.csv',[(0,1.22,'Welcome, class'),(1.22,2.3,'Open your workbook')]),
 ('caption-spreadsheet-to-webvtt','export-overlapping-bilingual-captions-with-literal-text','bilingual.csv',[(3723.004,3724.5,'వచ్చారు\nStay <here> & wait'),(3723.25,3724,'Room 2')]),
]
def pcm(data,rate,channels,frames):
 with wave.open(io.BytesIO(data)) as w:
  assert (w.getframerate(),w.getnchannels(),w.getnframes(),w.getsampwidth())==(rate,channels,frames,2)
  return np.frombuffer(w.readframes(frames),dtype='<i2').reshape(-1,channels).astype(float)
def check_aac(name,data,spec):
 rate,ch,frames,tones=spec
 x=pcm(data,rate,ch,frames); window=x[rate//10:9*rate//10]
 other=subprocess.check_output(['ffmpeg','-v','error','-i',str(assets/name),'-map','0:a:0','-c:a','pcm_s16le','-f','s16le','-'])
 oracle=np.frombuffer(other,dtype='<i2').reshape(-1,ch).astype(float)[:frames]
 assert oracle.shape==x.shape
 assert np.max(np.sqrt(np.mean((x-oracle)**2,axis=0)))<4
 for i,hz in enumerate(tones):assert np.argmax(abs(np.fft.rfft(window[:,i])))/.8==hz
def check_hum(original,data,spec):
 rate,ch,frames,tones=spec
 before,after=pcm(original,rate,ch,frames),pcm(data,rate,ch,frames)
 def amp(x,c,f):
  return abs(np.dot(x[5*rate:,c],np.exp(np.arange(5*rate)*complex(0,math.tau*f/rate))))
 for c,tone in enumerate(tones[1:]):
  assert amp(after,c,tones[0])<amp(before,c,tones[0])/100
  assert abs(20*math.log10(amp(after,c,tone)/amp(before,c,tone)))<.1
def check_cues(page,data,want):
 raw=data.decode()
 result=page.evaluate("""async text=>{
  const media=document.createElement('video'),track=document.createElement('track');
  const url=URL.createObjectURL(new Blob([text],{type:'text/vtt'}));
  try{
   return await new Promise((resolve,reject)=>{
    track.addEventListener('load',()=>resolve(Array.from(track.track.cues,c=>[c.startTime,c.endTime,c.getCueAsHTML().textContent])),{once:true});
    track.addEventListener('error',()=>reject(Error('Browser could not parse WebVTT')),{once:true});
    track.src=url;media.append(track);document.body.append(media);track.track.mode='hidden';
   });
  }finally{media.remove();URL.revokeObjectURL(url);}
 }""",raw)
 assert result==[list(c) for c in want],result
 if len(want[0][2].splitlines())>1:assert 'Stay &lt;here&gt; &amp; wait' in raw

with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for width in (1366,360):
  context=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,service_workers='block')
  page=context.new_page();page.set_default_timeout(16000)
  leaks=[]
  def guard(route):
   r=route.request
   observed=unquote(r.url+str(r.headers)+(r.post_data or '')).lower()
   if 'private-media-b35' in observed or 'privatecaption35' in observed:leaks.append('Private fixture marker appeared in a request')
   if urlsplit(r.url).netloc!=urlsplit(base).netloc:
    if not re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+',r.url):leaks.append('Unexpected external request '+r.url)
    return route.abort()
   return route.continue_()
  context.route('**/*',guard)
  for tool,slug,name,*spec in cases:
   asset='/samples/media-b35/'+name
   guide='/utilities/guides/'+slug
   path='/utilities/'+tool
   assert page.goto(base+guide,timeout=90000).status==200
   with page.expect_download() as fixture:page.locator(f'a[download][href="{asset}"]').click()
   original=Path(fixture.value.path()).read_bytes()
   assert original==(assets/name).read_bytes()
   page.locator(f'main a[href="{path}"]').first.click()
   page.wait_for_url(base+path)
   page.wait_for_load_state('networkidle')
   expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   aac=tool.startswith('mp4');hum=tool.startswith('wav')
   result=page.get_by_role('textbox',name='Result',exact=True)
   go=page.get_by_role('button',name='Extract WAV' if aac else 'Apply hum notch' if hum else 'Make WebVTT',exact=True)
   download=page.get_by_role('button',name='Download WAV' if aac or hum else 'Download WebVTT',exact=True)
   pick=page.locator('input[type=file]').first
   suffix=Path(name).suffix
   assert suffix in pick.get_attribute('accept')
   pr={'name':'private-media-b35'+suffix,'buffer':original,'mimeType':'video/mp4' if aac else 'audio/wav' if hum else 'text/csv'}
   page.get_by_role('button',name='Try sample',exact=True).click()
   expect(result).not_to_have_value('')
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(result).to_have_value('')
   def verify():
    pick.set_input_files(pr)
    if hum:page.get_by_label('Hum frequency (Hz)').select_option(str(spec[-1][0]))
    go.click()
    expect(result).not_to_have_value('')
    with page.expect_download() as export:download.click()
    assert export.value.suggested_filename==('pdf-studio-mp4-audio.wav' if aac else 'pdf-studio-hum-notch.wav' if hum else 'pdf-studio-timed-captions.vtt')
    data=Path(export.value.path()).read_bytes()
    if aac:check_aac(name,data,spec)
    elif hum:check_hum(original,data,spec)
    else:check_cues(page,data,spec[0])
   verify()
   invalid=b'privatecaption35 invalid'
   if aac:
    invalid=bytearray(original);i=invalid.rfind(b'elst');assert i>0;invalid[i+21]=2;invalid=bytes(invalid)
   pick.set_input_files({**pr,'buffer':invalid})
   expect(result).to_have_value('')
   go.click()
   expect(page.get_by_role('alert')).to_be_visible()
   expect(download).to_be_disabled()
   verify()
   assert not leaks,leaks
   print(f'{width} {slug} passed',flush=True)
  context.close()
 browser.close()
