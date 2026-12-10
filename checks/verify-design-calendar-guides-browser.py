"""Check actual guide navigation and worked examples in the production build."""
import os
import sys
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (360, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 800}, is_mobile=width < 400, has_touch=width < 400)
        for slug, fields, result, guide in [
            ('hsl-to-hex', {'Hue (degrees)': '240', 'Saturation (%)': '100', 'Lightness (%)': '50'}, '#0000ff', 'Set a blue fallback for an older style system'),
            ('add-calendar-months', {'Start date': '2028-01-31', 'Months to add': '1'}, '2028-02-29', 'Bring January 31 forward by one calendar month'),
        ]:
            assert page.goto(origin + '/utilities/' + slug).status == 200
            page.wait_for_load_state('networkidle')
            tool_link = page.get_by_role('navigation', name='Worked guides')
            expect(tool_link.get_by_role('link')).to_have_count(2)
            for label, value in fields.items():
                page.get_by_label(label, exact=True).fill(value)
            page.get_by_role('button', name='Run tool', exact=True).click()
            expect(page.get_by_role('textbox', name='Result', exact=True)).to_have_value(result)
            target = tool_link.get_by_role('link', name=guide)
            href = target.get_attribute('href')
            assert href.startswith('/utilities/guides/')
            target.click()
            expect(page.locator('h1')).to_have_text(guide)
            expect(page.locator('.utility-guide pre').last).to_have_text(result)
            expect(page.locator('link[rel=canonical]')).to_have_attribute('href', 'https://pdf-studio.in' + href)
            back = page.locator(f'.utility-guide a[href="/utilities/{slug}"]')
            expect(back).to_be_visible()
            other = page.locator('.utility-guide a[href^="/utilities/guides/"]')
            other.click()
            expect(page.locator(f'.utility-guide a[href="/utilities/{slug}"]')).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        page.close()
    browser.close()
print('PASS: two design/date workflows and both guides at 360 px and 1280 px.')
