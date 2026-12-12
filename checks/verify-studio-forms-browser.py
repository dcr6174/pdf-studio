"""Prove a field can be created from the main workspace, exported and reopened."""
from pathlib import Path
import os, sys, fitz
from playwright.sync_api import sync_playwright, expect
origin=sys.argv[1].rstrip('/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (390,1280,320,768):
        page=browser.new_page(viewport={'width':width,'height':864},is_mobile=width<800,has_touch=width<800,accept_downloads=True)
        page.set_default_timeout(16000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(origin+'/tools/create-fillable-pdf', wait_until='networkidle',timeout=45000)
        field=page.locator('.task-canvas textarea')
        expect(field).to_be_visible()
        page.get_by_role('button',name='Add text field',exact=True).click()
        expect(field).to_have_value('Text field')
        field.fill('Full name')
        page.get_by_role('button',name='Add checkbox',exact=True).click()
        expect(field).to_have_value('Full name\n[checkbox] Checkbox')
        field.fill('Full name\n[checkbox] Confirm')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if os.getenv('SCREENSHOT_DIR'):
            page.screenshot(path=Path(os.environ['SCREENSHOT_DIR'])/f'form-{width}.png')
        page.get_by_role('button',name='Create fillable PDF',exact=True).click()
        with page.expect_download() as dl:
            page.locator('.merge-result-download').click()
        with fitz.open(str(dl.value.path()),filetype='pdf') as doc:
            assert len(doc)==1
            sheet=doc[0]
            assert 'Full name' in sheet.get_text() and 'Confirm' in sheet.get_text()
            widgets=list(sheet.widgets())
            assert [w.field_type for w in widgets]==[fitz.PDF_WIDGET_TYPE_TEXT,fitz.PDF_WIDGET_TYPE_CHECKBOX]
            widgets[0].field_value='Riya'
            widgets[0].update()
            widgets[1].field_value=widgets[1].on_state()
            widgets[1].update()
            with fitz.open(stream=doc.tobytes(),filetype='pdf') as saved:
                sheet=saved[0]
                fields=list(sheet.widgets())
                assert fields[0].field_value=='Riya' and fields[1].field_value==fields[1].on_state()
        assert not errors,errors
        print('PASS',width,'main workspace, text and checkbox export, fill and reopen',flush=True)
        page.context.close()
    browser.close()
