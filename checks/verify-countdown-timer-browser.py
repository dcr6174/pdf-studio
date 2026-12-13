import os,sys
from datetime import datetime,timezone
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/')
route='/utilities/countdown-timer'
guides=('/utilities/guides/pause-a-short-desk-task-timer','/utilities/guides/add-time-to-a-one-off-countdown')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--mute-audio'])
 for width,theme in ((320,'dark'),(360,'light'),(1366,'light')):
  c=b.new_context(viewport={'width':width,'height':840},is_mobile=width<500,has_touch=width<500,color_scheme=theme,service_workers='block')
  req=[];errors=[]
  def guard(r):
   req.append((r.request.url,r.request.method,r.request.post_data_buffer))
   r.continue_() if r.request.url.startswith(base+'/') else r.abort()
  c.route('**/*',guard)
  c.add_init_script('''window.testBells=0;
    if(window.AudioContext){const original=AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator=function(){window.testBells++;return original.call(this);};}
    ''')
  p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
  p.clock.install(time=datetime(2026,12,13,7,tzinfo=timezone.utc))
  for i,g in enumerate(guides):
   assert p.goto(base+g,wait_until='domcontentloaded',timeout=60000).status==200
   p.locator(f'main a[href="{route}"]').first.click()
   p.wait_for_url(base+route)
   expect(p.locator(f'main a[href="{g}"]').first).to_be_visible()
   expect(p.get_by_role('heading',name='Countdown Timer',exact=True)).to_be_visible()
   display=p.get_by_role('timer',name='Time remaining',exact=True)
   state=p.get_by_role('region',name='Timer display').get_by_role('status')
   minutes=p.get_by_label('Minutes',exact=True)
   seconds=p.get_by_label('Seconds',exact=True)
   start=p.get_by_role('button',name='Start timer',exact=True)
   assert start.bounding_box()['height']>=44
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   if i==0:
    minutes.fill('99');seconds.fill('58');start.click()
    addition=p.get_by_role('button',name='Add 30 seconds',exact=True)
    expect(addition).to_be_disabled()
    p.clock.fast_forward(31000)
    expect(addition).to_be_enabled()
    p.get_by_role('button',name='Reset',exact=True).click()
   p.get_by_role('button',name='1 min',exact=True).click()
   expect(display).to_have_text('01:00')
   minutes.fill('0');seconds.fill('60')
   start.click()
   expect(p.get_by_role('alert')).to_contain_text('0–59 seconds')
   expect(state).to_have_text('Ready')
   seconds.fill('10' if i==0 else '3')
   if i:
    p.get_by_label('Play a sound at zero',exact=False).check()
   start.click()
   expect(state).to_have_text('Running')
   expect(minutes).to_be_disabled()
   if i==0:
    p.clock.run_for(3000)
   pause=p.get_by_role('button',name='Pause',exact=True)
   pause.click()
   expect(state).to_have_text('Paused')
   expect(display).to_have_text('00:07' if i==0 else '00:03')
   p.clock.run_for(3500)
   expect(display).to_have_text('00:07' if i==0 else '00:03')
   if i:
    p.get_by_role('button',name='Add 30 seconds',exact=True).click()
    expect(display).to_have_text('00:33')
    expect(state).to_have_text('Paused')
    if os.environ.get('TIMER_PROOF'):
     p.locator('.countdown-workspace').screenshot(path=str(Path(os.environ['TIMER_PROOF'])/f'countdown-{width}.png'))
   p.get_by_role('button',name='Resume',exact=True).click()
   p.clock.fast_forward(34000 if i else 8000)
   expect(state).to_have_text('Time is up.')
   expect(display).to_have_text('00:00')
   assert p.evaluate('window.testBells')==(1 if i else 0)
   p.clock.fast_forward(3000)
   assert p.evaluate('window.testBells')==(1 if i else 0)
   p.get_by_role('button',name='Reset',exact=True).click()
   expect(state).to_have_text('Ready')
   expect(display).to_have_text('00:03' if i else '00:10')
  assert not errors,errors
  assert all(method=='GET' and payload is None for _,method,payload in req),req
  print('Countdown Timer',width,theme,'both guides, pause/resume, +30 seconds, skipped ticks, one opt-in chime, invalid/reset, no write requests passed',flush=True)
  c.close()
 b.close()
