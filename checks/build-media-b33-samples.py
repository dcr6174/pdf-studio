from pathlib import Path
import json,struct,subprocess
out=Path('public/samples/media-b33');out.mkdir(parents=True,exist_ok=True)
def aiff(name, rate, ch, samples, off):
 b=struct.pack('>'+str(len(samples))+'h',*samples)
 exp=rate.bit_length()-1
 freq=struct.pack('>HQ',exp+16383,rate<<(63-exp))
 def chunk(k,v):return k+struct.pack('>I',len(v))+v+b'\0'*(len(v)%2)
 core=b'AIFF'+chunk(b'COMM',struct.pack('>hIh',ch,len(samples)//ch,16)+freq)+chunk(b'ANNO',b'abc')+chunk(b'SSND',struct.pack('>II',off,0)+b'\0'*off+b)
 (out/name).write_bytes(b'FORM'+struct.pack('>I',len(core))+core)
aiff('mono-edit.aiff',8000,1,[-32768,-997,0,1102,32767],0)
aiff('stereo-offset.aiff',22050,2,[1,-3,14000,22000,-32768,32767],2)
(out/'lesson.sbv').write_text('0:00:00.100,0:00:01.500\nDraw a line.\nMark the end.\n\n0:00:02.000,0:00:04.000\nLabel the angle.\n')
(out/'field-notes.sbv').write_bytes('1:02:03.004,1:02:05.006\r\nనమస్కారం\r\n\r\n1:02:04.500,1:02:06.200\r\n[Door closes]\r\n'.encode())
def flac(name,tags):
 target=out/name
 subprocess.run(['ffmpeg','-y','-v','error','-f','lavfi','-i','sine=frequency=440:sample_rate=8000:duration=0.02',str(target)],check=True)
 b=target.read_bytes();s=b'fLaC';p=4
 pairs=[x.encode() for x in tags]
 v=b'PDF Studio fixture'
 new=struct.pack('<I',len(v))+v+struct.pack('<I',len(pairs))+b''.join(struct.pack('<I',len(x))+x for x in pairs)
 while True:
  flag=b[p];n=int.from_bytes(b[p+1:p+4],'big');old=b[p+4:p+4+n]
  if flag&127==4:old=new
  s+=bytes([flag])+len(old).to_bytes(3,'big')+old
  p+=4+n
  if flag&128:break
 target.write_bytes(s+b[p:])
flac('unicode-title.flac',['TITLE=తెలుగు','ARTIST=Morning Demo'])
flac('credits.flac',['ARTIST=First','ARTIST=Second','COMMENT=Mix=rev2'])
