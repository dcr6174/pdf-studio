"""Exercise existing native outputs while inspecting the new shared workbench."""
import os, re, struct, sys, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
origin=sys.argv[1].rstrip('/')
out=Path(os.environ['SCREENSHOT_DIR']) if os.environ.get('SCREENSHOT_DIR') else None
if out: out.mkdir(parents=True,exist_ok=True)
cases=[
 ('wav-peak-compressor','Download WAV','WAV'),
 ('png-light-dark-proof','Download PNG','PNG'),
 ('docx-set-paragraph-alignment','Download Word','DOCX'),
]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for w in (1366,360):
  for slug,action,ext in cases:
   context=b.new_context(viewport={'width':w,'height':860},is_mobile=w==360,has_touch=w==360,reduced_motion='reduce')
   context.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin+'/', 'blob:', 'data:')) else r.abort())
   page=context.new_page()
   post=[]
   context.on('request',lambda r:post.append(r.url) if r.method not in ('GET','HEAD','OPTIONS') and not r.url.endswith('/api/analytics') else None)
   assert page.goto(origin+'/utilities/'+slug,wait_until='networkidle',timeout=30000).ok
   form=page.locator('.file-utility-workbench .everyday-editor')
   expect(form).to_have_attribute('data-phase','empty')
   panel=form.locator('.file-utility-result')
   expect(panel.get_by_text('Choose a file or try a sample to get started.')).to_be_visible()
   output=form.locator('#file-utility-output')
   expect(output).to_be_hidden()
   expect(form.get_by_role('button',name=re.compile('Select file.*'+ext,re.I))).to_be_visible()
   height=round(panel.bounding_box()['height'])
   assert height<220,(slug,w,height)
   choose=form.get_by_role('button',name='Try sample',exact=True)
   if slug=='wav-peak-compressor':
    assert 'checksum' not in page.locator('.file-utility-workbench').inner_text()
    expect(form.get_by_role('group',name='Settings')).to_be_visible()
    if out: page.screenshot(path=str(out/f'wav-idle-{w}.png'),animations='disabled')
   choose.click()
   expect(form).to_have_attribute('data-phase','ready',timeout=26000)
   expect(output).to_be_visible()
   assert len(output.input_value())>12
   download=form.get_by_role('button',name=action,exact=True)
   expect(download).to_be_enabled()
   assert download.bounding_box()['height']>=44
   assert download.evaluate("el => getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)'")
   if slug=='wav-peak-compressor':
    audio=form.get_by_label('Preview the edited WAV')
    expect(audio).to_be_attached()
    page.wait_for_function("document.querySelector('audio[aria-label=\"Preview the edited WAV\"]')?.duration === 2")
    expect(form.get_by_text('demo-volume-peaks.wav',exact=True)).to_be_visible()
    if w==360:panel.scroll_into_view_if_needed()
    if out: page.screenshot(path=str(out/f'wav-result-{w}.png'),animations='disabled')
   elif slug=='png-light-dark-proof':
    pic=form.get_by_role('img',name='Preview of the output PNG')
    expect(pic).to_be_visible()
    assert pic.evaluate('el => el.complete && el.naturalWidth>0')
   with page.expect_download() as pending: download.click()
   f=pending.value
   buf=Path(f.path()).read_bytes()
   if ext=='WAV':
    assert buf[:4]==b'RIFF' and buf[8:12]==b'WAVE' and struct.unpack_from('<I',buf,24)[0]==16000 and struct.unpack_from('<I',buf,40)[0]==64000
   elif ext=='PNG':
    assert buf.startswith(b'\x89PNG\r\n\x1a\n')
   else:
    with zipfile.ZipFile(Path(f.path())) as z:
     assert z.testzip() is None and 'word/document.xml' in z.namelist()
   form.get_by_role('button',name='Clear',exact=True).click()
   expect(form).to_have_attribute('data-phase','empty')
   expect(output).to_be_hidden()
   assert not post,post
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   print(f'PASS {w}px {slug}: compact {height}px idle result, accepted-format hint, valid downloaded {ext}, reset, no observed file-data requests',flush=True)
   context.close()
 b.close()
