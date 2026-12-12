"""Build tiny original raster input fixtures used in six worked guides."""
from pathlib import Path
from PIL import Image

folder = Path(__file__).resolve().parents[1] / 'public/samples/png-raster-b28'
folder.mkdir(parents=True, exist_ok=True)
def write(name,size,pixels):
    image=Image.new('RGBA',size)
    image.putdata(pixels)
    image.save(folder / (name+'.png'))
def gray(n,a=255):
    return (n,n,n,a)
red=(255,0,0,255)
green=(0,255,0,255)
blue=(0,0,255,255)
clear=gray(0,0)
write('widget-panel',(3,3),[red,gray(32),green,gray(48),clear,gray(80),blue,gray(96),gray(224)])
write('asymmetric-caption',(5,3),[gray(v) for v in [10,20,30,40,50,60,70,80,90,100,110,120,130,140,150]])
write('notched-badge',(3,3),[red,green,blue,red,clear,blue,red,green,blue])
write('soft-edge-stamp',(4,1),[gray(255,0),gray(0,63),gray(180,64),gray(22)])
for name,values in [('detail',[255,100]),('wear',[0,128]),('material',[64,200]),('roughness',[10,20,30,40]),('metalness',[0,0,255,255]),('occlusion',[255,128,64,0])]:
    write(name,(2,len(values)//2),[gray(v) for v in values])
