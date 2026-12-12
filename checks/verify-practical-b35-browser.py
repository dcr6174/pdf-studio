"""Guide-to-tool and native-output browser checks for B35 practical workflows."""
import csv
import os
import sys
import tempfile
from pathlib import Path

import fitz
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip("/")
cases = [
    ('offline-phrase-board', 'make-a-six-phrase-household-board', 'Household example',
     ['Water','Meal','Rest','Call family','Yes','No']),
    ('offline-phrase-board', 'show-four-station-phrases-on-a-phone', 'Station example',
     ['Platform','Ticket','Lift','Help']),
    ('multi-recipe-shopping-list', 'combine-fractional-amounts-for-two-bakes', 'Baking example',
     [['Flour','2 1/4','cup'],['Vanilla','5/8','tsp']]),
    ('multi-recipe-shopping-list', 'combine-metric-ingredients-for-a-market-trip', 'Market example',
     [['Tomato','1000','g'],['Coconut milk','375','mL'],['Lime','2 1/2','each'],['Lime','20','mL']]),
    ('static-keyboard-focus-order', 'find-positive-tabindex-ties-in-a-form', 'Priority example',
     ['#skip','#confirm','#more','#name','#cancel']),
    ('static-keyboard-focus-order', 'check-hidden-and-disabled-navigation-candidates', 'Visibility example',
     ['#continue','#finish']),
]

with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    binary = os.environ.get("BROWSER_CHROMIUM")
    browser = pw.chromium.launch(executable_path=binary, args=["--no-sandbox"])
    for width in [1366,360]:
        for slug,guide,example,expected in cases:
            context=browser.new_context(viewport={"width":width,"height":850},has_touch=width<400,is_mobile=width<400,accept_downloads=True,service_workers="block")
            page=context.new_page()
            net=[]
            page.on("request",lambda r: net.append((r.url,r.post_data or "")))
            assert page.goto(f"{base}/utilities/guides/{guide}",wait_until="domcontentloaded").status==200
            page.locator(f'a[href="/utilities/{slug}"]').first.click()
            work=page.locator(".practical-b35")
            work.locator("fieldset:enabled").wait_for()
            text=work.locator("textarea")
            work.get_by_role("button",name=example).click()
            shop=slug.startswith("multi")
            board=slug.startswith("offline")
            go=work.get_by_role("button",name="Build board" if board else "Combine ingredients" if shop else "Check focus candidates")
            if board:
                text.fill("Only")
                go.click()
                assert "Enter 2–12" in work.get_by_role("alert").inner_text()
                work.get_by_role("button",name=example).click()
                go.click()
                tiles=work.locator(".p35-board button")
                assert tiles.all_text_contents()==expected
                (tiles.nth(2).tap if width==360 else tiles.nth(2).click)()
                assert work.locator(".p35-show p").inner_text()==expected[2]
                if width==360: work.get_by_role("button",name="Back to board").tap()
                else: page.keyboard.press("Escape")
                assert tiles.nth(2).evaluate("(el)=>el===document.activeElement")
                with page.expect_download() as download:
                    work.get_by_role("button",name="Download board PDF").click()
                filename=Path(tmp)/f"{example}.pdf"
                download.value.save_as(filename)
                with fitz.open(filename) as doc:
                    p=doc[0]; assert len(doc)==1 and p.get_text().splitlines()==expected
                    letter=example.startswith("Station")
                    assert abs(p.rect.width-(792 if letter else 595.28))<.001
                    assert abs(p.rect.height-(612 if letter else 841.89))<.001
                    cols=2 if letter else 3
                    margin=36 if letter else 42
                    tilew=(p.rect.width-2*margin-(cols-1)*12)/cols
                    assert all(abs(g["rect"].width-tilew)<.001 and abs(g["rect"].x0-(margin+i%cols*(tilew+12)))<.001 for i,g in enumerate(p.get_drawings()))
            elif shop:
                text.fill("PRIV35_X | ingredient | 1/0 | cup\nB | ingredient | 1 | cup")
                go.click()
                assert work.get_by_role("alert").is_visible()
                work.get_by_role("button",name=example).click()
                go.click()
                assert int(work.get_by_role("checkbox").count())==len(expected)
                with page.expect_download() as download:
                    work.get_by_role("button",name="Download shopping list TSV").click()
                filename=Path(tmp)/f"{example}.tsv"
                download.value.save_as(filename)
                with filename.open() as f:
                    assert list(csv.reader(f,delimiter="\t"))==[["Ingredient","Amount","Unit"],*expected]
            else:
                text.fill('<img src="https://private.invalid/PRIV35_X">')
                go.click()
                assert work.get_by_role("alert").is_visible()
                work.get_by_role("button",name=example).click()
                safe_fixture=text.input_value()
                go.click()
                results=work.get_by_role("region",name="Estimated focus order")
                assert [x.split(" · ")[0] for x in results.locator("ol li").all_text_contents()]==expected
                if example.startswith("Visibility"):
                    assert [x.split(" · ")[-1] for x in results.locator("ul li").all_text_contents()]==["Hidden","Inert","Disabled","Negative tabindex","Link without href"]
                else:
                    assert results.get_by_text("3 with positive tabindex",exact=False).is_visible()
                oracle=context.new_page()
                oracle.set_content(safe_fixture)
                actual=[]
                for _ in expected:
                    oracle.keyboard.press("Tab")
                    actual.append("#"+oracle.evaluate("document.activeElement.id"))
                assert actual==expected
                oracle.close()
                text.fill('<a href="https://private.invalid/PRIV35_X">Go</a>')
                go.click()
                assert results.locator("ol li").count()==1
                assert "PRIV35_X" not in results.inner_text()
            assert not any("PRIV35_X" in url or "PRIV35_X" in body for url,body in net)
            assert work.evaluate("(el)=>el.scrollWidth<=el.clientWidth+1"), (width,slug)
            work.get_by_role("button",name="Clear",exact=True).click()
            assert text.input_value()==""
            context.close()
            print(f"OK {width} {guide}",flush=True)
    browser.close()
