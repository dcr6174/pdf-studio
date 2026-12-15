"""Run with Python Playwright, CHROMIUM_PATH and a built Worker origin.
The browser owns its confirmation UI. Simulate the events around it, never a user decision on a real device.
"""
import os
import sys
from playwright.sync_api import sync_playwright, expect

origin = sys.argv[1].rstrip('/')
iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
mobile = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'
desktop = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36'
expect.set_options(timeout=15000)

setup = """
localStorage.setItem('pdf-studio-installed','yes');
window.calls = [];
window.offer = outcome => {
  const ev = new Event('beforeinstallprompt', {cancelable:true});
  let consumed = false;
  ev.userChoice = Promise.resolve({outcome});
  ev.prompt = () => {
    window.calls.push({outcome, active:navigator.userActivation.isActive, consumed});
    consumed = true;
    if (outcome === 'error') throw new Error('Prompt no longer available');
    return Promise.resolve();
  };
  window.dispatchEvent(ev);
  return ev.defaultPrevented;
};
"""


def visit(browser, width, ua, extra='', path='/sitemap'):
    p = browser.new_page(viewport={'width': width, 'height': 820}, user_agent=ua,
                         has_touch=width < 600, is_mobile=width < 600, reduced_motion='reduce')
    p.set_default_timeout(30000)
    p.route('https://**', lambda route: route.abort())
    p.add_init_script(setup + extra)
    p.goto(origin + path, wait_until='domcontentloaded', timeout=120000)
    p.wait_for_selector('html[data-ready]', timeout=90000)
    return p


def control(root):
    return root.get_by_role('button', name='Install PDF Studio', exact=True)


def fits(panel):
    expect(panel).to_be_visible()
    assert panel.evaluate("""e => {
      const r = e.getBoundingClientRect();
      return r.x>=-1 && r.right<=innerWidth+1 && r.top>=-1 && r.bottom<=innerHeight+1 && e.scrollWidth<=e.clientWidth+1;
    }"""), panel.bounding_box()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                                 args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width, ua, phrase in [(320, iphone, 'Add to Home Screen'), (390, mobile, 'browser menu'),
                              (1366, desktop, 'address bar'), (390, iphone+' Instagram', 'Safari'),
                              (1080, desktop+' Edg/140', 'Edge menu')]:
        p = visit(browser, width, ua)
        intro = p.locator('.map-intro')
        trigger = control(intro)
        expect(trigger).to_be_in_viewport()
        assert trigger.bounding_box()['height'] >= 44
        trigger.click()
        panel = intro.locator('.web-install-panel')
        expect(panel).to_contain_text(phrase)
        fits(panel)
        p.keyboard.press('Escape')
        expect(trigger).to_be_focused()
        expect(panel).to_have_count(0)
        trigger.click()
        assert p.evaluate("offer('dismissed')")
        panel.get_by_role('button', name='Install now').click()
        expect(intro.get_by_role('status')).to_have_text('Installation cancelled.')
        trigger.click()
        fits(panel)
        assert p.evaluate("offer('error')")
        panel.get_by_role('button', name='Install now').click()
        expect(panel).to_contain_text(phrase)
        panel.get_by_role('button', name='Close installation instructions').click()
        assert p.evaluate("offer('accepted')")
        trigger.click()
        expect(intro.get_by_role('status')).to_have_text('Installation requested.')
        assert p.evaluate('calls.map(c=>c.outcome)') == ['dismissed', 'error', 'accepted']
        assert p.evaluate('calls.every(c=>c.active && !c.consumed)')
        p.evaluate("dispatchEvent(new Event('appinstalled'))")
        expect(intro.get_by_role('status')).to_have_text('Installed')
        expect(trigger).to_have_count(0)
        if width == 1366:
            session = p.context.new_cdp_session(p)
            assert session.send('Page.getAppManifest')['errors'] == []
            errors = session.send('Page.getInstallabilityErrors')['installabilityErrors']
            assert not errors, errors
        print('PASS site map', width, phrase, 'fallback, focus, prompt lifecycle and confirmation')
        p.context.close()

    for width, ua in [(360, mobile), (1280, desktop)]:
        p = visit(browser, width, ua, """
          document.addEventListener('readystatechange', () => {
            if(document.readyState==='interactive') window.early = offer('dismissed');
          });
        """, '/')
        assert p.evaluate('early')
        opener = p.get_by_role('button', name='Open studio navigation')
        opener.click()
        drawer = p.get_by_role('dialog', name='Your studio')
        button = control(drawer)
        expect(button).to_be_in_viewport()
        button.click()
        expect(drawer.locator('.web-install-notice')).to_have_text('Installation cancelled.')
        button.click()
        fits(drawer.locator('.web-install-panel'))
        p.keyboard.press('Escape')
        expect(button).to_be_focused()
        p.keyboard.press('Escape')
        expect(opener).to_be_focused()
        assert p.evaluate("offer('accepted')")
        opener.click()
        button.click()
        assert p.evaluate('calls.map(c=>c.outcome)') == ['dismissed', 'accepted']
        print('PASS drawer', width, 'pre-hydration capture and prompt after reopening')
        p.context.close()

    p = visit(browser, 390, iphone, "Object.defineProperty(navigator, 'standalone', {value:true});")
    expect(control(p)).to_have_count(0)
    p.context.close()
    p = visit(browser, 1280, desktop, """
      Object.defineProperty(navigator, 'getInstalledRelatedApps', {value: async () =>
        [{platform:'webapp',url:location.origin+'/manifest.webmanifest'}]});
    """)
    expect(p.locator('.map-intro').get_by_role('status')).to_have_text('Installed')
    expect(control(p)).to_have_count(0)
    print('PASS standalone launch, installed identity and stale storage recovery')
    browser.close()
