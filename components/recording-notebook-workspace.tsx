'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import {
  cleanRecordingNote, exportRecordingNotes, MEDIA_BYTES_LIMIT, MEDIA_MS_LIMIT,
  NOTE_LENGTH, NOTE_LIMIT, orderedNotes, parseRecordingTime, recordingNotebookSample,
  timeLabel, type RecordingNote,
} from '@/lib/recording-notebook';
import styles from './recording-notebook.module.css';

type Source = {url: string; file: File; video: boolean};
const SOUND = /\.(wav|mp3|m4a|aac|ogg|opus|flac|weba)$/i;
const VIDEO = /\.(mp4|m4v|webm|ogv|mov)$/i;

export function RecordingNotebook({title, description}: {title: string; description: string}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const player = useRef<HTMLMediaElement | null>(null);
  const noteField = useRef<HTMLTextAreaElement>(null);
  const serial = useRef(0);
  const [source, setSource] = useState<Source|null>(null);
  const [duration, setDuration] = useState(0);
  const [mediaError, setMediaError] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState<RecordingNote[]>([]);
  const [body, setBody] = useState('');
  const [time, setTime] = useState('');
  const [edit, setEdit] = useState<number|null>(null);
  const [filter, setFilter] = useState('');
  const [pending, setPending] = useState<'clear'|File|null>(null);
  const [undo, setUndo] = useState<RecordingNote|null>(null);
  const hasNotes = notes.length > 0 || Boolean(body.trim()) || undo !== null;
  useEffect(() => {
    if (!source) return;
    return () => URL.revokeObjectURL(source.url);
  }, [source]);
  useEffect(() => {
    if (!hasNotes) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasNotes]);

  function finishEditing() { setEdit(null); setBody(''); setTime(''); }
  function switchSource(file: File|null) {
    setSource(file ? {file, url: URL.createObjectURL(file), video: file.type.startsWith('video/') || (!file.type.startsWith('audio/') && VIDEO.test(file.name))} : null);
    setPending(null); setDuration(0); setError(''); setMediaError('');
    setStatus(file ? '' : 'Recording and notes cleared.');
    setNotes([]); setFilter(''); setUndo(null); finishEditing();
  }
  function choose(file: File) {
    setError(''); setStatus(''); setPending(null);
    if (!file.size || file.size > MEDIA_BYTES_LIMIT) {
      setError('Choose a nonempty recording no larger than 512 MiB.'); return;
    }
    if (!/^(audio|video)\//.test(file.type) && !SOUND.test(file.name) && !VIDEO.test(file.name)) {
      setError('Choose an audio or video recording, such as a WAV or MP4 file.'); return;
    }
    if (hasNotes) setPending(file); else switchSource(file);
  }
  function setMedia(element: HTMLMediaElement|null) { player.current = element; }
  function metadata(element: HTMLMediaElement) {
    if (element !== player.current) return;
    const ms = Math.floor(element.duration * 1000);
    if (!Number.isFinite(ms) || ms < 1 || ms > MEDIA_MS_LIMIT) {
      setDuration(0);
      setMediaError('Choose a recording with a known duration between 1 millisecond and 24 hours.');
      return;
    }
    setDuration(ms); setMediaError('');
  }
  function mediaFailed(element: HTMLMediaElement) {
    if (element !== player.current) return;
    setDuration(0);
    setMediaError('This browser could not play that recording. Try a WAV audio file or a compatible MP4 video.');
  }
  function currentLabel() {
    if (!player.current || !duration) return '';
    return timeLabel(Math.min(duration, Math.max(0, Math.floor(player.current.currentTime * 1000))));
  }
  function capture() {
    if (notes.length >= NOTE_LIMIT && edit === null) { setError('This notebook is full. Remove a note before adding another.'); return; }
    setTime(currentLabel()); setError('');
    noteField.current?.focus();
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(''); setStatus('');
    try {
      const ms = parseRecordingTime(time || currentLabel(), duration);
      const text = cleanRecordingNote(body);
      if (edit !== null) setNotes(previous => previous.map(note => note.id === edit ? {...note, ms, text} : note));
      else {
        if (notes.length >= NOTE_LIMIT) throw new Error('This notebook is full. Remove a note before adding another.');
        const note = {id: ++serial.current, ms, text};
        setNotes(previous => [...previous, note]);
      }
      setStatus(edit === null ? 'Note added at ' + timeLabel(ms) + '.' : 'Note updated.');
      setFilter(''); finishEditing();
    } catch (problem) { setError((problem as Error).message); }
  }
  function seek(note: RecordingNote) {
    if (!player.current || !duration || note.ms > duration) return;
    try { player.current.currentTime = note.ms / 1000; setStatus('Jumped to ' + timeLabel(note.ms) + '.'); }
    catch { setError('The recording could not jump to that time.'); }
  }
  function download() {
    try {
      const url = URL.createObjectURL(new Blob([exportRecordingNotes(notes)], {type:'text/plain;charset=utf-8'}));
      const link = document.createElement('a');
      link.href = url; link.download = 'pdf-studio-recording-notes.txt';
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setStatus('Notes downloaded as a text file.'); setError('');
    } catch (problem) { setError((problem as Error).message); }
  }
  const ordered = orderedNotes(notes);
  const query = filter.trim().toLowerCase();
  const shown = query ? ordered.filter(note => note.text.toLowerCase().includes(query) || timeLabel(note.ms).includes(query)) : ordered;
  return <section className={styles.workspace} aria-label={title}>
    <div className={styles.intro}>
      <span className={styles.tag}>ON YOUR DEVICE</span>
      <h1>{title}</h1><p>{description}</p>
    </div>
    <input hidden ref={fileInput} type="file" accept="audio/*,video/*,.wav,.mp3,.m4a,.ogg,.opus,.flac,.webm,.mp4,.mov" onChange={event => {
      const file = event.currentTarget.files?.[0]; event.currentTarget.value = '';
      if (file) choose(file);
    }}/>
    {!source ? <div className={styles.empty}>
      <h2>Open a recording</h2>
      <p>Use an audio or video file your browser can play, up to 512 MiB. Nothing is uploaded.</p>
      <div className={styles.actions}>
        <button className={styles.primary} type="button" onClick={() => fileInput.current?.click()}>Choose a recording</button>
        <button type="button" onClick={() => choose(recordingNotebookSample())}>Try a sample</button>
      </div>
    </div> : <div className={styles.grid}>
      <div className={styles.panel}>
        <div className={styles.heading}><h2>Recording</h2>{duration > 0 && <span>{timeLabel(duration)}</span>}</div>
        <p className={styles.filename}>{source.file.name}</p>
        {source.video
          ? <video key={source.url} ref={setMedia} aria-label="Recording playback" controls playsInline preload="metadata" src={source.url} onLoadedMetadata={event => metadata(event.currentTarget)} onDurationChange={event => metadata(event.currentTarget)} onError={event => mediaFailed(event.currentTarget)}/>
          : <audio key={source.url} ref={setMedia} aria-label="Recording playback" controls preload="metadata" src={source.url} onLoadedMetadata={event => metadata(event.currentTarget)} onDurationChange={event => metadata(event.currentTarget)} onError={event => mediaFailed(event.currentTarget)}/>}
        {mediaError && <p className={styles.error} role="alert">{mediaError}</p>}
        {!duration && !mediaError && <p role="status">Opening the recording…</p>}
        <div className={styles.actions}>
          <button type="button" onClick={() => fileInput.current?.click()}>Replace file</button>
          <button type="button" onClick={() => hasNotes ? setPending('clear') : switchSource(null)}>Clear file</button>
        </div>
      </div>
      <div className={styles.panel}>
        <div className={styles.heading}><h2>{edit === null ? 'Add a note' : 'Edit note'}</h2></div>
        <form className={styles.form} onSubmit={save}>
          <button type="button" className={styles.capture} onClick={capture} disabled={!duration}>Use current playback time</button>
          <label>Time <span>(minutes:seconds)</span><input aria-label="Time (minutes:seconds)" value={time} maxLength={14} placeholder="Current playback time" onChange={event => setTime(event.target.value)} disabled={!duration}/></label>
          <label>Note<textarea aria-label="Note" ref={noteField} value={body} onChange={event => setBody(event.target.value)} rows={3} maxLength={NOTE_LENGTH} placeholder="What do you want to revisit?" disabled={!duration}/></label>
          <div className={styles.actions}>
            <button className={styles.primary} disabled={!duration} type="submit">{edit === null ? 'Save note' : 'Update note'}</button>
            {(edit !== null || body || time) && <button type="button" onClick={() => { finishEditing(); setError(''); }}>Cancel draft</button>}
          </div>
        </form>
      </div>
    </div>}
    {pending && <div className={styles.confirm} aria-label="Confirm discard">
      <strong>{pending === 'clear' ? 'Clear this recording?' : 'Open a different recording?'}</strong>
      <p>This will discard the current notes and any draft. Download saved notes first to keep them.</p>
      <div className={styles.actions}>
        <button type="button" onClick={() => setPending(null)}>Keep working</button>
        <button type="button" onClick={() => switchSource(pending === 'clear' ? null : pending)}>Discard and {pending === 'clear' ? 'clear' : 'replace'}</button>
      </div>
    </div>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    <p className={styles.status} role="status">{status}</p>
    {source && <div className={styles.panel}>
      <div className={styles.heading}><h2>Notebook <span>{notes.length}</span></h2>{notes.length > 0 && <button className={styles.primary} type="button" onClick={download}>Download notes</button>}</div>
      {notes.length > 0 && <label className={styles.search}>Find a note <input aria-label="Find a note" type="search" maxLength={NOTE_LENGTH} value={filter} onChange={event => setFilter(event.target.value)} placeholder="Search notes or time"/></label>}
      {notes.length === 0 ? <p>Your saved notes will appear here. Tap a time to jump back.</p> : shown.length === 0 ? <p>No notes match your search.</p> :
        <ol className={styles.list}>{shown.map(note => <li key={note.id}>
          <button className={styles.jump} type="button" onClick={() => seek(note)} aria-label={'Jump to ' + timeLabel(note.ms)} disabled={!duration}>{timeLabel(note.ms)}</button>
          <p>{note.text}</p>
          <div className={styles.actions}>
            <button type="button" aria-label={'Edit note at ' + timeLabel(note.ms)} onClick={() => {
              if (body.trim() && edit !== note.id) { setError('Save or cancel the current draft before editing another note.'); return; }
              setEdit(note.id); setTime(timeLabel(note.ms)); setBody(note.text); setError(''); noteField.current?.focus();
            }}>Edit</button>
            <button type="button" aria-label={'Remove note at ' + timeLabel(note.ms)} onClick={() => {
              setNotes(previous => previous.filter(item => item.id !== note.id)); setUndo(note); if (edit === note.id) finishEditing(); setStatus('Note removed.');
            }}>Remove</button>
          </div>
        </li>)}</ol>}
      {undo && <button type="button" disabled={notes.length >= NOTE_LIMIT} onClick={() => {
        setNotes(previous => [...previous, undo]); setUndo(null); setFilter(''); setStatus('Note restored.');
      }}>Undo last removal</button>}
    </div>}
    <p className={styles.privacy}>Your recording and notes stay in this tab. Download notes before leaving; the recording is never included in the download.</p>
  </section>;
}
