"""Verify exact native downloads through six guide-to-tool flows on desktop and touch."""
import io,json,os,re,struct,sys,wave
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import expect,sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE=sys.argv[1].rstrip("/")
CASES=json.loads(Path(__file__).with_name("media-b30-cases.json").read_text())
LABELS={"g711-wav-to-pcm":("Decode G.711 WAV","WAV","g711-decoded.wav",r"RIFF"),
        "ass-dialogue-to-srt":("Export plain SRT","SRT","ass-dialogue.srt",r"drawings"),
        "bwf-time-reference-setter":("Set time reference","WAV","broadcast-wave-time.wav",r"23:59:59")}
MIME={"wav":"audio/wav","ass":"text/plain"}

def check(c,result,source):
    if "samples" in c:
        with wave.open(io.BytesIO(result),"rb") as wav:
            assert (wav.getsampwidth(),wav.getframerate(),wav.getnchannels())==(2,c["rate"],c["channels"])
            assert wav.getnframes()*wav.getnchannels()==len(c["samples"])
            pcm=wav.readframes(wav.getnframes())
        assert list(struct.unpack("<"+"h"*len(c["samples"]),pcm))==c["samples"]
    elif "reference" in c:
        pos=source.index(b"bext")+8+338
        assert struct.unpack_from("<Q",source,pos)[0]==c["old"]
        expected=bytearray(source)
        struct.pack_into("<Q",expected,pos,c["reference"])
        assert result==expected
    else:
        expected="\n\n".join(f"{i+1}\n{a} --> {b}\n{t}" for i,(a,b,t) in enumerate(c["cues"]))+"\n"
        assert result.decode()==expected

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
    for width in (1366,360):
        ctx=browser.new_context(viewport={"width":width,"height":840},has_touch=width==360,is_mobile=width==360,
                                service_workers="block")
        page=ctx.new_page()
        page.set_default_timeout(18000)
        egress=[]
        def inspect(route):
            req=route.request
            trace=unquote(req.url+str(req.headers)+(req.post_data or "")).lower()
            if any(m in trace for m in ("private-b30-media","privatecaption30")):
                egress.append("private value in request")
            if urlsplit(req.url).netloc!=urlsplit(BASE).netloc:
                ad=re.fullmatch(r"https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+",req.url)
                if not ad or req.method!="GET" or req.post_data:
                    egress.append("unexpected request "+urlsplit(req.url).netloc)
                return route.abort()
            return route.continue_()
        ctx.route("**/*",inspect)
        for c in CASES:
            path="/utilities/"+c["tool"]
            guide="/utilities/guides/"+c["slug"]
            assert page.goto(BASE+guide,timeout=90000).status==200
            sample="/samples/media-b30/"+c["asset"]
            with page.expect_download() as event:
                page.locator(f'a[download][href="{sample}"]').click()
            source=Path(event.value.path()).read_bytes()
            assert source==(ROOT/"public"/sample.lstrip("/")).read_bytes()
            ext=c["asset"].rsplit(".",1)[1]
            payload={"buffer":source,"name":f"private-b30-media.{ext}","mimeType":MIME[ext]}
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(BASE+path)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            result=page.get_by_role("textbox",name="Result",exact=True)
            page.get_by_role("button",name="Try sample",exact=True).click()
            expect(result).not_to_have_value("")
            page.get_by_role("button",name="Clear",exact=True).click()
            expect(result).to_have_value("")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            label,kind,name,error=LABELS[c["tool"]]
            run=page.get_by_role("button",name=label,exact=True)
            pick=page.locator('input[type="file"]').first
            clock=page.get_by_role("textbox",name="First sample time (HH:MM:SS.mmm)",exact=True)
            def upload():
                pick.set_input_files(payload)
                expect(page.get_by_text(payload["name"],exact=True).first).to_be_visible()
                if "time" in c:
                    clock.fill(c["time"])
            def output():
                run.click()
                expect(result).not_to_have_value("")
                with page.expect_download() as ev:
                    page.get_by_role("button",name="Download "+kind,exact=True).click()
                assert ev.value.suggested_filename=="pdf-studio-"+name
                check(c,Path(ev.value.path()).read_bytes(),source)
            upload()
            output()
            if "time" in c:
                clock.fill("24:00:00")
            else:
                bad=(b"[Events]\nFormat: Start, End, Text\n"
                     b"Dialogue: 0:00:00.00,0:00:01.20,{\\p1}PrivateCaption30\n") if ext=="ass" else b"PrivateCaption30 malformed"
                pick.set_input_files({**payload,"buffer":bad})
            expect(result).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_contain_text(re.compile(error))
            expect(page.get_by_role("button",name="Download "+kind,exact=True)).to_have_count(0)
            upload()
            output()
            assert not egress,egress
            print(width,c["slug"],"passed",flush=True)
        ctx.close()
    browser.close()
