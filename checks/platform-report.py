"""Build a per-path ledger and compact evidence archive from completed QA runs."""
from pathlib import Path
from collections import Counter, defaultdict
import csv, io, json, sys, zipfile
root=Path(sys.argv[1])
out=Path('docs/platform')
out.mkdir(parents=True,exist_ok=True)
def read(name):return json.loads((root/(name+'.json')).read_text())
def lines(name):return list(map(json.loads,(root/(name+'.ndjson')).open()))
def last(name,key):return list({key(a):a for a in lines(name)}.values())
def dump(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n'
routes=read('rendered')
inventory=read('components')
styles=read('styles')
catalog=read('catalog')
native=read('native')
suite=dict(lines('suites'))
processing=read('processing')
layout=dict(lines('layouts'))
screens=lines('interactive')
editor=last('editor',lambda v:v['width'])
baseline=root.parent/'before'
old_layout=dict(map(json.loads,(baseline/'layouts.ndjson').open()))
old_screens=list(map(json.loads,(baseline/'interactive.ndjson').open()))
tested={}
groups={}
def evidence(path,layer,test):
    tested[path]=(layer,test)
for item in last('flows',lambda v:v['path']):
    if item.get('passed') and item['widths']==[1280,390]:evidence(item['path'],'Browser sample',item['flow'])
groups['flows']=last('flows',lambda v:v['path'])
for key in ('standalone','special','media-runs','presets'):
    runs=last(key,lambda v:(v['path'],v['width']))
    groups[key]=runs
    for path in set(v['path'] for v in runs):
        ok={v['width'] for v in runs if v['path']==path and v.get('passed')}
        if {390,1280}<=ok:evidence(path,'Browser action',key)
if {320,360,390,430,768,844,1024,1280,1440,1920}=={a['width'] for a in editor if a['passed']}:
    evidence('/tools/edit-pdf-text','Browser action','platform-editor + platform-typing')
def fixture(path,name):
    if native.get(name)==0:evidence(path,'Processing test',name)
def browser(path,name):
    if suite.get(name)==0:evidence(path,'Browser suite',name)
browser('/','home-revamp')
browser('/sitemap','studio-directory')
browser('/tools/create-fillable-pdf','studio-forms')
mappings={
 'practical-b26':'audio-noise-generator css-frosted-glass duration-calculator',
 'media-workflow-b26':'pomodoro-timer',
 'interactive-b25':'keyboard-inspector metronome frequency-sweep',
 'education-b24':'typing-speed-test random-name-picker credit-weighted-gpa',
 'design-b23':'code-to-image css-bento-grid css-type-scale',
 'raster-generator-b23':'placeholder-image-maker seeded-noise-texture mesh-gradient-image',
 'filename-audit':'filename-collision-audit','scientific-ui':'premium-scientific-calculator','linear-barcode':'barcode-generator',
 'retail-label':'retail-barcode-label-sheet','exam-seating':'exam-seating-planner',
 'xlsx-inventory':'xlsx-sheet-inventory','omr-sheet':'omr-sheet-maker',
 'classroom-sheets':'arithmetic-worksheet-maker scoring-rubric-maker spelling-dictation-sheet',
 'local-design':'font-pairing-playground font-metadata-inspector svg-structure-inspector',
 'local-comparisons':'csv-field-compare zip-manifest-compare','markdown-png':'markdown-to-png',
 'image-proof':'image-color-vision image-to-ascii','photo-caption':'add-text-to-photo',
 'sprite-sheet':'sprite-sheet-generator','app-icon':'app-icon-generator','gif-extractor':'gif-frame-extractor',
 'image-prep':'image-split-grid image-trim-transparent','design-studio':'screenshot-studio social-image-maker',
 'video-ui':'video-information video-frame-capture video-contact-sheet video-to-gif',
 'video-spatial':'video-rotate video-crop video-resize','audio-join':'audio-joiner','spectrogram':'wav-spectrogram',
 'business-documents':'invoice receipt quote packing-slip','archives':'create-zip browse-zip batch-rename'
}
routing={slug:name for name,slugs in mappings.items() for slug in slugs.split()}
implementations={
 'extra-pdf':'bookmarks halve remove-annotations create-form','processing-stages':'workflow',
 'creative-pdf':'cut-collect fold-lab attachment-map','pdf-reading-order':'pdf-reading-order-review',
 'lab-visual':'sketch-pdf poster-collage pdf-to-gif','ocr-correction':'ocr',
 'printables':'mini-zine-maker photo-booth-strips custom-bingo giant-poster photo-coloring-page printable-flashcards',
 'lab':'whiteboard flipbook word-cloud page-palette','handwriting':'text-to-handwriting handwriting-practice notebook-maker',
 'watermark-removal':'remove-watermark','image-size':'image-size-reducer','daily-mood-canvas':'daily-mood-canvas',
}
engine={slug:name for name,slugs in implementations.items() for slug in slugs.split()}
for t in catalog:
    p=t['href']
    if p in tested:continue
    slug=p.split('/')[-1]
    code=t.get('pdfId',slug)
    if code in processing['engineTools']:fixture(p,'studio')
    elif code in engine:fixture(p,engine[code])
    else:browser(p,routing.get(slug,slug))
for entry in ('intake','specialist-entry'):
    intake=last(entry,lambda item:(item['path'],item['width']))
    groups[entry]=intake
    assert intake and all(it.get('passed') for it in intake)
    for path in {it['path'] for it in intake}:
        assert {it['width'] for it in intake if it['path']==path}=={390,1280}
        if tested.get(path,('',''))[0]=='Processing test':
            evidence(path,'Browser intake + processing',tested[path][1]+' + platform-'+entry)
ui={r['path'] for r in routes if r['http']==200}
paths={r['path'] for r in routes}
bad_links=sorted({h for r in routes for h in r.get('links',[]) if h and h not in paths and not (Path('dist/client')/h[1:]).is_file()})
assert not bad_links,bad_links[:10]
assert all(r['redirect'] in ui for r in routes if r['http'] in (307,308))
assert ui==set(layout) and not any(layout.values())
assert all(v.get('status')==200 and v.get('h1')==1 and not v.get('errors') and not v['axe'] and v['excess']<=1 and not v.get('exception') for v in screens)
assert all(c==0 for c in list(native.values())+list(suite.values()))
assert all(all(v.get('passed') for v in groups[k]) for k in ('standalone','presets','special','media-runs'))
assert all(t['href'] in tested for t in catalog),[t['href'] for t in catalog if t['href'] not in tested]
def chart(rows):
    buf=io.StringIO()
    csv.writer(buf,lineterminator='\n').writerows(rows)
    return buf.getvalue()
def title(r):
    return r.get('title') or r.get('redirect') or ('Owner only' if r['http']==403 else 'Retired address')
def family(r):
    if r['path']=='/':return 'Home'
    if r['path']=='/sitemap':return 'Site map'
    if r.get('id')=='native-text':return 'Existing text'
    if r.get('category'):return r['category']
    if r['path'].startswith('/tools/'):return 'pdf'
    if '/guides/' in r['path'] or '/blog/' in r['path']:return 'Guides and articles'
    return 'Navigation and information'
def profile(r):
    if r['http']==403:return ['Owner gate','Blocked','Restricted','Access boundary only','No private session','N/A','N/A']
    if r['http'] in (307,308,410):return ['Routing','Preserved','HTTP test',str(r['http']),'N/A','N/A','N/A']
    p=r['path']
    kind,ref=tested.get(p,('HTTP + links','Page read'))
    return [family(r),'Shared UI updated' if p!='/sitemap' else 'New',kind,ref,'Pass' if p in audited else 'Not sampled','Pass','Pass']
audited={item['path'] for item in screens}
headers=['Path','Page or destination','HTTP','Source','Family','Implementation','Functional coverage','Evidence','Screenshots + axe','Desktop layout','Mobile layout']
rows=[headers]
for r in sorted(routes,key=lambda a:a['path']):
    data=profile(r)
    rows.append([r['path'],title(r),r['http'],r['template'],*data])
    r['coverage']=dict(zip(headers[4:],data))
    r['baselineOverflow']=old_layout.get(r['path'],{})
    r['sourceGraph']='components.json'
    r['sharedLayout']='app/layout.tsx' if r['http']==200 else None
(out/'coverage.csv').write_text(chart(rows))
summary={**read('summary'),'http':dict(Counter(r['http'] for r in routes)),
 'desktopAndMobile':len(layout),'testedWidths':[320,360,390,430,768,1024,1280,1440,1920],
 'uniquePathsLinked':len({h for r in routes for h in r.get('links',[]) if h}),
 'brokenLinks':bad_links,'browserSuites':len(suite),'processingAndSourceSuites':len(native),
 'browserScreens':len(screens),'editorWidths':len(editor),'beforeOverflow':sum(bool(v) for v in old_layout.values()),
 'afterOverflow':sum(bool(v) for v in layout.values()),
 'toolsByLayer':dict(Counter(tested[t['href']][0] for t in catalog))}
(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
templates=sorted({r['template'] for r in routes}|{f for f in inventory if f.endswith('/page.tsx')})
template_rows=[['Source','Paths','Direct dependencies','Controls','State variables','Conditional branches']]
for f in templates:
    m=inventory[f]
    template_rows.append([f,sum(r['template']==f for r in routes),' '.join(m['imports']),' '.join(m['elements']),' '.join(m['states']),len(m['conditions'])])
(out/'templates.csv').write_text(chart(template_rows))
with zipfile.ZipFile(root/'evidence.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for k,data in {'routes':routes,'components':inventory,'styles':styles,'tools':catalog,
         'layout-exceptions':layout,'before-layout-exceptions':old_layout,'before-browser':old_screens,
         'after-browser':screens,'editor':editor,'suites':suite,'native':native,'processing':processing,**groups}.items():
        z.writestr(k+'.json',dump(data))
print(dump({key:summary[key] for key in ('http','toolsByLayer','browserScreens','processingAndSourceSuites','browserSuites')}))
