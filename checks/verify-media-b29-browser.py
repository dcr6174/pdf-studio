"""Independent exact downloads through each linked desktop and phone guide."""
import io,json,os,re,sys,wave,zipfile
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import expect,sync_playwright
ROOT=Path(__file__).resolve().parents[1]
BASE=sys.argv[1].rstrip("/")
CASES=json.loads(Path(__file__).with_name("media-b29-cases.json").read_text())
LABELS={"wav-cue-markers-to-clips":("Split at cue markers","ZIP","wav-cue-clips.zip"),
        "mp3-remove-cover-art":("Remove cover art","MP3","mp3-without-cover.mp3"),
        "srt-merge-complementary-tracks":("Merge subtitle tracks","SRT","srt-complementary.srt")}
MIME={"wav":"audio/wav","srt":"application/x-subrip","mp3":"audio/mpeg"}

def tags(content):
    def sync(raw):return sum(x<<s for x,s in zip(raw,(21,14,7,0)))
    assert content[:3]==b"ID3"
    end=10+sync(content[6:10]);frames=[];i=10
    while i<end and content[i]:
        n=sync(content[i+4:i+8]) if content[3]==4 else int.from_bytes(content[i+4:i+8],"big")
        frames.append((content[i:i+4],content[i:i+10+n]));i+=10+n
    return frames,content[end:]

def check(c,data,uploads):
    if "clips" in c:
        with wave.open(io.BytesIO(uploads[0]["buffer"]),"rb") as original:
            channels=original.getnchannels();pcm=original.readframes(original.getnframes())
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            assert z.testzip() is None and z.namelist()==[n for n,_,_ in c["clips"]]
            for n,start,end in c["clips"]:
                with wave.open(io.BytesIO(z.read(n)),"rb") as w:
                    assert (w.getnchannels(),w.getframerate(),w.getsampwidth(),w.getnframes())==(channels,8000,2,end-start)
                    assert w.readframes(end-start)==pcm[start*channels*2:end*channels*2]
    elif "kept" in c:
        before,old_audio=tags(uploads[0]["buffer"]);after,new_audio=tags(data)
        assert sum(k==b"APIC" for k,_ in before)==c["removed"]
        assert [k.decode("ascii") for k,_ in after]==c["kept"]
        assert after==[p for p in before if p[0]!=b"APIC"] and new_audio==old_audio
    else:
        s="\n\n".join(f"{i+1}\n{a} --> {b}\n{t}" for i,(a,b,t) in enumerate(c["cues"]))+"\n"
        assert data.decode("utf-8")==s

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
    for w in (1366,360):
        ctx=browser.new_context(viewport={"width":w,"height":840},has_touch=w==360,is_mobile=w==360,service_workers="block")
        page=ctx.new_page();page.set_default_timeout(18000);egress=[]
        def inspect(route):
            r=route.request;trace=unquote(r.url+str(r.headers)+(r.post_data or "")).lower()
            if any(m in trace for m in ("private-b29-media","privatecaption29")):egress.append("private value in request")
            if urlsplit(r.url).netloc!=urlsplit(BASE).netloc:
                ad=re.fullmatch(r"https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+",r.url)
                if not ad or r.method!="GET" or r.post_data:egress.append("unexpected request "+urlsplit(r.url).netloc)
                return route.abort()
            return route.continue_()
        ctx.route("**/*",inspect)
        for c in CASES:
            path="/utilities/"+c["tool"];guide="/utilities/guides/"+c["slug"]
            assert page.goto(BASE+guide,timeout=90000).status==200
            uploads=[]
            for i,name in enumerate(c["assets"]):
                link=f"/samples/media-b29/{name}"
                with page.expect_download() as event:page.locator(f'a[download][href="{link}"]').click()
                content=Path(event.value.path()).read_bytes()
                assert content==(ROOT/"public"/link.lstrip("/")).read_bytes()
                ext=name.rsplit(".",1)[1]
                uploads.append({"buffer":content,"name":f"private-b29-media-{i}.{ext}","mimeType":MIME[ext]})
            page.locator(f'main a[href="{path}"]').first.click();page.wait_for_url(BASE+path)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            result=page.get_by_role("textbox",name="Result",exact=True)
            page.get_by_role("button",name="Try sample",exact=True).click();expect(result).not_to_have_value("")
            page.get_by_role("button",name="Clear",exact=True).click();expect(result).to_have_value("")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            label,kind,name=LABELS[c["tool"]]
            run=page.get_by_role("button",name=label,exact=True)
            picks=[page.get_by_label(k,exact=True) for k in ("Track A","Track B")] if kind=="SRT" else [page.locator('input[type="file"]').first]
            def upload():
                for pick,a in zip(picks,uploads):
                    pick.set_input_files(a);expect(page.get_by_text(a["name"],exact=True).first).to_be_visible()
            def output():
                run.click();expect(result).not_to_have_value("")
                with page.expect_download() as ev:page.get_by_role("button",name="Download "+kind,exact=True).click()
                assert ev.value.suggested_filename=="pdf-studio-"+name
                check(c,Path(ev.value.path()).read_bytes(),uploads)
            upload();output()
            bad=b"PrivateCaption29 malformed";i=0
            if kind=="SRT":
                i=1;start=re.search(rb'\d\d:\d\d:\d\d,\d\d\d',uploads[0]["buffer"]).group()
                bad=b'1\n'+start+b' --> 00:03:30,000\nPrivateCaption29\n'
            picks[i].set_input_files({**uploads[i],"buffer":bad});expect(result).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_contain_text(re.compile({"ZIP":r"WAV|RIFF","MP3":r"ID3","SRT":r"overlaps"}[kind]))
            expect(page.get_by_role("button",name="Download "+kind,exact=True)).to_have_count(0)
            upload();output();assert not egress,egress
            print(w,c["slug"],"passed",flush=True)
        ctx.close()
    browser.close()
