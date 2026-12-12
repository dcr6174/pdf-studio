from io import BytesIO
import sys
from pathlib import Path
from zipfile import ZipFile
from lxml import etree
from openpyxl import load_workbook
from pptx import Presentation
from docx import Document


def verify(sample, binary):
    with ZipFile(BytesIO(binary)) as pkg:
        assert pkg.testzip() is None
        for part in pkg.namelist():
            if part.endswith('.rels'):
                xml=etree.fromstring(pkg.read(part))
                assert all(e.get('TargetMode')!='External' for e in xml)
    if sample in ('market','lab'):
        w=load_workbook(BytesIO(binary))
        if sample=='market':
            assert w.sheetnames==['Orders','Returns']
            cells=w['Orders']['2']
            assert [(c.value,c.data_type) for c in cells]==[('007','s'),(12,'n'),(True,'b')]
            assert w['Returns']['B2'].value==1
        else:
            assert w.sheetnames==['Samples']
            s=w['Samples']
            assert s['A2'].value=='=1+2' and s['A2'].data_type=='s'
            assert s['B2'].value=='2028-02-29' and s['C2'].value==0.125
            assert s['C3'].value==s['C4'].value=='పరీక్ష'
            assert s['A3'].value is None
    elif sample in ('handover','orient'):
        p=Presentation(BytesIO(binary))
        values=[[shape.text for shape in slide.shapes if shape.has_text_frame] for slide in p.slides]
        if sample=='handover':
            assert values==[['Handover & stores','Check the packed orders.\nCount returned crates.'],['Confirm at close','Leave the revised list at the desk.']]
        else:
            assert values==[['Orientation','స్వాగతం'],['Before leaving','Check your bag.']]
            assert all('private-' not in v for slide in values for v in slide)
    else:
        d=Document(BytesIO(binary))
        if sample=='welcome':
            assert [p.text for p in d.paragraphs]==['Welcome & setup','స్వాగతం  team.','Next steps','Read this line.\nThen check the list.']
            assert [d.paragraphs[i].style.name for i in (0,2)]==['Heading 1','Heading 2']
        else:
            assert [p.text for p in d.paragraphs]==['Packing checklist','Outer carton','Small labels','Inner tray\tReady']
            assert [p._p.xpath('./w:pPr/w:numPr/w:ilvl')[0].val for p in d.paragraphs[1:]]==[0,1,0]

if __name__=='__main__':
    folder=Path(sys.argv[1])
    for file in sorted(folder.iterdir()):
        verify(file.stem,file.read_bytes())
        print('B36 independent native reader passes',file.name)
