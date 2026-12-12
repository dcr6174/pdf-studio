"""Desktop and touch user flows with independent RIFF, image, and SRT oracles."""
import io
import json
import os
from pathlib import Path
import struct
import sys
from urllib.parse import unquote
import wave
from PIL import Image
from playwright.sync_api import expect, sync_playwright

def chunks(buf,start):
    p = start
    while p+8 <= len(buf):
        name, n = struct.unpack_from("<4sI",buf,p)
        p += 8
        assert p+n <= len(buf)
        yield name,buf[p:p+n]
        p += n+n%2
    assert p == len(buf)

def check_wav(blob,source,markers):
    assert struct.unpack_from("<4sI4s",blob) == (b"RIFF",len(blob)-8,b"WAVE")
    table = dict(chunks(blob,12))
    assert all(table[k]==v for k,v in chunks(source,12))
    assert struct.unpack_from("<I",table[b"cue "])[0]==len(markers)
    assert list(struct.iter_unpack("<II4sIII",table[b"cue "][4:]))==[
        (i+1,p,b"data",0,0,p) for i,(p,_) in enumerate(markers)]
    assert table[b"LIST"][:4]==b"adtl"
    assert [(k, *struct.unpack_from("<I",v), v[4:]) for k,v in chunks(table[b"LIST"],4)]==[
        (b"labl",i+1,label.encode("ascii")+b"\0") for i,(_,label) in enumerate(markers)]
    with wave.open(io.BytesIO(blob),"rb") as a,wave.open(io.BytesIO(source),"rb") as b:
        assert a.getparams()==b.getparams() and a.readframes(a.getnframes())==b.readframes(b.getnframes())

def photo_payload(source,index):
    p=10
    for _ in range(index+1):
        assert source[p:p+4]==b"APIC"
        n=int.from_bytes(source[p+4:p+8],"big") if source[3]==3 else sum(
            b<<s for b,s in zip(source[p+4:p+8],(21,14,7,0)))
        start=p+10
        p=start+n
    return source[start:p]

route=sys.argv[1].rstrip("/")
cases=json.loads(Path(__file__).with_name("media-b28-cases.json").read_text())
labels={"wav-embed-cue-markers":"Embed cue markers","mp3-extract-cover-art":"Extract cover art","srt-split-long-cues":"Split long cues"}
mimes={"wav":"audio/wav","txt":"text/plain","mp3":"audio/mpeg","srt":"application/x-subrip"}
with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
    for width in (1366,360):
        context=browser.new_context(viewport={"width":width,"height":800},is_mobile=width==360,has_touch=width==360)
        page=context.new_page()
        page.set_default_timeout(18000)
        egress=[]
        def record(req):
            s=unquote(req.url+(req.post_data or ""))
            if "private-b28-media" in s or "PrivateCaption28" in s or (req.method not in {"GET","OPTIONS","HEAD"} and not req.url.endswith("/api/analytics")):
                egress.append(req.url)
        page.on("request",record)
        for c in cases:
            tool=c["tool"]
            guide="/utilities/guides/"+c["slug"]
            workspace="/utilities/"+tool
            assert page.goto(route+guide,timeout=90000).status==200
            uploads=[]
            for index,name in enumerate(c["assets"]):
                with page.expect_download() as download:
                    page.locator(f'a[download][href="/samples/media-b28/{name}"]').click()
                ext=name.rsplit(".",1)[1]
                uploads.append(dict(name=f"private-b28-media-{index}.{ext}",mimeType=mimes[ext],buffer=Path(download.value.path()).read_bytes()))
            page.locator(f'main a[href="{workspace}"]').first.click()
            page.wait_for_url(route+workspace)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            result=page.get_by_role("textbox",name="Result",exact=True)
            # Prove that the React event handlers are ready before setting hidden inputs.
            try_sample=page.get_by_role("button",name="Try sample",exact=True)
            try_sample.click()
            expect(result).not_to_have_value("")
            page.get_by_role("button",name="Clear",exact=True).click()
            expect(result).to_have_value("")
            if "markers" in c:
                pick=page.get_by_label("Unmarked WAV",exact=True)
                pick.set_input_files(uploads[0])
                expect(page.get_by_text(uploads[0]["name"],exact=True)).to_be_visible()
                page.get_by_label("Marker list",exact=True).set_input_files(uploads[1])
                expect(page.get_by_text(uploads[1]["name"],exact=True)).to_be_visible()
            else:
                pick=page.locator('input[type="file"]').first
                pick.set_input_files(uploads[0])
            if "cues" in c:
                page.get_by_label("Characters per cue",exact=True).fill(str(c["max"]))
                page.get_by_label("Minimum new cue length (ms)",exact=True).fill(str(c["min"]))
            run=page.get_by_role("button",name=labels[tool],exact=True)
            run.click()
            expect(result).not_to_have_value("")
            ext=c.get("format","SRT" if "cues" in c else "WAV")
            with page.expect_download() as download:
                page.get_by_role("button",name="Download "+ext,exact=True).click()
            saved=download.value.suggested_filename
            data=Path(download.value.path()).read_bytes()
            if "markers" in c:
                assert saved=="pdf-studio-wav-embed-cue-markers.wav"
                assert "2 cue marker(s) embedded" in result.input_value()
                check_wav(data,uploads[0]["buffer"],c["markers"])
            elif "cues" in c:
                assert saved=="pdf-studio-srt-split-long-cues.srt"
                assert f'{c["kept"]} long cue(s) left intact' in result.input_value()
                s="\n\n".join(f"{i+1}\n{a} --> {b}\n{t}" for i,(a,b,t) in enumerate(c["cues"]))+"\n"
                assert s==data.decode("utf-8")
            else:
                assert saved=="pdf-studio-mp3-cover."+("jpg" if ext=="JPEG" else "png")
                assert f'{c["count"]} supported picture(s)' in result.input_value()
                preview=page.get_by_alt_text("Preview of the extracted cover art",exact=True)
                expect(preview).to_be_visible()
                assert preview.evaluate("img => img.decode().then(() => [img.naturalWidth, img.naturalHeight])")==c["size"]
                assert photo_payload(uploads[0]["buffer"],c["frontIndex"]).endswith(data)
                with Image.open(io.BytesIO(data)) as pic:
                    assert pic.format==ext and pic.size==tuple(c["size"])
                    pic.load()
            pick.set_input_files({**uploads[0],"buffer":b"PrivateCaption28 malformed"})
            expect(result).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button",name="Try sample",exact=True).click()
            expect(result).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
            print("PASS",width,c["slug"],flush=True)
        assert not egress,egress
        context.close()
    browser.close()
