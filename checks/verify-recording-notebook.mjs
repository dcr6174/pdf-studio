import assert from 'node:assert/strict';
import {
  cleanRecordingNote, exportRecordingNotes, MEDIA_MS_LIMIT, NOTE_LIMIT,
  parseRecordingTime, recordingNotebookSample, recordingNotebookSampleNotes, timeLabel,
} from '../lib/recording-notebook.ts';
assert.equal(parseRecordingTime('60:00.250', MEDIA_MS_LIMIT), 3600250);
assert.equal(parseRecordingTime('1:00:00.25', MEDIA_MS_LIMIT), 3600250);
assert.equal(timeLabel(3600250),'1:00:00.250');
assert.equal(parseRecordingTime('24:00:00', MEDIA_MS_LIMIT), MEDIA_MS_LIMIT);
assert.throws(()=>parseRecordingTime('0:09.001',9000),/after the end/);
for(const v of ['-1:00','1:60','1:60:00','0:01.0009','NaN','1e2:00']) assert.throws(()=>parseRecordingTime(v,MEDIA_MS_LIMIT));
assert.throws(()=>parseRecordingTime('0:00',Infinity));
assert.throws(()=>cleanRecordingNote(' '));
assert.throws(()=>cleanRecordingNote('x'.repeat(501)));
assert.throws(()=>cleanRecordingNote('abc\x00def'),/control character/);
assert.equal(exportRecordingNotes([
 {id:5,ms:7000,text:'Later'}, {id:3,ms:69,text:'అనూ\r\nSecond line'}, {id:1,ms:69,text:'Same time'},
]),'Recording notes\n[0:00.069] Same time\n\n[0:00.069] అనూ\n  Second line\n\n[0:07.000] Later\n');
assert.throws(()=>exportRecordingNotes([]));
assert.throws(()=>exportRecordingNotes([{id:0,ms:Infinity,text:'x'}]));
assert.throws(()=>exportRecordingNotes(new Array(NOTE_LIMIT+1).fill({id:0,ms:0,text:'x'})));
assert.throws(()=>recordingNotebookSampleNotes('no tab'));
const input=recordingNotebookSample();
const frame=await input.arrayBuffer();
const view=new DataView(frame);
assert.equal(new TextDecoder().decode(frame.slice(0,4)),'RIFF');
assert.equal(new TextDecoder().decode(frame.slice(8,12)),'WAVE');
assert.equal(view.getUint32(40,true)/2/view.getUint32(24,true),9);
console.log('Recording notebook timestamp, export, sample and bounds checks passed.');
