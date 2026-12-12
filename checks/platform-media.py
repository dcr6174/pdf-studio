"""Exercise WAV and image outputs in the production Worker."""
import os, re, json, io, wave, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(os.environ['STUDIO_QA'])
origin=os.environ['STUDIO_TEST_URL']
ids=json.loads((root/'catalog.json').read_text())
source=Path('components/image-lab-studio.tsx').read_text().split('const actionNames:')[1].split('};')[0]
labels=dict(re.findall('"([a-z-]+)": "([^"]+)"',source))
log=root/'media-runs.ndjson'
done={(v['path'],v['width']) for v in map(json.loads,log.open()) if v.get('passed')} if log.exists() else set()
with sync_playwright() as pw,log.open('a') as stream:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w in (390,1280):
        ctx=b.new_context(viewport={'width':w,'height':900},accept_downloads=True,is_mobile=w<600,has_touch=w<600)
        ctx.route(re.compile('^https://'),lambda r:r.abort())
        errors=[]
        for t in ids:
            path=t['href']
            slug=path.split('/')[-1]
            audio=t['collection']=='media' and slug.startswith('wav-') and not slug.endswith(('spectrogram','audit'))
            image=slug in labels and slug not in ('svg-cleaner','svg-to-image','image-contact-sheet','image-color-picker','image-trim-transparent','image-split-grid')
            if not (image or audio) or (path,w) in done:continue
            p=ctx.new_page()
            p.set_default_timeout(8000)
            errors.clear()
            p.on('pageerror',lambda e:errors.append(str(e)[:150]))
            record={'width':w,'path':path,'errors':errors}
            try:
                assert p.goto(origin+path,wait_until='load',timeout=30000).status==200
                button=lambda title:p.get_by_role('button',name=title,exact=True).first
                if audio:
                    button('Try sample').click()
                    p.locator('audio[aria-label="Original audio"]').wait_for()
                    button('Process audio').click()
                    link=p.get_by_role('link',name='Download WAV',exact=True).first
                else:
                    png=slug in ['png-to-jpg','image-secret-message','image-solid-background','image-background-remover']
                    p.locator('input[type=file]').first.set_input_files('public/brand/pdf-studio-logo-v5.png' if png else 'public/test-fixtures/scan.jpg')
                    if slug=='image-background-remover':p.locator('canvas:visible').first.click(position={'x':10,'y':10})
                    settings=slug in ('image-secret-message','image-pad-canvas')
                    if settings and w<600:p.locator('button.iw-settings-launch').click()
                    if slug=='image-pad-canvas':
                        p.get_by_label('Canvas width (px)').first.fill('1500')
                        p.get_by_label('Canvas height (px)').first.fill('1750')
                    if slug=='image-secret-message':
                        p.locator('textarea:visible').first.fill('Synthetic note')
                        if p.locator('input[type=password]:visible').count():p.locator('input[type=password]:visible').first.fill('test passphrase')
                    if settings and w<600:p.keyboard.press('Escape')
                    button(labels[slug]).click()
                    link=p.locator('a[download]:visible,button.iw-primary:visible:has-text("Download all")').first
                link.wait_for(timeout=14000)
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'output overflow'
                with p.expect_download(timeout=20000) as event:link.click()
                data=event.value.path().read_bytes()
                record['bytes']=len(data)
                assert len(data)>8
                if audio:
                    with wave.open(io.BytesIO(data),'rb') as wav:assert wav.getnframes()>0 and wav.getframerate()>0
                elif data.startswith(b'PK'):
                    z=zipfile.ZipFile(io.BytesIO(data))
                    assert z.namelist() and z.testzip() is None
                else:assert data.startswith((b'\x89PNG',b'\xff\xd8',b'RIFF',b'%PDF',b'\x00\x00\x01\x00'))
                assert not errors,errors
                record['passed']=True
            except Exception as e:
                record['exception']=str(e)[:250]
                print(slug,w,str(e)[:95],p.locator('[role=alert]').all_text_contents()[:1],flush=True)
            stream.write(json.dumps(record)+'\n')
            stream.flush()
            p.close()
        ctx.close()
    b.close()
