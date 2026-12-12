"""Check output aliases that have their own initial options outside the home catalogue."""
import json, os, re, fitz
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(os.environ['STUDIO_QA'])
paths=[r['path'] for r in json.loads((root/'rendered.json').read_text()) if r['template']=='app/tools/[slug]/page.tsx' and r['http']==200 and not r.get('category')]
log=root/'presets.ndjson'
done={(v['path'],v['width']) for v in map(json.loads,log.open()) if v.get('passed')} if log.exists() else set()
with sync_playwright() as pw, log.open('a') as stream:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (390,1280):
        ctx=browser.new_context(viewport={'width':width,'height':870},has_touch=width<600,is_mobile=width<600,accept_downloads=True)
        ctx.route(re.compile('^https://'),lambda r:r.abort())
        for path in paths:
            if (path,width) in done:continue
            page=ctx.new_page()
            page.set_default_timeout(8500)
            page.on('dialog',lambda d:d.accept())
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)[:180]))
            record={'path':path,'width':width,'errors':errors}
            try:
                assert page.goto(os.environ['STUDIO_TEST_URL']+path,wait_until='networkidle',timeout=28000).status==200
                select=page.locator('input[type=file]').first
                if path.endswith('-to-pdf'):
                    ext=path.split('/')[-1].split('-')[0]
                    mime='image/'+('jpeg' if ext=='jpg' else ext)
                    image=page.evaluate("""t=>{let c=document.createElement('canvas');c.width=100;c.height=150;c.getContext('2d').fillRect(15,15,50,80);return c.toDataURL(t)}""",mime)
                    import base64
                    select.set_input_files({'name':'picture.'+ext,'mimeType':mime,'buffer':base64.b64decode(image.split(',')[1])})
                    action='Create PDF'
                    count=1
                else:
                    select.set_input_files('public/test-fixtures/native-text.pdf')
                    action='Compress PDF'
                    count=6
                    if 'delete' in path:
                        page.locator('.page-preview:visible').first.click()
                        action='Delete pages & download'
                        count=5
                    if 'extract' in path:
                        page.locator('input[placeholder*="1, 3-5"]:visible').first.fill('2-3')
                        action='Extract selected pages'
                        count=2
                page.get_by_role('button',name=action,exact=True).first.click()
                dl=page.locator('.merge-result-download').first
                dl.wait_for(timeout=17000)
                with page.expect_download() as event:dl.click()
                doc=fitz.open(stream=event.value.path().read_bytes(),filetype='pdf')
                assert len(doc)==count,len(doc)
                if 'delete' in path or 'extract' in path:assert 'NATIVE-TEXT-2' in doc[0].get_text()
                doc.close()
                assert not errors
                record.update(passed=True,pages=count)
            except Exception as e:
                record['exception']=str(e)[:220]
                print(width,path,str(e)[:110],page.locator('main').first.inner_text(timeout=2000)[:225] if page.locator('main').count() else '',flush=True)
                page.screenshot(path=root/f'preset-{path.split("/")[-1]}-{width}.png')
            stream.write(json.dumps(record)+'\n')
            stream.flush()
            page.close()
        ctx.close()
    browser.close()
