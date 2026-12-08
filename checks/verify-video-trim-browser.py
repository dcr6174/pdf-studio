"""Use the real static sample, test the downloaded WebM and the phone layout."""
import json
import os
import re
import subprocess
import sys
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    desktop=browser.new_page(viewport={"width":1366,"height":800},accept_downloads=True)
    desktop.goto(origin+"/media")
    desktop.get_by_role("link",name="Trim video to a silent clip").click()
    desktop.wait_for_load_state("networkidle")
    expect(desktop.get_by_role("heading",level=1)).to_have_text("Trim video to a silent clip")
    desktop.get_by_role("button",name="Try sample").click()
    expect(desktop.get_by_text("Color motion sample.webm",exact=True)).to_be_visible()
    expect(desktop.get_by_label("Start (seconds)",exact=True)).to_have_value("1.1")
    desktop.get_by_role("button",name="Create silent clip").click()
    link=desktop.get_by_role("link",name="Download WebM")
    expect(link).to_be_visible(timeout=15000)
    exported=desktop.locator('video[aria-label="Exported silent clip"]')
    expect(exported).to_be_visible()
    exported.evaluate("(v) => v.play()")
    desktop.wait_for_function("() => document.querySelector('[aria-label=\"Exported silent clip\"]').currentTime > 0.1")
    with desktop.expect_download() as d:
        link.click()
    assert d.value.suggested_filename=="pdf-studio-video-clip.webm"
    f=str(d.value.path())
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_packets","-of","json",f]))
    assert [s["codec_type"] for s in probe["streams"]]==["video"]
    assert probe["streams"][0]["width"]==320 and probe["streams"][0]["height"]==180
    stamps=[float(p["pts_time"]) for p in probe["packets"] if "pts_time" in p]
    assert len(stamps)>8 and .50<max(stamps)<1.15, stamps
    data=subprocess.check_output(["ffmpeg","-v","error","-i",f,"-ss","0.24","-vf","scale=1:1","-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"])
    assert len(data)==3 and data[1]>180 and data[0]<90 and data[2]<90, data
    desktop.get_by_label("Start (seconds)",exact=True).fill("2.9")
    expect(link).to_have_count(0)
    desktop.get_by_role("button",name="Create silent clip").click()
    expect(desktop.get_by_role("alert")).to_contain_text("fits inside")
    desktop.close()

    phone=browser.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True)
    phone.goto(origin+"/media/video-trim")
    phone.wait_for_load_state("networkidle")
    phone.get_by_role("button",name="Try sample").click()
    expect(phone.get_by_text("Color motion sample.webm",exact=True)).to_be_visible()
    phone.get_by_label("Start (seconds)",exact=True).fill("0")
    phone.get_by_label("Clip length (seconds)",exact=True).fill("2.5")
    phone.get_by_role("button",name="Create silent clip").click()
    phone.get_by_role("button",name="Cancel",exact=True).click()
    expect(phone.get_by_text("Operation cancelled.",exact=True)).to_be_visible()
    expect(phone.get_by_role("link",name="Download WebM")).to_have_count(0)
    assert phone.evaluate("() => document.documentElement.scrollWidth <= innerWidth+1")
    browser.close()
print("PASS: exported WebM really plays, contains only the selected color interval, no audio, and mobile cancellation leaves no obsolete download.")
