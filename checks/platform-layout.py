"""Check actual built SSR markup with its route CSS in Chromium. No hydration or external requests."""
import os, sys, pathlib, json, re, collections, time
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
root=pathlib.Path(sys.argv[1])
rows=json.loads((root/'rendered.json').read_text())
assets=pathlib.Path('dist/client').resolve()
widths=[320,360,390,430,768,1024,1280,1440,1920]
styles=collections.defaultdict(list)
for n,r in enumerate(rows):
    if r['http']==200: styles[tuple(r['css'])].append(n)
def body(i):
    source=(root/'html'/f'{i}.html').read_text()
    return re.search('<body[^>]*>(.*)</body>',source,re.S)[1].replace('src="/','src="'+assets.as_uri()+'/')
timer=time.monotonic()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),args=['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files'])
    page=browser.new_page(viewport={'width':1440,'height':956})
    page.route(re.compile('^https?://'),lambda r:r.abort())
    result={}
    with (root/'layouts.ndjson').open('w') as stream:
        for css,ids in sorted(styles.items(),key=lambda it:-len(it[1])):
            assert all((assets/file[1:]).exists() for file in css)
            h='<!doctype html><html lang="en"><head>'+''.join('<link rel="stylesheet" href="'+(assets/f[1:]).as_uri()+'">' for f in css)+'</head><body class="antialiased">'+body(ids[0])+'</body></html>'
            (root/'layout.html').write_text(h)
            page.goto((root/'layout.html').resolve().as_uri())
            page.evaluate("async()=>await document.fonts.ready")
            assert page.evaluate("document.styleSheets.length")>=len(css)
            for start in range(0,len(ids),16):
                chunk=ids[start:start+16]
                measurements=page.evaluate("""({html,widths})=>{
                    const frame=document.createElement('iframe');
                    frame.height=850;frame.style.border='0';document.body.replaceChildren(frame);
                    const doc=frame.contentDocument;
                    doc.head.innerHTML=document.head.innerHTML+'<style>*{transition:none!important;animation:none!important}</style>';
                    doc.body.className='antialiased';
                    return (async()=>{
                    await new Promise((resolve,reject)=>{if(!doc.querySelectorAll('link').length)resolve(); Promise.all([...doc.querySelectorAll('link')].map(l=>l.sheet?true:new Promise((a,b)=>{l.onload=a;l.onerror=b}))).then(resolve,reject)});
                    doc.body.innerHTML=html[0];void doc.documentElement.offsetWidth;await doc.fonts.ready;
                    return html.map(markup=>{
                      doc.body.innerHTML=markup;
                      const problems={};
                      for(const width of widths){
                        frame.width=width;
                        const el=doc.documentElement, delta=el.scrollWidth-el.clientWidth;
                        if(el.clientWidth!==width||delta>1||!el.scrollHeight||!doc.querySelector('h1')) {
                          const overflow=[...doc.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>width+1&&e.getBoundingClientRect().width>0).map(e=>[e.tagName,String(e.className).slice(0,60)]).slice(0,4);
                          problems[width]={delta,viewport:el.clientWidth,h1:!!doc.querySelector('h1'),overflow};
                        }
                      }
                      return problems;
                    });
                    })()
                }""",{'html':[body(i) for i in chunk],'widths':widths})
                for i,data in zip(chunk,measurements):
                    result[rows[i]['path']]=data
                    stream.write(json.dumps([rows[i]['path'],data])+'\n')
                stream.flush()
                if len(result)%100<16: print(len(result),sum(bool(v) for v in result.values()),int(time.monotonic()-timer),flush=True)
    (root/'layout.html').unlink()
    print('Pages',len(result),'with issues',sum(bool(v) for v in result.values()),'widths',widths)
    browser.close()
