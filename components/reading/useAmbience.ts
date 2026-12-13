import { useEffect, useRef, useState } from 'react';

// Generate stereo textures locally. No streaming, samples or autoplay.
function createLoop(context: AudioContext, kind: string) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(2, rate * 12, rate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let low = 0,
      mid = 0,
      pop = 0;
    for (let i = 0; i < out.length; i++) {
      const white = Math.random() * 2 - 1;
      low += 0.015 * (white - low);
      mid += 0.2 * (white - mid);
      const wave = Math.sin((4 * Math.PI * i) / out.length + ch * 0.24);
      if (kind === 'Fire' && Math.random() < 0.00035) pop = Math.random() * 0.6;
      pop *= 0.994;
      out[i] =
        kind === 'Rain'
          ? white * 0.15 + mid * 0.26 + low * 0.4
          : kind === 'Waves'
            ? (low * 1.55 + mid * 0.21) * (0.68 + 0.31 * wave)
            : low * 1.3 + pop * white;
    }
    for (let n = 0; n < 400; n++) {
      out[n] *= n / 400;
      out[out.length - 1 - n] *= n / 400;
    }
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}
export function useAmbience(volume: number, active: boolean, tell: (message: string) => void) {
  const [kind, set] = useState('Off');
  const audio = useRef<{ context: AudioContext; gain: GainNode; source: AudioBufferSourceNode } | null>(null);
  useEffect(
    () => () => {
      if (audio.current) void audio.current.context.close();
      audio.current = null;
    },
    [],
  );
  useEffect(() => {
    const current = audio.current;
    if (current) current.gain.gain.setTargetAtTime(volume / 100, current.context.currentTime, 0.04);
  }, [volume]);
  useEffect(() => {
    const update = () => {
      const c = audio.current?.context;
      if (!c) return;
      if (document.hidden || !active) void c.suspend();
      else void c.resume();
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, [active]);
  function choose(name: string) {
    if (audio.current) {
      void audio.current.context.close();
      audio.current = null;
    }
    set('Off');
    if (name === 'Off') return;
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      const gain = context.createGain(),
        source = createLoop(context, name);
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(volume / 100, context.currentTime + 0.45);
      source.connect(gain).connect(context.destination);
      audio.current = { context, gain, source };
      source.start();
      set(name);
      void context.resume().catch(() => {
        if (audio.current?.context === context) {
          choose('Off');
          tell('Audio is unavailable here.');
        }
      });
    } catch {
      void context?.close();
      tell('Audio is unavailable here.');
    }
  }
  return { kind, choose };
}
