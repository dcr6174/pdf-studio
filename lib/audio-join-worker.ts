import {joinClips, type JoinClip, type JoinMode} from './audio-join';
import {encodeWav} from './wav-audio';

export type JoinJob = {clips: JoinClip[]; mode: JoinMode; seconds: number};
export type JoinReply = {bytes: ArrayBuffer; seconds: number} | {error: string};
const scope = self as unknown as {onmessage: ((event: MessageEvent<JoinJob>) => void) | null; postMessage: (reply: JoinReply, transfer?: Transferable[]) => void};
scope.onmessage = ({data}) => {
  try {
    const audio = joinClips(data.clips, data.mode, data.seconds), bytes = encodeWav(audio);
    scope.postMessage({bytes, seconds: audio.samples.length / audio.channels / audio.rate}, [bytes]);
  } catch (error) {
    scope.postMessage({error: error instanceof Error ? error.message : 'Could not join the clips.'});
  }
};
