"""Test the deployed route implementation with a local server and synthetic data."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json
import os
import subprocess
import sys

origin = sys.argv[1].rstrip('/')
tools = json.loads(subprocess.check_output([
    "node", "--experimental-strip-types", "--input-type=module", "-e",
    "import {workshopTools} from './lib/workshop-catalog.ts'; console.log(JSON.stringify(workshopTools))"
]))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=['--no-sandbox'])
    page = browser.new_page(reduced_motion='reduce')
    page.set_default_timeout(45000)
    errors = []
    leaked = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    def audit(req):
        packet = req.url.encode() + (req.post_data_buffer or b'')
        if b'PRIVATE-MARK-3699' in packet:
            leaked.append(req.url)
    page.on('request', audit)
    for index, tool in enumerate(tools):
        slug = tool['slug']
        page.set_viewport_size({'width': [360, 390, 768, 1440][index % 4], 'height': 910})
        page.goto(origin + '/utilities/' + slug, wait_until='domcontentloaded', timeout=120000)
        page.wait_for_selector('html[data-ready]', timeout=120000)
        ui = page.locator('.workshop')
        expect(ui.locator('h1')).to_have_text(tool['title'])
        run = ui.locator('.wk-run')
        run.click()
        ui.get_by_role('alert').wait_for()
        expect(ui.get_by_role('button', name='Download')).to_be_disabled()
        ui.get_by_role('button', name='Example').click()
        if tool['input'] == 'JSON':
            ui.locator('textarea').fill('{"name":"PRIVATE-MARK-3699","id":3}')
        run.click()
        ui.locator('.wk-result, .wk-error').first.wait_for()
        assert not ui.locator('.wk-error').count(), (slug, ui.inner_text())
        result = ui.locator('.wk-result').first.inner_text()
        assert len(result) >= 2
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), slug
        with page.expect_download() as d:
            ui.get_by_role('button', name='Download').click()
        assert 'pdf-studio' in d.value.suggested_filename
        assert d.value.suggested_filename.endswith('.' + tool['extension'])
        assert Path(d.value.path()).read_text().strip() == result.strip(), slug
        if tool['extension']=='json':
            json.loads(result)
        if slug == 'regex-tester':
            assert ui.locator('mark').count() == 2
            ui.locator('textarea').fill('a'*1200+'!')
            ui.get_by_label('Pattern', exact=True).fill('(a+)+$')
            run.click()
            expect(ui.get_by_role('alert')).to_contain_text('Time limit', timeout=12000)
        if os.getenv('SCREEN_DIR') and index < 4:
            ui.screenshot(path=os.path.join(os.environ['SCREEN_DIR'],slug+'.png'))
        ui.get_by_role('button', name='Clear').click()
        expect(ui.locator('.wk-result')).to_have_count(0)
        print('PASS', slug, flush=True)
    page.set_viewport_size({'width': 1440, 'height': 960})
    page.goto(origin + '/', wait_until='domcontentloaded', timeout=120000)
    page.wait_for_selector('html[data-ready]', timeout=120000)
    search = page.get_by_role("searchbox", name="Search tools")
    page.get_by_role("button", name="Find a tool").click()
    expect(search).to_be_focused()
    for tool in tools:
        search.fill(tool['title'])
        expect(page.locator(".desk-cards a").first).to_have_attribute("href", '/utilities/' + tool['slug'])
    search.press('Enter')
    page.wait_for_url('**/utilities/' + tools[-1]['slug'])
    expect(page.locator('.workshop h1')).to_have_text(tools[-1]['title'])
    page.go_back()
    expect(page.get_by_role("heading", name="Make more of your files.")).to_be_visible()
    print('PASS search, keyboard navigation and back', flush=True)
    assert not errors, errors[:3]
    assert not leaked, leaked
    browser.close()
