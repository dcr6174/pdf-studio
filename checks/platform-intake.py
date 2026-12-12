"""Exercise original PDF workspaces with real local fixtures before the processing gate.
Run via platform-worker.mjs. Result exports and file contents are tested separately.
"""
import json,os,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(os.environ['STUDIO_QA'])
url=os.environ['STUDIO_TEST_URL']
fixtures=Path('public/test-fixtures')
files={v['tool']:v for v in json.loads((fixtures/'manifest.json').read_text())}
queue=[]
rows=json.loads((root/'rendered.json').read_text())
for i,row in enumerate(rows):
    key=row.get('id')
    if key in files and key!='native-text' and 'aria-label="Choose document files"' in (root/'html'/f'{i}.html').read_text():
        queue.append((row['path'],key))
target=root/'intake.ndjson'
done={(r['path'],r['width']) for r in map(json.loads,target.open()) if r.get('passed')} if target.exists() else set()
with sync_playwright() as pw, target.open('a') as stream:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (390,1280):
        ctx=b.new_context(viewport={'width':width,'height':865},has_touch=width==390,is_mobile=width==390,reduced_motion='reduce')
        ctx.route(re.compile('^https://'),lambda r:r.abort())
        for path,key in queue:
            if (path,width) in done:continue
            page=ctx.new_page()
            page.set_default_timeout(11000)
            result=dict(path=path,width=width,errors=[])
            page.on('pageerror',lambda e:result['errors'].append(str(e)[:150]))
            page.on('dialog',lambda d:d.accept('Test1234!') if d.type=='prompt' else d.accept())
            try:
                assert page.goto(url+path,wait_until='load',timeout=30000).ok
                if key in ('create','markdown','create-form'):
                    field=page.locator('textarea:visible').first
                    field.fill('Review document')
                    expect(field).to_have_value('Review document')
                else:
                    f=files[key]
                    selected=[fixtures/name for name in (f['input'],f['additionalInput']) if name]
                    page.get_by_label('Choose document files',exact=True).set_input_files(selected)
                    if key=='decrypt':
                        page.locator('.studio-shell.document-loaded,input[type=password]').first.wait_for(state='attached')
                    else:
                        page.locator('.studio-shell.document-loaded').wait_for()
                page.evaluate('async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame)}')
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), 'post-selection overflow'
                assert not result['errors'],result['errors']
                result['passed']=True
            except Exception as err:
                result.update(exception=str(err)[:210],screen=page.locator('body').inner_text()[:190])
                print(width,key,result['exception'],result['screen'][:75],flush=True)
            finally:
                stream.write(json.dumps(result)+'\n')
                stream.flush()
                page.close()
        ctx.close()
    b.close()
passes={(r['path'],r['width']) for r in map(json.loads,target.open()) if r.get('passed')}
assert queue and len(passes)==len(queue)*2, (len(passes),len(queue)*2)
print('PASS',len(passes),'intake checks')
