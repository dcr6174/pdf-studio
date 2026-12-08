"""Verify original-pixel photo preparation against a local build."""
import os, struct, sys, zipfile, zlib
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def png():
    def chunk(tag,data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
    rows=b''.join(b'\0'+b''.join(bytes([255,0,0,255 if 2<=x<=4 and 1<=y<=3 else 0]) for x in range(7)) for y in range(5))
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',7,5,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(rows))+chunk(b'IEND',b'')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width,slug in [(390,'image-trim-transparent'),(1366,'image-split-grid')]:
        page=browser.new_page(viewport={'width':width,'height':812},accept_downloads=True)
        response=page.goto(sys.argv[1]+'/lab/'+slug)
        assert response and response.ok
        page.wait_for_load_state('networkidle')
        page.locator('input[type=file]').first.set_input_files({'name':'alpha.png','mimeType':'image/png','buffer':png()})
        if slug=='image-trim-transparent':
            page.get_by_role('button',name='Trim transparent edges',exact=True).click()
            with page.expect_download() as event:
                page.get_by_role('link',name='Download PNG',exact=True).click()
            assert struct.unpack('>II',Path(event.value.path()).read_bytes()[16:24])==(3,3)
        else:
            expect(page.get_by_label('Tile columns')).to_have_value('3')
            expect(page.get_by_label('Tile rows')).to_have_value('2')
            page.get_by_role('button',name='Create PNG tiles',exact=True).click()
            with page.expect_download() as event:
                page.get_by_role('button',name='Download all (6) · ZIP',exact=True).click()
            with zipfile.ZipFile(event.value.path()) as z:
                names=z.namelist()
                assert len(names)==6 and any('tile-2-3' in n and n.endswith('.png') for n in names), names
                last=z.read(next(n for n in names if 'tile-2-3' in n and n.endswith('.png')))
                assert struct.unpack('>II',last[16:24])==(3,3)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        page.close()
    browser.close()
print('PASS: mobile alpha trim downloads the expected PNG; desktop grid exports six tiles at original scale.')
