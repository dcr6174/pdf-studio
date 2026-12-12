"""Interactive and accessibility checks for production builds in an isolated local Worker."""
import os, json, pathlib, re, time
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.environ['STUDIO_QA'])
origin=os.environ['STUDIO_TEST_URL']
pages=['/','/tools/edit-pdf-text','/tools/add-text-and-images','/tools/merge-pdf','/tools/compress-pdf','/tools/pdf-to-word','/tools/sign-pdf','/tools','/guides','/blog','/utilities','/utilities/json-formatter','/lab/image-studio','/lab/image-resizer','/planning/weighted-grade','/archives/create-zip','/business/invoice','/media/video-to-gif','/privacy','/contact','/help','/sitemap']
if out.name=='before':pages.remove('/sitemap')
with sync_playwright() as p, (out/'interactive.ndjson').open('w') as stream:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (390,1440):
        page=browser.new_page(viewport={'width':width,'height':900},is_mobile=width<600,has_touch=width<600)
        page.set_default_timeout(12000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)[:240]))
        page.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' and 'net::ERR_FAILED' not in m.text else None)
        page.route(re.compile('^https://'),lambda r:r.abort())
        for path in pages:
            errors.clear()
            result={'path':path,'width':width,'errors':errors}
            try:
                result['status']=page.goto(origin+path,wait_until='load',timeout=45000).status
                page.evaluate('async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame)}')
                result.update(page.evaluate("""()=>({excess:document.documentElement.scrollWidth-innerWidth,h1:document.querySelectorAll('h1').length,js:performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.js')).reduce((n,r)=>n+r.decodedBodySize,0),css:performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.css')).reduce((n,r)=>n+r.decodedBodySize,0)})"""))
                page.screenshot(path=out/((path.strip('/').replace('/','-')or'home')+f'-{width}.png'),animations='disabled')
                page.add_script_tag(path='node_modules/axe-core/axe.min.js')
                result['axe']=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary.slice(0,240)])])""")
            except Exception as err:result['exception']=str(err)[:240]
            stream.write(json.dumps(result)+'\n');stream.flush()
            print(width,path,result.get('excess'),len(errors),[v[0] for v in result.get('axe',[])],result.get('exception','')[:80],flush=True)
        page.context.close()
    browser.close()
