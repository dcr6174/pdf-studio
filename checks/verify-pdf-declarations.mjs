import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PDFDocument} from 'pdf-lib';
import {getFileTool} from '../lib/file-tools.ts';
import {inspectPdfLayerDefaults as layers,inspectPdfOutputIntents as intents,inspectPdfViewerLabels as labels,pdfResourceMaxBytes} from '../lib/pdf-resource-audits.ts';

const read=name=>readFileSync(new URL('../public/samples/pdf-declarations/'+name+'.pdf',import.meta.url));
const appendix=read('appendix-label-collision'),proposal=read('proposal-front-matter');
const draft=read('draft-layer-switches'),proof=read('production-layer-configs');
const named=read('named-print-condition'),profile=read('embedded-profile-marker');
assert.deepEqual(labels(proposal),{pageCount:5,usesViewerLabels:true,pages:['i','ii','Main-1','Main-2','Main-3'].map((label,i)=>({position:i+1,label})),duplicateLabels:[]});
assert.deepEqual(labels(appendix).duplicateLabels,[{label:'Appendix-Z',positions:[1,3]},{label:'Appendix-AA',positions:[2,4]}]);
assert.equal(labels(appendix).pages[3].position,4);
assert.deepEqual(layers(draft),{
 layerCount:3,baseState:'ON',automaticRules:0,alternateConfigurations:0,
 layers:[
  {name:'Artwork',object:4,generation:0,defaultState:'ON',override:null,locked:true},
  {name:'Draft comments',object:5,generation:0,defaultState:'OFF',override:'OFF',locked:false},
  {name:'Page furniture',object:6,generation:0,defaultState:'ON',override:null,locked:false},
 ],
});
assert.deepEqual(layers(proof),{
 layerCount:2,baseState:'OFF',automaticRules:1,alternateConfigurations:1,
 layers:[
  {name:'Customer artwork',object:4,generation:0,defaultState:'ON',override:'ON',locked:false},
  {name:'Internal guide',object:5,generation:0,defaultState:'OFF',override:null,locked:false},
 ],
});
assert.deepEqual(intents(named),{intentCount:1,intents:[{index:1,subtype:'GTS_PDFX',conditionIdentifier:'Proof target',profile:'None declared',encodedBytes:null,declaredChannels:null}]});
assert.deepEqual(intents(profile),{intentCount:1,intents:[{index:1,subtype:'GTS_PDFX',conditionIdentifier:'Fixture CMYK',profile:'Embedded stream present',encodedBytes:24,declaredChannels:4}]});
assert.doesNotMatch(JSON.stringify(intents(profile)),/not-a-colour-profile/);
assert.deepEqual(labels(named).pages,[{position:1,label:'1'}]);
assert.equal(labels(named).usesViewerLabels,false);
assert.equal(layers(named).layerCount,0);
assert.equal(intents(draft).intentCount,0);
const same=(bytes,from,to)=>{
 const next=bytes.toString('latin1').replace(from,to);
 assert.equal(next.length,bytes.length);assert.notEqual(next,bytes.toString('latin1'));
 return Buffer.from(next,'latin1');
};
assert.throws(()=>labels(same(proposal,'/Limits [2 2]','/Limits [1 2]')),/viewer page label/);
assert.throws(()=>labels(same(appendix,'[0 <<','[1 <<')),/viewer page label/);
assert.throws(()=>labels(same(proposal,'/Count 5','/Count 4')),/inconsistent object layout/);
assert.throws(()=>layers(same(draft,'/OFF [5 0 R]','/OFF [8 0 R]')),/unsupported layer/);
assert.throws(()=>layers(same(proof,'/BaseState /OFF','/BaseState /NEW')),/unsupported layer/);
assert.throws(()=>intents(same(profile,'/DestOutputProfile 4 0 R','/DestOutputProfile 3 0 R')),/unsupported output intent/);
assert.throws(()=>intents(same(profile,'/N 4','/N 0')),/unsupported output intent/);
for(const run of [labels,layers,intents]){
 assert.throws(()=>run(Buffer.from('bad PDF')),/valid PDF header/);
 assert.throws(()=>run(new Uint8Array(pdfResourceMaxBytes+1)),/8 MiB/);
 const newer=await PDFDocument.create();newer.addPage();
 const modern=await newer.save({useObjectStreams:true});
 assert.throws(()=>run(modern),/Cross-reference streams/);
}
for(const [slug,content,engine,name] of [
 ['pdf-viewer-page-label-map',proposal,labels,'viewer-page-labels'],
 ['pdf-layer-defaults-inspector',draft,layers,'layer-defaults'],
 ['pdf-output-intent-audit',named,intents,'output-intents'],
]){
 const route=getFileTool(slug);
 const [sample]=route.sample();
 assert.deepEqual(Buffer.from(await sample.arrayBuffer()),content);
 const result=await route.run([sample],{});
 assert.equal(result.filename,'pdf-studio-'+name+'.json');
 assert.deepEqual(JSON.parse(await result.download.text()),engine(content));
}
console.log('PASS: three PDF declaration tools, six exact fixtures, malformed declaration checks, sample dispatch and local downloads.');
