"""Verify six worked examples and local file/privacy behavior against an exact compiled Worker."""
import json
import os
import re
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
origin = sys.argv[1].rstrip("/")
cases = {
    "font-pairing-playground": ["style-an-editorial-introduction","pair-a-reference-label-with-code-copy"],
    "font-metadata-inspector": ["verify-a-font-family-for-a-handoff","record-a-handwritten-fonts-grid"],
    "svg-structure-inspector": ["compare-an-icon-canvas-to-a-grid","review-a-vector-that-references-an-image"],
}
with sync_playwright() as play:
    browser = play.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366,360):
        ctx = browser.new_context(viewport={"width":width,"height":800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r"^https://pagead2.googlesyndication.com/"),lambda route: route.abort())
        page=ctx.new_page()
        leaks=[]
        def inspect(req):
            if req.method not in ("GET","HEAD","OPTIONS") or any(v in req.url + " " + (req.post_data or "") for v in ["example.invalid","private-design-fixture","style-review.invalid","svg-reference.invalid"]):
                leaks.append(req.url)
        page.on("request",inspect)
        page.goto(origin+"/utilities")
        page.wait_for_load_state("networkidle")
        page.get_by_role("searchbox",name="Search utilities").fill("svg structure inspector")
        page.get_by_role("link",name=re.compile("SVG Structure Inspector")).first.click()
        expect(page.get_by_role("heading",level=1)).to_have_text("SVG Structure Inspector")
        for slug, guides in cases.items():
            tool="/utilities/"+slug
            for index,guide in enumerate(guides):
                path=tool+"/guides/"+guide
                assert page.goto(origin+path).status==200
                expect(page.get_by_role("heading",name="Check your result")).to_be_visible()
                expect(page.locator(f'a[href="{tool}/guides/{guides[1-index]}"]')).to_be_visible()
                if slug!="font-pairing-playground":
                    with page.expect_download() as event:
                        page.locator("main a[download]").click()
                    sample=Path(event.value.path()).read_bytes()
                page.locator(f'main a[href="{tool}"]').click()
                page.wait_for_url(origin+tool)
                page.wait_for_load_state("networkidle")
                expect(page.locator(f'main a[href="{path}"]')).to_be_visible()
                if slug=="font-pairing-playground":
                    heading,body,size,ratio,lead=(
                        ("serif","sans","18","1.75","1.65"),("humanist","mono","14","1.5","1.8")
                    )[index]
                    for label,value in zip(("Heading font","Body font","Body size","Heading scale","Body line spacing"),(heading,body,size,ratio,lead)):
                        page.get_by_role("combobox",name=label,exact=True).select_option(value)
                    page.get_by_role("textbox",name="Heading text").fill("private-design-fixture")
                    expect(page.locator('[data-specimen="heading"]')).to_have_css("font-size",("31.5px","21px")[index])
                    with page.expect_download() as event:
                        page.get_by_role("button",name="Download CSS").click()
                    file=event.value
                    css=Path(file.path()).read_text()
                    assert file.suggested_filename=="pdf-studio-font-pairing.css"
                    assert ("Georgia, serif","Verdana, Geneva")[index] in css
                    assert ("system-ui, sans-serif","ui-monospace, monospace")[index] in css
                    assert "font-size: "+size+"px" in css and "line-height: "+lead in css
                    assert "private-design-fixture" not in css and "@import" not in css
                else:
                    font=slug=="font-metadata-inspector"
                    action=page.get_by_role("button",name="Inspect font" if font else "Inspect SVG")
                    picker=page.locator('input[type="file"]')
                    picker.set_input_files({"name":"private-design-fixture."+("ttf" if font else "svg"),"mimeType":"application/octet-stream","buffer":sample})
                    action.click()
                    expect(page.get_by_role("status")).to_have_text("Report ready.")
                    with page.expect_download() as event:
                        page.get_by_role("button",name="Download JSON report").click()
                    content=Path(event.value.path()).read_text()
                    assert "private-design-fixture" not in content and "example.invalid" not in content
                    report=json.loads(content)
                    if font:
                        assert (report["family"], report["declaredGlyphs"], report["unitsPerEm"], report["hasVariationTable"])==(("Great Vibes",2025,1000,False),("Kalam",1027,1000,False))[index]
                    else:
                        assert report["elementCount"]==4
                        assert report["viewBox"]==("0 0 48 32","0 0 120 80")[index]
                        assert report["potentialExternalReferenceAttributes"]==index and report["styleAttributes"]==index
                    if not font:
                        probe=b'''<?xml-stylesheet type="text/css" href="https://style-review.invalid/sample.css"?><svg xmlns="http://www.w3.org/2000/svg"><path fill="url('#local')"/><image href="https://svg-reference.invalid/img.png"/><style>.x{fill:red}</style></svg>'''
                        picker.set_input_files({"name":"probe.svg","mimeType":"image/svg+xml","buffer":probe})
                        action.click()
                        expect(page.get_by_role("status")).to_have_text("Report ready.")
                        preview=json.loads(page.get_by_role("textbox",name="Report").input_value())
                        assert preview["potentialExternalReferenceAttributes"]==1 and preview["processingInstructions"]==1
                    bad=b"not a font" if font else b'<!DOCTYPE svg><svg xmlns="http://www.w3.org/2000/svg"/>'
                    picker.set_input_files({"name":"bad."+("ttf" if font else "svg"),"mimeType":"application/octet-stream","buffer":bad})
                    expect(page.get_by_role("textbox",name="Report")).to_have_value("")
                    action.click()
                    expect(page.get_by_role("alert")).to_be_visible()
                    expect(page.get_by_role("button",name="Download JSON report")).to_be_disabled()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not leaks,leaks
        ctx.close()
        print(f"PASS {width}px: all six design worked examples, exact CSS/JSON downloads, no input and filename leakage, and malformed recovery.")
