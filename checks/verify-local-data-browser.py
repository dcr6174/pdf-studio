"""Exercise actual local-data utilities, files and guide examples in Chromium."""
import json
import os
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
tools = {
    "link-tracking-cleaner": ("txt", "https://example.com/?sig=dummy", "signed or private"),
    "json-duplicate-key-audit": ("json", "{broken", "syntactically valid"),
    "json-lines-audit": ("json", "\ufeff{}", "byte order mark"),
    "json-structural-diff": ("json", "{}", "Separate two JSON"),
    "json-to-typescript": ("ts", '{"k":1,"k":2}', "Remove duplicate"),
    "webvtt-chapter-maker": ("vtt", "00:00:03\n00:00:02 | End", "first chapter"),
    "billable-session-summary": (
        "json", "2026-12-10 | 09:00 | 08:00 | Demo | 3", "same date",
    ),
}
forbidden_tokens = ["localPrivacyFixture40937", "مرحبا"]

def check_tracks(page, contents):
    return page.evaluate(
        """contents=>new Promise((resolve,reject)=>{
          const video=document.createElement('video'), elem=document.createElement('track');
          const url=URL.createObjectURL(new Blob([contents],{type:'text/vtt'}));
          function clean(){URL.revokeObjectURL(url);video.remove();}
          elem.kind='chapters';elem.src=url;
          const timer=setTimeout(()=>{clean();reject(Error('Track load timed out'));},3000);
          elem.onload=()=>{const cues=Array.from(elem.track.cues,c=>[c.startTime,c.endTime,c.getCueAsHTML().textContent]);
            clearTimeout(timer);clean();resolve(cues);};
          elem.onerror=()=>{clearTimeout(timer);clean();reject(Error('Chapter track not parsed'));};
          video.append(elem);document.body.append(video);elem.track.mode='hidden';
        })""", contents,
    )

with sync_playwright() as playwright:
    chromium = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                         args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (1366, 360):
        context = chromium.new_context(viewport={"width": width, "height": 820},
                                       has_touch=width < 700, accept_downloads=True)
        writes = []
        leaks = []

        def inspect(request):
            if request.method not in ("GET", "HEAD", "OPTIONS"):
                writes.append((request.method, request.url))
            if any(token in request.url or token in (request.post_data or "") for token in forbidden_tokens):
                leaks.append(request.url)

        context.on("request", inspect)
        context.route("**/*", lambda route: route.continue_()
                      if route.request.url.startswith((origin + "/", "blob:")) else route.abort())
        page = context.new_page()
        for slug, (ext, bad, error) in tools.items():
            tool_path = "/utilities/" + slug
            response = page.goto(origin + tool_path)
            assert response.status == 200, (slug, response.status)
            page.wait_for_load_state("networkidle")
            assert page.locator('link[rel="canonical"]').get_attribute("href") == "https://pdf-studio.in" + tool_path
            assert page.locator('meta[property="og:url"]').get_attribute("content") == "https://pdf-studio.in" + tool_path
            guide_links = page.get_by_role("navigation", name="Worked guides").get_by_role("link")
            assert guide_links.count() == 2
            paths = [link.get_attribute("href") for link in guide_links.all()]
            for path in paths:
                response = page.goto(origin + path)
                assert response.status == 200
                assert page.locator("article.utility-guide a").first.get_attribute("href") == tool_path
                assert page.locator('link[rel="canonical"]').get_attribute("href") == "https://pdf-studio.in" + path
                inputs = page.locator("article.utility-guide pre").all_text_contents()
                assert len(inputs) == 2
                page.goto(origin + tool_path)
                page.wait_for_load_state("networkidle")
                page.locator("#everyday-input").fill(inputs[0])
                page.get_by_role("button", name="Run tool", exact=True).click()
                output = page.locator("#everyday-output")
                expect(output).to_have_value(inputs[1])
                with page.expect_download() as downloaded:
                    page.get_by_role("button", name=("Download text" if ext == "txt" else "Download " + ext.upper()), exact=True).click()
                assert downloaded.value.suggested_filename == "pdf-studio-" + slug + "." + ext
                actual = Path(downloaded.value.path()).read_text()
                assert actual == inputs[1]
                if ext == "json":
                    assert isinstance(json.loads(actual), dict)
                if "literal-title-text" in path:
                    assert check_tracks(page, actual) == [[0, 7.625, "Setup & tools"], [7.625, 12.5, "Result <draft>"]]
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (slug, width)
            page.locator("#everyday-input").fill(bad)
            page.get_by_role("button", name="Run tool", exact=True).click()
            expect(page.get_by_role("alert")).to_contain_text(error)
            expect(page.get_by_role("button", name=("Download text" if ext == "txt" else "Download " + ext.upper()), exact=True)).to_be_disabled()
        page.goto(origin + "/utilities/json-lines-audit")
        page.wait_for_load_state("networkidle")
        source = b'{"value":"localPrivacyFixture40937"}\ntrue\n'
        with page.expect_file_chooser() as uploader:
            page.get_by_role("button", name="Open text file", exact=True).click()
        uploader.value.set_files({"name": "local.ndjson", "mimeType": "application/x-ndjson", "buffer": source})
        expect(page.locator("#everyday-input")).to_have_value(source.decode())
        page.get_by_role("button", name="Run tool", exact=True).click()
        expect(page.locator("#everyday-output")).to_have_value(re.compile(r'"validRecords": 2'))
        assert not any(token in page.locator("#everyday-output").input_value() for token in forbidden_tokens)
        assert not writes and not leaks, (writes, leaks)
        print(f"{width}px: 14 worked downloads, malformed input, local file chooser, private data, WebVTT parsed")
        context.close()
    chromium.close()
