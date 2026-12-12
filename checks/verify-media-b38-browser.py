"""Check six actual B38 guide/picker/output journeys at desktop and touch widths."""
import os,re,sys
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import expect,sync_playwright
from media_b38_oracle import ASSETS,CASES,check

origin=sys.argv[1].rstrip('/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for width in (1366,360):
  def activate(control):
      if width==360:control.tap()
      else:control.click()
  c=b.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True,service_workers='block')
  page=c.new_page();page.set_default_timeout(15000)
  leaks=[]
  def guard(route):
   req=route.request
   info=unquote(req.url+str(req.headers)+(req.post_data or '')).lower()
   if 'b38-private' in info or 'తెలుగు' in info:
    leaks.append('private file or text observed in request')
   if urlsplit(req.url).netloc!=urlsplit(origin).netloc:
    if not re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+',req.url):
     leaks.append('unexpected external request '+req.url)
    return route.abort()
   return route.continue_()
  c.route('**/*',guard)
  for tool,slug,a,bname,label,kind in CASES:
   guide='/utilities/guides/'+slug;path='/utilities/'+tool
   response=page.goto(origin+guide,timeout=90000);assert response and response.status==200
   def get_fixture(filename):
    with page.expect_download() as dl:activate(page.locator(f'a[download][href="/samples/media-b38/{filename}"]'))
    data=Path(dl.value.path()).read_bytes()
    assert data==(ASSETS/filename).read_bytes()
    return data
   original=get_fixture(a)
   moving=get_fixture(bname) if bname else None
   activate(page.locator(f'main a[href="{path}"]').first)
   page.wait_for_url(origin+path);page.wait_for_load_state('networkidle')
   expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   align=moving is not None;caption=a.endswith('.csv')
   ext='.csv' if caption else '.wav';mime='text/csv' if caption else 'audio/wav'
   pick=page.get_by_label('Reference WAV',exact=True) if align else page.locator('input[type=file]').first
   moving_pick=page.get_by_label('Moving WAV',exact=True) if align else None
   field=page.get_by_label('Cue label (optional)',exact=True) if align else None
   assert ext in pick.get_attribute('accept')
   result=page.get_by_role('textbox',name='Result',exact=True)
   go=page.get_by_role('button',name='Align to cue' if align else 'Create word-timed WebVTT' if caption else 'Estimate sustained note',exact=True)
   save=page.get_by_role('button',name='Download WAV' if align else 'Download WebVTT' if caption else 'Download JSON report',exact=True)
   play=page.locator('audio[aria-label="Preview the edited WAV"]')
   def file(data,side):return {'name':'b38-private-'+side+ext,'mimeType':mime,'buffer':data}
   def configure():
    pick.set_input_files(file(original,'a'))
    if align:
     moving_pick.set_input_files(file(moving,'b'));field.fill(label)
   def finish():
    activate(go);expect(result).not_to_have_value('')
    with page.expect_download() as dl:activate(save)
    assert dl.value.suggested_filename==('pdf-studio-cue-aligned.wav' if align else 'pdf-studio-word-timed-captions.vtt' if caption else 'pdf-studio-note-estimate.json')
    duration=check(Path(dl.value.path()).read_bytes(),kind,original,moving)
    if align:
     expect(play).to_be_visible()
     page.wait_for_function('(t)=>{const a=document.querySelector("audio");return a?.currentSrc.startsWith("blob:")&&a.controls&&a.paused&&Math.abs(a.duration-t)<.0001}',arg=duration)
   activate(page.get_by_role('button',name='Try sample',exact=True))
   expect(result).not_to_have_value('')
   activate(page.get_by_role('button',name='Clear',exact=True));expect(result).to_have_value('')
   configure();finish()
   if align:field.fill('b38-private-not-found')
   else:pick.set_input_files(file(b'not valid','invalid'))
   expect(result).to_have_value('')
   expect(play).to_have_count(0)
   activate(go);expect(page.get_by_role('alert')).to_be_visible();expect(save).to_be_disabled()
   configure();finish()
   assert not leaks,leaks
   print('B38 MEDIA PASS',width,slug,flush=True)
  c.close()
 b.close()
