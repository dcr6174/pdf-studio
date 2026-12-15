"""Check discoverability and keyboard access with the built navigation and site map."""
import os,sys
from playwright.sync_api import sync_playwright,expect

url=sys.argv[1].rstrip("/")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (320,360,390,430,768,844,1024,1100,1280,1440,1920):
        page=browser.new_page(viewport={'width':width,'height':390 if width==844 else 860},is_mobile=width<=844,has_touch=width<=844,reduced_motion='reduce')
        page.set_default_timeout(14000)
        page.goto(url, wait_until='load')
        page.get_by_role("button", name="Close welcome").click()
        count=int(page.locator('#desk-results').get_attribute('data-catalog-size'))
        page.evaluate('async()=>{await document.fonts.ready;window.scrollTo(0,650);await new Promise(requestAnimationFrame)}')
        assert page.evaluate('scrollY > 300')
        header=page.locator('.studio-header.studio-shared')
        assert abs(header.bounding_box()['y'])<1,width
        assert header.evaluate("""h=>{
            let end=0;
            const items=[...h.querySelectorAll('.studio-wordmark,.studio-directory-control,.header-end,#studio-main-navigation')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>0).sort((a,b)=>a.x-b.x);
            return items.every(r=>{let start=end;end=r.right;return r.left>=start-1&&end<=innerWidth+1});
        }"""),width
        coffee=header.get_by_role('link',name='Buy me a coffee')
        expect(coffee).to_have_attribute('href','https://buymeacoffee.com/dcr6174')
        expect(coffee.locator('svg')).to_be_in_viewport()
        assert coffee.bounding_box()['height']>=44
        trigger=page.get_by_role('button',name='Open studio navigation')
        trigger.click()
        menu=page.get_by_role('dialog',name='Your studio')
        expect(menu).to_be_visible()
        expect(menu.get_by_role('link',name='My files',exact=True)).to_have_attribute('href','/#shelf')
        search=menu.get_by_role('searchbox',name='Find a tool')
        if width!=844 and menu.locator('.mobile-drawer-install button').count():
            menu.get_by_role('button',name='Install PDF Studio').click()
            expect(menu.locator('.install-help')).to_be_in_viewport()
            menu.get_by_role('button',name='Close installation instructions').click()
        search.fill('filename collision')
        expect(menu.locator('a[href="/utilities/filename-collision-audit"]')).to_be_visible()
        search.fill('csv chart')
        expect(menu.locator('a[href="/utilities/csv-chart"]')).to_be_visible()
        menu.get_by_role('button', name='Clear tool search').click()
        expect(search).to_be_focused()
        page.keyboard.press('Escape')
        expect(trigger).to_be_focused()
        trigger.click()
        expect(menu.locator('.drawer-map')).to_be_in_viewport()
        menu.get_by_role('link',name='Site map').click()
        page.wait_for_url('**/sitemap')
        expect(page.locator('.map-links a')).to_have_count(count)
        expect(page.locator('.map-groups summary')).to_have_count(8)
        group=page.locator(".map-groups details").filter(has_text="Everyday utilities").first
        group.locator('summary').click()
        group.get_by_role('button',name='C',exact=True).click()
        assert group.locator('.map-links a').count()>0
        assert all(t.lower().startswith("c") for t in group.locator('.map-links a').all_text_contents())
        field=page.get_by_role('searchbox',name='Search site map')
        field.fill('edit pdf text')
        expect(page.locator('.map-links a[href="/tools/edit-pdf-text"]')).to_be_visible()
        field.fill('no-such-tool-zzq')
        expect(page.locator('.studio-map [role=status]')).to_contain_text('No matches')
        page.locator('.map-search button').click()
        expect(field).to_be_focused()
        expect(page.locator('.map-links a')).to_have_count(count)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),width
        print('PASS',width,count,flush=True)
        page.context.close()
    browser.close()
