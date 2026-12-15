import assert from 'node:assert/strict';
import {convertRomanNumerals,semverWorkbench,markdownCalloutAudit} from '../lib/editorial-b27.ts';
import {editorialB27Guides} from '../lib/editorial-b27-guides.ts';
import {runEverydayTool,searchEverydayTools} from '../lib/everyday-tools.ts';
import {isRetiredPath} from '../lib/retired-catalogue.ts';

assert.equal(new Set(editorialB27Guides.map(guide=>guide.slug)).size,6);
assert.equal(new Set(editorialB27Guides.map(guide=>guide.tool)).size,3);
for(const guide of editorialB27Guides.filter(guide=>!isRetiredPath('/utilities/guides/'+guide.slug))){
 assert.equal(await runEverydayTool(guide.tool,guide.input),guide.expected,guide.slug);
 assert.ok(searchEverydayTools(guide.tool).some(tool=>tool.slug===guide.tool));
}
const decades=[
 ['','I','II','III','IV','V','VI','VII','VIII','IX'],
 ['','X','XX','XXX','XL','L','LX','LXX','LXXX','XC'],
 ['','C','CC','CCC','CD','D','DC','DCC','DCCC','CM'],
 ['','M','MM','MMM'],
];
for(let start=1;start<4000;start+=300){
 const numbers=Array.from({length:Math.min(300,4000-start)},(_,i)=>start+i);
 const independent=numbers.map(n=>Array.from(String(n).padStart(4,'0'),(digit,i)=>decades[3-i][Number(digit)]).join(''));
 assert.equal(convertRomanNumerals(numbers.join('\n')),independent.join('\n'));
 assert.equal(convertRomanNumerals(independent.join('\r\n')),numbers.join('\n'));
}
for(const invalid of ['0','4000','03','-4','IIII','IIX','VX','IC','MMMM','Ⅸ','1.5','IV\n\nI','B27-TEXT-PRIVATE']){
 assert.throws(()=>convertRomanNumerals(invalid),/Line/);
}
assert.throws(()=>convertRomanNumerals('1\n'.repeat(301)),/300 lines/);
assert.throws(()=>convertRomanNumerals('X'.repeat(16001)),/too large/);
assert.equal(convertRomanNumerals('IV\r3999\r\nviii'),'4\nMMMCMXCIX\n8');

const order=['1.0.0-alpha','1.0.0-alpha.1','1.0.0-alpha.beta','1.0.0-beta','1.0.0-beta.2','1.0.0-beta.11','1.0.0-rc.1','1.0.0'];
assert.deepEqual(JSON.parse(semverWorkbench(order.slice().reverse().join('\n'))).precedenceGroups,order.map(x=>[x]));
const exact=JSON.parse(semverWorkbench('9007199254740992.1.0'+'\n9007199254740993.0.0\n9007199254740992.1.0+000'));
assert.equal(exact.nextCore.major,'9007199254740994.0.0');
assert.deepEqual(exact.precedenceGroups[0],['9007199254740992.1.0','9007199254740992.1.0+000']);
assert.deepEqual(JSON.parse(semverWorkbench('1.2.3-A\n1.2.3-a\n1.2.3-10\n1.2.3-9')).precedenceGroups,[['1.2.3-9'],['1.2.3-10'],['1.2.3-A'],['1.2.3-a']]);
for(const invalid of ['^1.0.0','>=2.0.0','1.0','v1.0.0','1.00.0','1.0.0-01','1.0.0-','1.0.0+abc..def','1.0.0-漢字','1.0.0\n\n2.0.0','B27-TEXT-PRIVATE']){
 assert.throws(()=>semverWorkbench(invalid),/Line/);
}
assert.throws(()=>semverWorkbench('1.0.0-'.concat('x.'.repeat(24),'x')),/24 identifiers/);
assert.throws(()=>semverWorkbench('1.0.0\n'.repeat(151)),/150 lines/);

const audited=markdownCalloutAudit('<!--\r\n> [!WARNING]\r\n-->\r> [!IMPORTANT]\r> B27-TEXT-PRIVATE\r> [!NOTE]\r>\r\nNext line.');
assert.deepEqual(JSON.parse(audited).alerts.map(x=>[x.line,x.type,x.hasQuotedBody]),[[4,'IMPORTANT',true],[6,'NOTE',false]]);
assert.ok(!audited.includes('PRIVATE'));
assert.throws(()=>markdownCalloutAudit('> plain quote\n    > [!NOTE]'),/No supported/);
assert.throws(()=>markdownCalloutAudit('> [!NOTE]\n'.repeat(251)),/250 callout/);
assert.throws(()=>markdownCalloutAudit('x'.repeat(80001)),/80,000/);
console.log('PASS B27 editorial: two checked guides per tool, complete Roman round-trip, strict SemVer ordering and case-aware callout audit.');
