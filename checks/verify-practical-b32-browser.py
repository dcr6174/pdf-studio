"""Run six guide-to-tool workflows against a built Worker, BASE and CHROMIUM."""
import json, os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
base=(os.getenv('BASE') or os.getenv('BASE_URL') or 'http://127.0.0.1:8787').rstrip('/')
chrome=os.getenv('CHROMIUM') or os.getenv('CHROMIUM_PATH')
timeline='css-keyframe-timeline'
polygon='coordinate-polygon-measurements'
contrast='translucent-text-contrast'
cases=[
 (timeline,'build-a-short-fade-with-an-early-peak','Build timeline',{'Keyframe rows':'0, 0, 0, 1\n30, 1, 0, 1\n100, 0, 0, 1','Duration (ms)':'1000'},[(15,.5,0,1),(65,.5,0,1)]),
 (timeline,'settle-a-moving-tile-without-more-translation','Build timeline',{'Keyframe rows':'0, 1, -20, 1\n50, 1, 20, 1.5\n100, 1, 20, 1','Duration (ms)':'1500'},[(25,1,0,1.25),(75,1,20,1.25)]),
 (polygon,'measure-a-right-triangle-pattern','Measure polygon',{'Polygon vertices':'0,0\n6,0\n0,3'},{'area':'9','centroid':['2','1'],'perimeter':15.708204}),
 (polygon,'measure-an-l-shaped-layout-outline','Measure polygon',{'Polygon vertices':'0,0\n5,0\n5,2\n2,2\n2,5\n0,5'},{'area':'16','centroid':['31/16','31/16'],'perimeter':20}),
 (contrast,'check-muted-black-text-on-white','Check contrast',{'Foreground (#RRGGBBAA)':'#00000055','First backdrop (#RRGGBB)':'#ffffff'},[{'backdrop':'#ffffff','composite':'#aaaaaa','ratio':2.323123}]),
 (contrast,'compare-the-same-translucent-white-on-two-dark-surfaces','Check contrast',{'Foreground (#RRGGBBAA)':'#ffffffaa','First backdrop (#RRGGBB)':'#000000','Second backdrop (optional)':'#333333'},[{'backdrop':'#000000','composite':'#aaaaaa','ratio':9.039556},{'backdrop':'#333333','composite':'#bbbbbb','ratio':6.581247}]),
]
def verify_css(context,css,vectors):
 tab=context.new_page()
 try:
  tab.set_content('<span class="ps-timeline-motion" style="display:inline-block">Demo</span>')
  tab.add_style_tag(content=css)
  for position,opacity,x,scale in vectors:
   actual=tab.locator('span').evaluate('''(e,p)=>{const a=e.getAnimations()[0];a.pause();a.currentTime=a.effect.getTiming().duration*p/100;const s=getComputedStyle(e),m=new DOMMatrix(s.transform);return [Number(s.opacity),m.e,m.a];}''',position)
   assert all(abs(u-v)<1e-5 for u,v in zip(actual,(opacity,x,scale))),actual
 finally:tab.close()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
 for width in (1366,360):
  context=browser.new_context(viewport={'width':width,'height':850},has_touch=width==360,is_mobile=width==360,accept_downloads=True,service_workers='block')
  sent=[]
  context.on('request',lambda r:sent.append((r.url,r.post_data or '',r.headers)))
  context.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).netloc==urlsplit(base).netloc else r.abort())
  tab=context.new_page();tab.set_default_timeout(12000)
  for slug,guide,submit,inputs,wanted in cases:
   path='/utilities/'+slug; guidepath='/utilities/guides/'+guide
   assert tab.goto(base+guidepath,wait_until='domcontentloaded').ok
   tab.locator(f'a[href="{path}"],a[href="{base+path}"]').first.click()
   expect(tab).to_have_url(base+path);tab.wait_for_load_state('networkidle')
   tool=tab.locator('.practical-b32')
   expect(tool.get_by_role('heading',level=1)).to_be_visible()
   expect(tab.locator(f'a[href="{guidepath}"],a[href="{base+guidepath}"]').first).to_be_attached()
   label=next(iter(inputs));field=tool.get_by_label(label,exact=True);marker='P32X'+str(width)
   field.fill(marker);expect(field).to_have_value(marker)
   tool.get_by_role('button',name=submit,exact=True).click()
   expect(tool.get_by_role('alert')).to_be_visible()
   for k,v in inputs.items():tool.get_by_label(k,exact=True).fill(v)
   tool.get_by_role('button',name=submit,exact=True).press('Enter')
   expect(tool.get_by_role('alert')).to_have_count(0)
   if slug==timeline:
    slider=tool.get_by_role('slider');expect(slider).to_have_value('0')
    assert tool.locator('.p32-stage span').evaluate('e=>e.getAnimations().length')==0
    old=0
    for position,opacity,x,scale in wanted:
     for _ in range(position-old):slider.press('ArrowRight')
     old=position
     expect(slider).to_have_value(str(position))
     expect(tool.get_by_role('status').first).to_have_text(f'{position}%: opacity {opacity}, horizontal position {x}px, scale {scale}.')
    expect(tool.get_by_role('button',name='Play preview')).to_be_enabled()
    tool.get_by_role('button',name='Play preview').click()
    expect(tool.get_by_text('Playing preview.',exact=True)).to_be_visible()
    tool.get_by_role('button',name='Stop preview').click()
    assert tool.locator('.p32-stage span').evaluate('e=>e.getAnimations().length')==0
    tab.emulate_media(reduced_motion='reduce')
    expect(tool.get_by_role('button',name='Play preview')).to_be_disabled()
    tab.emulate_media(reduced_motion='no-preference')
   with tab.expect_download() as event:
    tool.get_by_role('button',name='Download CSS' if slug==timeline else 'Download JSON').click()
   assert event.value.suggested_filename.startswith('pdf-studio-')
   with open(event.value.path(),encoding='utf8') as fd:
    if slug==timeline:
     css=fd.read()
     assert css==tool.get_by_label('Generated CSS',exact=True).input_value()
     assert 'prefers-reduced-motion' in css
     verify_css(context,css,wanted)
    elif slug==polygon:
     data=json.load(fd);assert all(data[k]==v for k,v in wanted.items())
     expect(tool.get_by_role('img',name='Approximate polygon outline with centroid marked')).to_be_visible()
    else:assert json.load(fd)==wanted
   assert tab.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   tool.get_by_role('button',name='Clear').click();expect(field).to_have_value('')
   expect(tool.get_by_role('region',name='Results')).to_have_count(0)
   assert all(marker not in u+b+json.dumps(h) for u,b,h in sent)
   print(f'B32 {width} {guide}: passed',flush=True)
  context.close()
 browser.close()
