from pathlib import Path
import sys
import zipfile
from PIL import Image,ImageDraw
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR,MSO_AUTO_SIZE
from pptx.dml.color import RGBColor
from pptx.util import Inches,Pt
from pptx.oxml.xmlchemy import OxmlElement
home=Path(sys.argv[1]);home.mkdir(parents=True,exist_ok=True)
im=Image.new('RGB',(100,50),(0,0,255))
ImageDraw.Draw(im).rectangle((50,0,99,49),fill=(255,255,0))
im.save(home/'sample.png')
im.save(home/'sample.jpg',quality=98,subsampling=0)
def deck(extra=None):
 p=Presentation();p.slide_width=Inches(12);p.slide_height=Inches(6.75)
 for idx in range(2):
  slide=p.slides.add_slide(p.slide_layouts[6])
  slide.background.fill.solid();slide.background.fill.fore_color.rgb=RGBColor(255,255,255)
  label=slide.shapes.add_textbox(Inches(1),Inches(.5),Inches(6),Inches(1))
  label.text_frame.auto_size=MSO_AUTO_SIZE.NONE
  label.text_frame.vertical_anchor=MSO_ANCHOR.TOP
  line=label.text_frame.paragraphs[0].add_run()
  line.text=['Field Notes','Workshop Card'][idx]
  line.font.name='Arial';line.font.size=Pt(24);line.font.color.rgb=RGBColor(0,0,0)
  if extra=='link' and not idx:line.hyperlink.address='https://example.invalid/'
  if extra=='rotate' and not idx:label.rotation=10
  shape=slide.shapes.add_shape([MSO_SHAPE.RECTANGLE,MSO_SHAPE.OVAL][idx],Inches(1),Inches(2),Inches(1),Inches(1))
  shape.fill.solid();shape.fill.fore_color.rgb=RGBColor(*[(255,0,0),(0,255,0)][idx]);shape.line.fill.background()
  shape._element.spPr.append(OxmlElement('a:effectLst'))
  slide.shapes.add_picture(str(home/('sample.jpg' if idx else 'sample.png')),Inches(4),Inches(2),Inches(2),Inches(1))
  if extra=='chart' and idx:
   data=CategoryChartData();data.categories=['one','two'];data.add_series('counts',[2,4])
   slide.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED,Inches(4),Inches(2),Inches(6),Inches(3),data)
 p.save(home/(extra or 'valid').__add__('.pptx'))
for case in (None,'link','chart','rotate'):deck(case)
keep=['[Content_Types].xml','_rels/.rels','ppt/presentation.xml','ppt/_rels/presentation.xml.rels','ppt/slides/slide1.xml','ppt/slides/slide2.xml','ppt/slides/_rels/slide1.xml.rels','ppt/slides/_rels/slide2.xml.rels','ppt/slideLayouts/slideLayout7.xml','ppt/media/image1.png','ppt/media/image2.jpg']
with zipfile.ZipFile(home/'valid.pptx') as original, zipfile.ZipFile(home/'web-sample.pptx','w',zipfile.ZIP_DEFLATED) as reduced:
 for name in keep:reduced.writestr(name,original.read(name))
