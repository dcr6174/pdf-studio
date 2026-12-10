"""Check real DOCX samples and downloaded audit bytes through the user entry point."""
from io import BytesIO
import json
import os
import re
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile
from playwright.sync_api import expect, sync_playwright

ORIGIN=sys.argv[1].rstrip("/")
TOOL=ORIGIN+"/utilities/docx-page-setup-audit"
SAMPLES=(
    ("spot-mixed-word-paper-sizes-before-printing","Download mixed-paper DOCX","word-mixed-page-shapes-v1.docx"),
    ("review-word-booklet-gutter-and-chapter-breaks","Download booklet DOCX","word-booklet-margins-v1.docx"),
)

def change_main(path, transform):
    stream=BytesIO()
    with ZipFile(path) as src, ZipFile(stream,"w",compression=ZIP_DEFLATED) as out:
        for name in src.namelist():
            data=src.read(name)
            out.writestr(name,transform(data) if name=="word/document.xml" else data)
    return stream.getvalue()

with TemporaryDirectory() as scratch, sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=browser.new_page(viewport={"width":width,"height":820},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        external=[]
        writes=[]
        def intercept(route):
            request=route.request
            if request.url.startswith(ORIGIN+"/"):
                route.continue_()
                if request.method not in ("GET","HEAD","OPTIONS"):
                    writes.append((request.url,request.post_data or ""))
            elif request.url.startswith(("blob:","data:")):
                route.continue_()
            else:
                external.append(request.url)
                route.abort()
        page.route("**/*",intercept)
        paths=[]
        for slug,label,filename in SAMPLES:
            assert page.goto(ORIGIN+"/utilities/guides/"+slug).ok
            expect(page.locator('a[href="/utilities/docx-page-setup-audit"]').first).to_be_visible()
            with page.expect_download() as sample:
                page.get_by_role("link",name=label,exact=True).click()
            path=Path(scratch)/filename
            sample.value.save_as(path)
            assert path.read_bytes().startswith(b"PK")
            paths.append(path)
        for i,path in enumerate(paths):
            assert page.goto(TOOL).ok
            expect(page.get_by_role("heading",name="Word page setup audit")).to_be_visible()
            check=page.get_by_role("button",name="Check page setup")
            expect(check).to_be_disabled()
            page.wait_for_load_state("networkidle")
            with page.expect_file_chooser() as choose:
                page.get_by_role("button",name="Select file",exact=False).click()
            choose.value.set_files(path)
            check.click()
            expect(page.get_by_text("Result ready.")).to_be_visible(timeout=30000)
            expect(page.get_by_role("textbox",name="Result")).to_have_value(
                re.compile("Sections: "+str(2 if i==0 else 1))
            )
            with page.expect_download() as download:
                page.get_by_role("button",name="Download file").click()
            assert download.value.suggested_filename=="pdf-studio-word-page-setup.json"
            report=Path(scratch)/"audit.json"
            download.value.save_as(report)
            raw=report.read_text()
            assert "Fictional" not in raw and path.name not in raw
            data=json.loads(raw)
            first=data["sections"][0]
            if i==0:
                assert first["paper"]=={"widthMm":210.01,"heightMm":297,"paper":"A4","shape":"portrait"}
                assert first["marginsMm"]=={"top":25.4,"right":25.4,"bottom":25.4,"left":25.4,"gutter":0}
                second=data["sections"][1]
                assert second["paper"]=={"widthMm":279.4,"heightMm":215.9,"paper":"US Letter","shape":"landscape"}
                assert second["marginsMm"]["top"]==second["marginsMm"]["bottom"]==12.7
                assert data["runPageBreaks"]==1 and data["paragraphPageBreakBefore"]==0
                assert len(data["warnings"])==1 and "Multiple stored page" in data["warnings"][0]
            else:
                assert first["paper"]=={"widthMm":148.01,"heightMm":210.01,"paper":"A5","shape":"portrait"}
                assert first["marginsMm"]=={"top":20,"right":14.99,"bottom":20,"left":24.99,"gutter":4.99}
                assert first["storedColumnCount"]==2 and first["explicitColumnDefinitions"]==0
                assert data["mirroredMargins"] is True and data["gutterAtTop"] is False
                assert data["runPageBreaks"]==0 and data["paragraphPageBreakBefore"]==1
                assert data["warnings"]==[]
            for slug,_,_ in SAMPLES:
                expect(page.locator('a[href="/utilities/guides/'+slug+'"]').first).to_be_visible()
        for data,message in (
            (b"not a zip","standard, unencrypted DOCX"),
            (change_main(paths[0],lambda xml:b'<!DOCTYPE bar>'+xml),"DTD and entity declarations"),
            (change_main(paths[0],lambda xml:xml.replace(b"Fictional onboarding notes",b"a"*(2*1024*1024))),"2 MiB per-part limit"),
            (change_main(paths[0],lambda xml:xml.replace(b'w:w="11906"',b'w:w="0"')),"zero page width"),
        ):
            page.locator("input[type=file]").set_input_files({"name":"private-setup.docx","mimeType":"application/octet-stream","buffer":data})
            page.get_by_role("button",name="Check page setup").click()
            expect(page.get_by_role("alert")).to_contain_text(message,timeout=30000)
            expect(page.get_by_role("button",name="Download report")).to_be_disabled()
        page.get_by_role("button",name="Try sample").click()
        expect(page.get_by_text("Result ready.")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth")<=width
        assert all(url.endswith("/api/analytics") and not any(t in body for t in ("Fictional","private-setup","word-mixed","word-booklet")) for url,body in writes),writes
        print(f"PASS {width}px: two linked DOCX guides; real JSON outputs; rejected input, invalid XML declarations, geometry and expansion cap; no file writes")
        page.close()
