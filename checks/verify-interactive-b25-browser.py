"""Test the six interactive guides on the integrated Worker using Chromium."""
import os, re, struct, sys
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1].rstrip("/")
GUIDES = {
 "practice-four-beat-count-ins-at-120-bpm":"metronome",
 "rehearse-three-beat-phrasing-at-a-slower-tempo":"metronome",
 "build-a-linear-chirp-for-a-sound-project":"frequency-sweep",
 "make-an-octave-even-sweep-for-a-speaker-project":"frequency-sweep",
 "compare-a-shifted-key-value-with-its-physical-code":"keyboard-inspector",
 "compare-two-enter-keys-on-a-full-size-keyboard":"keyboard-inspector",
}
INIT = """window.__b25Audio = []; window.__b25Closed = 0;
if(window.AudioContext){
 const orig=AudioContext.prototype.createBufferSource, close=AudioContext.prototype.close;
 AudioContext.prototype.createBufferSource=function(){
  const node=orig.call(this), start=node.start;
  node.start=function(time){
   let peak=0;const data=node.buffer.getChannelData(0);for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
   window.__b25Audio.push({time,peak,length:node.buffer.length});return start.call(this,time);
  };return node;
 };
 AudioContext.prototype.close=function(){window.__b25Closed++;return close.call(this);};
}"""
with sync_playwright() as p:
 options={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
 if os.getenv("CHROMIUM_PATH"): options["executable_path"]=os.getenv("CHROMIUM_PATH")
 browser=p.chromium.launch(**options)
 for width in (1366,360):
  for index,(guide,slug) in enumerate(GUIDES.items()):
   context=browser.new_context(viewport={"width":width,"height":820},has_touch=width==360,accept_downloads=True)
   context.add_init_script(INIT)
   page=context.new_page()
   requests=[];page.on("request",lambda r: requests.append((r.url,r.post_data or "")))
   res=page.goto(f"{BASE}/utilities/guides/{guide}",wait_until="domcontentloaded")
   assert res and res.status==200
   page.get_by_role("link",name=re.compile("^Open ")).first.click()
   page.wait_for_url(f"{BASE}/utilities/{slug}")
   section=page.locator(".interactive25")
   expect(section.locator("fieldset")).to_be_enabled()
   assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
   assert page.evaluate("window.__b25Audio.length")==0
   if slug=="metronome":
    if index==1:
     section.get_by_label("Tempo (BPM)").fill("60")
     section.get_by_label("Beats per bar").fill("3")
     expect(section.get_by_text("A click every 1 s.",exact=False)).to_be_visible()
    else: expect(section.get_by_text("A click every 0.5 s.",exact=False)).to_be_visible()
    section.get_by_role("button",name="Start metronome").click()
    expect(section.get_by_role("status")).to_have_text("Metronome playing.")
    # Read through DevTools rather than using the injected eval-based predicate,
    # so the suite verifies the same strict CSP served publicly.
    for _ in range(65):
     if page.evaluate("window.__b25Audio.length") >= 2: break
     page.wait_for_timeout(50)
    else: raise AssertionError('Expected two scheduled audio clicks')
    tone=page.evaluate("window.__b25Audio.slice(0,2)")
    assert abs(tone[1]["time"]-tone[0]["time"]-(1 if index==1 else .5))<.015
    assert tone[0]["peak"]>tone[1]["peak"] and tone[0]["peak"]<.1
    if index==1: page.evaluate("window.dispatchEvent(new Event('blur'))")
    else: section.get_by_role("button",name="Stop",exact=True).click()
    expect(section.get_by_role("status")).to_have_text("Metronome stopped.")
    assert page.evaluate("window.__b25Closed")>=1
    section.get_by_label("Tempo (BPM)").fill("29")
    section.get_by_role("button",name="Start metronome").click()
    expect(section.get_by_role("alert")).to_contain_text("30–260 BPM")
   elif slug=="frequency-sweep":
    if index==3:
     section.get_by_label("End frequency (Hz)").fill("3200")
     section.get_by_label("Duration (seconds)").fill("6")
     section.get_by_label("Frequency curve").select_option("Logarithmic")
    mid=800 if index==3 else 700
    frame_count=264600 if index==3 else 176400
    expect(section.get_by_text(f"Midpoint: {mid} Hz")).to_be_visible()
    with page.expect_download() as download:
     section.get_by_role("button",name="Download WAV").click()
    download=download.value
    assert download.suggested_filename=="pdf-studio-frequency-sweep.wav"
    wav=open(download.path(),"rb").read()
    assert wav[0:4]==b"RIFF" and wav[8:12]==b"WAVE" and wav[36:40]==b"data"
    assert struct.unpack_from("<HHI",wav,20)==(1,1,44100) and struct.unpack_from("<H",wav,34)[0]==16
    assert len(wav)==44+2*frame_count
    samples=struct.unpack_from("<"+"h"*frame_count,wav,44)
    assert samples[0]==samples[-1]==0 and max(abs(n) for n in samples)<=2622
    lo,hi=frame_count//2-4410,frame_count//2+4410
    assert abs(sum(samples[i-1]<=0<samples[i] for i in range(lo,hi))-mid*.2)<4
    section.get_by_role("button",name="Preview sweep").click()
    expect(section.get_by_role("status")).to_have_text("Sweep playing.")
    assert page.evaluate("window.__b25Audio[0].length")==frame_count
    section.get_by_role("button",name="Stop",exact=True).click()
    expect(section.get_by_role("status")).to_have_text("Sweep stopped.")
    section.get_by_label("End frequency (Hz)").fill("200")
    section.get_by_role("button",name="Download WAV").click()
    expect(section.get_by_role("alert")).to_have_text("Choose two different frequencies.")
   else:
    pad=section.get_by_role("group",name="Keyboard test pad")
    expect(pad).to_be_visible()
    assert not page.evaluate("window.__b25Audio.length")
    pad.focus()
    if index==4:
     page.keyboard.press("Shift+KeyA")
     expect(section.locator('[data-fact="key"]')).to_have_text("A")
     expect(section.locator('[data-fact="code"]')).to_have_text("KeyA")
     expect(section.locator('[data-fact="modifiers"]')).to_have_text("Shift")
    else:
     page.keyboard.press("Enter")
     expect(section.locator('[data-fact="code"]')).to_have_text("Enter")
     expect(section.locator('[data-fact="location"]')).to_have_text("Standard")
     page.keyboard.press("NumpadEnter")
     expect(section.locator('[data-fact="key"]')).to_have_text("Enter")
     expect(section.locator('[data-fact="code"]')).to_have_text("NumpadEnter")
     expect(section.locator('[data-fact="location"]')).to_have_text("Numeric keypad")
    pad.evaluate("""e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'KEY-B25-PRIVATE-SENTINEL',code:'KeyX',bubbles:true}))""")
    expect(section.locator('[data-fact="key"]')).to_have_text("KEY-B25-PRIVATE-SENTINEL")
    page.keyboard.press("Tab")
    expect(section.get_by_text("No active key result.")).to_be_visible()
    pad.focus()
    page.keyboard.press("KeyZ")
    expect(section.locator('[data-fact="code"]')).to_have_text("KeyZ")
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    expect(section.get_by_text("No active key result.")).to_be_visible()
    assert not pad.evaluate("e => document.activeElement === e")
    assert page.evaluate("!localStorage.getItem('KEY-B25-PRIVATE-SENTINEL')")
    assert not any("KEY-B25-PRIVATE-SENTINEL" in u+d for u,d in requests)
   print("PASS",width,guide,flush=True)
   context.close()
 browser.close()
