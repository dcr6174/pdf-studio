"""Exercise actual sample actions in the built worker at phone and desktop widths."""
import asyncio, os, json, pathlib, time
from playwright.async_api import async_playwright
out=pathlib.Path(os.environ['STUDIO_QA'])
origin=os.environ['STUDIO_TEST_URL']
assets=pathlib.Path("dist/client")
routes=json.loads((out/'catalog.json').read_text())
target=out/'flows.ndjson'
done=set()
if target.exists():
    done={json.loads(l)['path'] for l in target.read_text().splitlines() if json.loads(l).get('passed')}
queue=asyncio.Queue()
for row in routes:
    if row['collection'] in ('planning','utilities') and row['href'] not in done:queue.put_nowait(row['href'])
start=time.monotonic()
async def test(browser,stream):
    context=await browser.new_context(viewport={'width':1280,'height':880},reduced_motion='reduce',accept_downloads=True)
    page=await context.new_page()
    page.set_default_timeout(5500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:200]))
    visited=0
    while not queue.empty():
        if visited>=48 or page.is_closed():
            await page.close()
            page=await context.new_page()
            page.set_default_timeout(7500)
            page.on('pageerror',lambda e:errors.append(str(e)[:200]))
            visited=0
        visited+=1
        path=queue.get_nowait()
        errors.clear()
        result={'path':path,'widths':[],'errors':errors}
        try:
            res=await page.goto(origin+path,wait_until='load',timeout=18000)
            assert res.status==200,res.status
            sample=page.locator('.everyday-editor .everyday-sample')
            if await sample.count():
                result['flow']='built-in sample, result and reset'
                for w in (1280,390):
                    await page.set_viewport_size({'width':w,'height':850})
                    await sample.click()
                    await page.wait_for_function("""()=>document.querySelector('.everyday-error')||document.querySelector('.everyday-output[data-ready=true]')||document.querySelector('#everyday-output')?.value||document.querySelector('.everyday-notice')?.textContent.trim()""")
                    error=await page.locator('.everyday-error').all_text_contents()
                    assert not error,error
                    field=page.locator('#file-utility-output,#everyday-output')
                    value=await field.input_value() if await field.count() else ''
                    assert value or (await page.locator('.everyday-notice').inner_text()).strip() or await page.locator('.everyday-output[data-ready=true]').count(),'missing result'
                    assert await page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'result overflow'
                    clear=page.locator('.everyday-pane').first.locator('button').filter(has_text='Clear')
                    if await clear.count() and await clear.first.is_enabled():
                        await clear.first.click()
                        assert await page.locator('.everyday-error').count()==0
                    result['widths'].append(w)
            elif await page.locator('.planning-value').count():
                result['flow']='initial calculation and reset'
                for w in (1280,390):
                    await page.set_viewport_size({'width':w,'height':850})
                    reset=page.get_by_role('button',name='Reset sample')
                    await reset.click()
                    assert (await page.locator('.planning-value').inner_text()).strip()
                    assert await page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'result overflow'
                    result['widths'].append(w)
            else:
                result['flow']='specialist'
            result['passed']=len(result['widths'])==2 and not errors
        except Exception as exc:
            result['exception']=str(exc)[:300]
            if 'crash' in str(exc).lower():visited=100
        stream.write(json.dumps(result)+'\n');stream.flush()
        if queue.qsize()%80==0:print(queue.qsize(),round(time.monotonic()-start,1),flush=True)
        queue.task_done()
    await context.close()
async def run():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
        with target.open('a') as stream:
            await asyncio.gather(*[test(browser,stream) for _ in range(3)])
        await browser.close()
asyncio.run(run())
