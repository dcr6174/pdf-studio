"""Run through checks/platform-worker.mjs on the local production build."""
import os
import subprocess
from pathlib import Path

import fitz
from playwright.sync_api import expect, sync_playwright

out = Path(os.environ["STUDIO_QA"])
url = os.environ["STUDIO_TEST_URL"]
source = out / "schedule.pdf"


def fixture():
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)
    def draw(x, y, text, size=15, bold=False):
        page.insert_text((x, y), text, fontsize=size, fontname="hebo" if bold else "helv", color=(.08,.16,.31))
    draw(54,55,"Workshop schedule",24,True)
    draw(357,55,"12 January 2027",14,True)
    draw(54,110,"Room A")
    draw(357,110,"Maya Rao")
    draw(54,165,"Please bring your laptop and a copy of the workshop guide.",13)
    draw(54,183,"You can collect a printed copy at the registration desk.",13)
    draw(54,201,"The first session will begin at ten in the morning.",13)
    draw(54,270,"Contact",13)
    draw(102,270,"Maya",13,True)
    draw(139,270,"for more details.",13)
    doc.new_page().insert_text((54,120),"This page should remain unchanged.")
    with fitz.open() as scan:
        sample=scan.new_page(width=595,height=842)
        sample.insert_text((54,112),"This page is a scan.",fontsize=20)
        image=sample.get_pixmap(matrix=fitz.Matrix(2,2))
        page=doc.new_page(width=595,height=842)
        page.insert_image(page.rect,pixmap=image)
    doc.save(source)
    doc.close()


