"""Verify exact native downloads through six guide-to-tool flows on desktop and touch."""
import io,json,os,re,struct,sys,wave
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import expect,sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE=sys.argv[1].rstrip("/")
CASES=json.loads(Path(__file__).with_name("media-b33-cases.json").read_text())
LABELS={
 "aiff-to-wav-pcm16":("Convert to WAV","WAV","aiff-audio.wav",r"uncompressed 16-bit AIFF"),
 "sbv-to-srt":("Convert to SRT","SRT","sbv-captions.srt",r"plain SBV cues"),
 "flac-text-tags-to-json":("Export text tags","JSON","flac-text-tags.json",r"native FLAC"),
}
MIME={"aiff":"audio/aiff","sbv":"text/plain","flac":"audio/flac"}

def check(c,result,source):
    if "rate" in c:
        with wave.open(io.BytesIO(result),"rb") as new:
            assert (new.getsampwidth(),new.getframerate(),new.getnchannels())==(2,c["rate"],c["channels"])
            pcm=new.readframes(new.getnframes())
            assert list(struct.unpack("<"+"h"*len(c["pcm"]),pcm))==c["pcm"]
    elif "tags" in c:
        data=json.loads(result)
        assert data["vendor"]=="PDF Studio fixture"
        assert [[x["name"],x["value"]] for x in data["tags"]]==c["tags"]
    else:
        assert result.decode()==c["expected"]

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
            if any(m in trace for m in ("private-b33-media","privatecaption33")):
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
            sample="/samples/media-b33/"+c["asset"]
            with page.expect_download() as event:
                page.locator(f'a[download][href="{sample}"]').click()
            source=Path(event.value.path()).read_bytes()
            assert source==(ROOT/"public"/sample.lstrip("/")).read_bytes()
            ext=c["asset"].rsplit(".",1)[1]
            payload={"buffer":source,"name":f"private-b33-media.{ext}","mimeType":MIME[ext]}
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(BASE+path)
            page.wait_for_load_state("networkidle")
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
            def upload():
                pick.set_input_files(payload)
                expect(page.get_by_text(payload["name"],exact=True).first).to_be_visible()
                for label,value in c["values"].items():
                    page.get_by_label(label,exact=True).fill(value)
            def output():
                run.click()
                expect(result).not_to_have_value("")
                with page.expect_download() as ev:
                    page.get_by_role("button",name="Download "+kind,exact=True).click()
                assert ev.value.suggested_filename=="pdf-studio-"+name
                check(c,Path(ev.value.path()).read_bytes(),source)
            upload()
            output()
            pick.set_input_files({**payload,"buffer":b"PrivateCaption33 malformed"})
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
