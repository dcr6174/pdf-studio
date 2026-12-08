"""Open the Spreadsheet to PDF tool and inspect exported table PDFs."""
import os
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
with TemporaryDirectory() as directory:
    fixture = Path(directory) / "workbook.xlsx"
    subprocess.run(["node","--input-type=module","-e","""
import * as x from 'xlsx';
import {writeFileSync} from 'node:fs';
const w=x.utils.book_new();
x.utils.book_append_sheet(w,x.utils.aoa_to_sheet([['Product','Count','Code'],['Mango',12,'0017']]),'Inventory North');
x.utils.book_append_sheet(w,x.utils.aoa_to_sheet([['Never print this'],['Secret second sheet marker']]),'Returns');
writeFileSync(process.argv[1],Buffer.from(x.write(w,{type:'array',bookType:'xlsx'})));
""",str(fixture)],check=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
        for desktop, viewport in [(True, {"width":1366,"height":768}),(False,{"width":375,"height":812})]:
            page=browser.new_page(viewport=viewport,accept_downloads=True,is_mobile=not desktop,has_touch=not desktop)
            page.goto(origin+"/tools/spreadsheet-to-pdf")
            page.wait_for_load_state("networkidle")
            page.locator('input[aria-label="Choose document files"]').set_input_files(fixture)
            # Mobile settings may be behind the bottom Workspace controls.
            sheet=page.get_by_role("checkbox",name="Returns")
            if not desktop:
                trigger=page.get_by_role("button",name="Settings",exact=True)
                expect(trigger).to_be_visible(timeout=15000)
                dialog=page.get_by_role("dialog",name="Tool settings")
                if not dialog.is_visible():
                    trigger.click()
                expect(dialog.get_by_role("checkbox",name="Returns")).to_be_visible()
                dialog.get_by_role("checkbox",name="Returns").uncheck()
                close=dialog.get_by_role("button",name=re.compile(r"^(?:Close|Done)$"))
                if close.count():
                    close.first.click()
            else:
                expect(sheet.first).to_be_visible(timeout=15000)
                sheet.first.uncheck()
            run=page.get_by_role("button",name=re.compile(r"Convert spreadsheet to PDF|Save spreadsheet as PDF",re.I)).filter(visible=True)
            expect(run.first).to_be_enabled()
            run.first.click()
            download=page.get_by_role("button",name="Download PDF",exact=True).filter(visible=True)
            expect(download.first).to_be_visible(timeout=20000)
            with page.expect_download() as result:
                download.first.click()
            content=subprocess.check_output(["pdftotext","-layout",str(result.value.path()),"-"],text=True)
            assert re.search(r"Mango\s+12\s+0017",content)
            assert "Inventory North" in content and "Secret second sheet marker" not in content
            page.close()
        browser.close()
print("PASS: live spreadsheet selection, desktop/mobile conversion and exact aligned PDF text output.")
