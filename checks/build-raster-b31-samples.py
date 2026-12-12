from pathlib import Path
from PIL import Image
out=Path(__file__).resolve().parents[1]/'public/samples/png-raster-b31'
out.mkdir(parents=True,exist_ok=True)
r=(255,0,0,255);g=(0,255,0,255);b=(0,0,255,255);t=(0,0,0,0);h=(255,0,0,128);w=(255,255,255,255)
def save(name,size,pixels):
 im=Image.new('RGBA',size);im.putdata(pixels);im.save(out/(name+'.png'))
save('pixel-logo',(3,2),[r,b,r,b,r,b])
save('sprite-transparency',(4,1),[t,h,r,h])
save('triangle-sign',(3,3),[w]*9)
save('notched-sticker',(3,3),[r]*9)
save('badge-base',(3,2),[b]*6)
save('badge-layer',(2,1),[h,t])
save('icon-canvas',(2,2),[t]*4)
save('icon-layer',(1,2),[g,h])
