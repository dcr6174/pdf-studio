import assert from 'node:assert/strict';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
import {structuredExportGuides as guides} from '../lib/structured-export-guides.ts';
const tools=new Set(guides.map(g=>g.tool));
assert.equal(guides.length,6);assert.equal(tools.size,3);
for(const g of guides)assert.equal(await run(g.tool,g.input),g.expected,g.slug);
for(const slug of ['json-schema-generator','json-pointer-flatten']){
 await assert.rejects(()=>run(slug,'{"mode":1,"mode":2}'),/Repeated/);
 await assert.rejects(()=>run(slug,'{"\\u0061":1,"a":2}'),/Repeated/);
 await assert.rejects(()=>run(slug,'{broken'),/syntactically valid/);
 await assert.rejects(()=>run(slug,'['.repeat(100)+'null'+']'.repeat(100)),/96 levels/);
 await assert.rejects(()=>run(slug,JSON.stringify(Array.from({length:4001},()=>0))),/smaller|4,000/);
}
const rootSchema=JSON.parse(await run('json-schema-generator','{"__proto__":[],"empty":{},"fraction":1e4}'));
assert.deepEqual(Object.getOwnPropertyDescriptor(rootSchema.properties,'__proto__').value,{type:'array'});
assert.deepEqual(rootSchema.properties.empty,{type:'object',properties:{},required:[]});
assert.deepEqual(rootSchema.properties.fraction,{type:'number'});
const flat=JSON.parse(await run('json-pointer-flatten','{"a~1b":{"":1e400},"a/b":-0,"":false}'));
assert.deepEqual(flat.slice(1),[{path:'/a~01b',kind:'object'},{path:'/a~01b/',kind:'number',value:'1e400'},{path:'/a~1b',kind:'number',value:'-0'},{path:'/',kind:'boolean',value:false}]);
const sql='csv-to-sqlite-inserts';
await assert.rejects(()=>run(sql,'dbo.inventory\nid\n1'),/simple SQLite table name/);
await assert.rejects(()=>run(sql,'inventory\nNAME,name\n1,2'),/case-insensitive/);
await assert.rejects(()=>run(sql,'inventory\nname,note\n"stray quote,v'),/close the quoted field/);
await assert.rejects(()=>run(sql,'inventory\na,b\n1,2,3'),/expected 2/);
await assert.rejects(()=>run(sql,'inventory\na,b\n1,\0'),/NUL/);
await assert.rejects(()=>run(sql,'inventory\na\n'+('x\n'.repeat(1001))),/1,000 data rows/);
assert.equal(await run(sql,'inventory\nid\nతెలుగు 🌍'), 'INSERT INTO "inventory" ("id") VALUES (\'తెలుగు 🌍\');\n');
console.log('PASS: six exact structured export guides, JSON no precision loss, escaping, format rejection and size boundaries.');
