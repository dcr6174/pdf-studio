from pathlib import Path
import io,struct,wave,json,base64
root=Path.cwd();out=root/'public/samples/media-b29';out.mkdir(parents=True,exist_ok=True)
def chunk(t,d):return struct.pack('<4sI',t,len(d))+d+b'\0'*(len(d)%2)
def wav(name,channels,count,points):
 f=io.BytesIO()
 with wave.open(f,'wb') as w:
  w.setparams((channels,2,8000,count,'NONE','not compressed'))
  v=[((i*113+j*470)%4000)-2000 for i in range(count) for j in range(channels)]
  w.writeframes(struct.pack('<'+'h'*len(v),*v))
 cue=struct.pack('<I',len(points));names=b'adtl'
 for k,t,label in points:
  cue+=struct.pack('<II4sIII',k,t,b'data',0,0,t);names+=chunk(b'labl',struct.pack('<I',k)+label.encode('ascii')+b'\0')
 raw=f.getvalue()[8:]+chunk(b'cue ',cue)+chunk(b'LIST',names)
 (out/name).write_bytes(b'RIFF'+struct.pack('<I',len(raw))+raw)
wav('voice-chapters.wav',1,800,[(10,0,'Opening'),(15,320,'Answer')])
wav('stereo-sections.wav',2,1600,[(5,1000,'Bridge'),(2,600,'Verse')])
wav('quick.wav',1,5,[(1,0,'Opening'),(2,3,'Answer')])
def sz(b):return sum(x<<s for x,s in zip(b,(21,14,7,0)))
def syn(n):return bytes((n>>21&127,n>>14&127,n>>7&127,n&127))
def mp3(name,base,v,title,artist=None):
 old=(root/'public/samples/media-b28'/base).read_bytes();end=10+sz(old[6:10])
 def frame(key,payload):return key+(struct.pack('>I',len(payload)) if v==3 else syn(len(payload)))+b'\0\0'+payload
 # The existing exact B28 synthetic tag consists of APIC frame(s), no padding.
 frames=frame(b'TIT2',b'\0'+title.encode())+old[10:end]+(frame(b'TPE1',b'\0'+artist.encode()) if artist else b'')+b'\0'*21
 (out/name).write_bytes(b'ID3'+bytes([v,0,0])+syn(len(frames))+frames+old[end:])
