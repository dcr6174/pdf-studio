"""Generate synthetic Batch 27 fixtures. All audio uses exact signed PCM samples."""
import struct
import wave
from pathlib import Path

out = Path(__file__).resolve().parents[1] / "public/samples/media-b27"
out.mkdir(parents=True, exist_ok=True)
def put(name, frames):
    samples = [value for frame in frames for value in frame]
    with wave.open(str(out / (name + ".wav")), "wb") as wav:
        wav.setnchannels(len(frames[0]))
        wav.setsampwidth(2)
        wav.setframerate(8000)
        wav.writeframes(struct.pack("<" + "h" * len(samples), *samples))

def mono(a, b):
    return [(a,)] * 20 + [(b,)] * 20

put("room-reference", mono(4000, -4000) * 80)
put("quiet-room-take", mono(1000, -1000) * 80)
put("stereo-level-reference", ([(8000, 16000)] * 20 + [(-8000, -16000)] * 20) * 80)
put("stereo-peaky-take", ([(1000, 5000)] * 20 + [(-1000, -5000)] * 20) * 80)
put("same-copy-a", mono(1200, -1200) * 80)
put("same-copy-b", mono(1200, -1200) * 80)
put("stereo-cut-reference", ([(600, 1200)] * 20 + [(-600, -1200)] * 20) * 80)
put("stereo-cut-candidate", ([(600, 1501)] * 20 + [(-600, -1501)] * 20) * 80)
(out / "crossing-tour.srt").write_text(
    "10\n00:00:00,500 --> 00:00:01,250\nWelcome\n\n"
    "11\n00:00:01,500 --> 00:00:03,250\nFollow the lanterns.\nThey mark the exit.\n\n"
    "12\n00:00:04,000 --> 00:00:05,000\nExit on the left.\n",
    encoding="utf-8",
)
(out / "lesson-cut.srt").write_text(
    "4\n00:00:01,000 --> 00:00:02,000\nపాఠం ఒకటి\n\n"
    "4\n00:00:02,000 --> 00:00:03,500\nపాఠం రెండు\n\n"
    "5\n00:00:04,000 --> 00:00:05,000\nPractice now.\n",
    encoding="utf-8",
)
