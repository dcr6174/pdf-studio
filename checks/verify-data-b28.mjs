import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {DOMParser as FixtureParser} from '@xmldom/xmldom';
import {csvSplitByGroup,inspectSplitCsv,xmlNamespaceInventory,makeGroupZip,xmlSyntaxCheck} from '../lib/data-b28.ts';
import {dataB28Guides} from '../lib/data-b28-guides.ts';

const [x1,x2,n1,n2,c1,c2]=dataB28Guides;
// Node verifies positive XML structure only. Native syntax rejection is checked in Chromium.
const checkXml=s=>xmlSyntaxCheck(s,new FixtureParser({errorHandler:()=>{throw Error('Fixture parse flagged.');}}));
assert.deepEqual(checkXml(x1.input.replace('&','&amp;')),{wellFormed:true,root:'catalog',elements:2,depth:2});
assert.deepEqual(checkXml(x2.input),{wellFormed:true,root:'w:feed',elements:4,depth:3});
assert.throws(()=>checkXml('<!DOCTYPE local><local/>'),/DOCTYPE/);
assert.throws(()=>checkXml('<n>'.repeat(65)+'</n>'.repeat(65)),/64 element/);
assert.throws(()=>checkXml('<r>'+'<n/>'.repeat(12000)+'</r>'),/12,000 elements/);
assert.throws(()=>checkXml('<r>'+'é'.repeat(135000)+'</r>'),/256 KiB/);
const namespaceInput=s=>xmlNamespaceInventory(s,new FixtureParser({errorHandler:()=>{throw Error('Fixture parse flagged.');}}));
assert.deepEqual(namespaceInput(n1.input),{
 declarations:[{path:'/1',prefix:'',uri:'urn:book'},{path:'/1/2',prefix:'',uri:''}],
 usage:[{prefix:'',uri:'urn:book',elements:2,attributes:0},{prefix:'',uri:'',elements:2,attributes:1}],
});
assert.deepEqual(namespaceInput(n2.input),{
 declarations:[{path:'/1',prefix:'m',uri:'urn:legacy'},{path:'/1/2',prefix:'m',uri:'urn:new'}],
 usage:[{prefix:'',uri:'',elements:2,attributes:0},{prefix:'m',uri:'urn:legacy',elements:2,attributes:1},{prefix:'m',uri:'urn:new',elements:1,attributes:1}],
});
assert.deepEqual(namespaceInput('<a xml:lang="x"><!-- comment --><b xmlns:z="urn:unused"/></a>'),{
 declarations:[{path:'/1/1',prefix:'z',uri:'urn:unused'}],
 usage:[{prefix:'',uri:'',elements:2,attributes:0},{prefix:'xml',uri:'http://www.w3.org/XML/1998/namespace',elements:0,attributes:1}],
});
assert.throws(()=>namespaceInput('<r>'+('<x xmlns="urn:group"/>'.repeat(501))+'</r>'),/500 namespace declarations/);
assert.throws(()=>namespaceInput('<r>'+Array.from({length:120},(_,i)=>'<x xmlns="urn:'+i+'"/>').join('')+'</r>'),/120 distinct namespace/);
assert.throws(()=>namespaceInput('<r xmlns:p="urn:'+'z'.repeat(33000)+'"><p:a/></r>'),/report limit/);
for(const [guide,column,groups,contents] of [
 [c1,'team',[['East',2],['West',1]],['id,team,note\r\n001,East,"with, comma"\r\n003,East,Later\r\n','id,team,note\r\n002,West,Ready\r\n']],
 [c2,'bin',[['01',2],['1',1],['',1],[' 01',1]],['stock,bin,note\r\n10,01,"first\nline"\r\n13,01,again\r\n','stock,bin,note\r\n11,1,ready\r\n','stock,bin,note\r\n12,,unassigned\r\n','stock,bin,note\r\n14, 01,review\r\n']],
]){
 const result=csvSplitByGroup(inspectSplitCsv(guide.input),1),zip=await JSZip.loadAsync(await makeGroupZip(result.entries),{checkCRC32:true});
 const names=groups.map((_,i)=>'group-'+String(i+1).padStart(3,'0')+'.csv');
 const index=JSON.parse(await zip.file('groups.json').async('text'));
 assert.deepEqual(Object.keys(zip.files),[...names,'groups.json']);
 assert.deepEqual(index,{column,records:groups.reduce((n,g)=>n+g[1],0),groups:groups.map(([group,records],i)=>({file:names[i],group,records}))});
 for(const [i,name] of names.entries())assert.equal(await zip.file(name).async('text'),contents[i]);
}
for(const suspect of ['=1+2','\u200B+SUM(1)','-1+2','@name','＝1+1','\tplain','\nplain','\rplain'])
 assert.throws(()=>csvSplitByGroup(inspectSplitCsv('group,col\nvalid,"'+suspect+'"'),0),/formula-like/);
assert.doesNotThrow(()=>csvSplitByGroup(inspectSplitCsv('group,col\n./one,-25.4\n../other,+12'),0));
assert.throws(()=>csvSplitByGroup(inspectSplitCsv('group\n'+Array.from({length:65},(_,i)=>i).join('\n')),0),/64 distinct/);
assert.throws(()=>inspectSplitCsv('group,name\nmissing'),/same columns/);
assert.throws(()=>inspectSplitCsv('group,name\n"unterminated'),/quote/);
assert.throws(()=>csvSplitByGroup(inspectSplitCsv('group'),0),/at least one/);
console.log('PASS data B28: 6 guide fixtures; exact outputs, ZIP CRC, malformed and over-limit cases.');
