"""On desktop and phone, the sign action only produces a signed file after placement."""
from pathlib import Path
import fitz
import os, re, sys
from playwright.sync_api import sync_playwright,expect
o=sys.argv[1].rstrip('/')
src=Path(__file__).resolve().parents[1]/'public/test-fixtures/sign.pdf'
base=fitz.open(src)
before_images=sum(len(p.get_images()) for p in base)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for w in (360,1366):
  pg=b.new_page(viewport={'width':w,'height':860},is_mobile=w==360,has_touch=w==360,reduced_motion='reduce')
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith((o+'/', 'blob:', 'data:')) else r.abort())
  assert pg.goto(o+'/tools/sign-pdf',wait_until='networkidle').ok
  with pg.expect_file_chooser() as pick: pg.get_by_role('button',name=re.compile(r'Choose files?')).first.click()
  pick.value.set_files(str(src))
  add=pg.get_by_role('button',name='Add a signature',exact=True)
  expect(add).to_be_visible(timeout=25000)
  start=pg.locator('.large-thumb').first.bounding_box()['height']
  preview=pg.get_by_role('img',name='Page 1 of sign.pdf',exact=True).first
  expect(preview).to_be_visible(timeout=25000)
  loaded=pg.locator('.large-thumb').first.bounding_box()['height']
  assert start>200 and abs(start-loaded)<5,(w,start,loaded)
  expect(pg.get_by_role('button',name='Sign PDF',exact=True)).to_have_count(0)
  add.click()
  dlg=pg.get_by_role('dialog',name='Your signature')
  expect(dlg).to_be_visible()
  dlg.get_by_role('button',name='Cancel',exact=True).click()
  expect(dlg).to_be_hidden()
  expect(pg.get_by_role('button',name='Download PDF',exact=True)).to_have_count(0)
  add.click()
  expect(dlg).to_be_visible()
  dlg.get_by_role('tab',name='Type',exact=True).click()
  dlg.get_by_placeholder('Enter your name',exact=True).fill('QA Example')
  dlg.get_by_role('button',name='Use signature',exact=True).click()
  expect(dlg).to_be_hidden()
  place=pg.get_by_role('button',name='Place signature',exact=True)
  expect(place).to_be_visible()
  place.click()
  if w==360:
   pending=pg.get_by_role('button',name='Tap the page to place signature',exact=True)
   expect(pending).to_be_disabled()
   expect(pg.get_by_role('button',name='Sign PDF',exact=True)).to_have_count(0)
   preview.tap(position={'x':85,'y':100})
  sign=pg.get_by_role('button',name='Sign PDF',exact=True)
  expect(sign).to_be_enabled(timeout=15000)
  sign.click()
  download=pg.get_by_role('button',name='Download PDF',exact=True).first
  expect(download).to_be_visible(timeout=20000)
  with pg.expect_download(timeout=22000) as opt:download.click()
  assert 'Signed' in opt.value.suggested_filename
  final=fitz.open(opt.value.path())
  assert len(final)==len(base) and sum(len(x.get_images()) for x in final)>before_images
  print(f'PASS {w}: reserved preview size {start:.1f}→{loaded:.1f}; Add → Place → signed native PDF with added signature image')
  pg.close()
 b.close()
