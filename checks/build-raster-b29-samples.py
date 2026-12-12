from pathlib import Path
from PIL import Image

out = Path(__file__).resolve().parents[1] / 'public/samples/png-raster-b29'
out.mkdir(parents=True,exist_ok=True)

def png(name,w,h,pixels):
    image=Image.new('RGBA',(w,h))
    image.putdata(pixels)
    image.save(out/(name+'.png'))

clear=(0,0,0,0)
red=(255,0,0,255)
blue=(0,0,255,255)
mint=(0,255,0,255)
black=(0,0,0,255)
white=(255,255,255,255)
png('paper-fringe',3,1,[red,(255,127,127,128),clear])
png('dark-fringe',3,1,[(0,0,128,128),blue,clear])
def shape(name,w,h,coords):
    png(name,w,h,[coords.get((x,y),clear) for y in range(h) for x in range(w)])
shape('badge-reference',5,4,{(1,1):red,(2,1):red,(1,2):red})
shape('badge-moving',5,4,{(2,2):blue,(3,2):blue,(2,3):blue})
shape('frame-reference',5,4,{(2,0):red,(2,1):red,(3,1):red})
shape('frame-moving',5,4,{(1,0):mint,(1,1):mint,(2,1):mint,(4,2):(255,0,0,32)})
png('two-ink-label',3,2,[red,blue,mint,red,clear,blue])
png('three-layer-map',2,2,[black,white,blue,black])
