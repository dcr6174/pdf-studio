import os,re,sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright,expect
import fitz
base=sys.argv[1].rstrip('/')
standalone=os.environ.get('PRACTICAL_STANDALONE')=='1'
cases=[
 ('local-teleprompter','pace-a-one-minute-volunteer-briefing',('opening',120,120,60,False)),
 ('local-teleprompter','line-up-a-rehearsal-in-prompter-glass',('mirror',180,90,30,True)),
 ('music-manuscript-pdf','print-a4-choir-staff-paper',('A4','staff',8,2,1,595.27559,841.88976,5)),
 ('music-manuscript-pdf','print-two-letter-guitar-tab-sheets',('Letter','tab',6,2.5,2,612,792,6)),
 ('youtube-embed-snippet','embed-a-timed-training-video-excerpt',('https://www.youtube.com/watch?v=AbCdEF_12-X','Training section','90','120',False,{'start':['90'],'end':['120']})),
 ('youtube-embed-snippet','loop-a-single-short-video-in-an-embed',('https://youtu.be/xyZ-012_AbC','Demo loop & controls','','',True,{'loop':['1'],'playlist':['xyZ-012_AbC']})),
]
class Code(HTMLParser):
 def __init__(self):super().__init__();self.frames=[]
 def handle_starttag(self,tag,attrs):
  if tag=='iframe':self.frames.append(dict(attrs))
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':820},is_mobile=width==360,has_touch=width==360,accept_downloads=True,reduced_motion='reduce')
  seen=[]
  def observe(route):
   req=route.request;seen.append((req.url,req.post_data or '',str(req.headers)))
   return route.continue_() if req.url.startswith(base+'/') else route.abort()
  ctx.route(re.compile(r'^https?://'),observe)
  page=ctx.new_page()
  page.clock.install()
  for slug,guide,d in cases:
   if standalone: assert page.goto(base+'/?tool='+slug).ok
   else:
    assert page.goto(base+'/utilities/guides/'+guide).ok
    page.locator(f'a[href="/utilities/{slug}"]').first.click()
    expect(page.locator(f'a[href="/utilities/guides/{guide}"]').first).to_be_visible()
   work=page.locator('.practical-b34')
   expect(work.get_by_role('heading',level=1)).to_be_visible()
   expect(work).to_have_attribute('aria-busy','false',timeout=15000)
   label=lambda text:work.get_by_label(text,exact=True)
   button=lambda text:work.get_by_role('button',name=text,exact=True)
   if slug=='local-teleprompter':
    name,wpm,words,seconds,mirror=d
    text=Path(f'public/samples/practical-b34/{name}.txt').read_text().replace('adjust' if mirror else 'morning','PRIV34_TEST')
    expect(label('UTF-8 text file')).to_be_enabled(timeout=15000)
    label('UTF-8 text file').set_input_files({'name':'priv34-entry.txt','mimeType':'text/plain','buffer':text.encode()})
    expect(label('Script')).to_have_value(text)
    label('Words per minute').fill('39');button('Prepare script').click()
    expect(work.get_by_role('alert')).to_contain_text('40 to 300')
    label('Words per minute').fill(str(wpm));button('Prepare script').click()
    expect(work.get_by_role('status')).to_contain_text(f'{words} words at {wpm} WPM: {seconds} seconds.')
    viewport=label('Scrollable script')
    scroll=lambda:viewport.evaluate('e=>e.scrollTop')
    page.clock.run_for(250); assert scroll()==0
    if mirror:
     label('Mirror horizontally').check()
     assert work.locator('.p34-script').evaluate('e=>getComputedStyle(e).transform').startswith('matrix(-1,')
     assert button('Play').evaluate('e=>getComputedStyle(e).transform')=='none'
    button('Play').click();page.clock.run_for(1500);assert scroll()>0
    button('Pause').click();paused=scroll();page.clock.run_for(400);assert scroll()==paused
    viewport.focus();viewport.press('Space');assert scroll()>paused
    button('Restart').click();assert scroll()==0
   elif slug=='music-manuscript-pdf':
    size,kind,n,gap,p,w,h,n_lines=d
    label('Paper').select_option(size);label('Notation').select_option(kind)
    label('Systems per page').fill(str(n));label('Line spacing (mm)').fill(str(gap))
    label('Pages').fill('21');button('Download PDF').click()
    expect(work.get_by_role('alert')).to_contain_text('1 to 20')
    label('Pages').fill(str(p))
    with page.expect_download() as result:button('Download PDF').click()
    f=result.value;assert f.suggested_filename=='pdf-studio-music-manuscript.pdf'
    with fitz.open(str(f.path()),filetype='pdf') as pdf:
     assert len(pdf)==p
     for sheet in pdf:
      assert abs(sheet.rect.width-w)<.01 and abs(sheet.rect.height-h)<.01
      lines=[i for path in sheet.get_drawings() for i in path['items'] if i[0]=='l']
      assert len(lines)==n*n_lines and not sheet.get_images()
      assert abs((lines[1][1].y-lines[0][1].y)-gap*72/25.4)<.001
      assert all(line[1].y==line[2].y for line in lines)
   else:
    url,title,start,end,loop,query=d
    label('YouTube video URL').fill('https://youtube.com.evil.example/watch?v=AbCdEF_12-X')
    label('Player title').fill(title+' PRIV34_TEST');button('Generate embed code').click()
    expect(work.get_by_role('alert')).to_contain_text('supported YouTube host')
    label('YouTube video URL').fill(url);label('Start (seconds, optional)').fill(start);label('End (seconds, optional)').fill(end)
    label('Loop this video').set_checked(loop);button('Generate embed code').click()
    snippet=label('HTML snippet').input_value();code=Code();code.feed(snippet)
    assert len(code.frames)==1 and not work.locator('iframe').count()
    iframe=code.frames[0];src=urlparse(iframe['src'])
    assert src.netloc=='www.youtube-nocookie.com' and parse_qs(src.query)==query and iframe['title']==title+' PRIV34_TEST'
    with page.expect_download() as result:button('Download snippet').click()
    f=result.value;assert f.suggested_filename=='pdf-studio-youtube-embed.txt' and Path(f.path()).read_text()==snippet+'\n'
   assert work.evaluate('e=>e.scrollWidth<=e.clientWidth+1'), (slug,width,work.evaluate('e=>[e.scrollWidth,e.clientWidth,Array.from(e.querySelectorAll("*")).filter(n=>n.getBoundingClientRect().right>e.getBoundingClientRect().right+1).map(n=>[n.tagName,n.className,n.clientWidth,n.scrollWidth]).slice(0,12)]'))
  assert all(not any(token.lower() in v.lower() for token in ('priv34_test','priv34-entry.txt','youtube-nocookie.com','youtube.com/watch','youtu.be/xyz')) for row in seen for v in row)
  ctx.close()
 browser.close()
print('Practical B34: six native results, valid recovery and privacy checks at desktop 1366 and touch 360.')
