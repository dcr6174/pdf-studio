import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

base=sys.argv[1].rstrip('/')
route='/utilities/dice-roller'
guides=('/utilities/guides/roll-two-six-sided-dice-for-a-board-game','/utilities/guides/add-a-character-bonus-to-a-d20-roll')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width,theme in ((320,'dark'),(360,'light'),(1366,'light')):
        context=browser.new_context(viewport={'width':width,'height':840},is_mobile=width<500,has_touch=width<500,
                                    color_scheme=theme,service_workers='block')
        requests,errors=[],[]
        def intercept(r):
            requests.append((r.request.url,r.request.method,r.request.post_data_buffer))
            r.continue_() if r.request.url.startswith(base+'/') else r.abort()
        context.route('**/*',intercept)
        context.add_init_script('''window.diceTestWords=[];
        const real=Crypto.prototype.getRandomValues;
        Crypto.prototype.getRandomValues=function(a){
          if (a instanceof Uint32Array && a.length===1 && window.diceTestWords.length) {
            a[0]=window.diceTestWords.shift();return a;
          }
          return real.call(this,a);
        };''')
        page=context.new_page()
        page.on('pageerror',lambda err:errors.append(str(err)))
        for index,guide in enumerate(guides):
            assert page.goto(base+guide,wait_until='domcontentloaded',timeout=60000).status==200
            expect(page.locator(f'link[rel=canonical][href="https://pdf-studio.in{guide}"]')).to_have_count(1)
            page.locator(f'main a[href="{route}"]').first.click()
            page.wait_for_url(base+route)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            expect(page.locator(f'link[rel=canonical][href="https://pdf-studio.in{route}"]')).to_have_count(1)
            expect(page.locator('main h1')).to_have_text('Dice Roller & Coin Flip')
            workspace=page.locator('.tabletop-workspace')
            roll=workspace.get_by_role('button',name='Roll dice')
            count=workspace.get_by_label('Dice count')
            modifier=workspace.get_by_label('Modifier')
            alert=workspace.get_by_role('alert')
            status=workspace.get_by_role('status')
            history=workspace.locator('.tabletop-history li')
            assert roll.bounding_box()['height']>=44 and page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            if index==0:
                workspace.get_by_role('button',name='D6',exact=True).click()
                count.fill('21')
                roll.click()
                expect(alert).to_contain_text('1 to 20')
                expect(history).to_have_count(0)
                count.fill('2')
                page.evaluate('window.diceTestWords=[2,4,1,0xffffffff,3]')
                count.press('Enter')
                expect(status).to_have_text('2d6 total: 8. Dice: 3, 5.')
                expect(workspace.locator('.tabletop-faces li')).to_have_text(['3','5'])
                roll.click()
                expect(status).to_have_text('2d6 total: 6. Dice: 2, 4.')
                expect(history).to_have_text(['2d6 · 6','2d6 · 8'])
            else:
                workspace.get_by_role('button',name='D20',exact=True).click()
                modifier.fill('4')
                page.evaluate('window.diceTestWords=[16,0,1,0,0,0,0,0,0,0]')
                roll.click()
                expect(status).to_have_text('1d20 + 4 total: 21. Dice: 17.')
                assert workspace.locator('.tabletop-total').inner_text()=='21'
                modifier.fill('-2')
                roll.click()
                expect(status).to_have_text('1d20 − 2 total: -1. Dice: 1.')
                expect(history).to_have_text(['1d20 − 2 · -1','1d20 + 4 · 21'])
                if os.environ.get('DICE_PROOF'):
                    workspace.screenshot(path=str(Path(os.environ['DICE_PROOF'])/f'dice-{width}.png'))
                coin=workspace.get_by_role('button',name='Flip coin')
                coin.click()
                expect(status).to_have_text('Coin landed Tails.')
                expect(history.first).to_have_text('Coin · Tails')
                for _ in range(7): coin.click()
                expect(history).to_have_count(6)
                workspace.get_by_role('button',name='Clear history').click()
                expect(history).to_have_count(0)
                expect(status).to_have_text('Roll history cleared.')
                expect(workspace.get_by_text('Roll dice or flip a coin to see the result here.')).to_be_visible()
                # One actual Web Crypto roll: make sure the production entry point does not require a fixture.
                page.evaluate('window.diceTestWords=[]')
                roll.click()
                face=int(workspace.locator('.tabletop-faces li').inner_text())
                assert 1<=face<=20 and int(workspace.locator('.tabletop-total').inner_text())==face-2
            expect(alert).to_have_count(0)
        assert not errors,errors
        assert all(method=='GET' and data is None for _,method,data in requests),requests
        context.close()
        print(f'{width}px {theme}: both guides, faces and totals, keyboard, controls and no outgoing writes passed',flush=True)
    browser.close()
