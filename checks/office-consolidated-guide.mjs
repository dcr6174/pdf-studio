import assert from 'node:assert/strict';
import {runFileTool} from '../lib/file-tools.ts';

export async function assertConsolidatedOfficeGuide(guide,bytes,key,expected){
 const name=guide.sampleAsset.split('/').at(-1);
 const result=await runFileTool(guide.tool,[new File([bytes],name)]);
 assert.equal(result.download.type,'application/json');
 const report=JSON.parse(await result.download.text());
 assert.deepEqual(report.checks.find(check=>check.key===key)?.report,JSON.parse(expected),guide.slug);
}
