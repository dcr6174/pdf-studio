import io, os, sys
from PIL import Image, ImageDraw
import fitz
from playwright.sync_api import expect, sync_playwright
base=sys.argv[1].rstrip('/')
route='/utilities/rental-condition-photo-report'
guides=['compare-move-in-and-move-out-photos-for-a-rental','make-a-move-in-record-before-you-have-after-photos']
def fixture():
    out=io.BytesIO()
    pic=Image.new('RGB',(150,90),'#abc235')
    ImageDraw.Draw(pic).rectangle((12,15,50,70), fill='#17384b')
    pic.save(out,format='JPEG',comment=b'private-fixture-metadata-should-not-export')
    return out.getvalue()
def read_output(page):
    with page.expect_download(timeout=35000) as down:
        page.get_by_role('button',name='Download PDF report').click()
    dl=down.value
    assert dl.suggested_filename=='rental-condition-report-pdf-studio.pdf'
    return fitz.open(dl.path(),filetype='pdf')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width,theme in [(320,'dark'),(360,'light'),(1366,'light')]:
        context=browser.new_context(viewport={'width':width,'height':870},color_scheme=theme,is_mobile=width<600,has_touch=width<600,accept_downloads=True,service_workers='block')
        attempts=[];errors=[]
        def guard(r):
            req=r.request
            if req.method!='GET' or req.post_data_buffer: attempts.append(req.method)
            if req.method=='GET' and req.url.startswith(base+'/'): r.continue_()
            else: r.abort()
        context.route('**/*',guard)
        page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
        for i,slug in enumerate(guides):
            g='/utilities/guides/'+slug
            assert page.goto(base+g,timeout=60000,wait_until='domcontentloaded').status==200
            expect(page.locator(f'link[rel="canonical"][href="https://pdf-studio.in{g}"]')).to_have_count(1)
            page.locator(f'main a[href="{route}"]').first.click()
            page.wait_for_url(base+route)
            expect(page.locator(f'main a[href="{g}"]').first).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            expect(page.get_by_role('button',name='Download PDF report')).to_be_disabled()
            page.get_by_role('button',name=['Try move-out comparison','Try move-in record'][i]).click()
            expect(page.get_by_role('button',name='Download PDF report')).to_be_enabled()
            with read_output(page) as pdf:
                if i==0:
                    assert len(pdf)==1
                    assert len(pdf[0].get_images())==2
                    image_positions=sorted(rect.x0 for img in pdf[0].get_images() for rect in pdf[0].get_image_rects(img[0]))
                    assert image_positions[0] < 300 < image_positions[1]
                    assert 'new mark is visible' in pdf[0].get_text()
                else:
                    assert len(pdf)==2
                    assert len(pdf[0].get_images())==1
                    assert not pdf[1].get_images()
                    assert pdf[0].get_text().count('No photo added')==1
                    assert pdf[1].get_text().count('No photo added')==2
                    assert 'Photograph this wall' in pdf[1].get_text()
        reset=page.get_by_role('button',name='Clear report',exact=True)
        reset.click();page.get_by_role('button',name='Keep editing').click()
        expect(page.get_by_role('button',name='Download PDF report')).to_be_enabled()
        reset.click();page.get_by_role('button',name='Clear photos and notes').click()
        page.get_by_label('Room or spot').fill('Hall')
        page.get_by_label('Move-in photo',exact=True).set_input_files({'name':'bad.jpg','mimeType':'image/jpeg','buffer':b'invalid test photo'})
        expect(page.get_by_role('alert')).to_contain_text('could not be read')
        page.get_by_label('Move-in photo',exact=True).set_input_files({'name':'photo.jpg','mimeType':'image/jpeg','buffer':fixture()})
        expect(page.get_by_role('status')).to_contain_text('Move-in photo added')
        expect(page.get_by_role('img',name='Move-in photo of Hall')).to_be_visible()
        with read_output(page) as pdf:
            assert len(pdf)==1 and len(pdf[0].get_images())==1
            assert 'No photo added' in pdf[0].get_text() and 'Hall' in pdf[0].get_text()
            out=pdf.extract_image(pdf[0].get_images()[0][0])['image']
            assert b'private-fixture-metadata' not in out
        if width==320:
            page.get_by_role('link',name='Review report ↓').click()
            expect(page.locator('#rental-review-title')).to_be_in_viewport()
            route_pattern='**/fonts/NotoSans-Regular.ttf'
            held=[]; downloads=[]
            page.on('download',lambda entry:downloads.append(entry))
            page.route(route_pattern,lambda request:held.append(request))
            page.get_by_role('button',name='Download PDF report').click()
            expect(page.get_by_role('button',name='Cancel current action')).to_be_visible()
            page.get_by_role('button',name='Cancel current action').click()
            for request in held: request.abort()
            page.unroute_all(behavior='ignoreErrors')
            expect(page.get_by_role('status')).to_contain_text('Cancelled.')
            assert not downloads
        page.get_by_role('button',name='Add location').click()
        expect(page.get_by_label('Room or spot').last).to_be_focused()
        assert not attempts and not errors,(attempts,errors)
        print(f'PASS {width} {theme}: both guides; photo pairing and missing-side PDFs; empty, invalid, recovery, reset and responsive focus.',flush=True)
        context.close()
