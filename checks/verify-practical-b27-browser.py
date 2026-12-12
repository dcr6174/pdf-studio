"""Verify six practical B27 guides through on-device outputs and downloads."""
import csv
import os
import sys
from pathlib import Path
from urllib.parse import unquote
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
standalone = os.environ.get("P27_STANDALONE") == "1"

def open_case(page, tool, guide):
    route = "/utilities/" + tool
    if standalone:
        assert page.goto(origin + "/?tool=" + tool, wait_until="domcontentloaded").ok
    else:
        guide_path = "/utilities/guides/" + guide
        assert page.goto(origin + guide_path, wait_until="domcontentloaded").ok
        start = page.locator(f'a[href="{route}"]').first
        expect(start).to_be_visible()
        start.click()
        page.wait_for_url("**" + route)
        expect(page.locator(f'a[href="{guide_path}"]').first).to_be_visible()

def button(page, name):
    return page.get_by_role("button", name=name, exact=True)

def download(page, name):
    with page.expect_download() as event:
        button(page, name).click()
    return Path(event.value.path()).read_text(encoding="utf-8")

def near(value, expected, tolerance=240):
    assert abs(value - expected) <= tolerance, (value, expected)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"),
                                         args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (1366, 360):
        context = browser.new_context(viewport={"width": width, "height": 920}, has_touch=width == 360,
                                      accept_downloads=True)
        page = context.new_page()
        page.clock.install()
        outgoing = []
        page.on("request", lambda request: outgoing.append((request.url, request.post_data or "")))
        for guide, expr, after, expected in (
            ("check-a-weekday-job-after-friday-evening", "30 9 * * 1-5", "2026-12-11T18:00",
             ["2026-12-14T09:30:00Z", "2026-12-15T09:30:00Z", "2026-12-16T09:30:00Z"]),
            ("follow-a-quarter-hour-job-across-midnight", "*/15 * * * *", "2026-12-01T23:45",
             ["2026-12-02T00:00:00Z", "2026-12-02T00:15:00Z", "2026-12-02T00:30:00Z"]),
        ):
            open_case(page, "cron-expression-preview", guide)
            expression = page.get_by_label("Cron expression", exact=True)
            expression.fill(expr)
            page.get_by_label("After this UTC minute", exact=True).fill(after)
            button(page, "Preview runs").click()
            assert download(page, "Download CSV") == "utc_time\n" + "\n".join(expected) + "\n"
            expression.fill("PRIVATE_B27_EXPR-invalid")
            expect(button(page, "Download CSV")).to_be_disabled()
            button(page, "Preview runs").click()
            expect(page.get_by_role("alert")).to_contain_text("exactly five fields")
            expression.fill(expr)
            button(page, "Preview runs").click()
            expect(button(page, "Download CSV")).to_be_enabled()
        for guide, paused in (
            ("compare-two-workbench-lap-times", False),
            ("exclude-a-break-from-a-timed-task", True),
        ):
            open_case(page, "lap-stopwatch", guide)
            expect(button(page, "Start")).to_be_enabled()
            button(page, "Start").click()
            if paused:
                page.clock.fast_forward(12000)
                button(page, "Pause").click()
                frozen = page.get_by_label("Elapsed time").inner_text()
                page.clock.fast_forward(7000)
                assert page.get_by_label("Elapsed time").inner_text() == frozen
                button(page, "Resume").click()
                page.clock.fast_forward(4000)
                button(page, "Lap").click()
                rows = list(csv.DictReader(download(page, "Download laps CSV").splitlines()))
                assert len(rows) == 1
                near(int(rows[0]["elapsed_ms"]), 16000)
            else:
                page.clock.fast_forward(3500)
                button(page, "Lap").click()
                page.clock.fast_forward(4500)
                button(page, "Lap").click()
                rows = list(csv.DictReader(download(page, "Download laps CSV").splitlines()))
                assert len(rows) == 2
                near(int(rows[0]["elapsed_ms"]), 3500)
                near(int(rows[1]["split_ms"]), 4500)
                assert int(rows[1]["split_ms"]) == int(rows[1]["elapsed_ms"]) - int(rows[0]["elapsed_ms"])
            button(page, "Reset").click()
            expect(page.get_by_label("Elapsed time")).to_have_text("00:00:00.000")
            expect(button(page, "Download laps CSV")).to_be_disabled()
        for guide, step, root, multiples, expected in (
            ("build-a-four-pixel-spacing-ladder", "4", "16", "0 1 2 3 4",
             [(0, "0", 0), (1, "0.25", 4), (2, "0.5", 8), (3, "0.75", 12), (4, "1", 16)]),
            ("make-sparse-spacing-tokens-for-a-template", "6", "18", "1, 3, 6",
             [(1, "0.333333", 6), (3, "1", 18), (6, "2", 36)]),
        ):
            open_case(page, "css-spacing-scale", guide)
            page.get_by_label("Base increment (px)", exact=True).fill(step)
            page.get_by_label("Root font size (px)", exact=True).fill(root)
            field = page.get_by_label("Multipliers", exact=True)
            field.fill(multiples)
            button(page, "Build spacing scale").click()
            expected_css = ":root {\n" + "".join(f"  --space-{m}: {r}rem; /* {px}px at the chosen root */\n"
                                                   for m,r,px in expected) + "}\n"
            assert download(page, "Download CSS") == expected_css
            expect(page.get_by_role("list", name="Spacing tokens").get_by_role("listitem")).to_have_count(len(expected))
            field.fill("PRIVATE_B27_SPACINGinvalid")
            expect(button(page, "Download CSS")).to_be_disabled()
            button(page, "Build spacing scale").click()
            expect(page.get_by_role("alert")).to_contain_text("Each multiplier")
        assert not any("PRIVATE_B27" in unquote(combined) for url,data in outgoing for combined in [url + data])
        context.close()
        print(f"B27 practical: six guide flows at {width}, exact CSS/cron exports, stopwatch laps and pause, no private sentinel observed")
    browser.close()
