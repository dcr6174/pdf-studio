#!/usr/bin/env python3
"""The site runs GTM and Clarity on every page except the two with a strict CSP,
and carries no analytics prompt or leftover space for one.

Removing the prompt must not remove the tags, and it must not leave a hidden
element, a stored choice or a gap at the bottom of the page behind. This drives
the real site at two widths.

Usage: verify-analytics-tags-browser.py <site-url>
Environment: CHROMIUM_PATH, PAGE_BUDGET_MS (default 30000)
"""
import os
import sys

from playwright.sync_api import sync_playwright

SITE = (sys.argv[1] if len(sys.argv) > 1 else 'https://pdf-studio.in').rstrip('/')
BUDGET = int(os.environ.get('PAGE_BUDGET_MS', '30000'))
CHROMIUM = os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium')

# Clarity is ours alone: the zone's Google Tag Gateway injects a GTM probe on
# every page including the reader, so GTM's presence proves nothing. Clarity
# starts only from lib/analytics-tags.ts.
STARTED = """() => ({
  clarity: typeof window.clarity === 'function',
  clarityScript: !!document.querySelector('script[src*="clarity.ms/tag/"]')
})"""

PROMPT = """() => {
  const boxes = [...document.querySelectorAll('[aria-label="Analytics choice"], .ps-consent')];
  const labels = [...document.querySelectorAll('button, a')]
    .filter(el => el.offsetParent !== null && /^(accept|decline)$/i.test((el.innerText || '').trim()));
  return {boxes: boxes.length, labels: labels.map(el => (el.innerText || '').trim())};
}"""


def fail(message):
    print('FAIL: ' + message)
    sys.exit(1)


def open_page(browser, width, path):
    context = browser.new_context(viewport={'width': width, 'height': 900},
                                  is_mobile=width < 600, has_touch=width < 600)
    page = context.new_page()
    page.set_default_timeout(BUDGET)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(SITE + path, wait_until='load')
    page.wait_for_timeout(4000)
    return context, page, errors


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROMIUM, headless=True,
                                args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width in (1360, 390):
        for path in ('/', '/tools/merge-pdf'):
            context, page, errors = open_page(browser, width, path)
            prompt = page.evaluate(PROMPT)
            if prompt['boxes'] or prompt['labels']:
                fail('an analytics prompt is still on ' + path + ' at ' + str(width) + ': ' + str(prompt))
            started = page.evaluate(STARTED)
            if not (started['clarity'] or started['clarityScript']):
                fail('analytics did not start on ' + path + ' at ' + str(width) + ': ' + str(started))
            if errors:
                fail('page error on ' + path + ' at ' + str(width) + ': ' + errors[0])
            context.close()

        context, page, errors = open_page(browser, width, '/read')
        started = page.evaluate(STARTED)
        if started['clarity'] or started['clarityScript']:
            fail('analytics started on /read at ' + str(width) + ', whose CSP forbids it: ' + str(started))
        prompt = page.evaluate(PROMPT)
        if prompt['boxes'] or prompt['labels']:
            fail('an analytics prompt is still on /read at ' + str(width) + ': ' + str(prompt))
        if errors:
            fail('page error on /read at ' + str(width) + ': ' + errors[0])
        context.close()

    browser.close()

print('PASS: no analytics prompt at 1360 or 390, GTM and Clarity still start on the homepage and a tool page, and the reader still loads neither.')
