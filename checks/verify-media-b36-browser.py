"""Native media B36 checks through six published-guide routes in the candidate Worker."""
import io
import os
import re
import sys
import wave
from pathlib import Path
from urllib.parse import unquote, urlsplit
import numpy as np
from playwright.sync_api import expect, sync_playwright

base=sys.argv[1].rstrip('/')
assets=Path(__file__).resolve().parents[1]/'public/samples/media-b36'
cases=[
 ('wav-gain-envelope','duck-then-restore-gain-in-a-mono-wav','speech-gain-mono.wav','0:100;250:50;500:50;750:100',None),
 ('wav-gain-envelope','spot-stereo-clipping-at-a-gain-peak','music-gain-stereo.wav','0:100;250:100;500:400;750:100',None),
 ('wav-replace-intervals-with-beep','replace-two-mono-moments-with-a-beep','interview-excerpts.wav','100:300;650:900',880),
 ('wav-replace-intervals-with-beep','replace-stereo-audio-without-losing-timeline-sync','stereo-review.wav','300:700',1000),
 ('srt-pseudonymize-speaker-prefixes','replace-explicit-speaker-labels-in-a-transcript','session-transcript.srt',None,None),
 ('srt-pseudonymize-speaker-prefixes','keep-bilingual-dialogue-and-timing-while-renaming-speakers','bilingual-panel.srt',None,None),
]
def pcm(data):
 with wave.open(io.BytesIO(data)) as f:
  ch,rate,frames=f.getnchannels(),f.getframerate(),f.getnframes()
  assert f.getsampwidth()==2 and f.getcomptype()=='NONE'
  return rate,ch,np.frombuffer(f.readframes(frames),dtype='<i2').reshape(-1,ch)
