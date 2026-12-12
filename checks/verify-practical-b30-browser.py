"""Open linked worked guides and exercise the real tools at desktop and mobile widths."""
import json, os, pathlib, sys
from playwright.sync_api import expect,sync_playwright
base=sys.argv[1].rstrip('/')
cases=[
 ('css-button-state-builder','build-solid-submit-button-and-hover',{'Button style':'solid','Text color':'#ffffff','Preview surface color':'#ffffff','Fill or border color':'#124078','Hover color':'#0e315d','Keyboard focus color':'#111111','Vertical padding (px)':'12','Horizontal padding (px)':'20','Corner radius (px)':'12'},'Normal contrast 10.34:1','#0e315d'),
 ('css-button-state-builder','preview-keyboard-focus-on-an-outline-button',{'Button style':'outline','Text color':'#111111','Preview surface color':'#ffffff','Fill or border color':'#111111','Hover color':'#ffee88','Keyboard focus color':'#111111','Vertical padding (px)':'8','Horizontal padding (px)':'16','Corner radius (px)':'8'},'Normal contrast 18.88:1','#ffee88'),
 ('ad-campaign-metrics','compare-click-cost-and-exposure-cost',{'Spend':'120.00','Impressions':'8000','Clicks':'160'},'Cost per thousand: 15.00',{'costPerThousand':'15.00','costPerClick':'0.75','clickThroughPercent':'2.00'}),
 ('ad-campaign-metrics','report-an-awareness-campaign-with-no-clicks',{'Spend':'35.00','Impressions':'7000','Clicks':'0'},'Unavailable (no clicks)',{'costPerThousand':'5.00','costPerClick':None,'clickThroughPercent':'0.00'}),
 ('sampling-without-replacement','count-exactly-one-marked-item-in-a-draw',{'Population':'12','Marked items':'3','Items drawn':'4','Matching rule':'exact','Target marked count':'1'},'28/55 (50.9091%)',('28/55','252','495')),
 ('sampling-without-replacement','check-at-least-two-marked-items-in-a-sample',{'Population':'20','Marked items':'5','Items drawn':'3','Matching rule':'at-least','Target marked count':'2'},'8/57 (14.0351%)',('8/57','160','1140')),
]
def run(page, tool, guide, fields, expected, output):
    route='/utilities/'+tool
    page.goto(base+'/utilities/guides/'+guide)
    page.locator('a[href="'+route+'"]').first.click()
    page.wait_for_url(base+route)
    submit=page.get_by_role('button', name='Build button' if isinstance(output,str) else 'Calculate',exact=True)
    def fill(name,value):
        field=page.get_by_label(name,exact=True)
        field.select_option(value) if name in ('Matching rule','Button style') else field.fill(value)
    for k,v in fields.items(): fill(k,v)
    key='Text color' if isinstance(output,str) else 'Impressions' if isinstance(output,dict) else 'Population'
    fill(key,'private-P30-AX19')
    submit.click()
    page.locator('.practical-b30 [role="alert"]').wait_for()
    fill(key,fields[key])
    submit.click()
    res=page.locator('.practical-b30 [role="status"]')
    res.wait_for()
    assert expected in res.inner_text(), res.inner_text()
    if isinstance(output,str):
        preview=page.get_by_role('button',name='Preview button',exact=True)
        page.get_by_role('button',name='Clear',exact=True).focus()
        page.keyboard.press('Tab')
        assert preview.evaluate('(e)=>e===document.activeElement && getComputedStyle(e).outlineWidth==="3px"')
        if page.viewport_size['width']>400:
            preview.hover()
            rgb=','.join(str(int(output[1+i:3+i],16)) for i in (0,2,4))
            expect(preview).to_have_css('background-color','rgb('+rgb.replace(',',', ')+')',timeout=3000)
    with page.expect_download() as got:
        page.get_by_role('button',name='Download CSS' if isinstance(output,str) else 'Download JSON',exact=True).click()
    body=pathlib.Path(got.value.path()).read_text()
    if isinstance(output,str):
        assert 'background-color: '+output+';' in body and ':focus-visible' in body and 'outline-offset: 3px;' in body
        assert ('background-color: transparent;' in body)==(fields['Button style']=='outline')
    else:
        j=json.loads(body)
        if isinstance(output,dict): assert j==output
        else: assert tuple(j[k] for k in ('fraction','favorable','total'))==output
    assert page.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
    assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
    page.get_by_role('button',name='Clear',exact=True).click()
    assert res.count()==0
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':820},has_touch=width==360,accept_downloads=True)
        observed=[]
        def route(r):
            req=r.request
            observed.append((req.url,req.post_data or '',json.dumps(req.headers)))
            r.continue_() if req.url.startswith(base+'/') else r.abort()
        ctx.route('**/*',route)
        for case in cases:
            page=ctx.new_page()
            run(page,*case)
            page.close()
            print(width,case[1],'PASS',flush=True)
        assert all('private-P30-AX19' not in '|'.join(x) for x in observed)
        ctx.close()
    browser.close()
