"""Check the six business worked examples against an actual served Worker."""
import json
import os
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import expect, sync_playwright
origin = sys.argv[1].rstrip("/")
setup = 'import {operationReportGuides as g} from "./lib/operation-report-guides.ts";console.log(JSON.stringify(g))'
guides = json.loads(subprocess.check_output(["node","--experimental-strip-types","--input-type=module","-e",setup]))
actions = {
    "supplier-delivery-scorecard": ("Summarize deliveries", None),
    "invoice-aging-snapshot": ("Group balances", "Report date (YYYY-MM-DD)"),
    "pack-quantity-optimizer": ("Compare pack combinations", "Required quantity"),
}
with sync_playwright() as play:
    browser = play.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width":width,"height":810},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route("**/*",lambda route:route.continue_() if route.request.url.startswith((origin+"/","data:","blob:")) else route.abort())
        page=ctx.new_page()
        observed=[]
        page.on("request",lambda req: observed.append((req.method,req.url,req.post_data or "")))
        for guide in guides:
            slug=guide["tool"]
            guide_path="/utilities/guides/"+guide["slug"]
            tool_path="/utilities/"+slug
            assert page.goto(origin+guide_path).status==200
            page.locator(f'main a[href="{tool_path}"]').first.click()
            page.wait_for_url(origin+tool_path)
            page.wait_for_load_state("domcontentloaded")
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            action,setting=actions[slug]
            source=page.get_by_role("textbox",name="CSV with headers",exact=True)
            data=guide["input"]
            if setting:
                value,data=data.split("\n",1)
                page.get_by_label(setting,exact=True).fill(value)
            page.locator('main input[type="file"]').set_input_files({"name":"b08-private-operations.csv","mimeType":"text/csv","buffer":data.encode()})
            expect(source).to_have_value(data)
            page.get_by_role("button",name=action,exact=True).click()
            output=page.get_by_role("textbox",name="Result",exact=True)
            expect(output).to_have_value(guide["expected"])
            with page.expect_download() as download:
                page.get_by_role("button",name="Download JSON",exact=True).click()
            assert download.value.suggested_filename=="pdf-studio-"+slug+".json"
            assert Path(download.value.path()).read_text()==guide["expected"]
            source.fill("b08-private-operations")
            expect(output).to_have_value("")
            expect(page.get_by_role("button",name="Download JSON",exact=True)).to_be_disabled()
            page.get_by_role("button",name=action,exact=True).click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button",name="Try sample",exact=True).click()
            expect(output).not_to_have_value("")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert not [r for r in observed if r[0] not in {"GET","HEAD","OPTIONS"} or any("b08-private-operations" in n for n in r)],observed
        ctx.close()
        print(f"PASS {width}: six actual operations routes and guides, exact local JSON, malformed recovery and no private network egress.")
    browser.close()