def check_wav(kind,before,after,field,frequency,result):
 rate,ch,src=pcm(before)
 actual_rate,actual_ch,actual=pcm(after)
 assert (actual_rate,actual_ch)==(rate,ch) and actual.shape==src.shape
 points=[tuple(map(int,p.split(':'))) for p in field.split(';')]
 if kind=='gain':
  expected=np.interp(np.arange(len(src)),[p[0]*rate/1000 for p in points],[p[1]/100 for p in points])
  expected=np.floor(np.round(src*expected[:,None],9)+.5)
  clips=int(np.count_nonzero((expected>32767)|(expected< -32768)))
  assert f'{clips} clipped sample(s)' in result
  assert np.array_equal(np.clip(expected,-32768,32767),actual)
 else:
  changed=np.zeros(len(src),dtype=bool)
  for start,end in points:
   a,b=map(lambda t:t*rate//1000,(start,end))
   changed[a:b]=True
   section=actual[a:b]
   assert section[0,0]==0 and section[-1,0]==0
   assert np.max(np.abs(section))>8000
   assert np.all(section==section[:,0:1])
   interior=section[rate//100:-rate//100,0]
   d=np.fft.rfftfreq(len(interior),1/rate)
   assert abs(d[np.argmax(np.abs(np.fft.rfft(interior)))]-frequency)<=rate/len(interior)
   # Reference synth uses a vectorized Hann taper and replaces the entire source window.
   q=np.minimum(np.minimum(np.arange(b-a),np.arange(b-a)[::-1]),rate//200)
   wave_out=np.floor(.5+8231*np.square(np.sin(np.pi*q/(2*(rate//200))))*np.sin(2*np.pi*frequency*np.arange(b-a)/rate))
   assert np.max(np.abs(wave_out-section[:,0]))<=1
  assert np.array_equal(actual[~changed],src[~changed])
  assert str(np.count_nonzero(changed))+' of '+str(len(src))+' frames' in result
 return len(src)/rate

with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for width in (1366,360):
  c=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,service_workers='block')
  page=c.new_page();page.set_default_timeout(13000)
  leaks=[]
  def guard(route):
   r=route.request
   observed=unquote(r.url+str(r.headers)+(r.post_data or '')).lower()
   if 'private-media-b36' in observed or 'privatecaption36' in observed:
    leaks.append('private fixture marker in request')
   if urlsplit(r.url).netloc!=urlsplit(base).netloc:
    if not re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+',r.url):
     leaks.append('unexpected external request '+r.url)
    return route.abort()
   return route.continue_()
  c.route('**/*',guard)
  for tool,slug,name,field,hz in cases:
   guide='/utilities/guides/'+slug;path='/utilities/'+tool;fixture='/samples/media-b36/'+name
   assert page.goto(base+guide,timeout=90000).status==200
   with page.expect_download() as a:page.locator(f'a[download][href="{fixture}"]').click()
   original=Path(a.value.path()).read_bytes()
   assert original==(assets/name).read_bytes()
   if name=='bilingual-panel.srt':original=original.replace(b'\n',b'\r\n')
   page.locator(f'main a[href="{path}"]').first.click()
   page.wait_for_url(base+path);page.wait_for_load_state('networkidle')
   expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   gain=tool=='wav-gain-envelope';beep=hz is not None;wav=gain or beep
   result=page.get_by_role('textbox',name='Result',exact=True)
   go=page.get_by_role('button',name='Apply gain curve' if gain else 'Replace with beep' if beep else 'Replace speaker labels',exact=True)
   save=page.get_by_role('button',name='Download WAV' if wav else 'Download SRT',exact=True)
   audio=page.locator('audio[aria-label="Preview the edited WAV"]')
   pick=page.locator('input[type=file]').first;suffix=Path(name).suffix
   assert suffix in pick.get_attribute('accept')
   pr={'name':'private-media-b36'+suffix,'buffer':original,'mimeType':'audio/wav' if wav else 'application/x-subrip'}
   page.get_by_role('button',name='Try sample',exact=True).click()
   expect(result).not_to_have_value('')
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(result).to_have_value('')
   expect(audio).to_have_count(0)
   def done(setting):
    pick.set_input_files(pr)
    if gain:page.get_by_label('Gain points (ms:percent)',exact=True).fill(setting)
    elif beep:
     page.get_by_label('Beep intervals (start ms:end ms)',exact=True).fill(setting)
     page.get_by_label('Beep frequency (Hz)',exact=True).select_option(str(hz))
    go.click();expect(result).not_to_have_value('')
    with page.expect_download() as exported:save.click()
    assert exported.value.suggested_filename==('pdf-studio-gain-curve.wav' if gain else 'pdf-studio-beep-replacement.wav' if beep else 'pdf-studio-speaker-aliases.srt')
    output=Path(exported.value.path()).read_bytes()
    if wav:
     duration=check_wav('gain' if gain else 'beep',original,output,setting,hz,result.input_value())
     expect(audio).to_be_visible()
     page.wait_for_function('(duration)=>{const e=document.querySelector("audio");return e?.currentSrc.startsWith("blob:")&&e.controls&&e.paused&&Math.abs(e.duration-duration)<.0001;}',arg=duration)
    else:
     source=original.decode()
     want=source.replace('ÁNA :','Speaker 1 :').replace('ÁNA:','Speaker 1:').replace('HOST:','Speaker 2:') if source.startswith('\ufeff') else source.replace('DEV:','Speaker 2:').replace('MIRA:','Speaker 1:')
     assert output==want.encode('utf-8')
     assert '3 label occurrence(s)' in result.input_value()
   done(field)
   if gain:
    page.get_by_label('Gain points (ms:percent)',exact=True).fill('500:100;500:30')
   elif beep:
    page.get_by_label('Beep intervals (start ms:end ms)',exact=True).fill('100:200;110:230')
   else:
    pick.set_input_files({**pr,'buffer':b'privatecaption36 invalid'})
   expect(result).to_have_value('')
   expect(audio).to_have_count(0)
   go.click();expect(page.get_by_role('alert')).to_be_visible();expect(save).to_be_disabled()
   done(field.replace('500:400','500:200') if gain else field)
   assert not leaks,leaks
   print(f'PASS {width} {slug}',flush=True)
  c.close()
 browser.close()
