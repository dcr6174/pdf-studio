'use client';

import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, Download, LockKeyhole, UploadCloud} from 'lucide-react';
import Link from '@/components/browser-link';
import {JOIN_RATE, MAX_JOIN_FILES, MAX_JOIN_FRAMES, type JoinClip, type JoinMode} from '@/lib/audio-join';
import type {JoinJob, JoinReply} from '@/lib/audio-join-worker';
import {audioJoinGuides} from '@/lib/audio-join-guides';
import {MAX_WAV_BYTES} from '@/lib/wav-audio';
import workerURL from '@/lib/audio-join-worker.ts?worker&url';
import './audio-studio.css';

type Entry = {id: number; file: File};

export function AudioJoinWorkspace() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [mode, setMode] = useState<JoinMode>('seamless');
  const [duration, setDuration] = useState('0.5');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{url: string; seconds: number} | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const ids = useRef(0);
  const job = useRef<{id: number; worker: Worker | null; url: string}>({id: 0, worker: null, url: ''});
  useEffect(() => {
    const active = job.current;
    return () => {
      active.id++;
      active.worker?.terminate();
      if (active.url) URL.revokeObjectURL(active.url);
    };
  }, []);
  function clearResult() {
    if (job.current.url) URL.revokeObjectURL(job.current.url);
    job.current.url = '';
    setResult(null);
    setError('');
  }
  function add(files: FileList | null) {
    if (busy || !files?.length) return;
    const incoming = Array.from(files);
    clearResult();
    if (incoming.some(file => !file.size)) return setError('Empty files cannot be added.');
    if (entries.length + incoming.length > MAX_JOIN_FILES) return setError('Add no more than 12 clips.');
    if ([...entries.map(e => e.file), ...incoming].reduce((size, f) => size + f.size, 0) > MAX_WAV_BYTES) return setError('Select up to 32 MiB of input files in total.');
    setEntries([...entries, ...incoming.map(file => ({file, id: ++ids.current}))]);
  }
  function move(index: number, offset: number) {
    const copy = entries.slice(), target = index + offset;
    if (!copy[target] || busy) return;
    [copy[index], copy[target]] = [copy[target], copy[index]];
    clearResult();
    setEntries(copy);
  }
  function cancel() {
    job.current.id++;
    job.current.worker?.terminate();
    job.current.worker = null;
    setBusy(false);
  }
  async function join() {
    if (busy || entries.length < 2) return;
    clearResult();
    setBusy(true);
    const id = ++job.current.id;
    function finish(message?: string) {
      if (id !== job.current.id) return;
      job.current.worker?.terminate();
      job.current.worker = null;
      setBusy(false);
      if (message) setError(message);
    }
    try {
      const seconds = mode === 'seamless' ? 0 : Number(duration);
      if ((mode !== 'seamless' && !duration.trim()) || !Number.isFinite(seconds) || seconds < 0 || seconds > 5) throw Error('Use a transition between 0 and 5 seconds.');
      const decoder = new OfflineAudioContext(2, 1, JOIN_RATE);
      const clips: JoinClip[] = [];
      let decodedFrames = 0;
      for (const {file} of entries) {
        let decoded: AudioBuffer;
        try { decoded = await decoder.decodeAudioData(await file.arrayBuffer()); }
        catch { throw Error(`This browser could not read “${file.name}”. Try a WAV or MP3 copy.`); }
        if (id !== job.current.id) return;
        if (decoded.numberOfChannels > 2) throw Error('Use mono or stereo clips. Surround audio is not supported.');
        decodedFrames += decoded.length;
        if (decodedFrames > MAX_JOIN_FRAMES) throw Error('The decoded clips exceed the 32 MiB WAV limit. Shorten or remove a clip.');
        clips.push({left: decoded.getChannelData(0).slice(), right: decoded.numberOfChannels === 2 ? decoded.getChannelData(1).slice() : undefined});
      }
      const worker = new Worker(new URL(workerURL, window.location.origin), {type: 'module'});
      job.current.worker = worker;
      worker.onmessage = ({data}: MessageEvent<JoinReply>) => {
        if (id !== job.current.id) return;
        if ('error' in data) return finish(data.error);
        try {
          const url = URL.createObjectURL(new Blob([data.bytes], {type: 'audio/wav'}));
          job.current.url = url;
          setResult({url, seconds: data.seconds});
          finish();
        } catch { finish('Could not create the WAV download.'); }
      };
      worker.onerror = () => finish('The audio worker could not finish. Please retry.');
      worker.onmessageerror = () => finish('The audio result could not be read.');
      const payload: JoinJob = {clips, mode, seconds};
      worker.postMessage(payload, clips.flatMap(clip => clip.right ? [clip.left.buffer, clip.right.buffer] : [clip.left.buffer]));
    } catch (e) { finish(e instanceof Error ? e.message : 'The audio could not be joined.'); }
  }
  return <main className="audio-page">
    <Link className="audio-back" href="/media"><ArrowLeft size={18} aria-hidden="true"/> Media Studio</Link>
    <header className="audio-heading"><div><p className="audio-eyebrow">MEDIA STUDIO / AUDIO</p><StudioGlyph id={'audio-joiner'} category="media" size={46}/><h1>Join audio clips</h1><p>Arrange several clips, choose how they meet, and download one WAV.</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
    <div className="audio-grid">
      <section className="audio-panel">
        <h2>1. Add and arrange clips</h2>
        <input ref={picker} hidden type="file" multiple accept="audio/*,.wav,.mp3,.m4a,.ogg,.flac,.aac,.opus" onChange={e => {add(e.target.files); e.target.value = '';}}/>
        <button type="button" className="audio-drop" disabled={busy} onClick={() => picker.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => {e.preventDefault(); add(e.dataTransfer.files);}}><UploadCloud size={25} aria-hidden="true"/><strong>Add audio files</strong><span>Choose or drop 2 to 12 mono or stereo clips</span></button>
        {entries.length > 0 && <ol className="audio-join-list">{entries.map(({id, file}, i) => <li key={id}><p>{file.name}</p><div className="audio-actions"><button type="button" disabled={busy || i === 0} aria-label={`Move clip ${i + 1} up`} onClick={() => move(i,-1)}>Up</button><button type="button" disabled={busy || i === entries.length - 1} aria-label={`Move clip ${i + 1} down`} onClick={() => move(i,1)}>Down</button><button type="button" disabled={busy} aria-label={`Remove clip ${i + 1}`} onClick={() => {clearResult();setEntries(entries.filter(entry => entry.id !== id));}}>Remove</button></div></li>)}</ol>}
        <form onSubmit={e => {e.preventDefault(); void join();}}>
          <div className="audio-fields"><label>Between clips<select disabled={busy} value={mode} onChange={e => {clearResult();setMode(e.target.value as JoinMode);}}><option value="seamless">No gap</option><option value="gap">Add silence</option><option value="crossfade">Crossfade</option></select></label>
          {mode !== 'seamless' && <label>{mode === 'gap' ? 'Silence' : 'Crossfade'} in seconds<input disabled={busy} type="number" value={duration} min="0" max="5" step="any" required onChange={e => {clearResult();setDuration(e.target.value);}}/></label>}</div>
          <button className="audio-primary" disabled={busy || entries.length < 2} type="submit">{busy ? 'Joining…' : 'Join audio'}</button>
          {busy && <div className="audio-actions"><button type="button" onClick={cancel}>Cancel</button></div>}
        </form>
        {error && <p className="audio-error" role="alert">{error}</p>}
      </section>
      <section className="audio-panel" aria-busy={busy}>
        <h2>2. Preview and download</h2>
        {result ? <><p role="status">Joined audio ready · {result.seconds.toFixed(2)} seconds</p><audio controls src={result.url} aria-label="Joined audio preview"/><p><a className="audio-primary audio-download" download="pdf-studio-joined-audio.wav" href={result.url}><Download size={18} aria-hidden="true"/> Download WAV</a></p></> : <p>{busy ? 'Reading your clips locally.' : 'Your joined audio will appear here.'}</p>}
        <p className="audio-footnote">Files stay in this browser. Input formats depend on your browser’s codecs. Export is 44.1 kHz stereo WAV, up to 32 MiB. Short clips use shorter crossfades.</p>
      </section>
    </div>
    <section aria-label="Audio join guides"><h2>Learn the workflow</h2>{audioJoinGuides.map(guide => <p key={guide.slug}><Link className="audio-back" href={"/media/guides/" + guide.slug}>{guide.title}</Link></p>)}</section>
  </main>;
}
