from pathlib import Path
import base64
import json
from zipfile import ZIP_STORED, ZipFile, ZipInfo

from PIL import Image

root = Path(__file__).resolve().parents[1]
samples = root / "public/samples/png-raster-b34"
samples.mkdir(parents=True, exist_ok=True)

def png(name, mode, dims, pixels):
    image = Image.new(mode, dims)
    image.putdata(pixels)
    image.save(samples / name)

def cube(name, title, transform):
    rows = ['# Original PDF Studio B34 fixture', f'TITLE "{title}"', 'LUT_3D_SIZE 2', 'DOMAIN_MIN 0 0 0', 'DOMAIN_MAX 1 1 1']
    rows.extend(' '.join(map(str, transform(r,g,b))) for b in (0,1) for g in (0,1) for r in (0,1))
    (samples / name).write_text('\n'.join(rows) + '\n', encoding='utf-8')

png('raised-lip.png','L',(4,1),[0,0,255,255])
png('ridge-profile.png','L',(1,5),[0,255,255,255,0])
png('brand-swatches.png','RGB',(3,1),[(255,64,16),(0,255,128),(16,32,224)])
png('grade-mixed-colors.png','RGB',(2,2),[(255,128,64),(128,128,32),(255,0,127),(0,255,255)])
png('lighting-proof.png','RGB',(2,2),[(255,255,255),(237,238,180),(50,80,110),(0,0,0)])
png('dark-ui-proof.png','RGB',(3,2),[(0,0,255),(18,18,18),(19,19,19),(255,0,0),(245,245,245),(244,244,244)])
cube('brand-channel-grade.cube','Channel grade',lambda r,g,b:(b,r,g))
cube('nonlinear-grade.cube','Mixed color grade',lambda r,g,b:(r*g,g*(1-b),b))
for output, files in [
    ('brand-grade-example.zip',['brand-swatches.png','brand-channel-grade.cube']),
    ('mixed-grade-example.zip',['grade-mixed-colors.png','nonlinear-grade.cube']),
]:
    with ZipFile(samples / output, 'w') as archive:
        for file in files:
            archive.writestr(ZipInfo(file,(2000,1,1,0,0,0)),(samples / file).read_bytes(),ZIP_STORED)

names=['raised-lip.png','brand-swatches.png','brand-channel-grade.cube','lighting-proof.png']
data={n:base64.b64encode((samples/n).read_bytes()).decode('ascii') for n in names}
(root / 'lib/raster-b34-samples.ts').write_text('const fixtures='+json.dumps(data)+' as const;\n'
  "export const rasterB34Sample=(name:keyof typeof fixtures,type='image/png')=>new File([Uint8Array.from(atob(fixtures[name]),c=>c.charCodeAt(0))],name,{type});\n",encoding='utf-8')
