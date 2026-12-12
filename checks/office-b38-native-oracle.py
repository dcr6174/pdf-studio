import csv
import io
import sys
import zipfile
from pathlib import Path
from docx import Document
from pptx import Presentation

def verify(name, data, source=None):
    if name in ('handover','club'):
        d=Document(io.BytesIO(data))
        expected=['Document 1','Day inventory','Four sealed trays.','Document 2','Night checks','Verify west cabinet.'] if name=='handover' else ['Document 1','సమావేశం','Bring one notebook.','Document 2','Meet in Room B.','Document 3','Wrap-up','Return the key at 17:00.']
        assert [p.text for p in d.paragraphs]==expected
        assert all(p.style.name=='Heading 1' for p in d.paragraphs if p.text.startswith('Document '))
        assert [p.text for p in d.paragraphs if p.paragraph_format.page_break_before]==(['Document 2'] if name=='handover' else [])
        assert d.paragraphs[1].style.name=='Heading 2'
    elif name in ('enrolment','supplies'):
        expected=[['Morning, lab','Morning, lab','Room'],['Adults','Children','TRUE'],['15','4','Hall 1']] if name=='enrolment' else [["'@Items",'-4','సభ్యత్వం'],["'@Items",'5','FALSE']]
        assert list(csv.reader(io.StringIO(data.decode('utf-8'),newline='')))==expected
        assert data.endswith(b'\r\n') and b'OFF RANGE' not in data and b'NOT IN OUTPUT' not in data
    else:
        p=Presentation(io.BytesIO(data))
        index=0 if name=='orientation' else 2
        lines=['Welcome the group.','Pause for questions.'] if index==0 else ['ధన్యవాదాలు','Share A & B after the meeting.']
        assert len(p.slides)==3
        for n,slide in enumerate(p.slides):
            assert [s.text for s in slide.shapes if s.has_text_frame]==[f'Visible slide text {n+1}']
            assert [para.text for para in slide.notes_slide.notes_text_frame.paragraphs]==(lines if n==index else [f'Old speaker prompt {n+1}'])
        if source:
            with zipfile.ZipFile(io.BytesIO(source)) as before,zipfile.ZipFile(io.BytesIO(data)) as after:
                assert set(before.namelist())==set(after.namelist())
                assert [n for n in before.namelist() if before.read(n)!=after.read(n)]==[f'ppt/notesSlides/notesSlide{index+1}.xml']

if __name__=='__main__':
    for f in sorted(Path(sys.argv[1]).iterdir()):
        sample=Path(__file__).resolve().parents[1]/'public/samples/office-b38'/f.name
        verify(f.stem,f.read_bytes(),sample.read_bytes() if f.suffix=='.pptx' else None)
        print('OFFICE B38 NATIVE',f.name)
