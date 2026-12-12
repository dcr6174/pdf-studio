"""Reopen all synthetic B39 inputs and outputs with independent library readers."""
import io
import json
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation

samples=Path(__file__).resolve().parents[1] / 'public/samples/office-b39'

def verify(name, data, source=None):
    if name in ('library','agenda'):
        with zipfile.ZipFile(samples/(name+'.zip')) as z:
            earlier, revised=[Document(io.BytesIO(z.read(part))) for part in sorted(z.namelist())]
        before=[p.text for p in earlier.paragraphs];after=[p.text for p in revised.paragraphs]
        report=data.decode('utf-8')
        entries=report.splitlines()[3:]
        changes=[line[0] for line in entries]
        if name=='library':
            assert changes==['−','+','+']
            assert [json.loads(line.split(': ',1)[1]) for line in entries]==[before[1],after[1],after[2]]
            assert before[0] not in report and before[2] not in report
        else:
            assert changes==['−']
            assert json.loads(entries[0].split(': ',1)[1])==before[1]
            assert before[0]==after[0] and before[0] not in report
    elif name in ('stock','membership'):
        with zipfile.ZipFile(samples/(name+'.zip')) as z:
            earlier,revised=[load_workbook(io.BytesIO(z.read(part)),read_only=True) for part in sorted(z.namelist())]
        result=json.loads(data)
        assert [c['cell'] for c in result['changes']]==(['B3','C4'] if name=='stock' else ['B1','A2'])
        typed=lambda value: None if value is None else {'type':'boolean' if type(value) is bool else 'number' if type(value) in (int,float) else 'text','value':value}
        for change in result['changes']:
            key=change['cell']
            assert change['earlier']==typed(earlier.worksheets[0][key].value)
            assert change['revised']==typed(revised.worksheets[0][key].value)
        assert b'DO NOT EXPORT' not in data and b'SECOND SHEET SECRET' not in data
    elif name in ('exhibit','questions'):
        if source is None:
            source=(samples/(name+'.pptx')).read_bytes()
        original=Presentation(io.BytesIO(source))
        reopened=Presentation(io.BytesIO(data))
        assert len(original.slides)==len(reopened.slides)==2
        for before,after in zip(original.slides,reopened.slides,strict=True):
            assert [s.text for s in before.shapes]==[s.text for s in after.shapes]
            assert before.notes_slide.notes_text_frame.text==after.notes_slide.notes_text_frame.text
        part='ppt/slides/slide'+('1' if name=='exhibit' else '2')+'.xml'
        ns='{http://schemas.openxmlformats.org/presentationml/2006/main}'
        with zipfile.ZipFile(io.BytesIO(data)) as new, zipfile.ZipFile(io.BytesIO(source)) as old:
            assert sorted(new.namelist())==sorted(old.namelist())
            assert all(new.read(ch)==old.read(ch) for ch in new.namelist() if ch!=part)
            node=ET.fromstring(new.read(part)).find(ns+'transition')
            assert node is not None
            if name=='exhibit':
                assert node.attrib=={'advTm':'5000','advClick':'0'}
            else:
                assert node.attrib=={'advClick':'1'} and node.find(ns+'fade') is not None
    else:
        raise AssertionError('Unknown test vector '+name)

if __name__=='__main__':
    path=Path(sys.argv[1])
    for name,ext in [('library','txt'),('agenda','txt'),('stock','json'),('membership','json'),('exhibit','pptx'),('questions','pptx')]:
        verify(name,(path/(name+'.'+ext)).read_bytes())
    print('PASS: Word, Excel and PowerPoint outputs verified by independent OOXML readers.')
