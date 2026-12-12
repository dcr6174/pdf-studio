from io import BytesIO
from pathlib import Path
import subprocess,struct,wave
from PIL import Image
out=Path(__file__).resolve().parents[1] / "public/samples/media-b28";out.mkdir(parents=True,exist_ok=True)
for name,channels,markers in [("voice-take",1,[(0,"Start"),(2400,"Pickup")]),("stereo-rehearsal",2,[(799,"Count in"),(3199,"Last beat")])]:
 with wave.open(str(out/(name+".wav")),"wb") as f:
  f.setparams((channels,2,8000,0,"NONE","not compressed"))
  f.writeframes(b"".join(struct.pack("<h",(a%23-11)*(b+1)*20) for a in range(3200) for b in range(channels)))
 (out/(name+".txt")).write_text("".join(f"{p}\t{label}\n" for p,label in markers),encoding="ascii")
def safe(n):return bytes((n>>s)&127 for s in (21,14,7,0))
def apic(fmt,kind,color,dim,ver,wide=False):
 image=BytesIO();Image.new("RGB",dim,color).save(image,format=fmt)
 desc="Artwork".encode("utf-16")+b"\0\0" if wide else b"art\0"
 data=bytes([int(wide)])+b"image/"+fmt.lower().encode()+b"\0"+bytes([kind])+desc+image.getvalue()
 return b"APIC"+(len(data).to_bytes(4,"big") if ver==3 else safe(len(data)))+b"\0\0"+data
audio=subprocess.check_output(["ffmpeg","-v","error","-f","lavfi","-i","sine=f=440:r=8000:d=0.18","-c:a","libmp3lame","-b:a","8k","-id3v2_version","0","-write_xing","0","-f","mp3","pipe:1"])
for n,ver,tag in [("episode-art",3,apic("PNG",3,"#307b80",(8,6),3)),("two-album-pictures",4,apic("PNG",4,"#343872",(4,4),4)+apic("JPEG",3,"#efba48",(12,9),4,True))]:
 (out/(n+".mp3")).write_bytes(b"ID3"+bytes([ver,0,0])+safe(len(tag))+tag+audio)
(out/"museum-intro.srt").write_text("7\n00:00:01,000 --> 00:00:04,001\nLook left. Find the blue door.\n\n9\n00:00:05,000 --> 00:00:06,000\nWelcome.\n",encoding="utf-8")
(out/"classroom-sequence.srt").write_text("3\n00:00:02,000 --> 00:00:06,000\nRead each step. Write the answer.\n\n5\n00:00:07,000 --> 00:00:07,500\nNow close all notebooks.\n",encoding="utf-8")
