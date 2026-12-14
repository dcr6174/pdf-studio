"""Exercise a simulated Android bridge and report resource loads on the production build."""
import base64
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

origin = sys.argv[1].rstrip("/")
marker = 'local-marker-9236'
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    directory = Path(tmp)
    source = directory / (marker + '.wav')
    subprocess.check_call(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'sine=f=660:d=2', source])
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    requests, errors = [], []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('request', lambda req: requests.append((req.url, req.method)))
    page.add_init_script("""window.saved = [];
      window.Capacitor = { isNativePlatform: () => true, Plugins: {
        NativeFiles: { saveToDownloads: async ({name, data}) => window.saved.push({name, data}) }
      }};""")
    for index in range(2):
        requests.clear()
        start = time.monotonic()
        page.goto(origin + "/convert", wait_until="domcontentloaded", timeout=120000)
        page.wait_for_selector('html[data-ready]', timeout=120000)
        ready = time.monotonic() - start
        before = page.evaluate("""() => performance.getEntriesByType('resource')
          .map(r => [r.name, r.transferSize, r.encodedBodySize])""")
        assert not any(any(term in url for term in ('/vendor/transcode-', 'heic.worker-', 'workshop.worker-'))
                       for url, _ in requests)
        print("Initial load", index+1, round(ready, 2), "s",
              {ext: sum(size for url, size, _ in before if urlsplit(url).path.endswith(ext))
               for ext in ('.js', '.css')}, "transfer bytes")
        ui = page.locator('.uc')
        ui.locator('input[type=file]').set_input_files(source)
        ui.locator('.uc-row').wait_for()
        ui.locator('.uc-summary .uc-select').first.click()
        ui.locator('[data-format="mp3"]').first.click()
        assert not any('/vendor/transcode-' in url for url, _ in requests)
        start = time.monotonic()
        ui.locator('.uc-actions .uc-primary').first.click()
        ui.locator('.uc-done, .uc-error').first.wait_for(timeout=120000)
        assert not ui.locator('.uc-error').count(), ui.locator('.uc-row').inner_text()
        print("MP3 elapsed", round(time.monotonic()-start, 2), "s")
        ui.locator('.uc-download').first.click()
        ui.get_by_text("Saved to Downloads.", exact=True).wait_for()
        assert page.evaluate("window.saved.length") == 1
        saved = page.evaluate("window.saved[0]")
        assert saved['name'].endswith('.mp3') and 'pdf-studio' in saved['name']
        out = directory / 'received.mp3'
        out.write_bytes(base64.b64decode(saved['data'], validate=True))
        samples = subprocess.check_output(['ffmpeg', '-v', 'error', '-xerror', '-i', out, '-ac', '1',
                                           '-ar', '8000', '-f', 's16le', '-'])
        assert abs(len(samples)-32000) < 1000 and any(samples)
        assert all(marker not in url and method == "GET" for url, method in requests)
        assert not errors, errors
        print("PASS native save test double", out.stat().st_size, "bytes")
    browser.close()
