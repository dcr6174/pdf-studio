"""Test real entry actions on specialist surfaces. This is not an export assertion."""
import json,os,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(os.environ['STUDIO_QA'])
url=os.environ['STUDIO_TEST_URL']
fixtures=Path('public/test-fixtures')
creative='custom-bingo daily-mood-canvas flipbook giant-poster handwriting-practice image-size-reducer mini-zine-maker notebook-maker page-palette pdf-to-gif photo-booth-strips photo-coloring-page poster-collage printable-flashcards remove-watermark text-to-handwriting whiteboard word-cloud'.split()
pdf='add-watermark ocr-pdf pdf-attachment-map pdf-cut-and-collect pdf-fold-lab pdf-reading-order-review sketch-over-pdf'.split()
queue=['/lab/'+name for name in creative]+['/tools/'+name for name in pdf]
target=root/'specialist-entry.ndjson'
done={(r['path'],r['width']) for r in map(json.loads,target.open()) if r.get('passed')} if target.exists() else set()
with sync_playwright() as pw, target.open('a') as stream:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w in (390,1280):
        ctx=browser.new_context(viewport={'width':w,'height':870},has_touch=w==390,is_mobile=w==390,reduced_motion='reduce')
        ctx.route(re.compile('^https://'),lambda r:r.abort())
        for path in queue:
            if (path,w) in done:continue
            p=ctx.new_page()
            p.set_default_timeout(10000)
            key=path.split('/')[-1]
            result={'path':path,'width':w,'errors':[]}
            p.on('pageerror',lambda e:result['errors'].append(str(e)[:150]))
            p.on('dialog',lambda d:d.accept())
            try:
                assert p.goto(url+path,wait_until='load',timeout=40000).ok
                p.evaluate("async()=>{await document.fonts.ready; await new Promise(requestAnimationFrame)}")
                if key=='whiteboard':
                    pad=p.locator('.excalidraw canvas').last
                    pad.wait_for()
                    pad.click(position={'x':128,'y':124})
                elif key=='daily-mood-canvas':
                    eraser=p.get_by_role('button',name='Eraser',exact=True)
                    eraser.click()
                    expect(eraser).to_have_attribute('aria-pressed','true')
                elif key in ('text-to-handwriting','handwriting-practice','notebook-maker'):
                    button=p.locator('#hand-tab-style')
                    if button.is_visible():button.click()
                    paper=p.locator('#hand-paper')
                    paper.select_option(index=1)
                    assert paper.evaluate('el=>el.selectedIndex')==1
                elif key in ('mini-zine-maker','photo-booth-strips','photo-coloring-page','giant-poster'):
                    design=p.get_by_role('button',name='Design',exact=True)
                    if design.is_visible():design.click()
                    p.locator('.printable-example').click()
                    p.locator('[aria-label="Remove image 1"]').first.wait_for(state='attached')
                elif key in ('custom-bingo','printable-flashcards'):
                    design=p.get_by_role('button',name='Design',exact=True)
                    if design.is_visible():design.click()
                    field=p.locator('textarea:visible').first
                    field.fill('Blue sky')
                    expect(field).to_have_value('Blue sky')
                else:
                    filename='scan.png' if key=='image-size-reducer' else 'native-text.pdf'
                    options=p.locator('input[type=file]').first
                    before=p.locator('main').first.inner_text()
                    options.set_input_files(fixtures/filename)
                    p.wait_for_function("prev=>document.querySelector('main').innerText!==prev",arg=before)
                    p.wait_for_timeout(350)
                    assert not p.locator('[role=alert]:visible').all_text_contents(),p.locator('[role=alert]:visible').all_text_contents()
                assert not result['errors'],result['errors']
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'post-selection overflow'
                result['passed']=True
            except Exception as e:
                result.update(exception=str(e)[:240],screen=p.locator('body').inner_text()[:260])
                print(w,key,result['exception'][:102],flush=True)
            finally:
                stream.write(json.dumps(result)+'\n')
                stream.flush()
                p.close()
        ctx.close()
    browser.close()
passes={(r['path'],r['width']) for r in map(json.loads,target.open()) if r.get('passed')}
assert len(passes)==len(queue)*2,(len(passes),len(queue)*2)
print('PASS',len(passes),'specialist entry checks')
