"""Executable after registration. Two real guide flows and local storage/export assertions."""
import json
import os
from pathlib import Path
import sys
from urllib.parse import urlparse
from playwright.sync_api import expect,sync_playwright

base=sys.argv[1].rstrip("/")
origin=urlparse(base).netloc
path="/utilities/return-warranty-desk"
guides=[
 ("keep-the-warranty-when-you-stop-tracking-a-return","Try return and warranty dates"),
 ("export-a-warranty-date-without-purchase-details","Try a private calendar export")
]
expect.set_options(timeout=22000)

def download(page,name,suffix):
 with page.expect_download() as d:page.get_by_role("button",name=name).click()
 job=d.value
 assert job.suggested_filename.endswith(suffix)
 return Path(job.path()).read_bytes()

with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),args=["--no-sandbox"])
 for width, theme in [(320,"dark"),(360,"light"),(1366,"light")]:
  ctx=browser.new_context(viewport={"width":width,"height":900},color_scheme=theme,has_touch=width<600,service_workers="block",accept_downloads=True)
  writes=[];errors=[]
  def guard(route):
   r=route.request
   if r.method not in ("GET","HEAD") or r.post_data_buffer:writes.append(r.url)
   if urlparse(r.url).netloc==origin and r.method in ("GET","HEAD"):route.continue_()
   else:route.abort()
  ctx.route("**/*",guard)
  page=ctx.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
  for index,(slug,example) in enumerate(guides):
   g="/utilities/guides/"+slug
   assert page.goto(base+g,wait_until="domcontentloaded").status==200
   expect(page.locator('link[rel="canonical"]')).to_have_attribute("href","https://pdf-studio.in"+g)
   page.locator('main a[href="'+path+'"]').first.click();page.wait_for_url(base+path)
   expect(page.get_by_role("heading",level=1)).to_have_text("Return & Warranty Desk")
   expect(page.locator('main a[href="'+g+'"]').first).to_be_visible()
   page.get_by_role("button",name=example).click()
   expect(page.get_by_label("Review date")).to_have_value("2028-02-29")
   assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
   if index==0:
    expect(page.locator(".rw-deadline-list li")).to_have_count(4)
    page.get_by_label("Status for USB hub").select_option("keeping")
    expect(page.locator(".rw-deadline-list li")).to_have_count(3)
    expect(page.get_by_text("USB hub · Warranty",exact=True)).to_be_visible()
    expect(page.get_by_text("USB hub · Return",exact=True)).to_have_count(0)
    assert page.evaluate("localStorage.getItem('ps:return-warranty:1')") is None
   else:
    expect(page.locator(".rw-deadline-list li")).to_have_count(1)
    page.locator(".rw-deadline-list input[type=checkbox]").first.check()
    expect(page.get_by_label("Hide item names in the calendar file")).to_be_checked()
    raw=download(page,"Download selected dates (.ics)",".ics")
    assert b"\r\nDTSTART;VALUE=DATE:20280305\r\n" in raw
    assert b"\r\nSUMMARY:Warranty deadline\r\n" in raw
    assert all(s not in raw.lower() for s in (b"keyboard",b"computer shop",b"reception"))
    assert raw.count(b"BEGIN:VEVENT")==1
    data=download(page,"Download private backup",".json")
    parsed=json.loads(data)
    assert parsed["records"][0]["note"]=="Order note: leave at reception"
    page.get_by_role("button",name="Save a copy in this browser").click()
    expect(page.get_by_role("button",name="Turn off saved copy")).to_be_visible()
    page.reload(wait_until="domcontentloaded")
    page.get_by_role("button",name="Open saved list").click()
    expect(page.get_by_label("Status for Compact keyboard")).to_have_value("keeping")
    assert page.evaluate("localStorage.getItem('ps:return-warranty:1')!==null")
    page.get_by_role("button",name="Turn off saved copy").click()
    assert page.evaluate("localStorage.getItem('ps:return-warranty:1')") is None
    page.once("dialog",lambda d:d.accept())
    page.get_by_role("button",name="Clear list").click()
    expect(page.get_by_label("Status for Compact keyboard")).to_have_count(0)
    page.locator('input[type="file"]').first.set_input_files({"name":"backup.json","mimeType":"application/json","buffer":data})
    expect(page.get_by_label("Status for Compact keyboard")).to_have_value("keeping")
    page.get_by_role("textbox",name="Item name",exact=True).fill("Unscheduled item")
    page.get_by_role("button",name="Save purchase").click()
    expect(page.get_by_role("alert")).to_contain_text("Enter a return or warranty deadline")
  if os.environ.get("B45_SCREENSHOTS"):
   directory=Path(os.environ["B45_SCREENSHOTS"])
   directory.mkdir(parents=True,exist_ok=True)
   page.get_by_role("heading",level=1).scroll_into_view_if_needed()
   page.screenshot(path=str(directory/f"returns-{width}-{theme}.png"))
  assert not writes,writes
  assert not errors,errors
  print(f"{width}px {theme}: both purchase guides, calendar and JSON downloads, opt-in storage/clear/restore, invalid dates and layout passed")
  ctx.close()
