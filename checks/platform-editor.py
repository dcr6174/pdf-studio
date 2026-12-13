"""Invoke with node checks/platform-worker.mjs OUTPUT python checks/platform-editor.py"""
import os, json, re, base64, pathlib, fitz
from playwright.sync_api import sync_playwright, expect
out=pathlib.Path(os.environ['STUDIO_QA'])
origin=os.environ['STUDIO_TEST_URL']
doc=pathlib.Path("public/test-fixtures/native-text.pdf")
def test(page,width,android):
    page.set_default_timeout(20000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)[:190]))
    page.on('dialog',lambda d:d.accept())
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith((origin,"blob:","data:")) else r.abort())
    def snap(label):
        page.screenshot(path=out/f'{label}-{width}.png',animations='disabled')
    if android:
        page.add_init_script("window.Capacitor={isNativePlatform:()=>true,Plugins:{NativeFiles:{saveToDownloads:async record=>{window.testOutput=record;}}}}")
    page.goto(origin+'/tools/edit-pdf-text',wait_until='networkidle',timeout=35000)
    snap('intake')
    print(width,page.title(),page.locator('input[type=file]').count(),errors,flush=True)
    page.locator('input[type=file]').first.set_input_files(str(doc))
    page.get_by_role("button",name="PDF layout",exact=True).click()
    hit=page.locator('button.native-hit').filter(has_not_text="missing")
    hit.first.wait_for(timeout=18000)
    snap('editor')
    print([e.get_attribute('aria-label') for e in hit.all()][:5],flush=True)
    select=page.get_by_role('button',name=re.compile('^Edit text: Alpha')).first
    select.click()
    edit=page.get_by_label("Edit text on PDF",exact=True)
    expect(edit).to_be_visible()
    edit.fill("Updated sample 2026")
    snap("draft")
    print('draft',edit.bounding_box(),page.locator('.native-page').bounding_box(),flush=True)
    edit.press('Control+Enter')
    expect(page.get_by_role('button',name=re.compile('^Edit text: Updated'))).to_be_visible(timeout=16000)
    snap("applied")
    page.get_by_label('Undo text edit',exact=True).click()
    expect(select).to_be_visible()
    page.get_by_label('Redo text edit',exact=True).click()
    expect(page.get_by_role('button',name=re.compile('^Edit text: Updated'))).to_be_visible()
    page.get_by_label('Next page',exact=True).click()
    expect(page.get_by_role('button',name=re.compile('^Edit text: PAGE-ID: NATIVE-TEXT-2'))).to_be_visible()
    page.get_by_label('Previous page',exact=True).click()
    expect(page.get_by_role('button',name=re.compile('^Edit text: Updated'))).to_be_visible()
    download=page.locator('.nt-download')
    target=out/f'edited-{width}.pdf'
    if android:
        download.click()
        page.wait_for_function("window.testOutput?.data")
        target.write_bytes(base64.b64decode(page.evaluate("window.testOutput.data")))
    else:
        with page.expect_download() as handle:download.click()
        handle.value.save_as(target)
    before=fitz.open(doc)
    after=fitz.open(target)
    assert len(before)==len(after) and all(a.rect==b.rect for a,b in zip(before,after))
    assert "Updated sample 2026" in after[0].get_text() and "Alpha Bravo" not in after[0].get_text()
    assert "PAGE-ID: NATIVE-TEXT-1" in after[0].get_text()
    for i in range(1,len(after)):
        assert before[i].get_text()==after[i].get_text()
        assert before[i].get_pixmap().samples==after[i].get_pixmap().samples
    print('PASS',width,len(after),'pages',target.stat().st_size,'bytes',errors,flush=True)
    assert not errors
    with (out/"editor.ndjson").open("a") as stream:stream.write(json.dumps({"width":width,"passed":True,"bridge":android,"pages":len(after),"bytes":target.stat().st_size})+"\n")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),args=['--no-sandbox','--disable-dev-shm-usage'])
    failures=[]
    for width in [390,1280,320,360,430,768,1024,1440,1920,844]:
        page=browser.new_page(viewport={'width':width,'height':390 if width==844 else 850},is_mobile=width<=844,has_touch=width<=844,accept_downloads=True)
        try:test(page,width,width==320)
        except Exception as e:
            failures.append(width)
            print('FAIL',width,str(e)[:650],page.locator('body').inner_text()[:400],flush=True)
            page.screenshot(path=out/f'failure-{width}.png')
        finally:page.context.close()
    browser.close()
    assert not failures,failures
