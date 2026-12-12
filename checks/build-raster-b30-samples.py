from pathlib import Path
from PIL import Image
out = Path('public/samples/png-raster-b30')
out.mkdir(parents=True, exist_ok=True)
def png(name,w,h,pixels):
    img=Image.new('RGBA',(w,h))
    for x,y,c in pixels: img.putpixel((x,y),c)
    img.save(out/(name+'.png'))
red=(200,0,0,255)
blue=(0,50,220,255)
green=(30,200,0,255)
gray=(64,64,64,255)
png('repair-tile',5,3,[(x,y,gray) for x in range(5) for y in range(3)]+[(0,0,red),(1,0,blue),(0,1,green),(1,1,(0,0,0,0)),(3,1,(255,255,255,255)),(4,1,(255,255,255,255))])
png('overlapping-patch',5,1,[(0,0,red),(1,0,blue),(2,0,green),(3,0,gray)])
png('sprite-icons',5,3,[(0,0,red),(0,1,red),(1,1,red),(3,0,blue),(4,0,blue),(4,1,blue)])
png('ink-specks',4,3,[(0,0,red),(1,1,blue),(3,1,green),(3,0,(12,30,220,64))])
png('texture-gutter',5,1,[(2,0,red)])
png('dashboard-colors',5,3,[(1,1,red),(3,1,blue)])
