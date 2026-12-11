"""Run through real built Worker guide links, local file picker and exact PDF download."""
from io import BytesIO
import os
import sys
from pathlib import Path
from pypdf import PdfReader
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
cases = [
    ("pdf-viewer-page-label-editor","number-front-matter-with-lowercase-roman-labels","booklet","Set viewer labels",{}, "labels"),
    ("pdf-viewer-page-label-editor","continue-volume-numbering-from-page-21","proof","Set viewer labels",
     {"Main range starts at file page":"1","Main range starts with label number":"21"},"labels"),
    ("pdf-print-scaling-preference","request-actual-size-for-a-print-template","booklet","Set print preference",{},"scaling"),
    ("pdf-print-scaling-preference","return-a-proof-to-the-viewers-print-default","proof","Set print preference",
     {"Print scaling preference":"Viewer default"},"scaling"),
    ("pdf-trim-box-setter","declare-a-trim-inset-on-every-booklet-page","booklet","Set trim box",{},"trim"),
    ("pdf-trim-box-setter","set-an-offset-trim-on-only-the-rotated-proof","proof","Set trim box",
     {"First file page":"2","Last file page (0 for all remaining)":"2","Inset on each edge (pt)":"9"},"trim"),
]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (1366,360):
        ctx = browser.new_context(viewport={"width":width,"height":780},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
        page = ctx.new_page()
        leaks=[]
        page.on("request",lambda r:leaks.append(r.url) if "private_pdf_marker" in r.url+" "+(r.post_data or "") or r.method not in ("GET","HEAD","OPTIONS") else None)
        for i,(slug,guide,fixture,action,settings,kind) in enumerate(cases):
            guide_path = "/utilities/guides/"+guide
            tool_path = "/utilities/"+slug
            assert page.goto(origin+guide_path).status==200
            sample = "pdf-declaration-edit-"+fixture+".pdf"
            with page.expect_download() as source:
                page.locator('a[download][href="/samples/'+sample+'"]').click()
            raw = source.value.path().read_bytes()
            assert raw == (Path(__file__).resolve().parents[1]/"public"/"samples"/sample).read_bytes()
            page.locator('main a[href="'+tool_path+'"]').first.click()
            page.wait_for_url(origin+tool_path)
            page.wait_for_load_state("networkidle")
            expect(page.locator('main a[href="'+guide_path+'"]').first).to_be_visible()
            picker=page.locator('input[type="file"]')
            expect(picker).to_have_attribute("accept",".pdf,application/pdf")
            picker.set_input_files({"name":"private_pdf_marker.pdf","mimeType":"application/pdf","buffer":raw})
            for key,value in settings.items():
                field=page.get_by_role("combobox" if key=="Print scaling preference" else "spinbutton",name=key,exact=True)
                if key=="Print scaling preference":
                    field.select_option(value)
                else:
                    field.fill(value)
            run=page.get_by_role("button",name=action,exact=True)
            run.click()
            download=page.get_by_role("button",name="Download PDF",exact=True)
            with page.expect_download() as exported:
                download.click()
            assert exported.value.suggested_filename=="pdf-studio-pdf-"+kind+".pdf"
            doc=PdfReader(BytesIO(exported.value.path().read_bytes()))
            old=PdfReader(BytesIO(raw))
            assert len(doc.pages)==4
            assert [p.extract_text() for p in doc.pages]==[p.extract_text() for p in old.pages]
            assert [list(p.cropbox) for p in doc.pages]==[list(p.cropbox) for p in old.pages]
            assert [list(p.mediabox) for p in doc.pages]==[list(p.mediabox) for p in old.pages]
            if i==0:
                assert doc.page_labels==["i","ii","1","2"]
            if i==1:
                assert doc.page_labels==["21","22","23","24"]
            if i in (2,3):
                prefs=doc.trailer["/Root"]["/ViewerPreferences"]
                assert prefs["/PrintScaling"]==("/None" if i==2 else "/AppDefault")
                if i==3:
                    assert bool(prefs["/HideToolbar"])
            if i==4:
                assert all(list(p["/TrimBox"])==[12,12,348,228] for p in doc.pages)
            if i==5:
                assert list(doc.pages[1]["/TrimBox"])==[29,39,411,291] and doc.pages[1].rotation==90
                assert all("/TrimBox" not in p for index,p in enumerate(doc.pages) if index!=1)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            picker.set_input_files({"name":"private_pdf_marker.pdf","mimeType":"application/pdf","buffer":b"not a PDF"})
            expect(page.get_by_role("textbox",name="Result")).to_have_value("")
            expect(page.get_by_role("button",name="Download report",exact=True)).to_be_disabled()
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button",name="Try sample",exact=True).click()
            expect(download).to_be_enabled()
        assert not leaks,leaks
        ctx.close()
        print(f"PASS {width}px: all six guide links and browser PDF downloads, independent exact declarations and preserved artwork, malformed recovery, no private egress.")
    browser.close()
