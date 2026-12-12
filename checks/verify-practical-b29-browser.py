"""Check the 6 practical guide/tool flows at desktop and touch-mobile widths."""
import json
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

BASE=os.getenv('PDF_STUDIO_TEST_URL','http://localhost:45929').rstrip('/')
cases=[
 ('tiered-sales-commission','check-a-flat-commission-with-base-earnings'),
 ('tiered-sales-commission','compare-earnings-across-marginal-sales-tiers'),
 ('savings-goal-timeline','plan-monthly-deposits-to-reach-an-equipment-goal'),
 ('savings-goal-timeline','find-the-monthly-saving-needed-by-a-deadline'),
 ('touch-target-spacing-check','space-an-undersized-icon-away-from-a-larger-control'),
 ('touch-target-spacing-check','check-diagonal-neighbors-with-two-undersized-targets')
]
def field(p,name,value): p.get_by_label(name,exact=True).fill(str(value))
def btn(p,name): return p.get_by_role('button',name=name,exact=True)
def attempt(p,button): btn(p,button).click()
def expect_status(p,value): expect(p.locator('.p29 [role=status]')).to_contain_text(value)
def rect(p,n,x,y,w,h):
 for k,v in zip(('X','Y','Width','Height'),(x,y,w,h)): field(p,f'Target {n} {k}',v)
def calculated(p,k):
 if k<=1:
  field(p,'Sales','31929.63PRIVATE')
  attempt(p,'Calculate earnings')
  expect(p.locator('.p29 [role=alert]')).to_contain_text('Sales')
  field(p,'Sales','2450.50' if k==0 else '18000')
  field(p,'Base earnings',300 if k==0 else 900)
  if k==1:
   btn(p,'Add tier').click();btn(p,'Add tier').click()
   field(p,'Tier 1 cumulative sales limit',10000);field(p,'Tier 2 cumulative sales limit',15000)
   for i,r in enumerate((5,8,12)):field(p,f'Tier {i+1} rate (%)',r)
  else:
   field(p,'Tier 1 rate (%)','7.50')
  p.get_by_label('Tier 1 rate (%)',exact=True).press('Enter')
  expect_status(p,'183.79 · Combined earnings 483.79' if k==0 else '1260.00 · Combined earnings 2160.00')
 elif k<=3:
  field(p,'Goal amount','31929.63PRIVATE');field(p,'Saved now',0)
  attempt(p,'Calculate savings plan')
  expect(p.locator('.p29 [role=alert]')).to_contain_text('Goal')
  if k==2:
   field(p,'Goal amount',25000);field(p,'Saved now',7250);field(p,'Monthly addition',2900)
  else:
   p.get_by_label('Plan type').select_option('deposit')
   field(p,'Goal amount',12000);field(p,'Saved now',2000);field(p,'Months available',6)
  attempt(p,'Calculate savings plan')
  expect_status(p,'7 months · Monthly addition 2900.00' if k==2 else '6 months · Monthly addition 1666.67')
  expect(p.locator('.p29 [aria-label="Savings result"]')).to_contain_text('27550.00' if k==2 else '12000.02')
 else:
  field(p,'Target 1 X','31929.63PRIVATE');attempt(p,'Check spacing')
  expect(p.locator('.p29 [role=alert]')).to_contain_text('Target 1 x')
  rect(p,1,0,0,16 if k==4 else 18,16 if k==4 else 18)
  if k==4:
   rect(p,2,19,0,32,32);attempt(p,'Check spacing');expect_status(p,'1 overlaps · 0 touches')
   field(p,'Target 2 X',20);attempt(p,'Check spacing');expect_status(p,'0 overlaps · 1 touches')
   field(p,'Target 2 X',22)
  else:
   rect(p,2,20,20,18,18)
  attempt(p,'Check spacing');expect_status(p,'0 overlaps · 0 touches')
  expect(p.locator('.p29 [aria-label="Spacing results"]')).to_contain_text('2.00 CSS px' if k==4 else '4.28 CSS px')
def verify_download(p,k,tool):
 with p.expect_download() as got:btn(p,'Download result').click()
 d=got.value;assert d.suggested_filename=='pdf-studio-'+tool+'.json'
 with open(d.path()) as f: j=json.load(f)
 if k==0: assert (j['earned'],j['total'])==(18379,48379),j
 if k==1: assert (j['earned'],j['total'],[x['eligible'] for x in j['parts']])==(126000,216000,[1000000,500000,300000]),j
 if k==2: assert (j['months'],j['ending'],j['last'])==(7,2755000,35000),j
 if k==3: assert (j['contribution'],j['ending'],j['extra'])==(166667,1200002,2),j
 if k==4: assert len(j['pairs'])==1 and j['pairs'][0]['gap']==2,j
 if k==5: assert len(j['pairs'])==3 and all(x['state']=='Clear' for x in j['pairs']),j
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for w in (1366,360):
  c=b.new_context(viewport={'width':w,'height':870},is_mobile=(w==360),has_touch=(w==360),accept_downloads=True,service_workers='block')
  sent=[];base_host=urlsplit(BASE).netloc
  c.route('**/*', lambda route: route.continue_() if urlsplit(route.request.url).netloc==base_host else route.abort())
  c.on('request',lambda r:sent.append((r.url,r.method,r.post_data,r.headers)))
  for i,(tool,guide) in enumerate(cases):
   p=c.new_page()
   p.goto(BASE+'/utilities/guides/'+guide,wait_until='domcontentloaded')
   p.locator('a[href="/utilities/'+tool+'"]').first.click()
   expect(p.locator('.p29')).to_have_attribute('aria-busy','false')
   assert not p.evaluate('document.documentElement.scrollWidth > innerWidth')
   calculated(p,i); verify_download(p,i,tool)
   expect(p.locator('a[href="/utilities/guides/'+guide+'"]').first).to_be_attached()
   btn(p,'Clear').click();expect(btn(p,'Download result')).to_be_disabled()
   p.close()
  assert all(not any(s in str(a) for s in ('31929.63PRIVATE','2450.50','27550.00','1666.67')) for a in sent)
  assert all(row[2] is None for row in sent if urlsplit(row[0]).netloc!=base_host)
  print(f'All 6 Batch29 practical guide/output/invalid/recovery flows passed at {w}px')
  c.close()
 b.close()
