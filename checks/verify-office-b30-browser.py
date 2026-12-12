"""Run actual Office guide downloads through the live local Worker."""
import os,re,sys
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
from pptx import Presentation
from openpyxl import load_workbook
from PIL import Image
from playwright.sync_api import sync_playwright,expect
origin=sys.argv[1].rstrip('/')
root=Path(__file__).resolve().parents[1]
cases=[
 ('markdown-to-powerpoint','prepare-trail-briefing-slides-from-markdown','training-slides.md','Create editable slides','PowerPoint','pdf-studio-markdown-slides.pptx'),
 ('markdown-to-powerpoint','keep-raw-markup-inert-in-an-editable-deck','review-slides.md','Create editable slides','PowerPoint','pdf-studio-markdown-slides.pptx'),
 ('xlsx-values-only-copy','share-cached-excel-totals-without-formulas','cached-totals.xlsx','Create values-only copy','Excel','pdf-studio-values-only.xlsx'),
 ('xlsx-values-only-copy','keep-equals-prefixed-excel-results-as-literal-text','literal-review.xlsx','Create values-only copy','Excel','pdf-studio-values-only.xlsx'),
 ('docx-embedded-images-zip','retrieve-original-pictures-from-a-word-manual','manual-originals.docx','Extract embedded pictures','ZIP','pdf-studio-word-images.zip'),
 ('docx-embedded-images-zip','keep-only-embedded-art-in-an-editor-handoff','editor-linked.docx','Extract embedded pictures','ZIP','pdf-studio-word-images.zip'),
]
def validate(fixture,src,result,summary):
 with ZipFile(BytesIO(result)) as z:
  assert not z.testzip()
  assert all(not re.search(br'TargetMode="External"|example\.invalid',z.read(n),re.I) for n in z.namelist() if n.endswith('.rels'))
  if fixture.endswith('.md'):
   deck=Presentation(BytesIO(result))
   texts=[[shape.text for shape in slide.shapes] for slide in deck.slides]
   exp=([['Trail briefing','Meet at north gate.','Bring water','Check the map'],['Return plan','Use west exit.']] if fixture.startswith('training')
        else [['Révision d’été','<a href="https://example.invalid/">literal link</a>','**Stay editable**']])
   assert texts==exp
   assert z.read('ppt/slides/slide1.xml').count(b'<a:buChar ')==len(exp)
  elif fixture.endswith('.xlsx'):
   book=load_workbook(BytesIO(result))
   if fixture.startswith('cached'):
    assert book.sheetnames==['Totals','Range'] and '1 hidden sheet' in summary
    assert (book['Totals']['A1'].value,book['Totals']['B1'].value,book['Range']['C2'].value)==(42,True,12.5)
    assert book['Totals']['B1'].data_type=='b'
   else:
    s=book['Review']
    assert [s[c].value for c in ('A1','B1','A2','A3')]==['=1+2','=SUM(A9)',None,'東京']
    assert s['A1'].data_type==s['B1'].data_type=='s'
   assert all(c.data_type!='f' and c.hyperlink is None for s in book for row in s for c in row)
  else:
   with ZipFile(BytesIO(src)) as original:
    if fixture.startswith('manual'):
     assert z.namelist()==['image-01.jpg','image-02.png'] and '1 repeats' in summary
     targets=['blue.jpg','maroon.png']; sizes=[(8,3),(5,4)]
    else:
     assert z.namelist()==['image-01.png'] and 'Skipped 1 linked' in summary
     targets=['maroon.png']; sizes=[(5,4)]
    for n,target,size in zip(z.namelist(),targets,sizes):
     b=z.read(n)
     assert b==original.read('word/media/'+target)
     with Image.open(BytesIO(b)) as image:
      image.load()
      assert image.size==size
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width<400,has_touch=width<400,accept_downloads=True)
  observed=[]
  def gate(route):
   r=route.request; observed.append((r.url,r.method,r.post_data,r.headers))
   return route.continue_() if urlsplit(r.url).netloc==urlsplit(origin).netloc else route.abort()
  ctx.route(re.compile('^https?://'),gate)
  for tool,guide,fixture,run,download,filename in cases:
   page=ctx.new_page(); asset='/samples/office-b30/'+fixture; link='/utilities/guides/'+guide; toolurl='/utilities/'+tool
   assert page.goto(origin+link,timeout=45000).ok
   with page.expect_download() as source: page.locator('main a[download][href="'+asset+'"]').click()
   data=Path(source.value.path()).read_bytes(); assert data==(root/('public'+asset)).read_bytes()
   page.locator('main a[href="'+toolurl+'"]').first.click(); page.wait_for_url(origin+toolurl)
   expect(page.locator('main a[href="'+link+'"]').first).to_be_visible()
   picker=page.locator('input[type=file]'); out=page.locator('#file-utility-output'); good=re.compile('^(Created|Preview:|Extracted)')
   try_sample=page.get_by_role('button',name='Try sample',exact=True)
   try_sample.click(); expect(out).to_have_value(good,timeout=24000)
   run_button=page.get_by_role('button',name=run,exact=True)
   picker.set_input_files({'name':'DO-NOT-EGRESS-'+fixture,'mimeType':'application/octet-stream','buffer':data})
   run_button.click(); expect(out).to_have_value(good,timeout=24000)
   with page.expect_download() as result: page.get_by_role('button',name='Download '+download,exact=True).click()
   assert result.value.suggested_filename==filename
   validate(fixture,data,Path(result.value.path()).read_bytes(),out.input_value())
   assert page.locator('html').evaluate('el=>el.scrollWidth<=innerWidth'),(guide,width)
   picker.set_input_files({'name':'DO-NOT-EGRESS-bad.office','mimeType':'application/octet-stream','buffer':b'\x00PRIVATE_B30_INVALID'})
   expect(out).to_have_value(''); run_button.click(); expect(page.get_by_role('alert')).to_be_visible()
   try_sample.click(); expect(out).to_have_value(good,timeout=24000)
   page.close(); print('PASS',width,guide,flush=True)
  assert not any(re.search(r'DO-NOT-EGRESS|PRIVATE_B30|example\.invalid',str(r)) for r in observed)
  ctx.close()
 browser.close()
