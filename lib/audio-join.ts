import {MAX_WAV_BYTES} from './wav-audio';

export const JOIN_RATE = 44100;
export const MAX_JOIN_FILES = 12;
export const MAX_JOIN_FRAMES = Math.floor((MAX_WAV_BYTES - 44) / 4);
export type JoinClip = {left: Float32Array; right?: Float32Array};
export type JoinMode = 'seamless' | 'gap' | 'crossfade';

export function joinClips(clips: JoinClip[], mode: JoinMode, seconds: number) {
  if (clips.length < 2 || clips.length > MAX_JOIN_FILES) throw Error('Add between 2 and 12 audio clips.');
  if (!['seamless','gap','crossfade'].includes(mode) || !Number.isFinite(seconds) || seconds < 0 || seconds > 5) throw Error('Use a transition between 0 and 5 seconds.');
  const transition = mode === 'seamless' ? 0 : Math.round(seconds * JOIN_RATE);
  let totalFrames = 0;
  const starts: number[] = [], overlaps: number[] = [];
  for (const [i, clip] of clips.entries()) {
    const frames = clip.left.length;
    if (!frames || (clip.right && clip.right.length !== frames)) throw Error('One clip has incomplete audio channels.');
    const overlap = i && mode === 'crossfade'
      ? Math.min(transition, Math.floor(clips[i - 1].left.length / 2), Math.floor(frames / 2)) : 0;
    totalFrames += i && mode === 'gap' ? transition : -overlap;
    starts.push(totalFrames);
    overlaps.push(overlap);
    totalFrames += frames;
    if (totalFrames > MAX_JOIN_FRAMES) throw Error('The result exceeds the 32 MiB WAV limit. Remove a clip or shorten the gaps.');
  }
  const samples = new Int16Array(totalFrames * 2);
  const pcm = (x: number) => Math.round(Math.max(-1,Math.min(1,Number.isFinite(x) ? x : 0)) * (x < 0 ? 32768 : 32767));
  for (const [i, clip] of clips.entries()) {
    const overlap = overlaps[i];
    for (let frame = 0; frame < clip.left.length; frame++) {
      const position = (starts[i] + frame) * 2;
      const weight = frame < overlap ? (frame + 1) / (overlap + 1) : 1;
      samples[position] = Math.round(samples[position] * (1 - weight) + pcm(clip.left[frame]) * weight);
      samples[position + 1] = Math.round(samples[position + 1] * (1 - weight) + pcm((clip.right ?? clip.left)[frame]) * weight);
    }
  }
  return {rate: JOIN_RATE, channels: 2 as const, samples};
}
