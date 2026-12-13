import io,os,sys,wave
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

base=sys.argv[1].rstrip('/')
route='/utilities/dtmf-tone-generator'
guides=[('/utilities/guides/make-a-three-key-telephone-tone-sample','Three-key sample','12#',3),('/utilities/guides/make-a-repeated-key-tone-for-an-audio-test','Repeat sample','55',2)]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--mute-audio'])
 for width,theme in ((320,'dark'),(360,'light'),(1366,'light')):
  c=b.new_context(viewport={'width':width,'height':900},is_mobile=width<500,has_touch=width<500,color_scheme=theme,service_workers='block',accept_downloads=True)
  messages=[];requests=[]
  def network(r):
   requests.append((r.request.url,r.request.method,r.request.post_data_buffer))
   r.continue_() if r.request.url.startswith(base+'/') else r.abort()
  c.route('**/*',network)
  page=c.new_page();page.on('pageerror',lambda e:messages.append(str(e)))
  for guide,sample,keys,tones in guides:
   assert page.goto(base+guide,wait_until='domcontentloaded',timeout=60000).status==200
   page.locator(f'main a[href="{route}"]').first.click()
   page.wait_for_url(base+route)
   expect(page.get_by_text("Use Try sample above to load this example.",exact=True)).to_have_count(0)
   expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
   seq=page.get_by_label('Key sequence',exact=True)
   create=page.get_by_role('button',name='Create WAV')
   download=page.get_by_role('link',name='Download WAV')
   expect(page.get_by_role('heading',name='DTMF Tone Generator',exact=True)).to_be_visible()
   expect(seq).to_have_value('')
   assert not page.locator('audio').count()
   page.get_by_role('button',name=sample,exact=True).click()
   expect(seq).to_have_value(keys)
   expect(page.get_by_text(f'{tones} tones · 500 ms total',exact=False)).to_be_visible()
   create.click()
   expect(page.get_by_text('WAV ready.',exact=True)).to_be_visible()
   assert download.bounding_box()['height']>=44
   assert page.get_by_role('button',name='Add #',exact=True).bounding_box()['height']>=44
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   player=page.get_by_label('Keypad tone preview',exact=True)
   expect(player).to_be_visible()
   page.wait_for_function('() => document.querySelector(".dtmf-workspace audio").duration===0.5')
   assert player.evaluate('a=>a.paused')
   with page.expect_download() as result:
    download.click()
   assert result.value.suggested_filename=='pdf-studio-keypad-tones.wav'
   with wave.open(io.BytesIO(result.value.path().read_bytes()),'rb') as wav:
    assert (wav.getnchannels(),wav.getframerate(),wav.getnframes(),wav.getsampwidth())==(1,16000,8000,2)
    frames=wav.readframes(8000)
   gap=(1920,3040) if tones==3 else (3200,4800)
   assert not any(frames[2*gap[0]:2*gap[1]]) and any(frames[:2*gap[0]])
   if os.environ.get('CAMERA_PROOF') and tones==3:
    page.locator('.dtmf-workspace').screenshot(path=str(Path(os.environ['CAMERA_PROOF'])/f'dtmf-{width}.png'))
   page.get_by_role('button',name='Add #',exact=True).click()
   expect(seq).to_have_value(keys+'#')
   expect(download).to_have_count(0)
   seq.fill('1?')
   create.click()
   expect(page.get_by_role('alert')).to_contain_text('1–32 keypad symbols')
   page.get_by_role('button',name='Reset',exact=True).click()
   expect(seq).to_have_value('')
   expect(page.get_by_role('alert')).to_have_count(0)
  assert not messages,messages
  assert all(method=='GET' and data is None and '%23120' not in url for url,method,data in requests),requests
  print('DTMF Tone Generator',width,theme,'both guides, audio duration, valid PCM, exact gaps, keypad, invalid/reset, no stale result passed',flush=True)
  c.close()
 b.close()
