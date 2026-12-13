"""Walk through both Subtitle Editor guides and actual local SRT output."""
import os
from pathlib import Path
import re
import sys
import time
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright
expect.set_options(timeout=20000)

base = sys.argv[1].rstrip("/")
tool = "/utilities/timed-caption-editor"
origin = urlparse(base).netloc
screens = Path(os.environ.get("TC_SCREENSHOTS", "/tmp/timed-caption-editor-screens"))
screens.mkdir(parents=True, exist_ok=True)
sample = "/samples/pdf-studio-trim-demo-v1.webm"
own_video = Path(__file__).resolve().parents[1] / "public" / sample.lstrip("/")
g1 = "/utilities/guides/revise-an-imported-bilingual-srt-without-video"
g2 = "/utilities/guides/add-a-caption-using-a-local-video-playhead"

def open_guide(page, guide):
    assert page.goto(base + guide, wait_until="commit", timeout=65000).status == 200
    expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", "https://pdf-studio.in" + guide)
    page.locator('main a[href="'+tool+'"]').first.click()
    page.wait_for_url(base + tool)
    expect(page.get_by_role("heading", level=1)).to_have_text("Subtitle Editor")
    expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", "https://pdf-studio.in" + tool)
    expect(page.locator('main a[href="'+guide+'"]').first).to_be_visible()

def srt_rows(srt):
    out=[]
    for block in re.split(r"\n\n", srt.strip()):
        i, bound, *lines=block.splitlines()
        out.append((int(i), bound, "\n".join(lines)))
    return out

def download(page):
    with page.expect_download() as event:
        page.get_by_role("button", name="Download SRT").click()
    received = event.value
    assert received.suggested_filename == "captions-pdf-studio.srt"
    data = Path(received.path()).read_bytes()
    assert b"\r\n" in data and b"\n" not in data.replace(b"\r\n",b"")
    return data, srt_rows(data.decode("utf-8").replace("\r\n","\n"))

def open_file(page, filename, data, mime="text/plain"):
    page.locator('input[type="file"]').first.set_input_files({"name":filename,"mimeType":mime,"buffer":data})

def read_player(player, predicate, deadline=18):
    end=time.monotonic()+deadline
    while time.monotonic()<end:
        if player.evaluate(predicate):
            return
        time.sleep(.12)
    raise AssertionError("Local player did not reach expected state: "+predicate)

def go_at(page, value):
    page.get_by_label("Preview time").fill(value)
    page.get_by_role("button", name="Go to time").click()

