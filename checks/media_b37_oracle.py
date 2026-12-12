"""Independent WAV sample, SRT timestamp, and selectable PDF result checks."""
import io
import json
import re
import subprocess
import wave
from pathlib import Path
import fitz
import numpy as np

ASSETS=Path(__file__).resolve().parents[1]/'public/samples/media-b37'

def pcm(data):
    with wave.open(io.BytesIO(data)) as w:
        ch,rate,n=w.getnchannels(),w.getframerate(),w.getnframes()
        assert w.getsampwidth()==2 and w.getcomptype()=='NONE'
        return rate,ch,np.frombuffer(w.readframes(n),dtype='<i2').reshape(n,ch)

def filled(data,base,bed,settings):
    rate,ch,src=pcm(base)
    rate2,ch2,donor=pcm(bed)
    result_rate,result_ch,actual=pcm(data)
    assert (rate,ch)==(rate2,ch2)==(result_rate,result_ch) and actual.shape==src.shape
    a,b,fade=(x*rate//1000 for x in settings)
    stride=len(donor)-fade
    offsets=np.arange(b-a)
    cycles,in_cycle=np.divmod(offsets,stride)
    # Independently calculate actual sample vectors using positive integer rounding;
    # set all samples from a copied donor, replacing loop edges with weighted pairs.
    expected=donor[in_cycle].astype(np.int32)
    blend=(cycles>0)&(in_cycle<fade)
    t=in_cycle[blend,None]
    values=((fade-t)*donor[stride+in_cycle[blend]].astype(np.int32)+(t+1)*expected[blend])/(fade+1)
    expected[blend]=np.floor(values+.5)
    assert np.array_equal(actual[a:b],expected)
    assert np.array_equal(actual[:a],src[:a]) and np.array_equal(actual[b:],src[b:])
    return len(src)/rate

def captions(data,position):
    content=data.decode('utf-8')
    expected=(
        [(380,700,' X1:20 Y1:30','తెలుగు captions.'),(1400,2000,'','Before and after.')]
        if position else
        [(200,800,'','<i>Setup narration.</i>'),(1200,1900,'','<i>Setup narration.</i>'),(2100,2600,'','Unchanged ending.')]
    )
    def time(s):
        h,m,sec,ms=map(int,re.split('[:,]',s))
        return ((h*60+m)*60+sec)*1000+ms
    actual=[]
    for index,block in enumerate(content.strip('\n').split('\n\n'),1):
        n,t,body=block.split('\n',2)
        m=re.fullmatch(r'(\S+) --> (\S+)(.*)',t)
        assert int(n)==index and m
        actual.append((time(m[1]),time(m[2]),m[3],body))
    assert actual==expected,actual
    return [(x,y-x) for x,y,*_ in expected]

def sheet(data,many):
    with fitz.open(stream=data,filetype='pdf') as doc:
        assert len(doc)==(2 if many else 1) and doc.embfile_count()==0
        assert doc.metadata['title']=='WAV cue sheet'
        for idx,page in enumerate(doc):
            target=(612,792) if many else (595.28,841.89)
            assert abs(page.rect.width-target[0])<.15 and abs(page.rect.height-target[1])<.15
            text=page.get_text()
            assert 'WAV cue sheet' in text and 'Cue label' in text and f'Page {idx+1} of {len(doc)}' in text
            assert all(30<=x0<=x1<=page.rect.width-35 and 20<=y0<=y1<=page.rect.height-25 for x0,y0,x1,y1,*_ in page.get_text('words'))
            markers=[(i*233,f'Station {i+1}') for i in range(idx*25,min(30,(idx+1)*25))] if many else [(101,'Door close'),(3200,'Room pickup'),(7200,'Last line')]
            rows=re.findall(r'(?m)^(\d+)\n(00:00:\d\d\.\d\d\d)\n([^\n]+)$',text)
            assert [(int(n),label) for n,_,label in rows]==markers
            for (_,view,_),(frame,_) in zip(rows,markers):
                milliseconds=frame*1000//8000
                assert view==f'00:00:{milliseconds//1000:02}.{milliseconds%1000:03}'
            checkboxes=[d for d in page.get_drawings() if d['type']=='s' and d['rect'].width==8 and d['rect'].height==8 and abs(d['width']-.7)<.01]
            assert len(checkboxes)==len(markers)

def probe(file,expected):
    proc=subprocess.run(['ffprobe','-v','error','-show_entries','packet=pts_time,duration_time','-of','json',str(file)],check=True,text=True,capture_output=True)
    assert [(round(float(p['pts_time'])*1000),round(float(p['duration_time'])*1000)) for p in json.loads(proc.stdout)['packets']]==expected

if __name__=='__main__':
    import sys
    directory=Path(sys.argv[1])
    for output,base,bed,settings in [('room-mono.wav','rehearsal-base.wav','foyer-tone.wav',(250,750,0)),('room-stereo.wav','stereo-base.wav','quiet-stereo-bed.wav',(100,640,10))]:
        data=(directory/output).read_bytes()
        assert filled(data,(ASSETS/base).read_bytes(),(ASSETS/bed).read_bytes(),settings)==1
        rate,ch,samples=pcm(data)
        result=subprocess.run(['ffprobe','-v','error','-show_entries','stream=sample_rate,channels,duration_ts','-of','json',str(directory/output)],check=True,text=True,capture_output=True)
        recorded=json.loads(result.stdout)['streams'][0]
        assert [int(recorded[k]) for k in ('sample_rate','channels','duration_ts')]==[rate,ch,len(samples)]
    for output,position in [('blackout-title.srt',False),('blackout-position.srt',True)]:
        file=directory/output
        probe(file,captions(file.read_bytes(),position))
    for output,many in [('sheet-a4.pdf',False),('sheet-letter.pdf',True)]:sheet((directory/output).read_bytes(),many)
    print('PASS independent Python/NumPy PCM samples and crossfades, FFprobe WAV/SRT clocks, PyMuPDF selectable checklist, dimensions, graphics, and no embedded payload.')
