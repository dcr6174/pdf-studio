"""Create deterministic, synthetic media B31 examples and independent expectations."""
import base64
import json
from fractions import Fraction
from pathlib import Path
import struct
import wave

ROOT=Path(__file__).resolve().parents[1]
ASSET=ROOT/'public/samples/media-b31'
ASSET.mkdir(parents=True,exist_ok=True)
cases=[]
for title, asset, rate, channels, length, ms in [
    ('loop-a-mono-ambience-with-a-short-crossfade','mono-ambience.wav',8000,1,24,1),
    ('crossfade-two-stereo-channels-without-downmixing','stereo-atmosphere.wav',16000,2,40,1),
]:
    pcm=[[(i*(1000 if c==0 else -750)+(-8000 if c==0 else 7000)) for c in range(channels)] for i in range(length)]
    # Keep bounded synthetic stereo values.
    pcm=[[min(max(v,-32000),32000) for v in row] for row in pcm]
    with wave.open(str(ASSET/asset),'wb') as f:
        f.setparams((channels,2,rate,0,'NONE','not compressed'))
        f.writeframes(struct.pack('<'+'h'*(length*channels),*(v for row in pcm for v in row)))
    n=round(Fraction(ms*rate,1000))
    changed=pcm[n:-n]+[[int((Fraction(t*(n-i-1)+h*i,n-1)+Fraction(1,2))//1)
        for t,h in zip(pcm[-n+i],pcm[i])] for i in range(n)]
    cases.append(dict(tool='wav-crossfade-loop',slug=title,asset=asset,field='Crossfade (milliseconds)',value=str(ms),
        channels=channels,rate=rate,expected=[v for line in changed for v in line]))
def captions(asset, rows):
    def stamp(x):
        return f'00:00:{x//1000:02d},{x%1000:03d}'
    payload='\n\n'.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}{p}\n{t}' for i,(a,b,t,p) in enumerate(rows))+'\n'
    (ASSET/asset).write_text(payload,encoding='utf-8')
    return payload
def matching(asset,slug,key,rows,selected):
    captions(asset,rows)
    def stamp(x):
        return f'00:00:{x//1000:02d},{x%1000:03d}'
    expected='\n\n'.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}{p}\n{t}' for i,(a,b,t,p) in enumerate(rows[j] for j in selected))+'\n'
    cases.append(dict(tool='srt-filter-by-speaker',slug=slug,asset=asset,field='Exact speaker name',value=key,expected=expected))
matching('panel-review.srt','review-one-panelists-subtitle-cues','Mira',[(100,1000,'Mira: Opening',''),(1250,2500,'Dev: Reply\nMira is right.',''),(3500,4700,'Mira: Follow-up','')],[0,2])
matching('positioned-interview.srt','retain-positioned-cues-from-a-telugu-interview','అను',[(500,1500,'అను: ప్రారంభం',' X1:10 X2:30 Y1:10 Y2:20'),(2000,3000,'సాయి: సమాధానం',''),(3500,4000,'అను: ధన్యవాదాలు\nతర్వాత కలుద్దాం','')],[0,2])
def regions(asset,slug,rows):
    captions(asset,rows)
    expected=''.join(f'{a//1000}.{a%1000:03d}\t{b//1000}.{b%1000:03d}\t'+' '.join(t.split())+'\n' for a,b,t,_ in rows)
    cases.append(dict(tool='srt-to-audacity-labels',slug=slug,asset=asset,expected=expected))
regions('podcast-regions.srt','mark-two-podcast-edit-regions-in-audacity',[(125,1920,'Intro sound',''),(3320,5410,'Guest answer','')])
regions('narration-rehearsal.srt','rehearse-multiline-caption-regions-in-audacity',[(1200,3570,'దృశ్యం\nరెండో పంక్తి',''),(3200,4800,'Ambient\tbridge','')])
(ROOT/'checks/media-b31-cases.json').write_text(json.dumps(cases,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(base64.b64encode((ASSET/'mono-ambience.wav').read_bytes()).decode())
