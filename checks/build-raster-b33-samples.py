from pathlib import Path
from io import BytesIO
import struct,json,base64
from zipfile import ZipFile
from PIL import Image

root=Path(__file__).resolve().parents[1]
out=root/'public/samples/png-raster-b33'
out.mkdir(parents=True,exist_ok=True)
def image(w,h,data,mode='RGBA'):
 im=Image.new(mode,(w,h))
 im.putdata(data)
 b=BytesIO()
 im.save(b,format='PNG')
 return b.getvalue()
def ico(name,frames):
 parts=[]; payload=b''; offset=6+16*len(frames)
 for size,pixels in frames:
  png=image(size,size,pixels)
  d=size%256
  parts.append(struct.pack('<BBBBHHII',d,d,0,0,1,32,len(png),offset))
  offset+=len(png); payload+=png
 (out/name).write_bytes(struct.pack('<HHH',0,1,len(frames))+b''.join(parts)+payload)
ico('toolbar-color.ico',[(16,[(220,20,60,255)]*256),(32,[(30,144,255,255)]*1024)])
ico('large-alpha.ico',[(256,[(12,45,100,128)]*65536)])
def tiff(name,end,w,h,mode,rows,px):
 e='<' if end=='II' else '>'
 pack=lambda f,*v:struct.pack(e+f,*v)
 spp=1 if mode in (0,1) else 3
 count=(h+rows-1)//rows
 fields={256:(4,[w]),257:(4,[h]),258:(3,[8]*spp),259:(3,[1]),262:(3,[mode]),273:(4,[0]*count),274:(3,[1]),277:(3,[spp]),278:(4,[rows]),279:(4,[min(rows,h-i*rows)*w*spp for i in range(count)]),284:(3,[1])}
 start=8+2+len(fields)*12+4
 expanded=sum(len(v)*(2 if typ==3 else 4) for typ,v in fields.values() if len(v)*(2 if typ==3 else 4)>4)
 index=start+expanded
 for i,size in enumerate(fields[279][1]): fields[273][1][i]=index;index+=size
 tail=b''; entries=b''
 for k,(typ,v) in sorted(fields.items()):
  raw=pack(('H' if typ==3 else 'I')*len(v),*v)
  if len(raw)>4:
   position=start+len(tail)
   tail+=raw; raw=pack('I',position)
  entries+=pack('HHI',k,typ,len(v))+raw.ljust(4,b'\0')
 (out/name).write_bytes(end.encode()+pack('HI',42,8)+pack('H',len(fields))+entries+pack('I',0)+tail+bytes(px))
tiff('white-is-zero.tif','MM',2,2,0,1,[0,64,192,255])
tiff('rgb-proof.tiff','II',2,2,2,1,[51,102,153,208,128,16,0,250,90,80,40,220])
def pair(prefix,w,h,b,wht):
 names=[prefix+'-black.png',prefix+'-white.png']
 for file,data in zip(names,(b,wht)):
  (out/file).write_bytes(image(w,h,data,'RGB'))
 with ZipFile(out/(prefix+'-pair.zip'),'w') as z:
  for n in names:z.writestr(n,(out/n).read_bytes())
pair('soft-badge',2,1,[(100,50,0),(0,0,0)],[(227,177,127),(255,255,255)])
pair('glass-icon',2,2,[(20,30,40),(0,32,64),(180,90,30),(0,0,0)],[(20,30,40),(191,223,255),(240,150,90),(255,255,255)])
keys=['toolbar-color.ico','white-is-zero.tif','soft-badge-black.png','soft-badge-white.png']
b64={n:base64.b64encode((out/n).read_bytes()).decode() for n in keys}
(root/'lib/raster-b33-samples.ts').write_text('const fixtures='+json.dumps(b64)+' as const;\n'+
 'export const rasterB33Sample=(name:keyof typeof fixtures,type:string)=>new File([Uint8Array.from(atob(fixtures[name]),c=>c.charCodeAt(0))],name,{type});\n')
