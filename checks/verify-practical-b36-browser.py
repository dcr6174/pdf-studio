"""Actual #438 guide -> browser-local practical tools; independent HTML/PDF/TXT oracles."""
import os
import sys
import tempfile
from pathlib import Path

import fitz
from playwright.sync_api import expect, sync_playwright

cases=[
 ("grouped-header-html-table","compare-library-visit-counts-with-grouped-headers","Library example","Build table","Download table HTML"),
 ("grouped-header-html-table","publish-a-lab-table-with-unequal-column-groups","Lab example","Build table","Download table HTML"),
 ("weekly-availability-rota","plan-a-household-rota-with-seven-different-days","Home example","Plan rota","Download rota TXT"),
 ("weekly-availability-rota","reserve-unique-days-for-four-volunteers","Volunteer example","Plan rota","Download rota TXT"),
 ("printable-emergency-contact-card","print-a-small-travel-contact-card-with-two-numbers","Travel example","Build card","Download printable HTML"),
 ("printable-emergency-contact-card","make-a-large-telugu-contact-card-for-home","Telugu example","Build card","Download printable HTML"),
]
origin=sys.argv[1].rstrip("/")
binary=os.environ.get("BROWSER_CHROMIUM") or os.environ.get("CHROMIUM_PATH")
sentinel="PRIVATE_B36_RUNNING_SENTINEL"
with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    browser=pw.chromium.launch(executable_path=binary,args=["--no-sandbox"])
    for width in (1366,360):
        for slug,guide,example,action,export in cases:
            ctx=browser.new_context(viewport={"width":width,"height":850},is_mobile=width<400,has_touch=width<400,accept_downloads=True,service_workers="block")
            page=ctx.new_page()
            requests=[]
            page.on("request",lambda r:requests.append((r.url,r.post_data or "")))
            assert page.goto(f"{origin}/utilities/guides/{guide}",wait_until="domcontentloaded").status==200
            page.locator(f'a[href="/utilities/{slug}"]').first.click()
            work=page.locator(".practical-b36")
            work.locator("fieldset:enabled").wait_for()
            sample=work.get_by_role("button",name=example,exact=True)
            go=work.get_by_role("button",name=action,exact=True)
            tap=lambda b: b.tap() if width==360 else b.click()
            tap(sample)
            field=work.locator("textarea").last
            field.fill(sentinel)
            if width==1366:
                go.focus()
                page.keyboard.press("Enter")
            else:
                tap(go)
            expect(work.get_by_role("alert")).to_be_visible()
            expect(work.get_by_role("region",name="Result")).to_have_count(0)
            tap(sample)
            tap(go)
            expect(work.get_by_role("region",name="Result")).to_be_visible()
            with page.expect_download() as info:
                tap(work.get_by_role("button",name=export,exact=True))
            f=Path(directory)/info.value.suggested_filename
            info.value.save_as(f)
            value=f.read_text()
            if slug=="weekly-availability-rota":
                expected={
                    "Home example":"Mon: Uma\nTue: Uma\nWed: Nila\nThu: Ravi\nFri: Ravi\nSat: Nila\nSun: Leela\n",
                    "Volunteer example":"Mon: Dev\nWed: Asha\nFri: Meera\nSun: Jai\n",
                }[example]
                assert value==expected,(value,expected)
                field.fill("A | Mon\nB | Tue")
                tap(go)
                assert "No one is available" in work.get_by_role("alert").inner_text()
            else:
                assert value.startswith("<!doctype html>") and "<script" not in value
                oracle=ctx.new_page()
                oracle.set_content(value)
                if slug=="grouped-header-html-table":
                    assert oracle.locator("th[scope=row]").count()==2
                    td=oracle.locator("td")
                    assert td.count()==(8 if example=="Library example" else 6)
                    for cell in td.all():
                        refs=cell.get_attribute("headers").split()
                        assert len(refs)==3
                        assert [oracle.locator("#"+ref).get_attribute("scope") for ref in refs]==["row","colgroup","col"]
                    spans=[x.get_attribute("colspan") for x in oracle.locator("th[scope=colgroup]").all()]
                    assert spans==(["2","2"] if example=="Library example" else ["2","1"])
                    assert td.nth(2 if example=="Library example" else 5).inner_text()==("8" if example=="Library example" else "<7.0")
                    body=field.input_value().replace("8" if example=="Library example" else "<7.0",f'<img src="https://private.invalid/{sentinel}">',1)
                    field.fill(body)
                    tap(go)
                    expect(work.get_by_role("region",name="Result").get_by_text(sentinel,exact=False)).to_be_visible()
                    expect(work.locator("img")).to_have_count(0)
                else:
                    assert oracle.locator("html").get_attribute("lang")==("en" if example=="Travel example" else "te")
                    assert oracle.locator("dd").count()==3
                    expected_text="+1 202 555 0101" if example=="Travel example" else "పక్కింటికి సమాచారం ఇవ్వండి"
                    assert expected_text in oracle.locator("dd").all_text_contents()
                    oracle.set_viewport_size({"width":1000,"height":850})
                    oracle.emulate_media(media="print")
                    card=oracle.locator("main")
                    rect=card.bounding_box()
                    assert abs(rect["width"]-(86 if example=="Travel example" else 105)*96/25.4)<1
                    assert abs(rect["height"]-(54 if example=="Travel example" else 148)*96/25.4)<1
                    with fitz.open(stream=oracle.pdf(),filetype="pdf") as pdf:
                        assert len(pdf)==1 and "+1 202 555" in pdf[0].get_text()
                    field.fill(f"Contact | <img src='https://private.invalid/{sentinel}'>")
                    if example=="Travel example":
                        work.get_by_label("Card size").select_option("a6")
                    tap(go)
                    expect(work.get_by_role("region",name="Result").get_by_text(sentinel,exact=False)).to_be_visible()
                    expect(work.locator("img")).to_have_count(0)
                oracle.close()
            assert not any(sentinel in url or sentinel in body for url,body in requests)
            assert work.evaluate("(el)=>el.scrollWidth<=el.clientWidth+1"),(width,slug)
            tap(work.get_by_role("button",name="Clear",exact=True))
            assert field.input_value()==""
            ctx.close()
            print(f"PASS practical B36 {width} {guide}",flush=True)
    browser.close()
