import base64, json, os, struct, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/')
guides=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {designB23Guides} from './lib/design-b23-guides.ts';console.log(JSON.stringify(designB23Guides));"],text=True))
def receive(page, name, filename):
  with page.expect_download() as event: page.get_by_role('button',name=name,exact=True).click()
  assert event.value.suggested_filename==filename,event.value.suggested_filename
  return Path(event.value.path()).read_bytes()
def set_value(panel, field, value):
  panel.get_by_label(field,exact=True).fill(str(value))
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for width in (1366,360):
    ctx=browser.new_context(viewport={'width':width,'height':820},has_touch=width<400,is_mobile=width<400,accept_downloads=True)
    page=ctx.new_page()
    requests=[]
    page.on('request',lambda r:requests.append((r.url,r.post_data)))
    for i,g in enumerate(guides):
      slug=g['tool']; path='/utilities/guides/'+g['slug']; tool='/utilities/'+slug
      assert page.goto(origin+path,timeout=50000).status==200
      expect(page.get_by_role('heading',name=g['title'],exact=True)).to_be_visible()
      expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://pdf-studio.in'+path)
      page.locator('main a[href="'+tool+'"]').first.click()
      page.wait_for_url(origin+tool)
      panel=page.locator('.b23-shell')
      expect(panel).to_be_visible()
      expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://pdf-studio.in'+tool)
      if i==0:
        panel.get_by_role('button',name='Try sample',exact=True).click()
        cards=panel.get_by_label('Grid preview')
        expect(cards.get_by_role('button')).to_have_count(4)
        assert cards.evaluate('x=>getComputedStyle(x).gridTemplateColumns.split(" ").length')==4
        panel.get_by_role('button',name='Tablet',exact=True).click()
        assert cards.evaluate('x=>getComputedStyle(x).gridTemplateColumns.split(" ").length')==2
        panel.get_by_role('button',name='Mobile',exact=True).click()
        assert cards.evaluate('x=>getComputedStyle(x).gridTemplateColumns.split(" ").length')==1
        html=receive(page,'Download HTML','pdf-studio-bento.html').decode()
        assert 'grid-column: 1 / span 2; grid-row: 1 / span 2;' in html
        assert '@media (max-width: 800px)' in html and '@media (max-width: 480px)' in html
        set_value(panel,'Desktop columns',0)
        expect(panel.get_by_role('alert')).to_contain_text('Desktop columns')
        expect(panel.get_by_role('button',name='Download HTML')).to_be_disabled()
        panel.get_by_role('button',name='Try sample',exact=True).click()
        expect(panel.get_by_role('button',name='Download HTML')).to_be_enabled()
      elif i==1:
        panel.get_by_label('Card to edit',exact=True).select_option('3')
        panel.get_by_role('button',name='Remove selected card',exact=True).click()
        set_value(panel,'Desktop columns',3)
        panel.get_by_label('Card to edit',exact=True).select_option('0')
        set_value(panel,'Card label','Overview & notes')
        set_value(panel,'Desktop column span',3)
        set_value(panel,'Desktop row span',1)
        panel.get_by_label('Card to edit',exact=True).select_option('1')
        set_value(panel,'Card label','Orders')
        set_value(panel,'Desktop column start',1)
        set_value(panel,'Desktop row start',2)
        panel.get_by_label('Card to edit',exact=True).select_option('2')
        set_value(panel,'Card label','Status')
        expect(panel.get_by_label('Grid preview').get_by_role('button')).to_have_count(3)
        expect(panel.get_by_label('Grid preview').get_by_role('button',name='Overview & notes')).to_be_visible()
        css=receive(page,'Download CSS','pdf-studio-bento.css').decode()
        assert '.tile-1 { grid-column: 1 / span 3; grid-row: 1 / span 1; }' in css
        html=receive(page,'Download HTML','pdf-studio-bento.html').decode()
        assert 'Overview &amp; notes' in html and 'Contact' not in html
        set_value(panel,'Card label','<script>NO_EGRESS_23</script>')
        assert '&lt;script&gt;NO_EGRESS_23&lt;/script&gt;' in receive(page,'Download HTML','pdf-studio-bento.html').decode()
      elif i in (2,3):
        if i==2: panel.get_by_role('button',name='Try sample',exact=True).click()
        else:
          set_value(panel,'Base font size (px)',18);set_value(panel,'Scale ratio',1.2)
          set_value(panel,'Smaller steps',0);set_value(panel,'Larger steps',2)
          panel.get_by_label('Export unit',exact=True).select_option('rem')
          set_value(panel,'Root font size (px)',16)
        if i==2:set_value(panel,'Preview text','Help centre')
        css=receive(page,'Download CSS','pdf-studio-type-scale.css').decode()
        assert css==':root {\n'+'\n'.join('  '+x for x in g['expected'].splitlines())+'\n}\n',css
        expect(panel.locator('.b23-steps li')).to_have_count(5 if i==2 else 3)
        set_value(panel,'Scale ratio',1)
        expect(panel.get_by_role('alert')).to_contain_text('Ratio')
        expect(panel.get_by_role('button',name='Download CSS')).to_be_disabled()
        panel.get_by_role('button',name='Try sample',exact=True).click()
        expect(panel.get_by_role('button',name='Download CSS')).to_be_enabled()
      else:
        set_value(panel,'Code or plain text',g['input'])
        panel.get_by_label('Language',exact=True).select_option('js' if i==4 else 'json')
        panel.get_by_label('Theme',exact=True).select_option('dark' if i==4 else 'light')
        panel.get_by_label('Show line numbers',exact=True).set_checked(i==4)
        panel.get_by_role('button',name='Render preview',exact=True).click()
        image=panel.get_by_role('img',name='Rendered code image')
        expect(image).to_be_visible()
        data=receive(page,'Download PNG','pdf-studio-code.png')
        assert data.startswith(b'\x89PNG\r\n\x1a\n')
        image_width,image_height=struct.unpack('>II',data[16:24])
        assert image_height==(124 if i==4 else 172) and image_width>=300,(image_width,image_height)
        assert data==base64.b64decode(image.evaluate('c=>c.toDataURL().split(",")[1]'))
        assert image.evaluate('c=>Array.from(c.getContext("2d").getImageData(0,0,1,1).data)')==([24,27,50,255] if i==4 else [233,237,249,255])
        set_value(panel,'Code or plain text','<img src="https://evidence.invalid/NO_EGRESS_23">')
        expect(panel.get_by_role('button',name='Download PNG')).to_be_disabled()
        panel.get_by_role('button',name='Render preview',exact=True).click()
        expect(image).to_be_visible()
        set_value(panel,'Code or plain text','')
        panel.get_by_role('button',name='Render preview',exact=True).click()
        expect(panel.get_by_role('alert')).to_contain_text('plain code')
        expect(panel.get_by_role('button',name='Download PNG')).to_be_disabled()
      expect(page.locator('main a[href="'+path+'"]').first).to_be_visible()
      assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(tool,width)
      print('PASS',width,g['slug'],flush=True)
    assert not any('NO_EGRESS_23' in str(r) or 'evidence.invalid' in str(r) for r in requests),requests
    ctx.close()
  browser.close()
