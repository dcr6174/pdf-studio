"""Create six original deterministic OpenDocument fixtures."""
from base64 import b64encode
import json
from pathlib import Path
from xml.sax.saxutils import escape,quoteattr
from zipfile import ZipFile, ZipInfo, ZIP_STORED, ZIP_DEFLATED

repo=Path(__file__).resolve().parents[1]
folder=repo/'public/samples/office-b36'
folder.mkdir(exist_ok=True,parents=True)
ns={'office':'office','text':'text','draw':'drawing','table':'table','presentation':'presentation','style':'style','manifest':'manifest','fo':'xsl-fo-compatible','svg':'svg-compatible'}
namespace=lambda keys:' '.join(f'xmlns:{k}="urn:oasis:names:tc:opendocument:xmlns:{ns[k]}:1.0"' for k in keys)
families={'ods':'spreadsheet','odp':'presentation','odt':'text'}
data={}
def member(z,name,value,kind=ZIP_DEFLATED):
 i=ZipInfo(name,(2026,1,1,0,0,0))
 i.compress_type=kind
 z.writestr(i,value.encode('utf-8'))
def save(name,inner,style=''):
 ext=name.split('.')[-1]
 kind=families[ext]
 mimetype='application/vnd.oasis.opendocument.'+kind
 mime_xml=f'<manifest:manifest {namespace(["manifest"])} manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="{mimetype}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/></manifest:manifest>'
 odf=f'<?xml version="1.0" encoding="UTF-8"?><office:document-content {namespace(k for k in ns if k!="manifest")} office:version="1.3"><office:automatic-styles>{style}</office:automatic-styles><office:body><office:{kind}>{inner}</office:{kind}></office:body></office:document-content>'
 p=folder/name
 with ZipFile(p,'w') as z:
  member(z,'mimetype',mimetype,ZIP_STORED)
  member(z,'content.xml',odf)
  member(z,'META-INF/manifest.xml',mime_xml)
 data[name]=b64encode(p.read_bytes()).decode()
def text(value): return f'<table:table-cell office:value-type="string"><text:p>{escape(value)}</text:p></table:table-cell>'
def num(value): return f'<table:table-cell office:value-type="float" office:value="{value}"><text:p>{value}</text:p></table:table-cell>'
def trow(*cells): return '<table:table-row>' + ''.join(cells) + '</table:table-row>'
def sheet(name,*rows): return f'<table:table table:name={quoteattr(name)}><table:table-column/>' + ''.join(rows)+'</table:table>'
save('market.ods',sheet('Orders',trow(text('Order'),text('Units'),text('Packed')),trow(text('007'),num('12'),'<table:table-cell office:value-type="boolean" office:boolean-value="true"><text:p>TRUE</text:p></table:table-cell>'))+sheet('Returns',trow(text('Item'),text('Count')),trow(text('Telugu sample'),num('1'))))
save('lab.ods', sheet('Samples',trow(text('Formula-looking label'),text('Received'),text('Test ratio')),trow(text('=1+2'),'<table:table-cell office:value-type="date" office:date-value="2028-02-29"><text:p>29 Feb 2028</text:p></table:table-cell>','<table:table-cell office:value-type="percentage" office:value="0.125"><text:p>12.5%</text:p></table:table-cell>'),'<table:table-row table:number-rows-repeated="2"><table:table-cell table:number-columns-repeated="2"/>'+text('పరీక్ష')+'</table:table-row>'))
def slide(name,title,*lines,hide=False,notes=''):
 def box(kind,ys,contents):
  return f'<draw:frame presentation:class="{kind}" svg:x="1cm" svg:y="{ys}cm" svg:width="24cm" svg:height="3cm"><draw:text-box>{contents}</draw:text-box></draw:frame>'
 def paragraphs(values): return ''.join(f'<text:p>{escape(l)}</text:p>' for l in values)
 media=box('title',1,paragraphs([title]))+box('outline',5,paragraphs(lines))
 if notes: media+='<presentation:notes>'+box('text',6,paragraphs([notes]))+'</presentation:notes>'
 visibility=' presentation:visibility="hidden"' if hide else ''
 return f'<draw:page draw:name={quoteattr(name)} draw:master-page-name="Default"{visibility}>{media}</draw:page>'
save('handover.odp',slide('Opening','Handover & stores','Check the packed orders.','Count returned crates.')+slide('Closing','Confirm at close','Leave the revised list at the desk.'))
save('orient.odp', slide('Arrival','Orientation','స్వాగతం',notes='private-note-excluded')+slide('Internal','private-slide-excluded','Manager only',hide=True)+slide('Exit','Before leaving','Check your bag.'))
save('welcome.odt','<text:sequence-decls><text:sequence-decl text:display-outline-level="0" text:name="Illustration"/></text:sequence-decls><text:h text:outline-level="1">Welcome &amp; setup</text:h><text:p>స్వాగతం<text:s text:c="2"/>team.</text:p><text:h text:outline-level="2">Next steps</text:h><text:p>Read this line.<text:line-break/>Then check the list.</text:p>')
save('packing.odt','<text:h text:outline-level="1">Packing checklist</text:h><text:list><text:list-item><text:p>Outer carton</text:p><text:list><text:list-item><text:p>Small labels</text:p></text:list-item></text:list></text:list-item><text:list-item><text:p>Inner tray<text:tab/>Ready</text:p></text:list-item></text:list>')
first={ext:f for ext,f in [('ods','market.ods'),('odp','handover.odp'),('odt','welcome.odt')]}
values={key:[name,data[name]] for key,name in first.items()}
(repo/'lib/office-b36-samples.ts').write_text('const samples='+json.dumps(values,separators=(',',':'))+' as const;\nexport const officeB36Sample=(id:keyof typeof samples)=>[new File([Uint8Array.from(atob(samples[id][1]),c=>c.charCodeAt(0))],samples[id][0])];\n')
