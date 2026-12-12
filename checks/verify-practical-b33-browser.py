import os,sys,json,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1]
p='critical-path-planner'
b='boolean-truth-table'
z='time-zone-availability-overlap'
cases=[
(p,'find-slack-in-a-two-branch-project','Task dependency rows','Plan dependencies','A | 2 | -\nB | 4 | A\nPRIVATE_SENTINEL | 3 | A\nD | 1 | B,PRIVATE_SENTINEL','A|1|B\nB|1|A',(7,1)),
(p,'find-two-critical-branches-before-handoff','Task dependency rows','Plan dependencies','E|2|C,D\nA|3|-\nB|2|-\nC|2|A\nD|3|B','A|1|-\nB|1|MISSING',(7,0)),
(b,'verify-exclusive-options-in-a-truth-table','Boolean expression','Build truth table','A XOR PRIVATE_33','A OR (B',[0,1,1,0]),
(b,'check-a-nested-boolean-rule-before-writing-code','Boolean expression','Build truth table','A AND (NOT B OR C)','A OR B OR C OR D OR E OR F OR G',[0,0,0,0,1,1,0,1]),
(z,'find-a-three-city-window-after-a-clock-change','Dated availability rows','Find overlap','PRIVATE_SENTINEL | America/New_York | 2026-03-09T09:00 | 2026-03-09T12:00\nLondon | Europe/London | 2026-03-09T13:00 | 2026-03-09T17:00\nKolkata | Asia/Kolkata | 2026-03-09T18:00 | 2026-03-09T21:00','NY|America/New_York|2026-03-08T02:30|2026-03-08T04:00\nU|UTC|2026-03-08T07:00|2026-03-08T08:00',(150,'2026-03-09T13:00Z','2026-03-09T15:30Z')),
(z,'compare-a-california-afternoon-with-tokyos-next-morning','Dated availability rows','Find overlap','LA | America/Los_Angeles | 2026-01-15T15:00 | 2026-01-15T18:00\nTokyo | Asia/Tokyo | 2026-01-16T08:00 | 2026-01-16T11:00','NY|America/New_York|2026-11-01T01:30|2026-11-01T03:00\nU|UTC|2026-11-01T07:00|2026-11-01T08:00',(180,'2026-01-15T23:00Z','2026-01-16T02:00Z')),
]
with sync_playwright() as play:
 browser=play.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':820},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
  seen=[]
  def observe(route):
   req=route.request
   seen.append((req.url,req.post_data or '',json.dumps(req.headers)))
   return route.continue_() if req.url.startswith(base+'/') else route.abort()
  ctx.route(re.compile(r'^https?://'),observe)
  page=ctx.new_page()
  for slug,guide,label,button,source,invalid,expected in cases:
   assert page.goto(base+'/utilities/guides/'+guide).ok
   link=page.locator(f'a[href="/utilities/{slug}"]').first
   expect(link).to_be_visible()
   if width==360: link.tap()
   else: link.focus();page.keyboard.press('Enter')
   page.wait_for_url(base+'/utilities/'+slug)
   page.wait_for_load_state('networkidle')
   field=page.get_by_label(label,exact=True)
   field.fill(invalid)
   expect(field).to_have_value(invalid)
   page.get_by_role('button',name=button,exact=True).click()
   expect(page.get_by_role('alert')).to_be_visible()
   expect(page.get_by_role('button',name='Download JSON')).to_have_count(0)
   field.fill(source)
   expect(field).to_have_value(source)
   if slug==b and width!=360: field.press('Enter')
   else: page.get_by_role('button',name=button,exact=True).click()
   expect(page.get_by_role('region',name='Results',exact=True)).to_be_visible()
   with page.expect_download() as d: page.get_by_role('button',name='Download JSON').click()
   value=json.loads(Path(d.value.path()).read_bytes())
   if slug==p: assert (value['duration'],max(x['slack'] for x in value['tasks']))==expected
   if slug==b: assert [v[-1] for v in value['rows']]==expected
   if slug==z: assert (value['minutes'],value['startUtc'],value['endUtc'])==expected
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(field).to_have_value('')
   expect(page.get_by_role('region',name='Results',exact=True)).to_have_count(0)
   print('PASS',width,guide,flush=True)
  assert not any('PRIVATE_SENTINEL' in field or 'PRIVATE_33' in field for q in seen for field in q)
  ctx.close()
 browser.close()
