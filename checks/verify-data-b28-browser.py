#!/usr/bin/env python3
"""Six worked-guide cases on desktop and narrow touch, with real generated downloads."""
import csv
import io
import json
import os
from pathlib import Path
import re
import sys
import zipfile
from playwright.sync_api import sync_playwright, expect

base = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4188").rstrip("/")
sentinel="private-b28-sentinel"
# Existing SiteFrame loads this static advertising script. Block network outside
# the candidate Worker; record requests before aborting and require exact URL,
# GET and empty body for the only expected third-party request.
ad_url="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1116637142188934"
def download(page,label,suffix):
    with page.expect_download() as event:
        page.get_by_role("button",name=label,exact=True).click()
    value=event.value
    assert value.suggested_filename.startswith("pdf-studio-") and value.suggested_filename.endswith(suffix)
    return Path(value.path()).read_bytes()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or "/usr/bin/chromium",args=["--no-sandbox"])
    for width in (1366,360):
        context=browser.new_context(viewport={"width":width,"height":900},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route(re.compile(r"^https?://"), lambda route: route.continue_() if route.request.url.startswith(base+"/") else route.abort())
        page=context.new_page()
        observed=[]
        def record(request):
            observed.append((request.method,request.url,request.post_data or "",request.all_headers()))
        page.on("request",record)
        page_errors=[]
        page.on("pageerror",lambda error: page_errors.append(str(error)))
        def open_tool(slug, guide):
            tool_path="/utilities/"+slug
            guide_path="/utilities/guides/"+guide
            assert page.goto(base+guide_path).ok
            expect(page.locator("main h1")).to_be_visible()
            page.locator(f'main a[href="{tool_path}"]').first.click()
            page.wait_for_url(base+tool_path)
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            expect(page.locator(".data-b28 fieldset")).to_be_enabled()
            assert page.locator(".data-b28").evaluate("(e)=>e.scrollWidth<=e.clientWidth+2")
        def run(name):
            page.get_by_role("button",name=name,exact=True).click()
        def alert(pattern):
            expect(page.locator(".data-b28 [role=alert]")).to_have_text(re.compile(pattern))
        # XML guide 1: broken value followed by its escaped repair.
        open_tool("xml-syntax-check", "repair-a-bare-ampersand-in-an-xml-title")
        xml=page.get_by_label("XML text")
        malformed="<catalog><title>Research & Development</title></catalog>"
        xml.fill(malformed)
        run("Check XML syntax")
        alert("not well-formed")
        expect(page.get_by_role("button",name="Download JSON report")).to_have_count(0)
        for invalid in ('<p:unknown/>','<a/><b/>','<a id="1" id="2"/>','<a>'):
            xml.fill(invalid)
            run("Check XML syntax")
            alert("not well-formed")
        xml.fill(malformed.replace("&","&amp;"))
        run("Check XML syntax")
        assert json.loads(download(page,"Download JSON report",".json"))=={"wellFormed":True,"root":"catalog","elements":2,"depth":2}
        # XML guide 2: file picker, namespaced depth; do not load declarations or resource links.
        open_tool("xml-syntax-check", "verify-namespaced-elements-in-a-local-feed-export")
        namespaced=b'<?xml version="1.0"?>\n<w:feed xmlns:w="urn:workshop"><w:item id="007"><w:meta/></w:item><w:item id="008"/></w:feed>'
        page.get_by_label("Choose XML file").set_input_files({"name":sentinel+".xml","mimeType":"application/xml","buffer":namespaced})
        expect(xml).to_have_value(namespaced.decode())
        run("Check XML syntax")
        assert json.loads(download(page,"Download JSON report",".json"))=={"wellFormed":True,"root":"w:feed","elements":4,"depth":3}
        xml.fill('<!DOCTYPE x SYSTEM "https://private-b28-sentinel.invalid/test"><x/>')
        run("Check XML syntax")
        alert("DOCTYPE")
        xml.fill('<?xml-stylesheet href="https://private-b28-sentinel.invalid/x" type="text/xsl"?><x><img src="https://private-b28-sentinel.invalid/test"/></x>')
        run("Check XML syntax")
        assert json.loads(download(page,"Download JSON report",".json"))["elements"]==2
        # Namespace guides: inherited default, explicit reset, qualified attributes and rebinding.
        for guide,raw,expected in [
          ("check-default-namespace-and-plain-attributes-in-xml",'<index xmlns="urn:book"><item ref="007"/><appendix xmlns=""><page/></appendix></index>',{
            "declarations":[dict(path="/1",prefix="",uri="urn:book"),dict(path="/1/2",prefix="",uri="")],
            "usage":[dict(prefix="",uri="urn:book",elements=2,attributes=0),dict(prefix="",uri="",elements=2,attributes=1)],
          }),
          ("find-a-rebound-prefix-in-a-combined-xml-export",'<root xmlns:m="urn:legacy"><m:item m:id="old"/><block xmlns:m="urn:new"><m:item m:id="new"/></block><m:tail/></root>',{
            "declarations":[dict(path="/1",prefix="m",uri="urn:legacy"),dict(path="/1/2",prefix="m",uri="urn:new")],
            "usage":[dict(prefix="",uri="",elements=2,attributes=0),dict(prefix="m",uri="urn:legacy",elements=2,attributes=1),dict(prefix="m",uri="urn:new",elements=1,attributes=1)],
          }),
        ]:
            open_tool("xml-namespace-inventory",guide)
            source=page.get_by_label("XML text")
            source.fill(raw)
            run("Inventory namespaces")
            assert json.loads(download(page,"Download JSON report",".json"))==expected
        source.fill('<broken xmlns="urn:x"><p:without-binding/></broken>')
        run("Inventory namespaces")
        alert("not well-formed")
        expect(page.get_by_role("button",name="Download JSON report")).to_have_count(0)
        private_uri="https://"+sentinel+".invalid/ns"
        source.fill('<a xmlns:p="'+private_uri+'" id="'+sentinel+'"><p:b/>'+sentinel+'</a>')
        run("Inventory namespaces")
        report=download(page,"Download JSON report",".json").decode()
        assert report.count(sentinel)==2 and json.loads(report)["declarations"][0]["uri"]==private_uri
        assert json.loads(report)["usage"][0]["attributes"]==1
        # CSV guides: check typed local ZIP outputs against independent Python CSV decoding.
        for guide,raw,col in [
            ("split-dispatch-rows-into-branch-files",'id,team,note\n001,East,"with, comma"\n002,West,Ready\n003,East,Later',"team"),
            ("keep-blank-and-zero-padded-bin-groups-separate",'stock,bin,note\n10,01,"first\nline"\n11,1,ready\n12,,unassigned\n13,01,again\n14, 01,review',"bin"),
        ]:
            open_tool("csv-split-by-group",guide)
            source=page.get_by_label("CSV text")
            source.fill(raw)
            run("Read columns")
            page.get_by_label("Group by column").select_option(label=col)
            run("Create ZIP")
            payload=download(page,"Download ZIP",".zip")
            with zipfile.ZipFile(io.BytesIO(payload)) as z:
                assert z.testzip() is None
                rows=list(csv.reader(io.StringIO(raw)))
                header=rows.pop(0)
                group_col=header.index(col)
                groups={}
                for row in rows:
                    groups.setdefault(row[group_col],[]).append(row)
                manifest=json.loads(z.read("groups.json"))
                assert manifest["column"]==col and manifest["records"]==len(rows)
                assert len(manifest["groups"])==len(groups)
                assert z.namelist()[-1]=="groups.json"
                for i,((key,group_rows),record) in enumerate(zip(groups.items(),manifest["groups"]),1):
                    name=f"group-{i:03}.csv"
                    assert record==dict(file=name,group=key,records=len(group_rows))
                    assert list(csv.reader(io.StringIO(z.read(name).decode())))==[header,*group_rows]
        source.fill('group,value\nhere,"=1+2"')
        run("Read columns")
        run("Create ZIP")
        alert("formula-like")
        expect(page.get_by_role("button",name="Download ZIP")).to_have_count(0)
        source.fill('group,value\nhere,'+sentinel)
        run("Read columns")
        run("Create ZIP")
        assert download(page,"Download ZIP",".zip")
        run("Clear")
        expect(source).to_have_value("")
        expect(page.get_by_role("button",name="Download ZIP")).to_have_count(0)
        assert not page_errors,page_errors
        assert page.url==base+"/utilities/csv-split-by-group",page.url
        assert not [i for i, (_,url,body,headers) in enumerate(observed) if
                   sentinel in (url+"\n"+body+"\n"+json.dumps(headers)).lower()]
        external=[entry[:3] for entry in observed if not entry[1].startswith(base+"/") and not entry[1].startswith("blob:")]
        assert all(entry==("GET",ad_url,"") for entry in external),external
        writes=[item[:2] for item in observed if item[0] not in {"GET","HEAD","OPTIONS"}]
        assert all(method=="POST" and url==base+"/api/analytics" for method,url in writes),writes
        print(f"PASS width {width}: 6 worked guides, real downloads, repair, malformed, CSV safeguards and no private egress.",flush=True)
        context.close()
    browser.close()
