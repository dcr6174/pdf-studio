import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/')
route='/utilities/webcam-test'
guide1='/utilities/guides/verify-a-webcam-picture-before-a-call'
guide2='/utilities/guides/recover-from-a-blocked-camera-preview'
instrument="""() => {
 const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
 window.cameraRequests = [];
 window.cameraStreams = [];
 window.cameraPaused = false;
 navigator.mediaDevices.getUserMedia = async constraints => {
   window.cameraRequests.push(constraints);
   if (window.denyCamera) throw new DOMException('Browser denied camera', 'NotAllowedError');
   if (window.cameraPaused) await new Promise(r => { window.resumeCamera = r });
   const stream = await original(constraints);
   window.cameraStreams.push(stream);
   return stream;
 };
}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 for width,theme in ((320,'dark'),(360,'light'),(1366,'light')):
  c=b.new_context(viewport={'width':width,'height':900},is_mobile=width<500,has_touch=width<500,color_scheme=theme,service_workers='block')
  c.grant_permissions(['camera'],origin=base)
  c.add_init_script(script=f'({instrument})()')
  requests=[];errors=[]
  def network(r):
   requests.append((r.request.url,r.request.method,r.request.post_data_buffer))
   r.continue_() if r.request.url.startswith(base+'/') else r.abort()
  c.route('**/*',network)
  page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  for guide in (guide1,guide2):
   assert page.goto(base+guide,wait_until='domcontentloaded',timeout=60000).status==200
   page.locator(f'main a[href="{route}"]').first.click()
   page.wait_for_url(base+route)
   expect(page.get_by_text("Use Try sample above to load this example.",exact=True)).to_have_count(0)
   area=page.get_by_role('region',name='Camera preview',exact=True)
   start=area.get_by_role('button',name='Start camera',exact=True)
   stop=area.get_by_role('button',name='Stop camera',exact=True)
   feed=page.get_by_role('region',name='Camera feed')
   expect(page.get_by_role('heading',name='Webcam Test',exact=True)).to_be_visible()
   expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
   expect(start).to_be_visible()
   assert start.bounding_box()['height']>=44
   assert page.evaluate('!window.cameraRequests.length && document.documentElement.scrollWidth<=innerWidth+1')
   if guide==guide2:
    page.evaluate('window.denyCamera=true')
    start.click()
    expect(area.get_by_role('alert')).to_contain_text('Camera access was blocked')
    assert page.evaluate('window.cameraStreams.length===0')
    expect(feed.get_by_text('—',exact=True)).to_have_count(4)
    page.evaluate('window.denyCamera=false; window.cameraPaused=true')
    start.click()
    area.get_by_role('button',name='Cancel',exact=True).click()
    page.wait_for_function('() => window.resumeCamera !== undefined')
    page.evaluate('window.cameraPaused=false; window.resumeCamera()')
    page.wait_for_function('() => window.cameraStreams.length===1 && window.cameraStreams[0].getTracks()[0].readyState==="ended"')
    expect(area.get_by_role('status')).to_have_text('Camera is off.')
   start.click()
   expect(stop).to_be_visible(timeout=15000)
   expect(feed.get_by_text('640 × 480 px',exact=True)).to_be_visible()
   expect(feed.get_by_text('4:3',exact=True)).to_be_visible()
   expect(feed.get_by_text('0.31 MP',exact=True)).to_be_visible()
   fps=page.evaluate('window.cameraStreams.at(-1).getVideoTracks()[0].getSettings().frameRate')
   assert fps>0
   expect(feed.get_by_text(f'{fps:g} fps',exact=True)).to_be_visible()
   assert page.evaluate('window.cameraRequests.every(o=>o.audio===false) && window.cameraStreams.at(-1).getAudioTracks().length===0')
   assert page.evaluate('document.querySelector(".webcam-screen video").currentTime>=0')
   page.wait_for_function('() => document.querySelector(".webcam-screen video").currentTime>0')
   assert stop.bounding_box()['height']>=44
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   if guide==guide1:
    page.locator('summary',has_text='Camera options').click()
    page.get_by_label('Mirror preview').check()
    assert page.locator('video').evaluate('v=>getComputedStyle(v).transform.startsWith("matrix(-1")')
    if os.environ.get('CAMERA_PROOF'):
     page.locator('.webcam-test').screenshot(path=str(Path(os.environ['CAMERA_PROOF'])/f'webcam-{width}.png'), animations='disabled')
    stop.click()
   else:
    # Trigger the same lifecycle event the browser sends on leaving the page.
    page.evaluate('window.dispatchEvent(new PageTransitionEvent("pagehide"))')
   expect(area.get_by_role('status')).to_have_text('Camera is off.')
   expect(feed.get_by_text('—',exact=True)).to_have_count(4)
   assert page.evaluate('window.cameraStreams.every(s=>s.getTracks().every(t=>t.readyState==="ended")) && document.querySelector(".webcam-screen video").srcObject===null')
  assert not errors,errors
  assert all(method=='GET' and data is None for url,method,data in requests),requests
  print('Webcam Test',width,theme,'both guides, preview frames/metrics, recovery from denial, cancel race, no audio and track shutdown passed',flush=True)
  c.close()
 b.close()
