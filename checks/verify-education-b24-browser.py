import json, os, subprocess, sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
origin=sys.argv[1].rstrip('/')
guides=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {educationB24Guides} from './lib/education-b24-guides.ts';console.log(JSON.stringify(educationB24Guides));"],text=True))
def receive(page,panel,text,name):
 with page.expect_download() as event:
  panel.get_by_role('button',name=text,exact=True).click()
 assert event.value.suggested_filename=='pdf-studio-'+name+'.txt'
 return Path(event.value.path()).read_text()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':820},has_touch=width<400,is_mobile=width<400,accept_downloads=True)
  page=ctx.new_page()
  page.clock.install()
  requests=[]
  page.on('request',lambda r:requests.append((r.url,r.post_data or '')))
  for i,g in enumerate(guides):
   guide='/utilities/guides/'+g['slug']
   tool='/utilities/'+g['tool']
   assert page.goto(origin+guide,timeout=50000).status==200
   expect(page.get_by_role('heading',name=g['title'],exact=True)).to_be_visible()
   expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://pdf-studio.in'+guide)
   page.locator('main a[href="'+tool+'"]').first.click()
   page.wait_for_url(origin+tool)
   panel=page.locator('.edu24')
   expect(panel).to_be_visible()
   expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://pdf-studio.in'+tool)
   def button(name):return panel.get_by_role('button',name=name,exact=True)
   def field(name):return panel.get_by_label(name,exact=True)
   if i<2:
    expect(button('Start test')).to_be_enabled()
    if i==1:
     field('Practice passage').fill('Pack six red boxes.')
     field('Time limit').select_option('15')
    button('Start test').click()
    field('Type the passage').fill('Clear notes make it easier to ' if i==0 else 'Pack six bed boxes.')
    if i==0:
     page.clock.fast_forward(19750)
     button('Finish early').click()
    else:
     page.clock.fast_forward(16000)
    expect(panel.get_by_role('status')).to_contain_text('Test complete')
    result=json.loads(receive(page,panel,'Download score','typing-result'))
    if i==0:
     assert (result['typed'],result['correct'],result['accuracy'])==(30,30,100), result
     assert 17<=result['netWpm']<=19 and result['netWpm']==result['rawWpm'], result
    else:
     assert result=={'typed':19,'correct':18,'mistakes':1,'seconds':15,'rawWpm':15.2,'netWpm':14.4,'accuracy':94.7},result
    field('Practice passage').fill(' ')
    button('Start test').click()
    expect(panel.get_by_role('alert')).to_contain_text('Enter a practice passage')
    field('Practice passage').fill('PRIVATE_B24_TYPING_SENTINEL')
    button('Start test').click()
    field('Type the passage').fill('PRIVATE_B24_TYPING_SENTINEL')
    button('Reset attempt').click()
    expect(field('Type the passage')).to_have_value('')
   elif i<4:
    if i==2:
     button('Try sample').click(); cases={'Asha','Dana','Mina','Noor'}
    else:
     field('Names, one per line').fill('Imani\nZoë\nArun'); cases={'Imani','Zoë','Arun'}
    for _ in cases:button('Pick a name').click()
    order=receive(page,panel,'Download pick order','volunteer-order').splitlines()
    assert set(order)==cases and len(order)==len(cases),order
    button('Pick a name').click()
    expect(panel.get_by_role('alert')).to_contain_text('Everyone has had a turn')
    button('Reset picks').click()
    expect(panel.get_by_role('status')).to_have_text('No one picked yet.')
    field('Names, one per line').fill('PRIVATE_B24_VOLUNTEER_SENTINEL\nTest')
    button('Pick a name').click()
    expect(panel.get_by_role('status')).to_contain_text('Picked:')
   else:
    if i==4:button('Try sample').click()
    else:
     field('Credits 1').fill('18');field('Grade points 1').fill('8.2')
     button('Add row').click()
     field('Credits 2').fill('22');field('Grade points 2').fill('9.1')
    button('Calculate GPA').click()
    result=json.loads(receive(page,panel,'Download calculation','weighted-gpa'))
    assert result==({'gpa':'8.89','credits':9,'weightedPoints':80,'scale':10,'count':3} if i==4 else {'gpa':'8.70','credits':40,'weightedPoints':347.8,'scale':10,'count':2}),result
    field('Grade points 1').fill('11')
    expect(button('Download calculation')).to_have_count(0)
    button('Calculate GPA').click()
    expect(panel.get_by_role('alert')).to_contain_text('exceed')
    field('Grade points 1').fill('9')
    button('Calculate GPA').click()
    expect(button('Download calculation')).to_be_enabled()
   assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
   assert not any('PRIVATE_B24_' in x for req in requests for x in req),requests
   print(width,g['slug'],'ok',flush=True)
  ctx.close()
 browser.close()
