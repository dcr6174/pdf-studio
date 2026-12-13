import io
import os
import sys
from PIL import Image
from playwright.sync_api import sync_playwright,expect

base=sys.argv[1].rstrip('/')
asset=io.BytesIO()
swatch=Image.new('RGB',(33,33),(160,120,80))
swatch.putpixel((0,0),(230,190,180))
swatch.save(asset,format='PNG')
tools=[
 ('image-gamma','Gamma Correction','Apply gamma correction'),
 ('image-sepia','Sepia Photo','Apply sepia'),
 ('image-threshold','Black & White Threshold','Apply threshold'),
]

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (360,1366):
        ctx=browser.new_context(viewport={'width':width,'height':880},is_mobile=width<500,has_touch=width<500,accept_downloads=True,service_workers='block')
        out=[]
        def guard(r):
            out.append((r.request.url,r.request.method,r.request.post_data_buffer))
            r.continue_() if r.request.url.startswith(base+'/') else r.abort()
        ctx.route('**/*',guard)
        page=ctx.new_page()
        for slug,title,label in tools:
            assert page.goto(base+'/lab/'+slug,wait_until='domcontentloaded',timeout=60000).status==200
            expect(page.get_by_role('heading',name=title,exact=True,level=2).first).to_be_visible()
            page.wait_for_function("() => Array.from(document.querySelectorAll('input[type=file][multiple]')).some(el=>Object.keys(el).some(k=>k.startsWith('__reactProps$')))",timeout=30000)
            with page.expect_file_chooser(timeout=12000) as choice:
                page.get_by_role('button',name='Choose images',exact=True).last.click()
            choice.value.set_files({'name':'local-tonal-sample.png','mimeType':'image/png','buffer':asset.getvalue()})
            if slug=='image-gamma':
                gamma=1.5 if width==360 else 3
                if width>360:
                    slider=page.get_by_role('slider',name='Gamma',exact=False).first
                    slider.press('End')
                    expect(slider).to_have_value('300')
                expected={(16,16):tuple(round(255*(x/255)**(1/gamma)) for x in (160,120,80))}
            elif slug=='image-sepia':
                expected={(16,16):(170,152,118)}
            else:
                expected={(16,16):(0,0,0),(0,0):(255,255,255)}
            button=page.get_by_role('button',name=label,exact=True)
            expect(button).to_be_enabled(timeout=20000)
            button.click()
            save=page.get_by_role('link',name='Download PNG',exact=False).first
            expect(save).to_be_visible(timeout=20000)
            with page.expect_download() as info:
                save.click()
            with Image.open(info.value.path()) as decoded:
                assert decoded.size==(33,33)
                for position,color in expected.items():
                    assert decoded.convert('RGB').getpixel(position)==color,(slug,width,color,decoded.convert('RGB').getpixel(position))
            print(f'{title} {width}px: decoded pixel values and size verified',flush=True)
        assert all(method=='GET' and data is None and 'local-tonal-sample' not in url for url,method,data in out)
        ctx.close()
    browser.close()
