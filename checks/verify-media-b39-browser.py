"""Follow each B39 media guide through the actual local picker on desktop and touch."""
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'public/samples/media-b39'
CASES = [
    ('srt-hold-short-cues', 'give-a-brief-srt-greeting-more-reading-time', 'greeting-track.srt', 'hold'),
    ('srt-hold-short-cues', 'protect-caption-spacing-in-a-dense-bilingual-edit', 'dense-bilingual-track.srt', 'tight'),
    ('csv-chapters-to-ffmetadata', 'create-adjacent-chapters-for-a-recorded-lesson', 'lesson-chapters.csv', 'lessons'),
    ('csv-chapters-to-ffmetadata', 'preserve-gaps-and-literal-characters-in-chapter-titles', 'interview-chapters.csv', 'interview'),
    ('wav-stereo-delay-estimate', 'find-a-delayed-right-channel-before-mono-fold-down', 'right-delayed-test.wav', 'right'),
    ('wav-stereo-delay-estimate', 'separate-channel-delay-from-inverted-polarity', 'left-delayed-inverted.wav', 'left'),
]
LABELS = {
    '.srt': ('Extend short cues', 'Download SRT', 'pdf-studio-srt-longer-holds.srt', 'application/x-subrip'),
    '.csv': ('Create chapter metadata', 'Download FFmetadata', 'pdf-studio-chapters.ffmeta', 'text/csv'),
    '.wav': ('Estimate channel delay', 'Download JSON report', 'pdf-studio-stereo-delay.json', 'audio/wav'),
}
SETTINGS = {
    'hold': {'Target duration (ms)': '800', 'Gap to keep (ms)': '100', 'Video end (ms)': '3000'},
    'tight': {'Target duration (ms)': '900', 'Gap to keep (ms)': '200', 'Video end (ms)': '1400'},
    'right': {'Window start (ms)': '100', 'Search plus or minus (ms)': '10'},
    'left': {'Window start (ms)': '100', 'Search plus or minus (ms)': '10'},
}


def verify(data, kind, original):
    match kind:
        case 'hold':
            assert data == original.decode().replace('00:00:00,420', '00:00:00,900')
        case 'tight':
            assert data == original.decode().replace('00:00:00,650', '00:00:00,800').replace('00:00:01,280', '00:00:01,400')
        case 'lessons':
            assert data == ';FFMETADATA1\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=12501\ntitle=Introduction\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=12501\nEND=28000\ntitle=Practice\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=28000\nEND=45200\ntitle=Review\n'
        case 'interview':
            assert data == ';FFMETADATA1\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=400\nEND=10000\ntitle=Q \\#1, setup\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=12000\nEND=25999\ntitle=తెలుగు \\= take\\; C:\\\\Audio\n'
        case _:
            r = json.loads(data)
            assert (r['lagFrames'], r['delayMs'], r['laterChannel'], r['polarity'], r['reason']) == ((24, 3, 'Right', 'Same', None) if kind == 'right' else (-80, -5, 'Left', 'Inverted', None))
            assert 'b39-media-private' not in data


origin = sys.argv[1].rstrip('/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
    for width in (1366, 360):
        mobile = width == 360
        visit = browser.new_context(viewport={'width': width, 'height': 840}, is_mobile=mobile, has_touch=mobile, accept_downloads=True, service_workers='block')
        page = visit.new_page()
        page.set_default_timeout(15000)
        leaks = []

        def tap(control):
            if mobile:
                control.tap()
            else:
                control.click()

        def guard(route):
            req = route.request
            safe = urlsplit(req.url).netloc == urlsplit(origin).netloc
            signature = unquote(req.url + str(req.headers) + (req.post_data or '')).lower()
            if any(x in signature for x in ['b39-media-private','తెలుగు','a short greeting','q #1, setup']):
                leaks.append('private filename or payload in request')
            if not safe:
                if not re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+',req.url):
                    leaks.append('unexpected external request '+req.url)
                return route.abort()
            return route.continue_()

        visit.route('**/*', guard)
        for tool, slug, filename, kind in CASES:
            guide = '/utilities/guides/'+slug
            tool_path = '/utilities/'+tool
            ext = Path(filename).suffix
            run, download, expected_filename, mime = LABELS[ext]
            response = page.goto(origin+guide, timeout=90000)
            assert response and response.status == 200
            with page.expect_download() as sample:
                tap(page.locator(f'a[download][href="/samples/media-b39/{filename}"]'))
            original = Path(sample.value.path()).read_bytes()
            assert original == (ASSETS/filename).read_bytes()
            tap(page.locator(f'main a[href="{tool_path}"]').first)
            page.wait_for_url(origin+tool_path)
            page.wait_for_load_state('networkidle')
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            pick = page.locator('input[type=file]').first
            assert ext in pick.get_attribute('accept')
            result = page.get_by_role('textbox', name='Result', exact=True)
            go = page.get_by_role('button', name=run, exact=True)
            save = page.get_by_role('button', name=download, exact=True)

            def pick_file(data):
                pick.set_input_files({'name': 'b39-media-private'+ext, 'mimeType': mime, 'buffer': data})

            def finish():
                pick_file(original)
                for label, value in SETTINGS.get(kind, {}).items():
                    page.get_by_label(label, exact=True).fill(value)
                tap(go)
                expect(result).not_to_have_value('')
                with page.expect_download() as out:
                    tap(save)
                assert out.value.suggested_filename == expected_filename
                verify(Path(out.value.path()).read_text(encoding='utf-8'), kind, original)

            tap(page.get_by_role('button', name='Try sample', exact=True))
            expect(result).not_to_have_value('')
            tap(page.get_by_role('button', name='Clear', exact=True))
            expect(result).to_have_value('')
            finish()
            pick_file(b'not a valid file')
            expect(result).to_have_value('')
            tap(go)
            expect(page.get_by_role('alert')).to_be_visible()
            expect(save).to_be_disabled()
            finish()
            assert not leaks, leaks
            print('B39 MEDIA PASS', width, slug, flush=True)
        visit.close()
    browser.close()
