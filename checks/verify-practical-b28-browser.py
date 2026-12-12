"""Run browser guide vectors against integrated app or a standalone Vite harness."""
import datetime
import os
import sys
from urllib.parse import unquote
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
standalone=os.environ.get("P28_STANDALONE")=="1"

def field(page,label):
    return page.get_by_label(label,exact=True)

def button(page,name):
    return page.get_by_role("button",name=name,exact=True)

def open_case(page,tool,guide):
    route="/utilities/"+tool
    if standalone:
        assert page.goto(origin+"/?tool="+tool,wait_until="domcontentloaded").ok
    else:
        guide_path="/utilities/guides/"+guide
        assert page.goto(origin+guide_path,wait_until="domcontentloaded").ok
        page.locator(f'a[href="{route}"]').first.click()
        page.wait_for_url("**"+route)
        expect(page.locator(f'a[href="{guide_path}"]').first).to_be_visible()
    expect(page.locator("fieldset[data-ready=true]")).to_be_visible()

def verify_countdown(page):
    tool="event-countdown"
    open_case(page,tool,"check-the-moment-an-event-starts")
    clock=page.get_by_role("timer")
    field(page,"Event date and time").fill("2026-12-12T12:00")
    page.get_by_text("Compare with a fixed time instead",exact=True).click()
    ref=field(page,"Comparison time (UTC)")
    ref.fill("2026-12-12T11:58")
    button(page,"Show countdown").press("Enter")
    expect(clock).to_have_text("0d 00:02:00")
    ref.fill("2026-12-12T12:00")
    button(page,"Show countdown").click()
    expect(clock).to_have_text("0d 00:00:00")
    expect(page.get_by_text("Event time · fixed comparison",exact=True)).to_be_visible()
    page.clock.set_system_time(datetime.datetime(2026,12,12,11,59,56,tzinfo=datetime.timezone.utc))
    ref.fill("")
    button(page,"Show countdown").click()
    expect(page.get_by_text("Until the event · device clock",exact=True)).to_be_visible()
    page.clock.fast_forward(7000)
    expect(page.get_by_text("Since the event · device clock",exact=True)).to_be_visible()
    button(page,"Reset").click()
    expect(clock).to_have_count(0)
    open_case(page,tool,"measure-time-since-a-launch-in-india")
    field(page,"Event date and time").fill("2026-12-10T09:00")
    off=field(page,"Event UTC offset")
    off.fill("+05:30")
    page.get_by_text("Compare with a fixed time instead",exact=True).click()
    field(page,"Comparison time (UTC)").fill("2026-12-12T04:30")
    button(page,"Show countdown").click()
    expect(clock).to_have_text("2d 01:00:00")
    off.fill("p28bad")
    expect(clock).to_have_count(0)
    button(page,"Show countdown").click()
    expect(page.get_by_role("alert")).to_contain_text("offset")
    off.fill("+05:30")
    button(page,"Show countdown").click()
    expect(clock).to_have_text("2d 01:00:00")

def verify_world(page):
    def values():
        return page.get_by_role("list",name="Selected clocks").get_by_role("listitem")
    tool="world-clock"
    open_case(page,tool,"compare-midnight-in-kolkata-and-kathmandu")
    field(page,"Clock 2").select_option("Asia/Kathmandu")
    field(page,"Clock 3").select_option("")
    page.get_by_text("Compare at a fixed UTC time",exact=True).click()
    field(page,"Compare at (UTC)").fill("2026-01-15T18:45")
    button(page,"Use fixed time").click()
    expect(values()).to_have_text(["Kolkata 2026-01-16 · 00:15:00","Kathmandu 2026-01-16 · 00:30:00"])
    button(page,"Use live time").click()
    expect(page.get_by_text("Live device time",exact=True)).to_be_visible()
    button(page,"Reset clocks").click()
    expect(values()).to_have_count(3)
    open_case(page,tool,"compare-a-new-york-and-london-check-in-by-season")
    field(page,"Clock 3").select_option("")
    field(page,"Clock 1").select_option("America/New_York")
    page.get_by_text("Compare at a fixed UTC time",exact=True).click()
    field(page,"Compare at (UTC)").fill("2026-01-15T13:00")
    button(page,"Use fixed time").click()
    expect(values()).to_have_text(["New York 2026-01-15 · 08:00:00","London 2026-01-15 · 13:00:00"])
    field(page,"Compare at (UTC)").fill("2026-07-15T13:00")
    button(page,"Use fixed time").click()
    expect(values()).to_have_text(["New York 2026-07-15 · 09:00:00","London 2026-07-15 · 14:00:00"])
    field(page,"Compare at (UTC)").fill("")
    button(page,"Use fixed time").click()
    expect(page.get_by_role("alert")).to_be_visible()
    button(page,"Reset clocks").click()
    expect(page.get_by_role("alert")).to_have_count(0)
    expect(values()).to_have_count(3)

def verify_viewport(page):
    tool="css-viewport-unit-calculator"
    open_case(page,tool,"turn-a-phone-menu-width-into-pixels")
    output=field(page,"Pixel result")
    width,height=field(page,"Viewport width (px)"),field(page,"Viewport height (px)")
    calc=button(page,"Calculate pixels")
    field(page,"Amount").press("Enter")
    expect(output).to_have_text("312px")
    height.fill("960")
    expect(output).to_have_count(0)
    calc.click()
    expect(output).to_have_text("312px")
    width.fill("p28b")
    calc.click()
    expect(page.get_by_role("alert")).to_contain_text("width")
    button(page,"Reset").click()
    expect(page.get_by_role("alert")).to_have_count(0)
    open_case(page,tool,"compare-short-and-long-sides-for-a-toolbar")
    field(page,"Amount").fill("40")
    width.fill("844")
    height.fill("390")
    unit=field(page,"Viewport unit")
    unit.select_option("vmin")
    calc.click()
    expect(output).to_have_text("156px")
    unit.select_option("vmax")
    calc.click()
    expect(output).to_have_text("337.6px")
    width.fill("390")
    height.fill("844")
    calc.click()
    expect(output).to_have_text("337.6px")
    if standalone:
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),
                              args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (1366,360):
        ctx=browser.new_context(viewport={"width":width,"height":896},has_touch=width==360,timezone_id="UTC")
        page=ctx.new_page()
        page.set_default_timeout(7000)
        page.clock.install()
        ledger=[]
        page.on("request",lambda r: ledger.append((r.url,r.post_data or "")))
        verify_countdown(page)
        verify_world(page)
        verify_viewport(page)
        assert not any(x in unquote(a+b) for a,b in ledger for x in ("p28bad","p28b","2026-12-10T09:00","2026-07-15T13:00"))
        ctx.close()
        print(f"Practical B28: six guide flows at {width}px, fake live crossing, DST, keyboard, reset and no observed private inputs in requests")
    browser.close()
