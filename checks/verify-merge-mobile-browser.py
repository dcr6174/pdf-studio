"""Exercise the production Merge PDF route with local, identifiable PDF pages."""
import os
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
import fitz
from playwright.sync_api import expect, sync_playwright


def make_pdf(path, labels):
    with fitz.open() as doc:
        for label in labels:
            page = doc.new_page()
            page.insert_text((72, 90), label, fontsize=20)
        doc.save(path)


origin = sys.argv[1].rstrip('/')
a = 'Quarterly operating notes for the review meeting.pdf'
b = 'Appendix and supporting evidence.pdf'
with TemporaryDirectory() as tmp, sync_playwright() as p:
    paths = [Path(tmp) / name for name in (a, b)]
    make_pdf(paths[0], ['Alpha one', 'Alpha two', 'Alpha three'])
    make_pdf(paths[1], ['Bravo one', 'Bravo two'])
    browser = p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
    for width in (320, 360, 1366):
        mobile = width < 700
        page = browser.new_page(viewport={'width': width, 'height': 860},
                                is_mobile=mobile, has_touch=mobile,
                                color_scheme='dark' if width == 320 else 'light',
                                reduced_motion='reduce')
        writes = []
        page.route('**/*', lambda route: route.continue_()
                   if route.request.url.startswith((origin+'/', 'blob:', 'data:'))
                   else route.abort())
        page.on('request', lambda request: writes.append(request.url)
                if request.post_data and any(
                    tag in request.post_data for tag in (a, b, 'Alpha one', 'Bravo one', '%PDF')) else None)
        assert page.goto(origin+'/tools/merge-pdf', wait_until='networkidle').ok
        with page.expect_file_chooser() as choose:
            page.get_by_role('button', name=re.compile(r'Choose files?')).first.click()
        choose.value.set_files([str(x) for x in paths])
        cards = page.locator('.merge-document-card')
        names = cards.locator('.merge-file-info b')
        expect(names).to_have_text([a, b], timeout=20000)
        summary = page.locator('.merge-phone-summary')
        if mobile:
            expect(summary).to_contain_text('2 files · 5 pages in output')
            expect(summary).to_be_visible()
            name = names.first
            sizes = cards.first.evaluate("""card=>({
                card:card.getBoundingClientRect().width,
                taps:[...card.querySelectorAll('.merge-card-actions button,.merge-card-top button')]
                  .map(b=>{const r=b.getBoundingClientRect();return [r.width,r.height]}),
                wrap:getComputedStyle(card.querySelector('b')).whiteSpace,
                pageOverflow:document.documentElement.scrollWidth>innerWidth
            })""")
            assert sizes['card'] >= width-40 and not sizes['pageOverflow'], sizes
            assert sizes['wrap']=='normal' and all(min(x)>=44 for x in sizes['taps']), sizes
            move = page.get_by_role('button', name=f'Move {b} earlier', exact=True)
            expect(page.get_by_role('button', name=f'Move {a} earlier', exact=True)).to_be_disabled()
            move.tap()
            expect(names).to_have_text([b, a])
            expect(page.get_by_role('button', name=f'Move {b} earlier', exact=True)).to_be_disabled()
            if width == 360:
                shot = os.environ.get('MERGE_PROOF_SCREEN')
                if shot:
                    page.screenshot(path=shot, animations='disabled')
        else:
            expect(summary).to_be_hidden()
            expect(page.locator('.merge-phone-order').first).to_be_hidden()
            assert cards.nth(0).bounding_box()['y'] == cards.nth(1).bounding_box()['y']
            # Existing desktop draggable card stays keyboard-reorderable.
            cards.first.focus()
            page.keyboard.press('Space')
            expect(cards.first).to_have_attribute('aria-pressed', 'true')
            # The keyboard sensor installs its listener asynchronously and the
            # collision detector publishes its target in a separate render.
            page.wait_for_function('''() => {
                const live = [...document.querySelectorAll('[id^="DndLiveRegion"]')];
                return live.some(x => /was moved over droppable area/.test(x.textContent));
            }''')
            page.keyboard.press('ArrowRight')
            page.wait_for_function('''() => {
                const live = [...document.querySelectorAll('[id^="DndLiveRegion"]')];
                return live.some(x => {
                    const m = x.textContent.match(/Draggable item (.+) was moved over droppable area (.+)[.]$/);
                    return m && m[1] !== m[2];
                });
            }''')
            page.keyboard.press('Space')
            expect(names).to_have_text([b, a])
        alpha = cards.filter(has_text=a)
        alpha.get_by_role('button', name='Edit pages', exact=True).click()
        source = alpha.locator('.merge-page-label b')
        output_order = alpha.locator('.merge-page-label small')
        expect(source).to_have_text(['Source page 1', 'Source page 2', 'Source page 3'])
        expect(output_order).to_have_text(['Output page 3', 'Output page 4', 'Output page 5'])
        alpha.get_by_role('button', name=f'Remove source page 2 from {a}', exact=True).click()
        expect(source).to_have_text(['Source page 1', 'Source page 3'])
        expect(output_order).to_have_text(['Output page 3', 'Output page 4'])
        expect(alpha.get_by_role('button', name=f'Remove source page 2 from {a}', exact=True)).to_have_count(0)
        expect(alpha.get_by_role('button', name=f'Remove source page 3 from {a}', exact=True)).to_be_visible()
        alpha.get_by_role('button', name=f'Rotate source page 3 in {a}', exact=True).click()
        alpha.get_by_role('button', name=f'Move source page 3 earlier in {a}', exact=True).click()
        expect(source).to_have_text(['Source page 3', 'Source page 1'])
        expect(output_order).to_have_text(['Output page 3', 'Output page 4'])
        expect(alpha.get_by_role('button', name=f'Move source page 3 earlier in {a}', exact=True)).to_be_disabled()
        assert not alpha.evaluate("el=>el.scrollWidth>el.clientWidth+1")
        shot = os.environ.get('MERGE_SOURCE_PROOF')
        if shot:
            alpha.locator('.merge-inline-pages').screenshot(path=str(Path(shot) / f'merge-pages-{width}.png'),animations='disabled')
        if mobile:
            expect(summary).to_contain_text('2 files · 4 pages in output')
        alpha.get_by_role('button', name='Close pages', exact=True).click()
        page.get_by_role('button', name='Merge 2 files', exact=True).click()
        result = page.get_by_role('button', name=re.compile(r'^Download merged PDF$', re.I)).first
        expect(result).to_be_visible(timeout=20000)
        with page.expect_download() as saved:
            result.click()
        with fitz.open(saved.value.path()) as output:
            assert [item.get_text().strip() for item in output] == ['Bravo one', 'Bravo two', 'Alpha three', 'Alpha one']
            assert [item.rotation for item in output] == [0, 0, 90, 0]
        assert not writes, writes
        print(f'PASS {width}px: source labels survived removal/reorder and reopened PDF has exact order and rotation',flush=True)
        page.close()
    browser.close()
