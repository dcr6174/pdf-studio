"""Use BASE_URL for a running PDF Studio Vite app."""
import os
import re
import shutil
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("BASE_URL", "http://127.0.0.1:4331")
entry = "/utilities/exam-seating-planner"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"),
        args=["--no-sandbox"],
    )
    for width, height in ((1366, 900), (360, 760)):
        page = browser.new_page(viewport={"width": width, "height": height})
        writes = []
        page.on("request", lambda request: writes.append(request.url)
                if request.method not in {"GET", "HEAD", "OPTIONS"} else None)
        page.goto(base + entry, wait_until="domcontentloaded", timeout=120000)
        expect(page.get_by_role("heading", name="Exam Seating Planner")).to_be_visible()
        page.get_by_role("button", name="Load sample").click(timeout=60000)
        page.get_by_role("button", name="Build seating plan").click()
        expect(page.get_by_text("7 assigned · 3 vacant · 0 reserved")).to_be_visible()
        expect(page.get_by_role("region", name="Hall B desk chart").get_by_text("ST-027")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download CSV").click()
        assert pending.value.suggested_filename == "pdf-studio-exam-seating.csv"
        with open(pending.value.path(), "r", encoding="utf-8-sig") as downloaded:
            assert '"Hall B",R1-D1,1,1,"ST-027",Assigned' in downloaded.read()
        page.emulate_media(media="print")
        expect(page.get_by_role("region", name="Hall B desk chart")).to_be_visible()
        expect(page.get_by_label("Student IDs", exact=True)).not_to_be_visible()
        page.emulate_media(media="screen")
        page.get_by_role("combobox", name="Desk spacing", exact=True).select_option("alternate")
        page.get_by_role("button", name="Build seating plan").click()
        expect(page.get_by_role("alert")).to_contain_text("Need 2 more usable desks")
        ids = page.get_by_label("Student IDs", exact=True)
        ids.fill("X\nx")
        page.get_by_role("button", name="Build seating plan").click()
        expect(page.get_by_role("alert")).to_contain_text("duplicates")
        ids.fill("01\n02\n03\n04\n05\n06")
        page.get_by_label("Rooms", exact=True).fill("Hall C | 4 × 3")
        page.get_by_role("button", name="Build seating plan").click()
        expect(page.get_by_text("6 assigned · 0 vacant · 6 reserved")).to_be_visible()
        assert not writes, writes
        page.get_by_role("link", name="Assign seven IDs across two exam rooms").click()
        expect(page).to_have_url(re.compile(r"/guides/map-a-two-room-exam$"), timeout=60000)
        expect(page.get_by_role("link", name="Open Exam Seating Planner")).to_be_visible()
        page.get_by_role("link", name="Plan spaced seating in a four-by-three room").click()
        expect(page.get_by_text("For six IDs there are 6 assigned", exact=False)).to_be_visible()
        page.close()
    browser.close()
print("PASS: wide/360 route, download, plan recovery, no writes, print CSS and two worked guides.")
