"""Check actual guide-to-tool interactions and native export contents in Chromium."""
import base64
from html.parser import HTMLParser
import os
from pathlib import Path
import sys
import tempfile
from playwright.sync_api import expect, sync_playwright

CASES=[
 ("cloze-worksheet-builder","make-a-two-gap-river-habitats-worksheet","Nature example","Build worksheet",["wetland","Reeds"]),
 ("cloze-worksheet-builder","preserve-telugu-in-a-fill-in-the-blank-worksheet","Telugu example","Build worksheet",["నీరు","రంగు"]),
 ("web-figure-alt-caption-builder","describe-a-library-return-slot-in-web-figure-html","Informative example","Build figure",("images/library-return.png","Book return slot to the left of the main entrance","After-hours returns are accepted here.")),
 ("web-figure-alt-caption-builder","author-an-empty-alt-for-a-decorative-trail-divider","Decorative example","Build figure",("images/trail-divider.webp","","")),
 ("multi-leg-clock-planner","carry-an-overnight-timeline-across-midnight","Overnight example","Build timeline",(2,"02:00",170,20)),
 ("multi-leg-clock-planner","keep-a-daytime-transfer-separate-from-travel","Daytime example","Build timeline",(1,"11:20",175,15)),
]
PRIVATE="B37_PRIVATE_VERIFIER_025"
PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGPkCWj6z8DAwMDEAAUAG5IB4dYrA/UAAAAASUVORK5CYII=")

class Markup(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.image=None
        self.caption=None
    def handle_starttag(self,tag,attrs):
        if tag=="img":
            assert self.image is None
            self.image=dict(attrs)
        if tag=="figcaption":
            self.caption=""
    def handle_data(self,data):
        if self.caption is not None:
            self.caption+=data.strip()

origin=sys.argv[1].rstrip("/")
binary=os.environ.get("BROWSER_CHROMIUM") or os.environ.get("CHROMIUM_PATH")
with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    browser=pw.chromium.launch(executable_path=binary,args=["--no-sandbox"])
    for width in (1366,360):
        for slug,guide,example,action,expected in CASES:
            ctx=browser.new_context(viewport={"width":width,"height":850},is_mobile=width==360,has_touch=width==360,accept_downloads=True,service_workers="block")
            page=ctx.new_page()
            requests=[]
            page.on("request",lambda r:requests.append((r.url,r.post_data or "")))
            assert page.goto(f"{origin}/utilities/guides/{guide}",wait_until="domcontentloaded").status==200
            page.locator(f'a[href="/utilities/{slug}"]').first.click()
            work=page.locator(".p37")
            work.locator("fieldset:enabled").wait_for()
            tap=lambda loc: loc.tap() if width==360 else loc.click()
            sample=work.get_by_role("button",name=example,exact=True)
            go=work.get_by_role("button",name=action,exact=True)
            result=work.get_by_role("region",name="Result")
            tap(sample)
            field=work.get_by_label("Relative path for your site") if "figure" in slug else work.locator("textarea")
            field.fill("https://private.invalid/"+PRIVATE if "figure" in slug else PRIVATE)
            if width==1366:
                go.focus()
                page.keyboard.press("Enter")
            else: tap(go)
            expect(work.get_by_role("alert")).to_be_visible()
            expect(result).to_have_count(0)
            tap(sample)
            tap(go)
            expect(result).to_be_visible()
            def save(label):
                with page.expect_download() as info:
                    tap(work.get_by_role("button",name=label,exact=True))
                p=Path(directory)/info.value.suggested_filename
                info.value.save_as(p)
                return p.read_text(encoding="utf-8")
            if "cloze" in slug:
                sheet=save("Download worksheet")
                key=save("Download answer key")
                oracle=ctx.new_page()
                oracle.set_content(sheet)
                assert oracle.locator(".gap").all_text_contents()==["[1]","[2]"]
                assert all(x not in oracle.locator("main").inner_text() for x in expected)
                oracle.set_content(key)
                assert oracle.locator("li").all_text_contents()==expected
                oracle.close()
                field.fill(f'<img src="https://private.invalid/{PRIVATE}"> [[answer]]')
                tap(go)
                expect(result.locator("img")).to_have_count(0)
                assert "&lt;img" in save("Download worksheet")
            elif "figure" in slug:
                file=work.get_by_label("Local image preview (optional)")
                file.set_input_files({"name":PRIVATE+".svg","mimeType":"image/svg+xml","buffer":b"<svg/>"})
                expect(work.get_by_role("alert")).to_be_visible()
                file.set_input_files({"name":PRIVATE+".png","mimeType":"image/png","buffer":PNG})
                img=result.locator("img")
                expect(img).to_have_count(1)
                img.evaluate("(e)=>e.decode()")
                assert img.get_attribute("alt")==expected[1]
                m=Markup()
                snippet=save("Download markup")
                m.feed(snippet)
                assert m.image=={"src":expected[0],"alt":expected[1]}
                assert (m.caption or "")==expected[2] and PRIVATE not in snippet and "blob:" not in snippet
                tap(work.get_by_role("button",name="Remove local preview"))
                expect(result.locator("img")).to_have_count(0)
            else:
                d,t,total,breaks=expected
                expect(result).to_contain_text(f"Arrival: Day {d} at {t}. Travel: {total} min. Breaks: {breaks} min.")
                contents=save("Download timeline")
                assert f"to Day {d} {t}" in contents
                assert (("to Day 2 00:30" in contents and "to Day 2 00:50" in contents) if d==2 else ("to Day 1 08:55" in contents and "to Day 1 09:10" in contents))
                assert f"Travel {total} min; breaks {breaks} min; elapsed {total+breaks} min." in contents
            assert not any(PRIVATE in u or PRIVATE in data or "private.invalid" in u for u,data in requests)
            assert work.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1"),(width,slug)
            tap(work.get_by_role("button",name="Reset",exact=True))
            expect(result).to_have_count(0)
            assert field.input_value()==""
            ctx.close()
            print(f"PASS practical B37 {width} {guide}",flush=True)
    browser.close()
