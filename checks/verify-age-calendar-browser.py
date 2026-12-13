import os,sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/')
guide1='/utilities/guides/count-days-until-an-august-birthday'
guide2='/utilities/guides/compare-february-28-and-march-1-for-a-leap-birthday'
route='/utilities/age-calculator'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for width,theme,tz in ((320,'dark','Asia/Kolkata'),(360,'light','America/Los_Angeles'),(1366,'light','Pacific/Kiritimati')):
  c=b.new_context(viewport={'width':width,'height':900},is_mobile=width<500,has_touch=width<500,color_scheme=theme,timezone_id=tz,locale='en-GB',service_workers='block',permissions=['clipboard-read','clipboard-write'])
  requests=[];errors=[]
  def guard(r):
   requests.append((r.request.url,r.request.method,r.request.post_data_buffer))
   r.continue_() if r.request.url.startswith(base+'/') else r.abort()
  c.route('**/*',guard)
  page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  for guide,example in [(guide1,'Birthday planning'),(guide2,'Leap-day birthday')]:
   assert page.goto(base+guide,wait_until='networkidle').status==200
   page.locator(f'main a[href="{route}"]').first.click()
   page.wait_for_url(base+route)
   expect(page.get_by_text("Use Try sample above to load this example.",exact=True)).to_have_count(0)
   expect(page.get_by_role('heading',name='Age Calculator',exact=True)).to_be_visible()
   assert page.locator(f'main a[href="{guide}"]').count()>0
   birth=page.get_by_role('group',name='Date of birth',exact=True)
   check=page.get_by_role('group',name='Age on this date',exact=True)
   result=page.get_by_role('region',name='Age result')
   expect(result.get_by_text('Enter a birth date',exact=False)).to_be_visible()
   page.get_by_role('button',name=example,exact=True).click()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   if guide==guide1:
    expect(result.get_by_text('47 days',exact=False)).to_be_visible()
    expect(result.get_by_text('13,102 days since birth',exact=True)).to_be_visible()
    page.get_by_role('button',name='Copy age',exact=True).click()
    expect(result.get_by_text('Age copied.',exact=True)).to_be_visible()
    assert page.evaluate('navigator.clipboard.readText()').startswith('35 years, 10 months, 14 days')
    await_check=check.get_by_label('Year',exact=True)
    await_check.fill('1989')
    expect(page.get_by_role('alert')).to_contain_text('on or after')
    expect(result.get_by_role('button',name='Copy age')).to_have_count(0)
    check.get_by_role('button',name='Use today',exact=True).click()
    now=datetime.now(ZoneInfo(tz))
    expect(await_check).to_have_value(str(now.year))
    expect(check.get_by_label('Month',exact=True)).to_have_value(str(now.month).zfill(2))
    expect(check.get_by_label('Day',exact=True)).to_have_value(str(now.day).zfill(2))
   else:
    expect(result.get_by_text('Turns 21 in 1 day',exact=False)).to_be_visible()
    page.get_by_label('Non-leap-year birthday',exact=True).select_option('feb-28')
    expect(result.get_by_text('Birthday on this date',exact=True)).to_be_visible()
    expect(result.get_by_text('7,670 days since birth',exact=True)).to_be_visible()
    expect(result.get_by_role('button',name='Copy age')).to_be_visible()
    assert result.get_by_role('button',name='Copy age').bounding_box()['height']>=44
    if os.environ.get('AGE_PROOF'):
     result.screenshot(path=str(Path(os.environ['AGE_PROOF'])/f'age-{width}.png'))
    birth.get_by_label('Day',exact=True).fill('30')
    expect(page.get_by_role('alert')).to_contain_text('valid calendar dates')
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(birth.get_by_label('Year',exact=True)).to_have_value('')
   expect(result.get_by_text('Enter a birth date',exact=False)).to_be_visible()
  assert not errors,errors
  assert all(method=='GET' and data is None and all(x not in url for x in ['1990-08-17','2004-02-29','2025-02-28']) for url,method,data in requests),requests
  print('Age Calculator',width,theme,'both guides, invalid/reset, copy, local today, no date requests passed',flush=True)
  c.close()
 b.close()
