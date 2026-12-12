"""Build tiny synthetic RIFF/ASS samples (no private or source media)."""
from pathlib import Path
from struct import pack,pack_into

root=Path(__file__).resolve().parents[1]/"public/samples/media-b30"
root.mkdir(parents=True,exist_ok=True)

def chunk(tag,body):
    return tag+pack("<I",len(body))+body+(b"\0" if len(body)%2 else b"")
def wave(fmt,data,extras=(),extra_fmt=b""):
    channels,rate,bits,tag=fmt
    width=channels*bits//8
    prefix=chunk(b"fmt ",pack("<HHIIHH",tag,channels,rate,rate*width,width,bits)+extra_fmt)
    parts=b"WAVE"+prefix+b"".join(extras)+chunk(b"data",data)
    return b"RIFF"+pack("<I",len(parts))+parts
def bwf(ref,desc,rate,payload,channels):
    bext=bytearray(602)
    bext[:len(desc)]=desc
    pack_into("<QH",bext,338,ref,1)
    return wave((channels,rate,16,1),payload,(chunk(b"bext",bext),chunk(b"JUNK",b"keep me")))
def write(name,data):
    (root/name).write_bytes(data)

write("desk-phone-alaw.wav",wave((1,8000,8,6),bytes([0xd5,0x55,0x80,0x00,0xaa]),(chunk(b"fact",pack("<I",5)),),pack("<H",0)))
write("paired-line-mulaw.wav",wave((2,16000,8,7),bytes([0xff,0x7f,0x80,0x00,0xfe,0x7e,0x8f,0x0f]),(chunk(b"fact",pack("<I",4)),),pack("<H",0)))
write("morning-slate.wav",bwf(441000,b"Morning recorder",44100,pack("<hhhh",100,-50,4,-5),1))
write("late-shift-stereo.wav",bwf(48,b"Late shift stereo",96000,pack("<hhhhhh",22,30,-4,14,17,-40),2))

format_line="[Script Info]\nScriptType: v4.00+\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
write("lesson-handoff.ass",(format_line+r"""Comment: 0,0:00:00.00,0:00:00.80,Default,,0,0,0,,Classroom marker
Dialogue: 0,0:00:01.25,0:00:03.00,Default,,0,0,0,,{\i1}Welcome, class!{\i0}\NBring your notebook.
Dialogue: 0,0:00:04.50,0:00:06.00,Default,,0,0,0,,Open page twelve.
""").encode())
write("bilingual-museum.ass",(format_line+r"""Dialogue: 0,0:00:00.95,0:00:02.10,Default,,0,0,0,,తెలుగు\hస్వాగతం
Dialogue: 0,0:00:02.10,0:00:06.21,Default,,0,0,0,,Bienvenidos, музей.
""").encode("utf-8-sig"))
