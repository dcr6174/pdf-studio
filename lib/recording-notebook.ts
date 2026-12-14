export const NOTE_LIMIT = 200;
export const NOTE_LENGTH = 500;
export const MEDIA_BYTES_LIMIT = 512 * 1024 * 1024;
export const MEDIA_MS_LIMIT = 24 * 60 * 60 * 1000;

export type RecordingNote = { id: number; ms: number; text: string };

export function timeLabel(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const mins = Math.floor(ms / 60000) % 60;
  const seconds = Math.floor(ms / 1000) % 60;
  const fraction = ms % 1000;
  const pad = (n: number, digits = 2) => String(n).padStart(digits, '0');
  return (hours ? hours + ':' + pad(mins) : String(mins)) + ':' + pad(seconds) + '.' + pad(fraction, 3);
}

export function parseRecordingTime(value: string, durationMs: number): number {
  if (!Number.isInteger(durationMs) || durationMs < 1 || durationMs > MEDIA_MS_LIMIT) {
    throw new Error('Open a playable recording first.');
  }
  const match = value.trim().match(/^(?:(\d{1,2}):)?(\d{1,4}):([0-5]\d)(?:\.(\d{1,3}))?$/);
  if (!match || (match[1] && Number(match[2]) > 59)) {
    throw new Error('Use minutes:seconds, like 1:05.250. You can also use hours:minutes:seconds.');
  }
  const millis = Number(match[1] || 0) * 3600000 + Number(match[2]) * 60000 + Number(match[3]) * 1000
    + Number((match[4] || '').padEnd(3, '0'));
  if (millis > durationMs) throw new Error('That time is after the end of the recording.');
  return millis;
}

export function cleanRecordingNote(value: string): string {
  const text = value.replace(/\r\n?/g, '\n').trim();
  if (!text) throw new Error('Write a note first.');
  if (text.length > NOTE_LENGTH) throw new Error('Keep each note to 500 characters or fewer.');
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) throw new Error('The note contains a control character. Try typing it again.');
  return text;
}

export function orderedNotes(notes: readonly RecordingNote[]): RecordingNote[] {
  return [...notes].sort((a, b) => a.ms - b.ms || a.id - b.id);
}

export function exportRecordingNotes(notes: readonly RecordingNote[]): string {
  if (notes.length < 1 || notes.length > NOTE_LIMIT) throw new Error('Add between 1 and 200 notes before downloading.');
  return 'Recording notes\n' + orderedNotes(notes).map(note => {
    if (!Number.isInteger(note.ms) || note.ms < 0 || note.ms > MEDIA_MS_LIMIT) throw new Error('A note has an invalid time.');
    return '[' + timeLabel(note.ms) + '] ' + cleanRecordingNote(note.text).replace(/\n/g, '\n  ');
  }).join('\n\n') + '\n';
}

export function recordingNotebookSample(): File {
  const rate = 8000;
  const samples = rate * 9;
  const bytes = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(bytes);
  const tag = (at: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  tag(0, 'RIFF'); v.setUint32(4, bytes.byteLength - 8, true);
  tag(8, 'WAVE'); tag(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  tag(36, 'data'); v.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const t = i / rate;
    const amp = Math.min(1, (t % 3) * 30, (3 - t % 3) * 30) * 1600;
    v.setInt16(44 + i * 2, Math.round(amp * Math.sin(2 * Math.PI * [440, 550, 660][Math.floor(t / 3)] * t)), true);
  }
  return new File([bytes], 'Practice recording.wav', {type: 'audio/wav'});
}


export function recordingNotebookSampleNotes(input: string): string {
  if (input.length > 4000) throw new Error('Use a short recording notes example.');
  const records = input.trim().split(/\r?\n/).filter(Boolean);
  if (records.length > NOTE_LIMIT) throw new Error('Use up to 200 notes.');
  return exportRecordingNotes(records.map((line, id) => {
    const tab = line.indexOf('\t');
    if (tab <= 0) throw new Error('Separate the timestamp and note with a tab.');
    return {id, ms: parseRecordingTime(line.slice(0, tab), 9000), text: line.slice(tab + 1)};
  }));
}
