import io
import json
import os
import subprocess
import sys

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip('/')
guides=json.loads(subprocess.check_output([
    'node','--input-type=module','-e',
    "import {rasterGeneratorB23Guides} from './lib/raster-generator-b23-guides.ts'; console.log(JSON.stringify(rasterGeneratorB23Guides));",
],text=True))
labels={
    'width':'Width (px)', 'height':'Height (px)', 'background':'Background HEX',
    'foreground':'Label HEX', 'label':'Optional label', 'seed':'Seed',
    'strength':'Strength (%)', 'mode':'Texture mode', 'smoothness':'Blend softness (0–50)',
    'points':'Color points',
}
with sync_playwright() as p:
    kwargs={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_PATH'):
        kwargs['executable_path']=os.environ['CHROMIUM_PATH']
    browser=p.chromium.launch(**kwargs)
    for width in (1366,360):
        context=browser.new_context(viewport={'width':width,'height':880},has_touch=width<500,is_mobile=width<500,accept_downloads=True)
        page=context.new_page()
        requests=[]
        page.on('request',lambda req: requests.append((req.method,req.url,req.post_data or '')))
        for guide in guides:
            page.goto(origin+'/utilities/guides/'+guide['slug'],wait_until='domcontentloaded')
            page.locator('.utility-guide a[href="/utilities/'+guide['tool']+'"]').click()
            expect(page.get_by_role('button',name='Generate PNG')).to_be_enabled()
            assert page.url.rstrip('/').endswith('/utilities/'+guide['tool'])
            requests.clear()
            for field,value in guide['settings'].items():
                control=page.get_by_label(labels[field],exact=True)
                if field=='mode':
                    control.select_option(value)
                else:
                    control.fill(value)
            def save():
                page.get_by_role('button',name='Generate PNG').click()
                expect(page.locator('.b23-raster-workspace').get_by_role('status')).to_contain_text('PNG ready')
                with page.expect_download() as d:
                    page.get_by_role('link',name='Download PNG').click()
                assert d.value.suggested_filename=='pdf-studio-'+guide['tool']+'.png'
                return Image.open(io.BytesIO(d.value.path().read_bytes())).convert('RGBA')
            image=save()
            assert image.size==(int(guide['settings']['width']),int(guide['settings']['height'])), (width,guide['slug'],image.size,guide['settings'])
            for x,y,*rgba in guide['probes']:
                assert image.getpixel((x,y))==tuple(rgba),(width,guide['slug'],x,y,image.getpixel((x,y)),rgba)
            if guide['settings'].get('label'):
                background=tuple(guide['probes'][0][2:])
                assert sum(px!=background for px in image.crop((40,60,280,120)).getdata())>100
            if guide['settings'].get('mode')=='Opaque gray':
                assert image.tobytes()==save().tobytes()
            page.get_by_label('Width (px)',exact=True).fill('0')
            expect(page.get_by_role('link',name='Download PNG')).to_have_count(0)
            page.get_by_role('button',name='Generate PNG').click()
            expect(page.get_by_role('alert')).to_contain_text('Width')
            page.get_by_label('Width (px)',exact=True).fill(guide['settings']['width'])
            expect(page.get_by_role('alert')).to_have_count(0)
            assert save().size==image.size
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            assert not any('PRIVATE_B23_Card' in url or 'PRIVATE_B23_Card' in body for _,url,body in requests)
            print('PASS',width,guide['slug'],flush=True)
        context.close()
    browser.close()
