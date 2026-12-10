"""Independently inspect visual PDF bytes and unsupported deck rejection."""
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
fixtures=Path(sys.argv[2])
with TemporaryDirectory() as temp, sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=browser.new_page(viewport={"width":width,"height":830},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        def allow(route):
            if route.request.url.startswith(origin+"/") or route.request.url.startswith(("blob:","data:")):
                route.continue_()
            else:
                route.abort()
        page.route("**/*",allow)
        writes=[]
        page.on("request",lambda request:writes.append(request.url) if request.method not in ("GET","HEAD","OPTIONS") and not request.url.endswith("/api/analytics") else None)
        guide_samples={}
        for slug,label,stem in (
            ("export-simple-pptx-illustration-handout","Download sample PPTX","simple-illustrated-slides-v1"),
            ("screen-a-pptx-before-sharing-static-pdf","Download sample PPTX with a chart","slides-with-chart-v1"),
        ):
            assert page.goto(origin+"/utilities/guides/"+slug).ok
            with page.expect_download() as sample:
                page.get_by_role("link",name=label,exact=True).click()
            assert sample.value.suggested_filename==stem+".pptx"
            path=Path(temp)/(stem+".pptx")
            sample.value.save_as(path)
            assert path.read_bytes().startswith(b"PK")
            guide_samples[stem]=path
        assert page.goto(origin+"/utilities/pptx-visual-to-pdf").ok
        page.wait_for_load_state("networkidle")
        expect(page.get_by_role("heading",name="Simple PowerPoint slides to PDF",exact=True)).to_be_visible()
        with page.expect_file_chooser() as choose:
            page.get_by_role("button",name="Select file",exact=False).click()
        choose.value.set_files(guide_samples["simple-illustrated-slides-v1"])
        page.get_by_role("button",name="Create PDF",exact=False).click()
        expect(page.get_by_text("Result ready.")).to_be_visible(timeout=20000)
        with page.expect_download() as result:
            page.get_by_role("button",name="Download file").click()
        assert result.value.suggested_filename=="pdf-studio-visual-slides.pdf"
        path=Path(temp)/"out.pdf"
        result.value.save_as(path)
        meta=subprocess.check_output(["pdfinfo",path],text=True)
        assert re.search(r"Pages:\s+2",meta) and re.search(r"Page size:\s+864 x 486 pts",meta)
        words=subprocess.check_output(["pdftotext","-layout",path,"-"],text=True).split("\f")
        assert "Field Notes" in words[0] and "Workshop Card" in words[1]
        subprocess.run(["pdftoppm","-r","72","-png",path,Path(temp)/"slide"],check=True)
        first=Image.open(Path(temp)/"slide-1.png").convert("RGB")
        second=Image.open(Path(temp)/"slide-2.png").convert("RGB")
        assert first.size==(864,486)
        assert first.getpixel((100,175))==(255,0,0) and first.getpixel((200,175))==(255,255,255)
        assert first.getpixel((310,175))==(0,0,255) and first.getpixel((400,175))==(255,255,0)
        assert second.getpixel((108,180))==(0,255,0) and second.getpixel((73,145))==(255,255,255)
        assert all(abs(x-y)<=3 for x,y in zip(second.getpixel((310,175)),(0,0,255)))
        assert all(abs(x-y)<=3 for x,y in zip(second.getpixel((400,175)),(255,255,0)))
        chooser=page.locator("input[type=file]")
        for name,phrase in [("link","External PPTX relationships"),("chart","Charts, diagrams"),("rotate","Rotation and flipping")]:
            chooser.set_input_files(guide_samples["slides-with-chart-v1"] if name=="chart" else fixtures/(name+".pptx"))
            page.get_by_role("button",name="Create PDF",exact=False).click()
            expect(page.get_by_role("alert")).to_contain_text(phrase)
            expect(page.get_by_role("button",name="Download report")).to_be_disabled()
        page.get_by_role("button",name="Try sample").click()
        expect(page.get_by_text("Result ready.")).to_be_visible()
        for slug in ("export-simple-pptx-illustration-handout","screen-a-pptx-before-sharing-static-pdf"):
            assert page.request.get(origin+"/utilities/guides/"+slug).ok
        assert page.evaluate("document.documentElement.scrollWidth")<=width
        assert page.request.get(origin+"/utilities/pptx-text-to-pdf").ok
        assert not writes,writes
        print(f"PASS: {width}px simple slides, exact geometry and colors, selectable text, rejected charts, links and rotation; both guides and separate text route",flush=True)
