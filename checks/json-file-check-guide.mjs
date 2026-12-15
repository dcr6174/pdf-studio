import assert from 'node:assert/strict';
import {runFileTool} from '../lib/file-tools.ts';

export async function assertJsonFileGuide(guide,key){
 const name=key==='lines'?'fixture.jsonl':'fixture.json';
 const out=await runFileTool('json-file-check',[new File([guide.input],name,{type:'application/json'})]);
 assert.equal(out.download.type,'application/json');
 const report=JSON.parse(await out.download.text());
 const section=report.checks.find(({key:sectionKey})=>sectionKey===key);
 assert.deepEqual(section?.report,JSON.parse(guide.expected),guide.slug);
}
