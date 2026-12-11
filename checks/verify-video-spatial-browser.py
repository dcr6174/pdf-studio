"""Check six guide edits with real browser WebM recordings and independent ffmpeg decoding."""
import json
import os
from pathlib import Path
import subprocess
import sys

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
cases = [
    ("video-rotate","turn-a-sideways-board-upright", "landscape", {"Clockwise rotation":"90"},(96,160), (2,0,3,1)),
    ("video-rotate","flip-an-upside-down-portrait-recording", "portrait", {"Clockwise rotation":"180"},(96,160), (3,2,1,0)),
    ("video-crop","remove-two-side-strips-from-a-landscape-clip","landscape",{"Left (pixels)":"16","Right (pixels)":"16"},(128,96),(0,1,2,3)),
    ("video-crop","isolate-one-corner-of-a-portrait-clip","portrait",{"Left (pixels)":"48","Bottom (pixels)":"80"},(48,80),(1,1,1,1)),
    ("video-resize","make-a-landscape-video-fit-a-small-preview","landscape",{"Maximum edge (pixels)":"100"},(100,60),(0,1,2,3)),
    ("video-resize","shrink-a-portrait-video-for-a-narrow-panel","portrait",{"Maximum edge (pixels)":"80"},(48,80),(0,1,2,3)),
]
colors=((220,32,32),(20,218,60),(28,47,224),(226,214,40))
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for vw in (1366,360):
        context=browser.new_context(viewport={"width":vw,"height":800},has_touch=vw==360,is_mobile=vw==360,accept_downloads=True)
        violations=set()
        def privacy(request):
            if "private-source-name" in request.url or "private-source-name" in (request.post_data or "") or (request.method not in {"GET","HEAD","OPTIONS"} and "/api/analytics" not in request.url):
                violations.add(request.url)
        context.on("request",privacy)
        context.route("https://pagead2.googlesyndication.com/**",lambda route:route.abort())
        page=context.new_page()
        for slug,guide,sample,settings,size,expected in cases:
            path="/media/"+slug
            gpath="/media/guides/"+guide
            assert page.goto(origin+gpath).status==200
            with page.expect_download() as download:
                page.get_by_role("link",name="Download worked video sample").click()
            data=download.value.path().read_bytes()
            assert data==(Path(__file__).resolve().parents[1]/"public"/"samples"/"video-spatial"/(sample+".webm")).read_bytes()
            page.locator('main a[href="'+path+'"]').click()
            page.wait_for_url(origin+path);page.wait_for_load_state("networkidle")
            expect(page.locator('main a[href="'+gpath+'"]')).to_be_visible()
            picker=page.locator('main input[type="file"]')
            picker.set_input_files({"name":"private-source-name.webm","mimeType":"video/webm","buffer":data})
            expect(page.locator('video[aria-label="Original video"]')).to_be_visible()
            if sample=="portrait":
                page.get_by_label("Start (seconds)",exact=True).fill("0.25")
                page.get_by_label("Clip length (seconds)",exact=True).fill("0.75")
            for label,value in settings.items():
                if label=="Clockwise rotation":
                    page.get_by_role("combobox",name=label,exact=True).select_option(value)
                else:
                    page.get_by_label(label,exact=True).fill(value)
            action=page.get_by_role("button",name="Create silent clip")
            action.click()
            link=page.get_by_role("link",name="Download WebM")
            expect(link).to_be_visible(timeout=18000)
            with page.expect_download() as result:
                link.click()
            assert result.value.suggested_filename=="pdf-studio-"+slug+".webm"
            output=result.value.path()
            info=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(output)]))
            assert len(info["streams"])==1 and info["streams"][0]["codec_type"]=="video"
            assert (info["streams"][0]["width"],info["streams"][0]["height"])==size
            rgba=subprocess.check_output(["ffmpeg","-v","error","-threads","1","-i",str(output),"-frames:v","1","-threads","1","-f","rawvideo","-pix_fmt","rgb24","-"])
            w,h=size; assert len(rgba)==3*w*h
            for (x,y),index in zip(((w//4,h//4),(3*w//4,h//4),(w//4,3*h//4),(3*w//4,3*h//4)),expected):
                j=(y*w+x)*3
                assert max(abs(a-b) for a,b in zip(rgba[j:j+3],colors[index]))<38,(slug,sample,index,rgba[j:j+3])
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            picker.set_input_files({"name":"broken.webm","mimeType":"video/webm","buffer":b"not video"})
            expect(link).to_have_count(0)
            expect(page.get_by_role("alert")).to_be_visible()
            expect(action).to_be_disabled()
        assert not violations,violations
        context.close()
        print(f"PASS {vw}px: six spatial guides, exact sizes/corner colors, silent WebM, guide links and stale-result clearing.")
    browser.close()