def test(browser, width):
    page = browser.new_page(viewport={"width":width,"height":850},has_touch=width<700,is_mobile=width<700,
                            accept_downloads=True)
    page.set_default_timeout(15000)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("dialog",lambda d: (errors.append(d.message),d.dismiss()))
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith((url,"data:","blob:")) else r.abort())
    def shot(name):
        page.screenshot(path=out/f"{name}-{width}.png",animations="disabled")
    def btn(name):
        return page.get_by_role("button",name=name,exact=True)
    def hit(text):
        return btn("Edit text: "+text)
    field=page.get_by_label("Edit text on PDF",exact=True)
    try:
        page.goto(url+"/tools/edit-pdf-text",wait_until='networkidle',timeout=45000)
        page.get_by_label("Choose document files").set_input_files(source)
        date=hit("12 January 2027")
        expect(date).to_be_visible(timeout=24000)
        expect(btn("PDF layout")).to_have_attribute("aria-pressed","true")
        expect(page.locator(".flow-sheet")).to_have_count(3)
        expect(page.locator(".native-page")).to_be_visible()
        rail=page.locator(".board-scroll")
        rail.evaluate("el=>el.scrollTop=el.querySelectorAll('.flow-sheet')[1].offsetTop")
        expect(hit("This page should remain unchanged.")).to_be_visible(timeout=15000)
        expect(page.get_by_label("Choose page",exact=True)).to_have_value("1")
        rail.evaluate("el=>el.scrollTop=0")
        expect(date).to_be_visible(timeout=15000)
        hit("Room A").click()
        field.fill("Workshop in Room 204, followed by a short break")
        expect(field).to_have_attribute("wrap","soft")
        hit("Maya Rao").click()
        expect(field).to_have_value("Maya Rao",timeout=15000)
        expect(page.locator(".native-error")).not_to_be_visible()
        field.press("Escape")
        btn("Undo text edit").click()
        expect(hit("Room A")).to_be_visible(timeout=15000)
        btn("Writing view").click()
        expect(btn("Writing view")).to_have_attribute("aria-pressed","true")
        expect(page.locator(".native-page")).to_be_hidden()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        shot("start")
        date.click()
        expect(field).to_be_visible()
        expect(page.locator(".wp-sheet textarea")).to_be_focused()
        expect(page.locator('[role=dialog],dialog')).not_to_be_visible()
        offset=field.evaluate("el=>el.selectionStart")
        assert 3<=offset<=10,offset
        shot("date")
        field.press("Escape")
        hit("Room A").click()
        field.fill("Room 204")
        shot("editing")
        if width>=760:
            btn("Preview").click()
            expect(page.get_by_role("region",name="Compare PDF changes")).to_be_visible()
            expect(page.get_by_role("dialog")).not_to_be_visible()
            shot("compare")
            btn("Use this change").click()
            expect(hit("Room 204")).to_be_visible()
            hit("Maya Rao").click()
        else:
            # A tap on another line keeps the first edit without a separate action.
            hit("Maya Rao").click()
            expect(field).to_have_value("Maya Rao",timeout=15000)
            expect(hit("Room 204")).to_be_visible()
        field.fill("Maya Venkataraman")
        field.press("Control+Enter")
        expect(hit("Maya Venkataraman")).to_be_visible()
        if width>=760:
            middle=hit("You can collect a printed copy at the registration desk.")
            middle.click()
            field.press("End")
            field.press("Enter")
            expect(page.get_by_label("Text selection",exact=True)).to_have_value("line")
            field.press("Escape")
            middle.click()
            page.get_by_label("Text selection",exact=True).select_option("paragraph")
            assert field.input_value().startswith("Please bring")
            field.fill(field.input_value().replace("desk.\n","desk.\n\n"))
            shot("paragraph")
            field.press("Control+Enter")
            expect(field).not_to_be_visible()
            hit("Maya").click()
            expect(page.get_by_label("Text selection",exact=True)).to_have_value("line")
            field.fill("Riya")
            field.press("Control+Enter")
            expect(hit("Riya")).to_be_visible()
            btn("Find in document").click()
            page.get_by_label("Find PDF text").fill("Contact Riya")
            expect(page.locator(".native-text-list button")).to_have_count(1)
            shot("search")
            btn("Hide editing controls").click()
            btn("Compare original").click()
            expect(page.get_by_role("region",name="Compare PDF changes")).to_be_visible()
            expect(page.get_by_role("dialog")).not_to_be_visible()
            btn("Close").click()
        btn("PDF layout").click()
        expect(page.locator(".native-page")).to_be_visible()
        hit("Room 204").click()
        expect(page.locator(".native-page textarea")).to_be_focused()
        field.press("Escape")
        btn("Writing view").click()
        shot("result")
        with page.expect_download() as download:
            page.locator(".nt-download").click()
        result=out/f"result-{width}.pdf"
        download.value.save_as(result)
        with fitz.open(result) as pdf, fitz.open(source) as before:
            assert len(pdf)==3
            spans={s["text"].strip():s for b in pdf[0].get_text("dict")["blocks"]
                   for line in b.get("lines",[]) for s in line["spans"]}
            for text in ("Room 204","Maya Venkataraman"):
                assert abs(spans[text]["size"]-15)<.01, spans
            assert before[1].get_pixmap().samples==pdf[1].get_pixmap().samples
            if width>=760:
                assert "Bold" in spans["Riya"]["font"]
                lines=[s for t,s in spans.items() if t.startswith(("Please bring","You can collect","The first session"))]
                assert len(lines)==3 and all(abs(s["size"]-13)<.01 for s in lines)
                assert lines[-1]["origin"][1]-lines[1]["origin"][1]>30
                text=subprocess.check_output(["pdftotext",str(result),"-"]).decode()
                assert text.index("Please bring")<text.index("You can collect")<text.index("The first session")
        page.get_by_label("Choose page",exact=True).select_option(label="3")
        expect(btn("Recognize text")).to_be_visible()
        if width>=760:
            # All outside requests are blocked. English recognition must use the on-site pack.
            btn("Recognize text").click()
            row=page.locator(".nt-scan-hit").first
            expect(row).to_be_visible(timeout=45000)
            row.click()
            assert "scan" in field.input_value().lower()
            field.fill("A new scan.")
            btn("Finish editing").click()
            expect(page.locator(".native-notice")).to_contain_text("reconstructed",timeout=25000)
            with page.expect_download() as download:
                page.locator(".nt-download").click()
            download.value.save_as(out/"scan-edited.pdf")
            with fitz.open(out/"scan-edited.pdf") as pdf:
                assert "A new scan." in pdf[2].get_text()
                assert "Maya Venkataraman" in pdf[0].get_text()
        assert not errors, errors
        print("PASS text selection, formatting and export",width,flush=True)
    except Exception:
        print("Failed at",width,errors,flush=True)
        shot("failed")
        raise
    finally:
        page.context.close()


fixture()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
    for size in (1360,390):
        test(browser,size)
    browser.close()
