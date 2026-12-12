"""Regenerate synthetic fixtures independently with Python's PCM and RIFF writers."""
from pathlib import Path
from struct import pack
import io
import wave

ROOT=Path(__file__).resolve().parents[1]/'public/samples/media-b37'
ROOT.mkdir(parents=True,exist_ok=True)
def pcm(rate,channels,n,f):
 b=io.BytesIO()
 with wave.open(b,'wb') as w:
  w.setparams((channels,2,rate,n,'NONE','not compressed'))
  w.writeframes(pack('<'+'h'*(n*channels),*(f(i) for i in range(n*channels))))
 return b.getvalue()
def chunk(kind,data):
 return kind+pack('<I',len(data))+data+b'\0'*(len(data)%2)
def append_markers(original,table):
 markers=pack('<I',len(table))
 labelrows=b'adtl'
 for i,(frame,label) in enumerate(table,1):
  markers+=pack('<II4sIII',i,frame,b'data',0,0,frame)
  labelrows+=chunk(b'labl',pack('<I',i)+label.encode('ascii')+b'\0')
 rest=original[8:]+chunk(b'cue ',markers)+chunk(b'LIST',labelrows)
 return b'RIFF'+pack('<I',len(rest))+rest
def place(name,data):
 (ROOT/name).write_bytes(data)
place('rehearsal-base.wav',pcm(8000,1,8000,lambda i:2500 if i%10<5 else -3200))
place('foyer-tone.wav',pcm(8000,1,800,lambda i:i%200-130))
place('stereo-base.wav',pcm(16000,2,16000,lambda i:4400 if i%14<7 else -2800))
place('quiet-stereo-bed.wav',pcm(16000,2,1600,lambda i:(i>>1)%250-155 if i%2==0 else 180-(i>>1)%191))
place('sponsor-cue.srt','7\n00:00:00,200 --> 00:00:01,900\n<i>Setup narration.</i>\n\n14\n00:00:02,100 --> 00:00:02,600\nUnchanged ending.\n'.encode())
place('bilingual-pause.srt','8\n00:00:00,200 --> 00:00:00,700 X1:20 Y1:30\nతెలుగు captions.\n\n9\n00:00:00,810 --> 00:00:01,330\nOmit this cue.\n\n10\n00:00:01,200 --> 00:00:02,000\nBefore and after.\n'.encode())
blank=pcm(8000,1,8000,lambda _:0)
place('foley-check.wav',append_markers(blank,[(101,'Door close'),(3200,'Room pickup'),(7200,'Last line')]))
place('station-cues.wav',append_markers(blank,[(i*233,f'Station {i+1}') for i in range(30)]))
