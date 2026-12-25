#!/usr/bin/env python3
"""Analytics must stay off until the visitor accepts, and stay off after a decline.

A consent gate that silently starts loading GTM, GA or Clarity before the choice
is worse than no gate: the privacy copy says analytics follow consent, and a
regression here is invisible in the UI. This drives the real prompt at two widths.

Usage: verify-analytics-consent-browser.py <site-url>
Environment: CHROMIUM_PATH, PAGE_BUDGET_MS (default 30000)
"""
import os
import sys

from playwright.sync_api import sync_playwright

SITE = (sys.argv[1] if len(sys.argv) > 1 else 'https://pdf-studio.in').rstrip('/')
BUDGET = int(os.environ.get('PAGE_BUDGET_MS', '30000'))
CHROMIUM = os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium')
ANALYTICS = ('googletagmanager.com', 'google-analytics.com', 'clarity.ms', 'c.bing.com')
# Cloudflare's own edge beacon is not the site's analytics and is blocked by the
# strict policy on /read; it is not part of this gate.
IGNORED = ('cloudflareinsights.com',)
# Cloudflare's Google Tag Gateway probes the container with ?gtg_health=1 before
# any page code runs, on every page including the two whose CSP forbids it. That
# is a zone setting, not our gate, so it is excluded here and tracked separately;
# every other GTM, GA and Clarity request is still caught.
EDGE_PROBE = 'gtg_health=1'


def fail(message):
    print('FAIL: ' + message)
    sys.exit(1)


def watched(page):
    seen = []

    def record(request):
        url = request.url
        if EDGE_PROBE in url:
            return
        if any(host in url for host in ANALYTICS) and not any(host in url for host in IGNORED):
            seen.append(url)

    page.on('request', record)
    return seen


def open_page(browser, width, path):
    context = browser.new_context(viewport={'width': width, 'height': 900},
                                  is_mobile=width < 600, has_touch=width < 600)
    page = context.new_page()
    page.set_default_timeout(BUDGET)
    seen = watched(page)
    page.goto(SITE + path, wait_until='load')
    page.wait_for_timeout(3500)
    return context, page, seen


def controls(page):
    return page.evaluate("""() => {
      const wanted = /^(accept|decline)$/i;
      return [...document.querySelectorAll('button, a')]
        .filter(el => el.offsetParent !== null && wanted.test((el.innerText || '').trim()))
        .map(el => (el.innerText || '').trim());
    }""")


def click(page, label):
    clicked = page.evaluate("""(label) => {
      const match = [...document.querySelectorAll('button, a')]
        .filter(el => el.offsetParent !== null && (el.innerText || '').trim().toLowerCase() === label);
      if (!match.length) return 0;
      match[match.length - 1].click();
      return 1;
    }""", label)
    if not clicked:
        fail('no "' + label + '" control to click')


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROMIUM, headless=True,
                                args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width in (1360, 390):
        context, page, seen = open_page(browser, width, '/')
        if seen:
            fail('analytics fired before consent at ' + str(width) + ': ' + seen[0])
        labels = [label.lower() for label in controls(page)]
        if 'accept' not in labels or 'decline' not in labels:
            fail('the consent prompt at ' + str(width) + ' does not offer both Accept and Decline; saw ' + str(labels))
        click(page, 'decline')
        page.wait_for_timeout(3000)
        if seen:
            fail('analytics fired after declining at ' + str(width) + ': ' + seen[0])
        # Same context, so the stored choice is what a returning visitor has.
        seen.clear()
        page.reload(wait_until='load')
        page.wait_for_timeout(3000)
        if controls(page):
            fail('the prompt reappeared after a decline at ' + str(width))
        if seen:
            fail('analytics fired on a later visit after declining at ' + str(width) + ': ' + seen[0])
        context.close()

        context, page, seen = open_page(browser, width, '/tools/merge-pdf')
        if seen:
            fail('analytics fired before consent on a tool page at ' + str(width) + ': ' + seen[0])
        context.close()

    browser.close()

print('PASS: no analytics before consent, Decline keeps them off across visits, and the prompt offers both choices at 1360 and 390.')
