"""Verify six actual B37 guides, artifact downloads and privacy at 1366/360."""
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import expect,sync_playwright
from media_b37_oracle import ASSETS,filled,captions,sheet

origin=sys.argv[1].rstrip('/')
cases=[
 ('wav-loop-room-tone-fill','fill-a-rehearsal-gap-with-a-short-foyer-tone','rehearsal-base.wav','foyer-tone.wav',(250,750,0)),
 ('wav-loop-room-tone-fill','crossfade-a-repeating-stereo-room-tone-bed','stereo-base.wav','quiet-stereo-bed.wav',(100,640,10)),
 ('srt-blackout-windows','hide-one-caption-during-a-title-card-without-retiming','sponsor-cue.srt',None,'800:1200'),
 ('srt-blackout-windows','hide-bilingual-captions-over-two-graphics-without-shifting','bilingual-pause.srt',None,'100:380;800:1400'),
 ('wav-cue-sheet-pdf','print-a-foley-hand-off-checklist-from-wav-markers','foley-check.wav',None,'A4'),
 ('wav-cue-sheet-pdf','print-a-multipage-letter-checklist-for-station-cues','station-cues.wav',None,'Letter'),
]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for width in (1366,360):
  c=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True,service_workers='block')
  page=c.new_page();page.set_default_timeout(15000)
  leaks=[]
  def guard(route):
   r=route.request
   info=unquote(r.url+str(r.headers)+(r.post_data or '')).lower()
   if any(marker in info for marker in ('b37-private','setup narration','room pickup','తెలుగు captions.')):
    leaks.append('private file, label, or text observed in request')
   if urlsplit(r.url).netloc!=urlsplit(origin).netloc:
    if not re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+',r.url):
     leaks.append('unexpected external request '+r.url)
    return route.abort()
   return route.continue_()
  c.route('**/*',guard)
  for tool,slug,name,second,settings in cases:
   guide='/utilities/guides/'+slug;path='/utilities/'+tool
   response=page.goto(origin+guide,timeout=90000)
   assert response and response.status==200
   def fixture_download(filename):
    with page.expect_download() as a:page.locator(f'a[download][href="/samples/media-b37/{filename}"]').click()
    data=Path(a.value.path()).read_bytes()
    assert data==(ASSETS/filename).read_bytes()
    return data
   original=fixture_download(name)
   donor=fixture_download(second) if second else None
   page.locator(f'main a[href="{path}"]').first.click()
   page.wait_for_url(origin+path);page.wait_for_load_state('networkidle')
   expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
   room=donor is not None; blackout=name.endswith('.srt'); paper=not room and not blackout
   mime='application/x-subrip' if blackout else 'audio/wav';suffix='.srt' if blackout else '.wav'
   result=page.get_by_role('textbox',name='Result',exact=True)
   play=page.locator('audio[aria-label="Preview the edited WAV"]')
   pick=page.get_by_label('Base WAV',exact=True) if room else page.locator('input[type=file]').first
   donor_pick=page.get_by_label('Room-tone WAV',exact=True) if room else None
   assert suffix in pick.get_attribute('accept')
   field=page.get_by_label('Blackout windows (start ms:end ms)',exact=True) if blackout else None
   go=page.get_by_role('button',name='Fill with room tone' if room else 'Remove caption coverage' if blackout else 'Create cue sheet',exact=True)
   save=page.get_by_role('button',name='Download WAV' if room else 'Download SRT' if blackout else 'Download PDF',exact=True)
   clear=page.get_by_role('button',name='Clear',exact=True)
   sample=page.get_by_role('button',name='Try sample',exact=True)
   sample.click();expect(result).not_to_have_value('')
   clear.click();expect(result).to_have_value('');expect(play).to_have_count(0)
   def payload(data,role='base',extension=suffix):
    return {'name':'b37-private-'+role+extension,'mimeType':mime,'buffer':data}
   def configure():
    pick.set_input_files(payload(original))
    if room:
     donor_pick.set_input_files(payload(donor,'donor'))
     for label,value in zip(('Start (ms)','End (ms)','Loop crossfade (ms)'),settings):
      page.get_by_label(label,exact=True).fill(str(value))
    elif blackout:field.fill(settings)
    elif paper:page.get_by_label('Paper size',exact=True).select_option(settings)
   def finish():
    go.click();expect(result).not_to_have_value('')
    with page.expect_download() as downloaded:save.click()
    assert downloaded.value.suggested_filename==('pdf-studio-room-tone-fill.wav' if room else 'pdf-studio-caption-blackout.srt' if blackout else 'pdf-studio-wav-cue-sheet.pdf')
    data=Path(downloaded.value.path()).read_bytes()
    if room:
     duration=filled(data,original,donor,settings)
     expect(play).to_be_visible()
     page.wait_for_function('(dur)=>{const el=document.querySelector("audio");return el?.currentSrc.startsWith("blob:")&&el.controls&&el.paused&&Math.abs(el.duration-dur)<.0001;}',arg=duration)
    elif blackout:captions(data,name=='bilingual-pause.srt')
    else:sheet(data,settings=='Letter')
   configure();finish()
   if room:page.get_by_label('End (ms)',exact=True).fill('99')
   elif blackout:field.fill('800:1200;900:1300')
   else:pick.set_input_files(payload((ASSETS/'rehearsal-base.wav').read_bytes()))
   expect(result).to_have_value('')
   expect(play).to_have_count(0)
   go.click();expect(page.get_by_role('alert')).to_be_visible();expect(save).to_be_disabled()
   configure();finish()
   assert not leaks,leaks
   print('B37 MEDIA PASS',width,slug,flush=True)
  c.close()
 browser.close()
