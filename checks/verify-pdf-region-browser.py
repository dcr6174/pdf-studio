"""Executable after registration. Validates actual PDF→review→XLSX, not snapshots alone."""
import os
from pathlib import Path
import sys
from urllib.parse import urlparse
from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright

base=sys.argv[1].rstrip("/")
origin=urlparse(base).netloc
path="/utilities/pdf-table-region-review"
guides=[
 ("keep-inventory-codes-from-two-pdf-page-regions","Try a two-page inventory"),
 ("exclude-a-pdf-table-row-that-crosses-a-column-divider","Try a row that needs review"),
]
expect.set_options(timeout=22000)

with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),args=["--no-sandbox"])
 for width, theme in [(320,"dark"),(360,"light"),(1366,"light")]:
  ctx=browser.new_context(viewport={"width":width,"height":900},color_scheme=theme,has_touch=width<600,service_workers="block",accept_downloads=True)
  writes=[]; errors=[]
  def guard(route):
   r=route.request
   if r.method not in ("GET","HEAD") or r.post_data_buffer:writes.append(r.url)
   if urlparse(r.url).netloc==origin and r.method in ("GET","HEAD"):route.continue_()
   else:route.abort()
  ctx.route("**/*",guard)
  page=ctx.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
  for index,(slug,example) in enumerate(guides):
   guide="/utilities/guides/"+slug
   assert page.goto(base+guide,wait_until="domcontentloaded").status==200
   expect(page.locator('link[rel="canonical"]')).to_have_attribute("href","https://pdf-studio.in"+guide)
   page.locator('main a[href="'+path+'"]').first.click();page.wait_for_url(base+path)
   expect(page.get_by_role("heading",level=1)).to_have_text("PDF Table Review by Region")
   expect(page.locator('main a[href="'+guide+'"]').first).to_be_visible()
   page.get_by_role("button",name=example).click()
   expect(page.get_by_role("img",name="Preview of PDF page 1")).to_be_visible()
   expect(page.locator(".rt-region i")).to_have_count(1)
   if index==0:
    page.get_by_role("button",name="Next selected page").click()
    expect(page.get_by_role("img",name="Preview of PDF page 2")).to_be_visible()
   page.get_by_role("button",name="Read table rows").click()
   download=page.get_by_role("button",name="Download XLSX")
   expect(download).to_be_visible()
   expect(page.locator(".rt-review")).to_be_focused()
   assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
   if index==0:
    expect(page.get_by_text("Omitted repeated first rows: 1.")).to_be_visible()
    expect(page.get_by_role("textbox",name="Row 2, column 1")).to_have_value("007")
   else:
    expect(download).to_be_disabled()
    expect(page.get_by_text("Crosses a divider",exact=True)).to_be_visible()
    page.get_by_role("checkbox",name="Include row 2").uncheck()
    expect(download).to_be_enabled()
   with page.expect_download() as d:download.click()
   got=d.value
   assert got.suggested_filename=="reviewed-pdf-rows-pdf-studio.xlsx"
   sheet=load_workbook(Path(got.path()).open("rb"))["Reviewed PDF rows"]
   if index==0:
    assert list(sheet.values)==[("Source page","Column 1","Column 2"),(1,"Code","Qty"),(1,"007","4"),(2,"008","3")]
   else:
    assert list(sheet.values)[2]==(1,"Notebook","=1+1")
    assert sheet["C3"].data_type=="s"
   if index==0:
    page.get_by_text("Spreadsheet options",exact=True).click()
    page.get_by_role("checkbox",name="Use first included row as column names").check()
    page.get_by_role("checkbox",name="Column 2 as numbers").check()
    with page.expect_download() as converted:download.click()
    typed=load_workbook(Path(converted.value.path()).open("rb"))["Reviewed PDF rows"]
    assert list(typed.values)==[("Source page","Code","Qty"),(1,"007",4),(2,"008",3)]
    assert typed["B2"].data_type=="s" and typed["C2"].data_type=="n"
    assert sum(typed[f"C{i}"].value for i in (2,3))==7
    page.get_by_role("checkbox",name="Column 1 as numbers").check()
    download.click()
    expect(page.get_by_role("alert")).to_contain_text("column 1 is not a safe plain number")
   page.get_by_role("textbox",name="Vertical dividers (%)").fill("110")
   expect(download).to_have_count(0)
   page.get_by_role("button",name="Read table rows").click()
   expect(page.get_by_role("alert")).to_contain_text("percentages")
  if os.environ.get("B45_SCREENSHOTS"):
   directory=Path(os.environ["B45_SCREENSHOTS"])
   directory.mkdir(parents=True,exist_ok=True)
   page.get_by_role("heading",level=1).scroll_into_view_if_needed()
   page.screenshot(path=str(directory/f"region-{width}-{theme}.png"))
  assert not writes,writes
  assert not errors,errors
  print(f"{width}px {theme}: both PDF region guides, crop/selected pages, flagged exclusion, exact reopened spreadsheet, invalid settings and layout passed")
  ctx.close()
