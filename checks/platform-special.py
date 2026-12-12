"""End-to-end checks for tools with independent workspaces and the searchable site map."""
import os, json, pathlib, re, fitz
from playwright.sync_api import sync_playwright,expect
root=pathlib.Path(os.environ['STUDIO_QA'])
origin=os.environ['STUDIO_TEST_URL']
fixtures=pathlib.Path('public/test-fixtures')
tools=['/utilities/image-palette','/utilities/color-harmony','/sitemap','/lab/photo-strip','/lab/flashcards','/lab/practice-sheets','/tools/pdf-to-handwriting','/tools/compare-pdfs','/tools/pdf-reader','/lab/svg-to-image','/lab/svg-cleaner','/lab/image-contact-sheet','/lab/image-color-picker']
log=root/'special.ndjson'
done={(v['path'],v['width']) for v in map(json.loads,log.open()) if v.get('passed')} if log.exists() else set()
with sync_playwright() as pw, log.open('a') as stream:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [390,1280]:
        ctx=browser.new_context(viewport={'width':width,'height':870},has_touch=width<600,is_mobile=width<600,accept_downloads=True)
        ctx.route(re.compile('^https://'),lambda r:r.abort())
        errors=[]
        for path in tools:
            if (path,width) in done:continue
            p=ctx.new_page()
            p.on('dialog',lambda d:d.accept())
            errors.clear()
            p.on('pageerror',lambda e:errors.append(str(e)[:180]))
            p.set_default_timeout(11500)
            out={'path':path,'width':width,'errors':errors}
            button=lambda name:p.get_by_role('button',name=name,exact=True).first
            try:
                assert p.goto(origin+path,wait_until='networkidle',timeout=30000).status==200
                inputs=p.locator("input[type=file]").first
                if path=='/sitemap':
                    search=p.get_by_label('Search site map')
                    search.fill('edit pdf text')
                    p.locator('.map-links a[href="/tools/edit-pdf-text"]').wait_for()
                    search.fill('zzzzzxzzxx')
                    expect(p.locator('.studio-map [role=status]')).to_contain_text('No matches')
                    button('Clear search').click()
                    expect(p.locator('.map-links a')).to_have_count(len(json.loads((root/'catalog.json').read_text())))
                    p.locator('.studio-map summary').first.press('Enter')
                    p.locator('.map-links a').first.wait_for()
                    link=None
                elif path.startswith('/utilities/'):
                    if path.endswith('image-palette'):button('Try icon sample').click()
                    else:
                        p.get_by_label('Base HEX color').fill('#6622BB')
                        button('Build palette').click()
                    link=button('Download CSS variables')
                elif path.endswith('photo-strip'):
                    inputs.set_input_files(str(fixtures/'scan.jpg'))
                    link=p.locator('.fun-primary').first
                elif path.endswith('flashcards'):
                    button('Practise 2 cards').click()
                    button('Flip flashcard').click()
                    button('Next card').click()
                    button('Edit cards').click()
                    link=button('Print PDF')
                elif path.endswith(('practice-sheets','pdf-to-handwriting')):
                    if path.endswith('practice-sheets'):button('Blank notebooks').click()
                    else:inputs.set_input_files(str(fixtures/'native-text.pdf'))
                    button('Export PDF').click(timeout=26000)
                    link=p.locator('.merge-result-download')
                elif path.endswith('compare-pdfs'):
                    inputs.set_input_files([str(fixtures/name) for name in ('compare.pdf','compare-revised.pdf')])
                    expect(p.locator('.compare-document')).to_have_count(2,timeout=19000)
                    link=p.locator('button:visible').filter(has_text='Download revised PDF').first
                elif path.endswith('pdf-reader'):
                    inputs.set_input_files(str(fixtures/'reader.pdf'))
                    p.locator('canvas:visible').first.wait_for(timeout=15000)
                    if width<600:
                        p.get_by_label('Reader page number').fill('3')
                        expect(p.get_by_label('Reader page number')).to_have_value('3')
                        p.get_by_label('Reader zoom controls').click()
                        button('Zoom in').click()
                        p.get_by_label('Reader zoom controls').click()
                        button('Search and reading options').click()
                        p.get_by_label('Search document').fill('Bravo')
                        p.get_by_role('list',name='Search results').locator('li').first.wait_for()
                        p.keyboard.press('Escape')
                        link=None
                    else:
                        button('Zoom in').click()
                        button('Fit page').click()
                        link=button('Download reading copy')
                else:
                    svg={'name':'sample.svg','mimeType':'image/svg+xml','buffer':b'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="150"><rect width="100" height="100" fill="#010203"/></svg>'}
                    inputs.set_input_files(svg if '/svg-' in path else str(fixtures/'scan.jpg'))
                    if path.endswith('image-color-picker'):p.locator('canvas:visible').first.click()
                    action={'svg-to-image':'Convert SVG to image','svg-cleaner':'Clean SVG','image-contact-sheet':'Create contact sheet','image-color-picker':'Export color'}[path.split('/')[-1]]
                    button(action).click()
                    link=p.locator('a[download]:visible').first
                if link is not None:
                    with p.expect_download(timeout=20000) as event:link.click()
                    download=event.value
                    data=download.path().read_bytes()
                    ext=download.suggested_filename.split('.')[-1].lower()
                    out.update(size=len(data),extension=ext)
                    assert len(data)>0
                    if ext=='pdf':
                        document=fitz.open(stream=data,filetype='pdf')
                        assert len(document)>0
                        document.close()
                    if path.endswith('compare-pdfs'):assert data==(fixtures/'compare-revised.pdf').read_bytes()
                    if path.endswith('pdf-reader'):assert data==(fixtures/'reader.pdf').read_bytes()
                    if ext=='png':assert data.startswith(b'\x89PNG')
                    if ext=='json':assert json.loads(data)
                    if ext=='css':assert b'--' in data and b'#' in data
                    if ext=='svg':assert b'<svg' in data
                assert not errors,errors
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'horizontal overflow'
                out['passed']=True
            except Exception as e:
                out['exception']=str(e)[:215]
                print(path,width,str(e)[:110],p.locator('main').first.inner_text(timeout=1500)[:200] if p.locator('main').count() else '',flush=True)
                p.screenshot(path=root/f'special-{path.split("/")[-1]}-{width}.png')
            stream.write(json.dumps(out)+'\n')
            stream.flush()
            p.close()
        ctx.close()
    browser.close()
