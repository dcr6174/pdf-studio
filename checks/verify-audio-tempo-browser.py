"""Check actual WAV downloads, not an HTML playback rate, at two viewport sizes."""
import io
import math
import os
import struct
import sys
import wave
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

sr=48000
frames=4*sr
origin=sys.argv[1].rstrip("/")
def fixture(sweep):
    chunk=io.BytesIO()
    with wave.open(chunk,"wb") as wav:
        wav.setparams((2,2,sr,frames,"NONE","not compressed"))
        data=bytearray(frames*4)
        for i in range(frames):
            t=i/sr
            envelope=max(0,min(1,t/.03,(4-t)/.03))
            left=.35*envelope*math.sin(math.tau*(350*t+50*t*t if sweep else 440*t))
            j=i-round(1.84*sr)
            right=(.65*math.sin(math.tau*1500*j/sr)*math.sin(math.pi*j/240) if 0<=j<240 else 0) if sweep else .35*envelope*math.sin(math.tau*660*t)
            struct.pack_into("<hh",data,i*4,round(left*32767),round(right*32767))
        wav.writeframes(data)
    return chunk.getvalue()

def frequency(data,center,span):
    crossings=[]
    for i in range(round((center-span/2)*sr),round((center+span/2)*sr)):
        if data[i]<=0<data[i+1]:
            crossings.append(i-data[i]/(data[i+1]-data[i]))
    assert len(crossings)>=8
    return (len(crossings)-1)*sr/(crossings[-1]-crossings[0])

def output(path,rate):
    with wave.open(io.BytesIO(Path(path).read_bytes())) as wav:
        assert (wav.getnchannels(),wav.getsampwidth(),wav.getframerate(),wav.getnframes())==(2,2,sr,round(frames/rate))
        pairs=list(struct.iter_unpack("<hh",wav.readframes(wav.getnframes())))
        return tuple(zip(*pairs))

fixtures={sweep:fixture(sweep) for sweep in [False,True]}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=b.new_page(viewport={"width":width,"height":820},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
        assert page.goto(origin+"/media").ok
        page.wait_for_load_state("networkidle")
        page.get_by_role("link",name="Change Audio Tempo",exact=False).click()
        expect(page.get_by_role("heading",name="Change Audio Tempo",exact=True)).to_be_visible()
        page.wait_for_load_state("networkidle")
        writes=[]
        page.on("request",lambda req:writes.append(req.url) if req.method not in ("GET","HEAD","OPTIONS") else None)
        chooser=page.locator("input[type=file]")
        for tested_rate in (.75,1,1.25,1.5):
            for sweep,bytes_ in fixtures.items():
                chooser.set_input_files({"name":"fixture.wav","mimeType":"audio/wav","buffer":bytes_})
                expect(page.get_by_role("button",name="Create WAV")).to_be_enabled()
                page.get_by_role("combobox",name="Tempo",exact=True).select_option(str(tested_rate))
                page.get_by_role("button",name="Create WAV").click()
                expect(page.get_by_role("link",name="Download WAV")).to_be_visible(timeout=20000)
                with page.expect_download() as result:
                    page.get_by_role("link",name="Download WAV").click()
                assert result.value.suggested_filename=="pdf-studio-tempo.wav"
                left,right=output(result.value.path(),tested_rate)
                if sweep:
                    for t in (.8,1.6,2.4,3.2):
                        assert abs(frequency(left,t/tested_rate,.16)/(350+100*t)-1)<.03
                    energy=[sum(n*n for n in right[i:i+240]) for i in range(0,len(right),240)]
                    peak=max(energy)
                    assert peak>1000
                    onset=energy.index(peak)*240/sr+.0025
                    assert abs(onset-1.8425/tested_rate)<.05
                    assert all(level<peak*.2 for i,level in enumerate(energy) if abs(i*240/sr+.0025-onset)>.025)
                else:
                    assert abs(frequency(left,2/tested_rate,.3)/440-1)<.01
                    assert abs(frequency(right,2/tested_rate,.3)/660-1)<.01
        chooser.set_input_files({"name":"fixture.wav","mimeType":"audio/wav","buffer":fixtures[False]})
        page.get_by_role("combobox",name="Adjustment",exact=True).select_option("pitch")
        expect(page.get_by_role("link",name="Download WAV")).to_have_count(0)
        for shift in (-12,0,7,12):
            page.get_by_role("combobox",name="Pitch shift (semitones)",exact=True).select_option(str(shift))
            page.get_by_role("button",name="Create WAV").click()
            expect(page.get_by_role("link",name="Download WAV")).to_be_visible(timeout=20000)
            with page.expect_download() as result:
                page.get_by_role("link",name="Download WAV").click()
            assert result.value.suggested_filename=="pdf-studio-pitch.wav"
            left,right=output(result.value.path(),1)
            multiplier=2**(shift/12)
            assert abs(frequency(left,2,.3)/(440*multiplier)-1)<.015
            assert abs(frequency(right,2,.3)/(660*multiplier)-1)<.015
        chooser.set_input_files({"name":"bad.wav","mimeType":"audio/wav","buffer":b"bad"})
        expect(page.get_by_role("alert")).to_be_visible()
        expect(page.get_by_role("link",name="Download WAV")).to_have_count(0)
        assert not writes,writes
        assert page.evaluate("document.documentElement.scrollWidth")<=width
        for slug in ["fit-spoken-audio-to-a-time-slot","slow-a-music-clip-without-changing-key"]:
            assert page.request.get(origin+"/media/guides/"+slug).ok
        print(f"PASS: {width}px real WAV downloads; duration, stereo pitches, chirp and transient at four tempos; octave, fifth and unshifted pitches at unchanged duration",flush=True)
