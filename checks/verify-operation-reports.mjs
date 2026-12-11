import assert from 'node:assert/strict';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
import {operationReportGuides as guides} from '../lib/operation-report-guides.ts';
for(const guide of guides)assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
const pack='pack-quantity-optimizer',delivery='supplier-delivery-scorecard',aging='invoice-aging-snapshot';
await assert.rejects(run(delivery,'supplier,promised,received\nWest,2026-02-29,2026-03-01'),/calendar date/);
await assert.rejects(run(aging,'2026-03-01\ndue,balance\n2026-02-01,-2'),/Amounts/);
await assert.rejects(run(aging,'2026-03-01\ndue,balance\n2026-02-01,0'),/positive/);
await assert.rejects(run(pack,'100001\nunits,cost\n2,3\n5,4'),/whole quantities/);
await assert.rejects(run(pack,'10\nunit,cost\n2,3\n5,4'),/exact CSV header/);
await assert.rejects(run(pack,'10\nunits,cost\n2,3'),/exactly two/);
for(let t=1;t<=15;t++){
 for(let a=1;a<=7;a++)for(let b=1;b<=7;b++){
  const pair=[(a*3+t)%9,(b*7+t)%9];
  const result=JSON.parse(await run(pack,`${t}\nunits,cost\n${a},${pair[0]}\n${b},${pair[1]}`));
  const possibilities=[];
  for(let x=0;x<=t;x++)for(let y=0;y<=t;y++){
   if(x*a+y*b>=t)possibilities.push([x*pair[0]+y*pair[1],x*a+y*b-t,x+y,x,y]);
  }
  possibilities.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]);
  assert.deepEqual([Number(result.total),result.surplus,result.aPacks+result.bPacks,result.aPacks,result.bPacks],possibilities[0]);
 }
}
const big=JSON.parse(await run(pack,'99999\nunits,cost\n1,99999999.99\n1,99999999.98'));
assert.deepEqual([big.aPacks,big.bPacks,big.total],[0,99999,'9999899998000.02']);
console.log('PASS: six operations guides; 735 independent pack-search oracle cases; invalid headers, records, money and dates.');
