"""Round-trip every standalone PDF action through the browser using synthetic documents."""
import io, json, os, pathlib, re, zipfile, fitz
from playwright.sync_api import sync_playwright
root=pathlib.Path(os.environ['STUDIO_QA'])
origin=os.environ['STUDIO_TEST_URL']
catalog={t['pdfId']:t['href'] for t in json.loads((root/'catalog.json').read_text()) if 'pdfId' in t}
actions=re.findall(r'"([a-z0-9-]+)"',pathlib.Path('lib/new-tools/ids.ts').read_text())
doc=fitz.open()
for i in range(6):
    page=doc.new_page()
    if i==4:continue
    page.insert_text((50,80),f'Quarterly review {i+1} for example@example.org')
    page.insert_text((50,110),'Searchable document for PDF processing')
    if not i:
        page.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(50,70,310,90),'uri':'https://example.org/'})
        page.insert_image(fitz.Rect(50,140,250,310),filename='public/test-fixtures/scan.jpg')
        w=fitz.Widget()
        w.field_type=fitz.PDF_WIDGET_TYPE_TEXT
        w.field_name='Reviewer'
        w.field_value='Example'
        w.rect=fitz.Rect(50,360,300,390)
        page.add_widget(w)
doc.set_toc([[1,'Review',1],[1,'Other pages',2]])
doc.embfile_add('example.txt',b'review attachment')
payload={'name':'Quarterly review ' + 'long name '*7 + '.pdf','mimeType':'application/pdf','buffer':doc.tobytes()}
target=root/'standalone.ndjson'
done={(v['path'],v['width']) for v in map(json.loads,target.open()) if v.get('passed')} if target.exists() else set()
with sync_playwright() as pw, target.open('a') as log:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [390,1280]:
        ctx=browser.new_context(viewport={'width':width,'height':865},accept_downloads=True,is_mobile=width<600,has_touch=width<600)
        ctx.route(re.compile('^https://'),lambda r:r.abort())
        page=ctx.new_page()
        page.set_default_timeout(12000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)[:180]))
        for act in actions:
            path=catalog[act]
            if (path,width) in done:continue
            errors.clear()
            result={'path':path,'width':width,'errors':errors}
            try:
                assert page.goto(origin+path,wait_until='load',timeout=30000).status==200
                intake=page.locator('.np-main input[type=file]').first
                intake.set_input_files({'name':'invalid.pdf','mimeType':'application/pdf','buffer':b'invalid'})
                page.locator('.np-error').wait_for()
                intake.set_input_files(payload)
                page.locator('.np-run').wait_for()
                other=page.locator('.np-main input[type=file]')
                if other.count()>1:
                    other.nth(1).set_input_files('public/test-fixtures/scan.jpg' if act=='add-logo-to-pdf' else 'public/test-fixtures/stack-b.pdf')
                    page.locator('.np-extra-row').first.wait_for()
                if page.locator('#np-term').count():page.locator('#np-term').fill("review 1")
                if page.locator('#np-terms').count():page.locator('#np-terms').fill("review")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'settings overflow'
                page.locator('.np-run').click()
                page.locator('.merge-result-download:visible,.np-error:visible,.np-field-error:visible').first.wait_for(timeout=20000)
                failure=page.locator('.np-error:visible,.np-field-error:visible').all_text_contents()
                assert not failure,failure
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'output overflow'
                if act=='add-blank-pages':page.screenshot(path=root/f'output-{width}.png')
                with page.expect_download() as handle:page.locator('.merge-result-download').click()
                download=handle.value
                data=download.path().read_bytes()
                assert len(data)>0
                ext=download.suggested_filename.split('.')[-1]
                result.update(ext=ext,size=len(data))
                if ext=='pdf':
                    pdf=fitz.open(stream=data,filetype='pdf')
                    assert len(pdf)>0
                    result['pages']=len(pdf)
                    assert pdf[0].get_pixmap().width
                    if act=='add-blank-pages':assert len(pdf)>6
                    if act=='remove-blank-pages':assert len(pdf)==5
                    if act=='extract-pages-by-keyword':assert len(pdf)==1
                    if act=='delete-pages-by-keyword':assert len(pdf)==5
                    pdf.close()
                elif ext=='zip':
                    z=zipfile.ZipFile(io.BytesIO(data))
                    assert z.namelist() and z.testzip() is None
                elif ext=='json':assert json.loads(data.decode('utf-8-sig'))
                elif ext in ('txt','md','csv'):assert data.decode('utf-8-sig').strip()
                page.locator('.merge-result-secondary button').first.click()
                page.locator('.np-clear').click()
                page.locator('.np-drop').wait_for()
                assert not errors,errors
                result['passed']=True
            except Exception as exc:
                result['exception']=str(exc)[:240]
                print(width,act,str(exc)[:160],page.locator('.np-error,.np-field-error').all_text_contents(),flush=True)
            log.write(json.dumps(result)+'\n')
            log.flush()
        ctx.close()
    browser.close()
    print('Checked',len(actions),'standalone PDF actions')