def check(browser, width, theme):
    # Block external traffic and body-bearing requests; preserve origin GETs and blob media.
    context = browser.new_context(viewport={"width":width,"height":900}, color_scheme=theme,
        is_mobile=width<600, has_touch=width<600, service_workers="block", accept_downloads=True)
    writes=[]; nonorigin=[]; urls=[]; errors=[]; sample_hold=[]
    def route_resource(route):
        req=route.request; urls.append(req.url)
        parsed=urlparse(req.url)
        if parsed.path==sample and sample_hold and not sample_hold[0]:
            sample_hold[0]=route
        elif req.method in ("GET","HEAD") and parsed.netloc==origin:
            route.continue_()
        else:
            if req.method not in ("GET","HEAD") or req.post_data_buffer:
                writes.append((req.method,req.url))
            nonorigin.append(req.url)
            route.abort()
    context.route("http://**/*",route_resource)
    context.route("https://**/*",route_resource)
    page=context.new_page();page.on("pageerror",lambda e: errors.append(str(e)))
    page.set_default_timeout(32000)
    save=page.get_by_role("button",name="Save cue")
    undo=page.get_by_role("button",name="Undo",exact=True)
    textarea=page.get_by_role("textbox",name="Caption text",exact=True)
    download_button=page.get_by_role("button",name="Download SRT")
    first_row=page.get_by_role("button",name="Edit caption 1",exact=True)
    second_row=page.get_by_role("button",name="Edit caption 2",exact=True)
    hero=page.get_by_role("heading",level=1)

    open_guide(page,g1)
    expect(download_button).to_be_disabled()
    expect(page.get_by_role("button",name="Try a bilingual SRT")).to_be_enabled()
    page.get_by_role("button",name="Try a bilingual SRT").click()
    expect(first_row).to_contain_text("స్వాగతం")
    second_row.focus()
    second_row.press("Enter")
    expect(textarea).to_be_focused()
    expect(textarea).to_have_value("Please read the ground floor sign.")
    page.get_by_label("End time",exact=True).fill("00:00:01,000")
    save.click()
    expect(page.get_by_role("alert")).to_contain_text("End time must be later")
    page.get_by_label("End time",exact=True).fill("00:00:03,200")
    textarea.fill("Please check the sign downstairs.")
    save.click()
    expect(second_row).to_contain_text("Please check the sign downstairs.")
    first_row.click()
    page.get_by_role("button",name="Remove cue").click()
    expect(second_row).to_have_count(0)
    undo.click()
    expect(second_row).to_be_visible()
    page.get_by_role("button",name="Redo",exact=True).click()
    expect(second_row).to_have_count(0)
    undo.click()
    data, rows=download(page)
    assert rows == [(1,"00:00:00,300 --> 00:00:01,400","స్వాగతం\nWelcome"),
                    (2,"00:00:02,000 --> 00:00:03,200","Please check the sign downstairs.")]
    open_file(page,"reopened-local.srt",data)
    page.get_by_role("button",name="Replace captions").click()
    expect(second_row).to_contain_text("Please check the sign downstairs.")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")

    open_guide(page,g2)
    page.get_by_role("button",name="Try adding a cue to a video").click()
    player=page.get_by_label("Local video preview")
    expect(player).to_be_visible()
    read_player(player,"v => v.readyState >= 1")
    assert player.evaluate("v => v.src.startsWith('blob:') && Math.abs(v.duration - 3) < 0.05")
    player.evaluate("async v => {v.muted=true; await v.play();}")
    read_player(player,"v => v.currentTime > .12")
    player.evaluate("v => v.pause()")
    go_at(page,"00:00:01,400")
    expect(page.locator(".tc-caption-preview")).to_contain_text("00:00:01,400")
    page.get_by_role("button",name="Use playhead as start").click()
    page.get_by_label("End time",exact=True).fill("00:00:02,600")
    textarea.fill("Colors move across the screen.")
    save.click()
    expect(second_row).to_contain_text("00:00:01,400 to 00:00:02,600")
    go_at(page,"00:00:02,000")
    expect(page.locator(".tc-caption-preview")).to_contain_text("Colors move across the screen.")
    read_player(player,"v => Math.abs(v.currentTime - 2) < .05")
    data, rows=download(page)
    assert rows == [(1,"00:00:00,300 --> 00:00:01,100","Color motion begins."),
                    (2,"00:00:01,400 --> 00:00:02,600","Colors move across the screen.")]
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert save.bounding_box()["height"] >=44
    hero.scroll_into_view_if_needed()
    page.screenshot(path=str(screens / f"{width}-{theme}.png"))
    first_row.click()
    page.get_by_label("End time",exact=True).fill("00:00:02,500")
    save.click()
    expect(first_row).to_contain_text("Overlaps another cue")
    undo.click()
    expect(first_row).not_to_contain_text("Overlaps another cue")
    local_upload=page.locator('input[type="file"]').nth(1)
    old_src=player.get_attribute('src')
    local_upload.set_input_files(own_video)
    expect(page.get_by_role('status')).to_have_text('Local video opened for preview.')
    expect(player).not_to_have_attribute('src',old_src)
    read_player(player,"v => v.readyState >= 1")
    assert player.evaluate("v => v.src.startsWith('blob:')")
    local_upload.set_input_files({"name":"fake.mp4","mimeType":"video/mp4","buffer":b"#EXTM3U\nhttps://example.invalid/no-media"})
    expect(page.get_by_role("alert")).to_contain_text("Playlists are not supported.")
    open_file(page,"not-utf8.srt",b"\xff\xfe\x00\xff")
    page.get_by_role("button",name="Replace captions").click()
    expect(page.get_by_role("alert")).to_contain_text("not readable UTF-8")
    expect(second_row).to_contain_text("Colors move")
    page.get_by_role("button",name="Clear project").click()
    page.get_by_role("button",name="Keep editing").click()
    expect(second_row).to_be_visible()
    page.get_by_role("button",name="Clear project").click()
    page.get_by_role("button",name="Clear editor").click()
    expect(download_button).to_be_disabled()
    expect(player).to_have_count(0)

    if width==360:
        sample_hold.append(None)
        page.get_by_role("button",name="Try adding a cue to a video").click()
        page.get_by_role("button",name="Cancel loading").click()
        expect(page.get_by_role("status")).to_contain_text("Action cancelled.")
        expect(player).to_have_count(0)
        expect(download_button).to_be_disabled()
        if sample_hold[0]:
            try: sample_hold[0].abort()
            except Exception: pass
        sample_hold.clear()
        page.get_by_role("button",name="Try a bilingual SRT").click()
        expect(first_row).to_be_enabled()
    assert not writes,writes
    assert not any("example.invalid/no-media" in url or "reopened-local.srt" in url for url in urls)
    assert not errors,errors
    print(f"PASS {width}px {theme}: both guide workflows, edit/undo/redo, actual video seek, SRT re-import, file privacy, empty/invalid and layout",flush=True)
    context.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),args=["--no-sandbox"])
    for size, theme in [(320,"dark"),(360,"light"),(1366,"light")]:
        check(browser,size,theme)
    browser.close()
