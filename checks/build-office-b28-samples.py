"""Build deterministic Office samples and separately specified expected outputs."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from xml.sax.saxutils import escape
import base64
import json
r=Path(__file__).resolve().parents[1]
before=r/'public/samples/office-b27'
out=r/'public/samples/office-b28'
out.mkdir(parents=True,exist_ok=True)
c=[]
x='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
wps='http://schemas.microsoft.com/office/word/2010/wordprocessingShape'
draw='http://schemas.openxmlformats.org/drawingml/2006/'
mc='http://schemas.openxmlformats.org/markup-compatibility/2006'
rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'

def transform(src,name,edits,extra=None):
    with ZipFile(before/src) as f:
        parts={p:f.read(p) for p in f.namelist()}
    for p,m in edits.items():
        old=parts[p].decode()
        new=m(old)
        assert old!=new,p
        parts[p]=new.encode()
    with ZipFile(out/name,'w') as f:
        for p,data in (parts|(extra or {})).items():
            f.writestr(ZipInfo(p,(2026,1,1,0,0,0)),data,ZIP_DEFLATED)

def case(tool,slug,name,title,how,why,expected,settings=None):
    c.append(dict(tool=tool,slug=slug,asset=name,title=title,input=how,interpretation=why,
        expected=expected if isinstance(expected,str) else json.dumps(expected,indent=2),
        settings=settings or {}))

def box(i,lines,anchor=False,compat=False):
    story=''.join('<w:p><w:r>'+'<w:br/>'.join('<w:t>'+escape(t)+'</w:t>' for t in s.split('\n'))+'</w:r></w:p>' for s in lines)
    core=f'<wp:extent cx="2000000" cy="850000"/><wp:docPr id="{i}" name="Callout {i}"/><a:graphic><a:graphicData uri="{wps}"><wps:wsp><wps:cNvSpPr txBox="1"/><wps:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></wps:spPr><wps:txbx><w:txbxContent>{story}</w:txbxContent></wps:txbx><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic>'
    if anchor:
        core='<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="1" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV>'+core.replace('<wp:docPr','<wp:wrapNone/><wp:docPr')+'</wp:anchor>'
    else:
        core='<wp:inline>'+core+'</wp:inline>'
    core='<w:drawing>'+core+'</w:drawing>'
    if compat:core='<mc:AlternateContent><mc:Choice Requires="wps">'+core+'</mc:Choice><mc:Fallback><w:pict/></mc:Fallback></mc:AlternateContent>'
    return '<w:p><w:r>'+core+'</w:r></w:p>'

def doc(name,boxes):
    def inject(s):
        return s.replace('<w:body>','<w:body>'+''.join(boxes)).replace('<w:document ','<w:document '+f'xmlns:wp="{draw}wordprocessingDrawing" xmlns:a="{draw}main" xmlns:wps="{wps}" xmlns:mc="{mc}" ')
    transform('second-table-owners.docx',name,{'word/document.xml':inject})
doc('extract-editor-callouts.docx',[box(1,['Café sign-off','Use the revised edition.']),box(2,['Owner: Ana'],True,True)])
case('docx-text-box-to-txt','extract-word-callouts-without-body-copy','extract-editor-callouts.docx','Extract Word callouts without copying the body','Open the sample and choose Extract text boxes. Inspect the two headings and compare the callout wording without the cover or table.','These separately anchored and inline boxes keep document order, not their relative positions on the page. The compatibility fallback is not read a second time.','Text box 1\nCafé sign-off\nUse the revised edition.\n\nText box 2\nOwner: Ana\n')
doc('multilingual-handoff-box.docx',[box(1,['తెలుగు\nConfirm the receipt.','Please check again tomorrow.'],True)])
case('docx-text-box-to-txt','retain-line-breaks-in-an-extracted-word-box','multilingual-handoff-box.docx','Retain line breaks in a Word text box','Extract the sample and open the downloaded TXT as UTF-8. Check the Telugu line and both English lines before moving the note to a plain-text system.','An explicit run break and a paragraph break each become a line break. Font, frame appearance and layout do not travel with the text.','Text box 1\nతెలుగు\nConfirm the receipt.\nPlease check again tomorrow.\n')

styles=f'<styleSheet xmlns="{x}"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.000 &quot;PRIVATE_B28_SUFFIX&quot;"/></numFmts><cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="9"/><xf numFmtId="164"/><xf numFmtId="14"/></cellXfs></styleSheet>'
def book(name,sheets):
    edits={'xl/_rels/workbook.xml.rels':lambda s:s.replace('</Relationships>',f'<Relationship Id="fmt" Type="{rel}/styles" Target="styles.xml"/></Relationships>'),'[Content_Types].xml':lambda s:s.replace('</Types>','<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>')}
    for i,indices in enumerate(sheets,1):
        cells=''.join(f'<c r="{chr(65+j)}1"'+(f' s="{n}"' if n is not None else '')+'><v>12345</v></c>' for j,n in enumerate(indices))
        edits[f'xl/worksheets/sheet{i}.xml']=lambda s, m=cells:s[:s.index('<sheetData>')]+'<sheetData><row r="1">'+m+'</row></sheetData></worksheet>'
    transform('external-and-internal-links.xlsx',name,edits,{'xl/styles.xml':styles})
def profile(i,count,absent,*pairs):
    return dict(worksheet=i,storedCells=count,withoutExplicitStyle=absent,formats=[dict(id=id,source='built-in ID' if id<164 else 'custom definition',count=n) for id,n in pairs])
knob='Worksheet number (in workbook order)'
book('audit-percent-and-custom.xlsx',[[0],[None,1,1,2]])
case('xlsx-number-format-profile','spot-a-custom-format-in-a-shared-excel-tab','audit-percent-and-custom.xlsx','Spot a custom number format in a shared Excel tab','Profile worksheet 2. Check that two cells show built-in ID 9, one shows custom ID 164, and one has no explicit style.','The report omits cell values, addresses and format strings. The unstyled stored cell is deliberately not classed as General.',profile(2,4,1,(9,2),(164,1)),{knob:'2'})
book('separate-default-date.xlsx',[[0,None,None,3],[1]])
case('xlsx-number-format-profile','distinguish-explicit-and-missing-excel-cell-styles','separate-default-date.xlsx','Distinguish explicit and missing Excel cell styles','Profile worksheet 1 and look for explicit General ID 0, date ID 14, and the separate count of two cells with no style reference.','The IDs are declared in stored styles. This is not a simulation of Excel’s effective number display, row or column defaults, or locale.',profile(1,4,2,(0,1),(14,1)),{knob:'1'})

def timing(*groups):
    def group(i,mode):
        attr=f' nodeType="{mode}"' if mode else ''
        effect=f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{10+i}" dur="500"/><p:tgtEl><p:spTgt spid="2"/></p:tgtEl></p:cBhvr></p:animEffect>'
        return f'<p:par><p:cTn id="{i}"{attr}><p:childTnLst>{effect}</p:childTnLst></p:cTn></p:par>'
    return '<p:timing><p:tnLst>'+''.join(group(i,k) for i,k in enumerate(groups,1))+'</p:tnLst></p:timing>'
def deck(name,spec):
    transform('selected-slide-only-pictures.pptx',name,{f'ppt/slides/slide{i}.xml':lambda s, f=frag,h=hidden:s.replace('</p:sld>',f+'</p:sld>').replace('<p:sld ','<p:sld show="0" ' if h else '<p:sld ') for i,frag,hidden in spec})
def slide(i,hidden,counts):
    return dict(slide=i,hidden=hidden,behaviorCount=sum(counts),starts=dict(zip(['clickEffect','withEffect','afterEffect','notClassified'],counts)))
deck('transition-is-not-animation.pptx',[(1,'<p:transition advClick="1"><p:fade/></p:transition>',False),(2,timing('clickEffect','withEffect'),False)])
case('pptx-animated-slide-finder','find-slide-object-animation-not-transitions','transition-is-not-animation.pptx','Find slide-object animation, not transitions','Scan both slides. Verify slide 2 is the only match. Compare its click and with-effect counts.','Slide 1 contains a transition, but no animation behavior. Each output count refers to saved behavior declarations, not a prediction of how many effects viewers will see.',dict(slidesReviewed=2,slides=[slide(2,False,(1,1,0,0))]))
deck('hidden-animation-check.pptx',[(1,timing('afterEffect',''),True)])
case('pptx-animated-slide-finder','find-animation-on-a-hidden-backup-slide','hidden-animation-check.pptx','Find animation on a hidden backup slide','Scan both slides. Check that slide 1 is marked hidden and its second behavior is not classified.','A hidden slide can still contain a timing tree. The unclassified entry lacks one of the three recognized start-group labels; playback time is not inferred.',dict(slidesReviewed=2,slides=[slide(1,True,(0,0,1,1))]))

(r/'checks/office-b28-cases.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n')
g=[dict(**{k:d[k] for k in ('tool','slug','title','input','expected','interpretation')},sampleAsset='/samples/office-b28/'+d['asset'],sampleLabel='Download the Office example') for d in c]
(r/'lib/office-b28-guides.ts').write_text('export const officeB28Guides='+json.dumps(g,ensure_ascii=False,indent=2)+' as const;\n')
sample={Path(d['asset']).suffix[1:]:base64.b64encode((out/d['asset']).read_bytes()).decode() for d in c[::2]}
(r/'lib/office-b28-samples.ts').write_text('const samples='+json.dumps(sample,separators=(',',':'))+" as const;\nexport function officeB28Sample(kind:keyof typeof samples){return [new File([Uint8Array.from(atob(samples[kind]),c=>c.charCodeAt(0))],'office-inspection-sample.'+kind)];}\n")
