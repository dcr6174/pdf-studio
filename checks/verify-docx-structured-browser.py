"""From the real utility route, test DOCX inputs and independent PDF text/geometry."""
import io
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from playwright.sync_api import expect, sync_playwright

ORIGIN=sys.argv[1].rstrip("/")
ROUTE="/utilities/docx-structured-to-pdf"
FILES=(
    ("print-a-word-shift-handover-table","Download shift handover DOCX","word-shift-handover-v1.docx"),
    ("keep-a-word-workshop-checklist-on-its-own-pdf-page","Download workshop checklist DOCX","word-workshop-checklist-v1.docx"),
)

def edit(doc, old, replacement):
    out=io.BytesIO()
    with ZipFile(doc) as source, ZipFile(out,"w",compression=ZIP_DEFLATED) as target:
        for name in source.namelist():
            data=source.read(name)
            if name=="word/document.xml":
                assert old in data
                data=data.replace(old,replacement,1)
            target.writestr(name,data)
    return out.getvalue()

def pdf_cmd(*params):
    return subprocess.check_output(params,text=True)

with tempfile.TemporaryDirectory() as scratch, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=browser.new_page(viewport={"width":width,"height":820},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        outside,writes=[],[]
        def inspect(route):
            req=route.request
            if req.url.startswith(ORIGIN+"/"):
                if req.method not in ("GET","HEAD","OPTIONS"):
                    writes.append(req.url)
                route.continue_()
            elif req.url.startswith(("blob:","data:")):
                route.continue_()
            else:
                outside.append(req.url)
                route.abort()
        page.route("**/*",inspect)
        srcs=[]
        for slug,label,name in FILES:
            assert page.goto(ORIGIN+"/utilities/guides/"+slug).ok
            expect(page.locator('a[href="'+ROUTE+'"]').first).to_be_visible()
            with page.expect_download() as ev:
                page.get_by_role("link",name=label,exact=True).click()
            f=Path(scratch)/name
            ev.value.save_as(f)
            srcs.append(f)
        assert page.goto(ORIGIN+ROUTE).ok
        expect(page.get_by_role("heading",name="Structured Word to PDF")).to_be_visible()
        expect(page.get_by_role("button",name="Create PDF")).to_be_disabled()
        page.wait_for_load_state("networkidle")
        page.get_by_role("button",name="Try sample").click()
        expect(page.get_by_role("textbox",name="Result")).to_have_value(re.compile("Created 1 page with 1 table"))
        for i,src in enumerate(srcs):
            with page.expect_file_chooser() as chooser:
                page.get_by_role("button",name=re.compile("file",re.I)).filter(has_text=re.compile("Select file|Choose a different file")).click()
            chooser.value.set_files(src)
            if i==1:
                page.get_by_label("PDF paper size").select_option("A4")
            page.get_by_role("button",name="Create PDF").click()
            expect(page.get_by_text("Result ready.")).to_be_visible()
            expect(page.get_by_role("textbox",name="Result")).to_have_value(re.compile("Created "+("1 page with 1 table" if i==0 else "2 pages with 0 tables")))
            with page.expect_download() as download:
                page.get_by_role("button",name="Download PDF").click()
            pdf=Path(scratch)/"rendered.pdf"
            assert download.value.suggested_filename=="pdf-studio-structured-word.pdf"
            download.value.save_as(pdf)
            info=pdf_cmd("pdfinfo",pdf)
            content=pdf_cmd("pdftotext","-layout",pdf,"-").split("\f")
            fonts=pdf_cmd("pdffonts",pdf)
            if i==0:
                assert "612 x 792 pts" in info and re.search(r"Pages:\s+1",info)
                assert "Shift handover" in content[0] and "08:30" in content[0] and "Helvetica-Bold" in fonts
                for left,right in (("Item","Count"),("Sealed kits","12"),("Spare tags","4")):
                    assert re.search(re.escape(left)+r"\s{5,}"+right,content[0])
                line=next(x for x in content[0].splitlines() if "Numbers confirmed." in x)
                assert line.startswith(" " * 30)
            else:
                assert re.search(r"841\.89 x 595\.28 pts",info) and re.search(r"Pages:\s+2",info)
                assert "Workshop overview" in content[0] and "Room reset" not in content[0]
                assert "Room reset" in content[1] and "café" in content[1] and "Helvetica-Oblique" in fonts

        for name,payload,message in (
            ("invalid.docx",b"not a zip","standard, unencrypted DOCX"),
            ("merged.docx",edit(srcs[0],b'<w:tcW',b'<w:gridSpan w:val="2"/><w:tcW'),"merged cells"),
            ("hidden.docx",edit(srcs[0],b'<w:b/>',b'<w:vanish/>'),"hidden text"),
            ("multilingual.docx",edit(srcs[1],"café".encode(), "తెలుగు".encode()),"Western European font"),
            ("big.docx",edit(srcs[0],b"Shift handover",b"x"*(2*1024*1024)),"2 MiB per-part limit"),
        ):
            page.locator('input[type=file]').set_input_files({"name":name,"mimeType":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","buffer":payload})
            page.get_by_role("button",name="Create PDF").click()
            expect(page.get_by_role("alert").filter(has_text=message)).to_be_visible()
            expect(page.get_by_role("button",name="Download report")).to_be_disabled()
        for slug,_,_ in FILES:
            expect(page.locator('a[href="/utilities/guides/'+slug+'"]').first).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert not writes,writes
        assert not any("word-" in url or "handover" in url for url in outside),outside
        page.close()
    browser.close()
print("Structured DOCX to PDF: tool route, both worked guides, searchable type/alignment, tables, breaks, bounds, mobile and no writes verified.")
