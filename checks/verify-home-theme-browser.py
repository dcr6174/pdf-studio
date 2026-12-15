"""Verify homepage accent and appearance settings through actual controls.
Usage: CHROMIUM_PATH=/usr/bin/chromium python checks/verify-home-theme-browser.py [local URL]
"""
import os
import sys
from playwright.sync_api import expect, sync_playwright

ORIGIN = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173"
THEMES = {
    "Violet Dream": "#7045dc",
    "Ocean Breeze": "#1766d2",
    "Emerald Forest": "#087b4e",
    "Sunset Glow": "#bb4616",
    "Rose Petal": "#be355f",
    "Teal Lagoon": "#087e81",
    "Indigo Night": "#4b49bb",
    "Golden Hour": "#936500",
    "Slate Mist": "#586373",
    "Berry Blast": "#a12c9d",
}
STATE = """() => {
  const cs = (q,p) => getComputedStyle(document.querySelector(q))[p];
  const pixels = (value) => {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const context = c.getContext('2d');
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const lum = (color) => pixels(color).map(x => x / 255)
    .map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
    .reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
  const base = '.studio-shell.home-shell', accent = '.desk-hero-copy h1 em', button = '.hx-choose-pdf';
  const bg = 'backgroundColor', fg = 'color';
  const colors = {
    page: cs(base, bg),
    hero: cs('.desk-hero', bg),
    heading: cs(accent, fg),
    action: cs(button, bg),
    drop: cs('.desk-hero', bg),
    sponsorIcon: cs('.sponsor-invite>svg', bg),
    search: cs('.desk-search', bg),
    faq: cs('.home-faq', bg),
    footer: cs('.pdf-site-footer', bg),
  };
  const footer = document.querySelector('.pdf-site-footer');
  const group = '.footer-group';
  const footerRect = footer.getBoundingClientRect();
  const deskRect = document.querySelector('.desk-library').getBoundingClientRect();
  const targetHeights = [...footer.querySelectorAll('a,button,summary')]
    .filter(el => el.getBoundingClientRect().width > 0)
    .map(el => el.getBoundingClientRect().height);
  return {colors, footer: {
     // Measure the navigation separately from the wrapping directory badges.
     height: footer.querySelector('.footer-bottom').getBoundingClientRect().bottom - footerRect.top,
     badges: footer.querySelectorAll('.footer-featured a').length,
     aligned: Math.abs(footerRect.left - deskRect.left) <= 1 && Math.abs(footerRect.right - deskRect.right) <= 1,
     controls: footer.querySelectorAll('a,button').length,
     collapsed: footer.querySelectorAll('details:not([open])').length,
     targetMin: Math.min(...targetHeights),
     rounded: parseFloat(cs('.pdf-site-footer','borderTopLeftRadius')) >= 18
    }, contrast: {
     footerCardHeading: ratio(cs('.footer-group h2, .footer-group summary',fg), cs(group,bg)),
     footerCardLink: ratio(cs(group + ' a',fg), cs(group,bg)),
     footerLegal: ratio(cs('.footer-bottom',fg), colors.footer),
     action: ratio(cs(button, fg), colors.action),
     heading: ratio(colors.heading, colors.hero),
     privacy: ratio(cs('.desk-privacy', fg), colors.drop),
     verification: ratio(cs(".desk-assurances svg",fg), cs(".desk-assurances svg",bg)),
     categoryFilter: ratio(cs('.desk-catalog-filter select', fg), cs('.desk-catalog-filter select', bg)),
    }, overflow: document.documentElement.scrollWidth > innerWidth+1
  };
}"""


def test(browser, width):
    is_phone = width < 600
    page = browser.new_page(
        viewport={"width": width, "height": 900},
        is_mobile=is_phone, has_touch=is_phone, color_scheme="light", reduced_motion="reduce",
    )
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(ORIGIN.rstrip("/") + "/") else route.abort())
    page.goto(ORIGIN, wait_until="domcontentloaded")
    page.get_by_role("button", name="Close welcome").click()
    page.locator(".hx-choose-pdf").wait_for()
    expect(page.locator("html")).to_have_attribute("data-accent", "#7045dc", timeout=20000)
    palette = page.get_by_role("button", name="Color themes")
    colors = {}
    labels = THEMES.copy()
    if is_phone:
        labels = {name: THEMES[name] for name in ("Ocean Breeze", "Rose Petal")}
    for mode in ("light", "dark"):
        if mode == "dark":
            page.get_by_role("button", name="Switch to dark mode").click()
            expect(page.locator("html")).to_have_attribute("data-theme", "dark")

        palette.click()
        swatches = page.locator('.accent-swatches > *')
        expect(swatches.first).to_be_visible()
        assert swatches.count() == len(THEMES)+1
        for swatch in swatches.all():
            expect(swatch).to_be_in_viewport(ratio=0.99)
        for name, value in labels.items():
            page.get_by_role("button", name=name, exact=True).click()
            expect(page.locator("html")).to_have_attribute("data-accent", value)
            data = page.evaluate(STATE)
            assert not data["overflow"], (width, mode, name)
            footer = data["footer"]
            assert footer["aligned"] and footer["rounded"], (width, mode, name, footer)
            assert footer["badges"] == 3 and footer["controls"] == 22 + footer["badges"] and footer["collapsed"] == (4 if is_phone else 0) and footer["targetMin"] >= 44, (width, mode, name, footer)
            assert footer["height"] < (445 if is_phone else 360), (width, mode, name, footer)
            for role, ratio in data["contrast"].items():
                assert ratio >= 4.5, (width, mode, name, role, ratio)
            if (mode, name) in colors:
                assert colors[mode, name] == data["colors"]
            colors[mode, name] = data["colors"]
        selected = {prop: {colors[mode, label][prop] for label in labels} for prop in data["colors"]}
        assert all(len(values) == len(labels) for values in selected.values()), (width, mode, selected)
        palette.click()

    for name in labels:
        assert all(colors["light", name][key] != value for key, value in colors["dark", name].items())
    page.reload(wait_until="domcontentloaded")
    last_value = list(labels.values())[-1]
    expect(page.locator("html")).to_have_attribute("data-accent", last_value)
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    assert page.evaluate(STATE)["colors"] == colors["dark", list(labels)[-1]]
    print(f"PASS at {width}px: {len(labels)} real presets in both modes, all 9 surfaces, rounded compact footer aligned to desk, contrast and reload persistence.", flush=True)
    page.close()


with sync_playwright() as playground:
    browser = playground.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None, args=["--no-sandbox"])
    for width in (1440, 390, 320):
        test(browser, width)
    browser.close()
