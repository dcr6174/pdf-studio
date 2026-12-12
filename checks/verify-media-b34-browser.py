"""B34 actual guide-to-download browser tests, desktop and touch."""
import csv,io,math,os,re,struct,sys,wave
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import expect,sync_playwright

base=sys.argv[1].rstrip('/')
root=Path(__file__).resolve().parents[1]
cases=[
 ('stereo-tone-pair','mix-two-steady-reference-tones-in-stereo',(220,224,2)),
 ('stereo-tone-pair','check-headphone-channel-assignment-with-reference-wav',(400,407,1)),
 ('srt-ripple-cut-conform','conform-captions-after-removing-two-video-retakes',('edit-down.srt','1000-2000; 4800-5500',[(100,800),(950,1000),(1000,1500),(3700,3900),(4300,4400)])),
 ('srt-ripple-cut-conform','preserve-a-bilingual-title-across-three-timeline-cuts',('bilingual-title.srt','1500-2000; 2500-4000; 8000-9000',[(500,4300),(4300,5800),(5800,6000)])),
 ('mp4-sync-sample-timeline','find-one-second-sync-points-in-a-fixed-gop-video',('fixed-gop.mp4',[(1,16384,0,0),(5,16384,16384,16384),(9,16384,32768,32768)])),
 ('mp4-sync-sample-timeline','compare-decode-and-presentation-times-for-reordered-video',('reordered-gop.mp4',[(1,12288,0,4096),(6,12288,10240,14336),(12,12288,22528,26624),(15,12288,28672,32768)])),
]
def ms(a):
 h,m,s=map(int,a[:8].split(':'))
 return ((h*60+m)*60+s)*1000+int(a[9:12])

def verify_audio(content,targets):
 left,right,seconds=targets
 with wave.open(io.BytesIO(content),'rb') as w:
  assert (w.getframerate(),w.getnchannels(),w.getsampwidth(),w.getnframes())==(16000,2,2,seconds*16000)
  v=list(struct.iter_unpack('<hh',w.readframes(w.getnframes())))
  assert v[0]==v[-1]==(0,0)
  for channel,own,other in [(0,left,right),(1,right,left)]:
   def magnitude(f):
    return abs(sum(v[i][channel]*complex(math.cos(i*f*math.tau/16000),math.sin(i*f*math.tau/16000)) for i in range(400,len(v)-400)))
   assert magnitude(own)>10*magnitude(other)
   assert max(abs(c[channel]) for c in v)<=3933

with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for width in [1366,360]:
  context=browser.new_context(viewport={'width':width,'height':840},has_touch=width==360,is_mobile=width==360,service_workers='block')
  page=context.new_page()
  page.set_default_timeout(18000)
  egress=[]
  def guard(route):
   r=route.request
   trace=unquote(r.url+str(r.headers)+(r.post_data or '')).lower()
   if 'private-media-b34' in trace or 'privatecaption34' in trace:
    egress.append('A private marker appeared in a network request')
   if urlsplit(r.url).netloc!=urlsplit(base).netloc:
    ad=re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+',r.url)
    if not ad or r.method!='GET' or r.post_data:egress.append('Unexpected external request')
    return route.abort()
   return route.continue_()
  context.route('**/*',guard)
  for tool,slug,spec in cases:
   guide='/utilities/guides/'+slug
   path='/utilities/'+tool
   assert page.goto(base+guide,timeout=90000).status==200
   if not isinstance(spec[0],int):
    asset='/samples/media-b34/'+spec[0]
    with page.expect_download() as fixture:page.locator(f'a[download][href="{asset}"]').click()
    original=Path(fixture.value.path()).read_bytes()
    assert original==(root/'public'/asset.lstrip('/')).read_bytes()
   page.locator(f'main a[href="{path}"]').first.click()
   page.wait_for_url(base+path)
   page.wait_for_load_state('networkidle')
   expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   if tool=='stereo-tone-pair':
    labels=['Left frequency (Hz)','Right frequency (Hz)','Duration (seconds)']
    for label,v in zip(labels,spec):page.get_by_label(label,exact=True).fill(str(v))
    go=page.get_by_role('button',name='Generate WAV')
    download=page.get_by_role('link',name='Download WAV')
    go.click()
    audio=page.get_by_label('Stereo tone preview')
    expect(audio).to_be_visible()
    assert audio.evaluate('(a) => a.paused && !a.autoplay')
    with page.expect_download() as generated:download.click()
    assert generated.value.suggested_filename=='pdf-studio-stereo-tone-pair.wav'
    verify_audio(Path(generated.value.path()).read_bytes(),spec)
    page.get_by_label(labels[0],exact=True).fill('39')
    expect(download).to_have_count(0)
    go.click()
    expect(page.get_by_role('alert')).to_contain_text('whole frequency')
    page.get_by_role('button',name='Reset').click()
    expect(page.get_by_label(labels[0],exact=True)).to_have_value('220')
    go.click()
    expect(download).to_be_visible()
   else:
    result=page.get_by_role('textbox',name='Result',exact=True)
    page.get_by_role('button',name='Try sample',exact=True).click()
    expect(result).not_to_have_value('')
    page.get_by_role('button',name='Clear',exact=True).click()
    expect(result).to_have_value('')
    pick=page.locator('input[type=file]').first
    srt=tool.startswith('srt')
    suffix='srt' if srt else 'mp4'
    assert '.'+suffix in pick.get_attribute('accept')
    field=page.get_by_label('Cut ranges in milliseconds (e.g. 1000-2000; 4800-5500)') if srt else None
    payload={'buffer':original,'name':'private-media-b34.'+suffix,'mimeType':'text/plain' if srt else 'video/mp4'}
    go=page.get_by_role('button',name='Conform captions' if srt else 'Export sync timeline',exact=True)
    download=page.get_by_role('button',name='Download SRT' if srt else 'Download CSV',exact=True)
    def upload():
     pick.set_input_files(payload)
     if field:field.fill(spec[1])
    def output():
     go.click()
     expect(result).not_to_have_value('')
     with page.expect_download() as generated:download.click()
     data=Path(generated.value.path()).read_bytes()
     assert generated.value.suggested_filename==('pdf-studio-ripple-captions.srt' if srt else 'pdf-studio-mp4-sync-timeline.csv')
     if srt:
      value=data.decode()
      assert [(ms(x),ms(y)) for x,y in re.findall(r'^([\d:,]+) --> ([\d:,]+)$',value,re.M)]==spec[2]
      if 'bilingual' in spec[0]:assert value.count('ఒకటి\nDeux')==1
      else:assert 'Discard this take' not in value
     else:
      assert [tuple(int(r[k]) for k in ['sample_index','timescale','decode_ticks','presentation_ticks']) for r in csv.DictReader(io.StringIO(data.decode()))]==spec[1]
    upload()
    output()
    pick.set_input_files({**payload,'buffer':b'PrivateCaption34 malformed'})
    expect(result).to_have_value('')
    go.click()
    expect(page.get_by_role('alert')).to_be_visible()
    expect(download).to_have_count(0)
    upload()
    output()
   assert not egress,egress
   print(f'{width} {slug} passed',flush=True)
  context.close()
 browser.close()
