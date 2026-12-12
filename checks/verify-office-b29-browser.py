"""Test each actual Office guide and independently open the browser's downloaded package."""
from io import BytesIO
import csv, os, re, sys
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
from docx import Document
from openpyxl import load_workbook
from PIL import Image
from pptx import Presentation
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
origin=sys.argv[1].rstrip('/')
cases=[
 ('markdown-to-docx','share-a-markdown-handoff-as-editable-word','handoff.md','Create Word document','Download Word','pdf-studio-markdown.docx',''),
 ('markdown-to-docx','keep-untrusted-markdown-references-inert-in-word','inert-reference.md','Create Word document','Download Word','pdf-studio-markdown.docx',''),
 ('csv-to-xlsx-text','keep-inventory-leading-zeros-in-excel','inventory.csv','Create Excel workbook','Download Excel','pdf-studio-csv.xlsx',''),
 ('csv-to-xlsx-text','turn-external-csv-strings-into-literal-excel-cells','incoming.csv','Create Excel workbook','Download Excel','pdf-studio-csv.xlsx',''),
 ('photos-to-powerpoint','build-wide-slides-from-mixed-shape-exhibit-images','wide-exhibit-photos.zip','Create presentation','Download PowerPoint','pdf-studio-photo-slides.pptx','Widescreen'),
 ('photos-to-powerpoint','keep-camera-orientation-on-a-standard-slide','rotated-camera.jpg','Create presentation','Download PowerPoint','pdf-studio-photo-slides.pptx','Standard'),
]
def check(fixture,data,layout,source):
    with ZipFile(BytesIO(data)) as z:
        assert z.testzip() is None
        for name in z.namelist():
            if name.endswith('.rels'):
                assert not re.search(br'TargetMode="External"|example\.invalid',z.read(name),re.I),name
    if fixture=='handoff.md':
        p=Document(BytesIO(data)).paragraphs
        assert [x.text for x in p]==['Museum handoff','Move the display after closing. Confirm the route with reception.','Before arrival','Check the keys','Keep the original schedule']
        assert p[0].style.name=='Heading 1' and p[2].style.name=='Heading 2' and all(x._p.pPr.numPr.numId.val>0 for x in p[3:])
    elif fixture=='inert-reference.md':
        p=Document(BytesIO(data)).paragraphs
        assert p[0].style.name=='Heading 1' and p[0].text=='Révision d’été'
        assert p[3].text=='<a href="https://example.invalid/">Reference</a>'
        assert any(x.text=='# Not a heading' and x.style.name=='Normal' for x in p)
    elif fixture.endswith('.csv'):
        s=load_workbook(BytesIO(data),data_only=False)['Data']
        assert list(s.values)==[tuple(row) for row in csv.reader(source.decode().splitlines(keepends=True))]
        assert all(c.data_type=='s' and not c.hyperlink for row in s for c in row)
    else:
        deck=Presentation(BytesIO(data))
        assert (deck.slide_width,deck.slide_height)==((12192000,6858000) if layout=='Widescreen' else (9144000,6858000))
        sizes=[(48,96),(96,48)] if layout=='Widescreen' else [(60,90)]
        assert len(deck.slides)==len(sizes)
        for slide,(w,h) in zip(deck.slides,sizes):
            assert len(slide.shapes)==1
            s=slide.shapes[0]; im=Image.open(BytesIO(s.image.blob))
            assert im.size==(w,h) and 'exif' not in im.info
            assert abs(s.width*h-s.height*w)<=w+h
            assert abs(2*s.left+s.width-deck.slide_width)<=2
            assert abs(2*s.top+s.height-deck.slide_height)<=2
            assert min(s.left,s.top)>=228599
            if layout=='Widescreen' and w<h: assert im.getpixel((0,0))[3]==110
            if layout=='Standard':
                r,g,b=im.getpixel((55,5))
                assert r>175 and g<125 and b<65,(r,g,b)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width<400,has_touch=width<400,accept_downloads=True)
        observed=[]
        def gate(route):
            r=route.request; observed.append((r.url,r.method,r.post_data,r.headers))
            return route.continue_() if urlsplit(r.url).netloc==urlsplit(origin).netloc else route.abort()
        ctx.route(re.compile('^https?://'),gate)
        for tool,guide,fixture,run,download,filename,layout in cases:
            page=ctx.new_page()
            asset='/samples/office-b29/'+fixture
            link='/utilities/guides/'+guide
            toolurl='/utilities/'+tool
            assert page.goto(origin+link,timeout=45000).ok
            with page.expect_download() as download_source:
                page.locator('main a[download][href="'+asset+'"]').click()
            source=Path(download_source.value.path()).read_bytes()
            assert source==(root/('public'+asset)).read_bytes()
            page.locator('main a[href="'+toolurl+'"]').first.click()
            page.wait_for_url(origin+toolurl)
            try_sample=page.get_by_role('button',name='Try sample',exact=True)
            try_sample.click()
            out=page.locator('#file-utility-output')
            expect(out).to_have_value(re.compile('^Created'),timeout=24000)
            picker=page.locator('input[type=file]')
            if fixture.endswith('.zip'):
                with ZipFile(BytesIO(source)) as z:
                    picker.set_input_files([{'name':'DO-NOT-EGRESS-'+n,'mimeType':'image/png','buffer':z.read(n)} for n in z.namelist()])
                page.get_by_role('button',name='Move photo 2 earlier',exact=True).click()
            else:
                picker.set_input_files({'name':'DO-NOT-EGRESS-'+fixture,'mimeType':'application/octet-stream','buffer':source})
            if layout: page.get_by_label('Slide layout',exact=True).select_option(layout)
            run_button=page.get_by_role('button',name=run,exact=True)
            run_button.click()
            expect(out).to_have_value(re.compile('^Created'),timeout=24000)
            with page.expect_download() as result:
                page.get_by_role('button',name=download,exact=True).click()
            assert result.value.suggested_filename==filename
            check(fixture,Path(result.value.path()).read_bytes(),layout,source)
            expect(page.locator('main a[href="'+link+'"]').first).to_be_visible()
            assert page.locator('html').evaluate('el=>el.scrollWidth<=innerWidth'),(guide,width)
            invalid=(b'one,two\nPRIVATE_B29\n' if fixture.endswith('.csv') else b'\x00PRIVATE_B29_INVALID')
            picker.set_input_files({'name':'DO-NOT-EGRESS-bad.office','mimeType':'application/octet-stream','buffer':invalid})
            expect(out).to_have_value('')
            run_button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            try_sample.click()
            expect(out).to_have_value(re.compile('^Created'),timeout=24000)
            print('PASS',width,guide,flush=True)
            page.close()
        assert not any(re.search('DO-NOT-EGRESS|PRIVATE_B29',str(x)) for x in observed)
        ctx.close()
    browser.close()