mp3('audio-review.mp3','episode-art.mp3',3,'Rough Cut')
mp3('read-along.mp3','two-album-pictures.mp3',4,'Reading Club','PDF Studio Demo')
for name,data in {
'lecture-start.srt':'7\n00:00:00,200 --> 00:00:00,700\nWelcome.\n\n19\n00:00:02,000 --> 00:00:02,900\nContinue.\n',
'lecture-bridge.srt':'100\n00:00:00,700 --> 00:00:01,900\n<i>Look here.</i>\n',
'tour-spoken.srt':'88\n00:02:01,800 --> 00:02:02,400\nభవనంలోకి స్వాగతం.\n',
'tour-noises.srt':'66\n00:01:59,100 --> 00:02:01,700 X1:10 X2:80 Y1:20 Y2:32\n[door opens]\n\n23\n00:02:03,100 --> 00:02:04,400\n[steps]\n',
}.items():(out/name).write_text(data,encoding='utf-8')
cases=[
 ('wav-cue-markers-to-clips','cut-a-voice-recording-into-marked-chapters','Cut a voice recording into marked chapters',['voice-chapters.wav'],'Choose the voice WAV, with Opening at frame 0 and Answer at frame 320.',
  'The ZIP contains 001-opening.wav (320 frames) and 002-answer.wav (480 frames), both mono at 8 kHz.',
  ['Split at cue markers and download the ZIP.','Unzip the files and compare the 0.040 s opening and 0.060 s answer in an audio editor.'],
  'Original audio samples stay intact. Each clip starts at zero with a fresh header, without optional source metadata.',
  {'clips':[['001-opening.wav',0,320],['002-answer.wav',320,800]]}),
 ('wav-cue-markers-to-clips','save-the-lead-in-of-a-stereo-session','Save the lead-in of a stereo session',['stereo-sections.wav'],'Choose the stereo rehearsal. The cue table lists Bridge (frame 1,000) before Verse (frame 600).',
  'The ZIP includes 001-lead-in.wav (600 frames), 002-verse.wav (400), and 003-bridge.wav (600), in timeline order.',
  ['Split at cue markers and download the ZIP.','Listen to the lead-in, then confirm the Verse and Bridge each start at their expected landmarks.'],
  'Physical table order is not timeline order. A frame contains one sample from each channel; both channels are retained.',
  {'clips':[['001-lead-in.wav',0,600],['002-verse.wav',600,1000],['003-bridge.wav',1000,1600]]}),
 ('mp3-remove-cover-art','share-a-rough-audio-cut-without-the-cover','Share a rough audio cut without the cover',['audio-review.mp3'],'Choose the short synthetic cut. Its ID3v2.3 tag has one picture and the title Rough Cut.',
  'No APIC frame remains in the leading tag. The title frame and every audio byte after the tag are unchanged.',
  ['Remove cover art and download the MP3.','Open the result in a local tag viewer and confirm the title is still Rough Cut.'],
  'This is not a full metadata scrub. Other fields and audio may still contain identifying information.',
  {'kept':['TIT2'],'removed':1}),
 ('mp3-remove-cover-art','detach-both-pictures-from-a-reading-recording','Detach both pictures from a reading recording',['read-along.mp3'],'Choose the read-along MP3 with two ID3v2.4 pictures, a title and an artist.',
  'Two picture frames are removed; the title and artist frames remain bit-for-bit. The compressed audio is unchanged.',
  ['Remove the art, then save the MP3.','Check locally that both picture frames are gone while Reading Club and PDF Studio Demo remain.'],
  'Picture type does not affect removal. A player may cache old art, so confirm the actual tag rather than relying on its gallery.',
  {'kept':['TIT2','TPE1'],'removed':2}),
 ('srt-merge-complementary-tracks','put-a-missing-caption-back-into-a-lecture','Put a missing caption back into a lecture',['lecture-start.srt','lecture-bridge.srt'],'Load the lecture track as A and the independently timed missing line as B.',
  'Welcome runs 0.200–0.700 s, Look here 0.700–1.900 s and Continue 2.000–2.900 s. One boundary touches.',
  ['Merge the tracks and download the SRT.','Preview from 0.700 s and check the italic inserted line appears without shifting either original cue.'],
  'An end and a start at the same millisecond are allowed. Captions that should play simultaneously need a different workflow.',
  {'cues':[['00:00:00,200','00:00:00,700','Welcome.'],['00:00:00,700','00:00:01,900','<i>Look here.</i>'],['00:00:02,000','00:00:02,900','Continue.']],'touches':1}),
 ('srt-merge-complementary-tracks','interleave-tour-dialogue-and-separate-sound-cues','Interleave tour dialogue and separate sound cues',['tour-spoken.srt','tour-noises.srt'],'Choose Telugu dialogue as track A and the separate sound descriptions as B. Both share the same video timeline.',
  'The door appears at 1:59.100, the Telugu line at 2:01.800 and footsteps at 2:03.100. The first cue retains its position settings.',
  ['Merge and import the downloaded SRT.','Check that the sound description appears first and the Telugu line is unchanged. If two cue spans clash, fix the timing in a source before merging.'],
  'Track priority does not override timeline order. Cue numbers are new; timings, text and position settings remain.',
  {'cues':[['00:01:59,100','00:02:01,700 X1:10 X2:80 Y1:20 Y2:32','[door opens]'],['00:02:01,800','00:02:02,400','భవనంలోకి స్వాగతం.'],['00:02:03,100','00:02:04,400','[steps]']],'touches':0})
]
guides=[];tests=[]
for t,s,h,a,i,e,steps,interp,test in cases:
 g=dict(tool=t,slug=s,title=h,input=i,expected=e,steps=steps,interpretation=interp,sampleAsset='/samples/media-b29/'+a[0],sampleLabel='Download '+a[0])
 if len(a)>1:g.update(sampleAsset2='/samples/media-b29/'+a[1],sampleLabel2='Download '+a[1])
 guides.append(g);tests.append(dict(tool=t,slug=s,assets=a,**test))
dump=lambda x:json.dumps(x,ensure_ascii=False,indent=2)
Path('lib/media-b29-guides.ts').write_text('export const mediaB29Guides='+dump(guides)+';\n')
Path('checks/media-b29-cases.json').write_text(dump(tests)+'\n')
