"""Exercise the real timed support card without waiting 15 minutes."""
import os
import sys
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
started="pdf-studio-coffee-session-start-v1"
shown="pdf-studio-coffee-shown-v1"
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    desktop=browser.new_page(viewport={"width":1440,"height":900})
    desktop.goto(origin)
    desktop.wait_for_load_state("networkidle")
    prompt=desktop.get_by_role("complementary",name="Support PDF Studio")
    expect(prompt).to_have_count(0)
    fresh=desktop.evaluate("(key) => Number(sessionStorage.getItem(key))",started)
    assert fresh>0
    desktop.evaluate("(key) => sessionStorage.setItem(key,String(Date.now()-14*60*1000))",started)
    desktop.reload();desktop.wait_for_load_state("networkidle")
    expect(prompt).to_have_count(0)
    desktop.evaluate("(key) => sessionStorage.setItem(key,String(Date.now()-15*60*1000-1000))",started)
    desktop.goto(origin+"/utilities");desktop.wait_for_load_state("networkidle")
    expect(prompt).to_be_visible()
    expect(prompt.get_by_role("link",name="Buy me a coffee")).to_have_attribute("href","https://buymeacoffee.com/dcr6174")
    assert desktop.evaluate("(key)=>sessionStorage.getItem(key)",shown)=="yes"
    expect(prompt.get_by_role("button",name="Dismiss Buy me a coffee")).not_to_be_focused()
    prompt.get_by_role("button",name="Dismiss Buy me a coffee").click()
    expect(prompt).to_have_count(0)
    desktop.reload();desktop.wait_for_load_state("networkidle")
    expect(prompt).to_have_count(0)
    phone=browser.new_page(viewport={"width":320,"height":640},is_mobile=True,has_touch=True)
    phone.add_init_script(f"sessionStorage.setItem({started!r},String(Date.now()-900100))")
    phone.goto(origin);phone.wait_for_load_state("networkidle")
    phone.get_by_role("button", name="Close welcome").click()
    mobile=phone.get_by_role("complementary",name="Support PDF Studio")
    expect(mobile).to_be_visible()
    box=mobile.bounding_box()
    assert box and box["x"]>=0 and box["x"]+box["width"]<=320 and 614<=box["y"]+box["height"]<=625,box
    browser.close()
    print("PASS timed non-modal support card: 15-minute threshold, navigation persistence, dismiss, URL and mobile clearance.")
