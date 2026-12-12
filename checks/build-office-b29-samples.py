"""Generate the original synthetic B29 office samples and inline sample PNG."""
from pathlib import Path
from PIL import Image,ImageDraw
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import base64
root=Path(__file__).resolve().parents[1]
d=root/'public/samples/office-b29'
d.mkdir(exist_ok=True,parents=True)
(d/'handoff.md').write_text('# Museum handoff\nMove the display after closing.\nConfirm the route with reception.\n\n## Before arrival\n- Check the keys\n- Keep the original schedule\n',encoding='utf8')
(d/'inert-reference.md').write_text('# Révision d’été\n## Editor notes\nUse the line as a source, not a web link.\n\n<a href="https://example.invalid/">Reference</a>\n\n```text\n# Not a heading\n```\n',encoding='utf8')
(d/'inventory.csv').write_bytes('item,warehouse,code\n"Paper, blue",West,00048\n"Folder ""A""",Main,00102\n'.encode())
(d/'incoming.csv').write_bytes('record,note\n=1+2,"line one\nline two"\n+A1,東京\n'.encode())
wide=Image.new('RGBA',(96,48),(21,121,162,255))
ImageDraw.Draw(wide).rectangle((0,0,21,20),fill=(242,191,33,255))
wide.save(d/'01-exhibit.png')
tall=Image.new('RGBA',(48,96),(211,28,62,255))
ImageDraw.Draw(tall).rectangle((0,0,22,14),fill=(249,217,100,110))
tall.save(d/'02-poster.png')
for name,source in [('wide-exhibit-photos.zip',['01-exhibit.png','02-poster.png'])]:
 with ZipFile(d/name,'w') as z:
  for f in source:z.writestr(ZipInfo(f), (d/f).read_bytes(),ZIP_DEFLATED)
jpeg=Image.new('RGB',(90,60),(15,182,162))
ImageDraw.Draw(jpeg).rectangle((0,0,25,21),fill=(221,81,9))
exif=jpeg.getexif();exif[274]=6;exif[270]='Synthetic orientation example'
jpeg.save(d/'rotated-camera.jpg',quality=94,exif=exif)
b64=base64.b64encode((d/'01-exhibit.png').read_bytes()).decode()
(root/'lib/office-b29-samples.ts').write_text("const samplePng='"+b64+"';\n"+
"export const officeB29Photos=()=>[new File([Uint8Array.from(atob(samplePng),c=>c.charCodeAt(0))],'exhibit.png',{type:'image/png'})];\n"+
"export const officeB29Markdown=()=>[new File(['# Museum handoff\\n- Check the keys\\n- Keep the original schedule\\n'],'handoff.md',{type:'text/markdown'})];\n"+
"export const officeB29Csv=()=>[new File(['item,code\\nPaper,00048\\nFolder,00102\\n'],'inventory.csv',{type:'text/csv'})];\n",encoding='utf8')
