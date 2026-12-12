from pathlib import Path
from io import BytesIO
import wave
from struct import pack

out=Path('public/samples/media-b32')
out.mkdir(parents=True,exist_ok=True)
for name,channels,rate,samples in [
 ('mono-pedal',1,8000,[-350,-210,0,450,180,0,-160,-300]),
 ('stereo-instrument',2,16000,[0,100,210,-300,120,400,530,-260,410,-10,0,-40,220,-180,0,70]),
]:
 f=BytesIO()
 with wave.open(f,'wb') as w:
  w.setnchannels(channels); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pack('<'+'h'*len(samples),*samples))
 b=f.getvalue()
 if channels==2:
  extra=b'JUNK'+pack('<I',3)+b'abc\0'
  b=b[:4]+pack('<I',len(b)+len(extra)-8)+b[8:36]+extra+b[36:]
 (out/(name+'.wav')).write_bytes(b)

(out/'repeated-practice.lrc').write_text('[ti:Original counting practice]\n[00:01.20][00:05.000]One, two, breathe\n[00:03.50]Hold the beat\n',encoding='utf8')
(out/'telugu-offset.lrc').write_text('[offset:-250]\n[00:00.750]మొదటి పంక్తి\n[00:02.25]రెండో పంక్తి\n',encoding='utf8')

def midi(name,t):
 (out/(name+'.mid')).write_bytes(b'MThd'+pack('>IHHH',6,0,1,480)+b'MTrk'+pack('>I',len(t))+bytes(t))

# C4 starts at tick 0; 480 ticks at 500 ms, then 480 ticks at 1,000 ms.
midi('tempo-lesson',[0,0x90,60,80,0x83,0x60,0xff,0x51,3,0x0f,0x42,0x40,0x83,0x60,0x80,60,0,0,0xff,0x2f,0])
# Same pitch on independent channels; second channel uses running status with velocity-zero note off.
midi('two-keyboards',[0,0x90,64,90,0x81,0x70,0x91,64,70,0x81,0x70,64,0,0,0x80,64,0,0,0xff,0x2f,0])
