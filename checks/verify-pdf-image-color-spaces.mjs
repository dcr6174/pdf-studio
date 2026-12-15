import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {inspectPdfAnnotations} from '../lib/pdf-structure-reviews.ts';
import {inspectPdfImageColorSpaces as inspect,inspectPdfPageImageDimensions as dimensions} from '../lib/pdf-resource-audits.ts';

const stream=(dict,body='0')=>'<< '+dict+' /Length '+Buffer.byteLength(body)+' >>\nstream\n'+body+'\nendstream';
const image=(color,width=1)=>stream('/Type /XObject /Subtype /Image /Width '+width+' /Height 1 /BitsPerComponent 8 '+(color?'/ColorSpace '+color:''));
const page=(resources='',annotation='')=>'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] '+(resources?'/Resources '+resources:'')+(annotation?' /Annots ['+annotation+']':'')+' >>';
const root=(pages,parentResources='')=>[
 '<< /Type /Catalog /Pages 2 0 R >>',
 '<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(i+3)+' 0 R').join(' ')+'] '+(parentResources?'/Resources '+parentResources:'')+' >>',...pages,
];
const pdf=entries=>{
 let body='%PDF-1.5\n';
 const offsets=[0];
 for(const [i,x] of entries.entries()){
  offsets.push(Buffer.byteLength(body));body+=(i+1)+' 0 obj\n'+x+'\nendobj\n';
 }
 const xref=Buffer.byteLength(body);
 body+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('');
 body+='trailer\n<< /Root 1 0 R /Size '+offsets.length+' >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(body);
};

const shared=pdf([
 ...root([page('','7 0 R'),page('<< /ColorSpace << /CUSTOM-PRIVATE /DeviceCMYK >> /XObject << /Second-PRIVATE 5 0 R >> >>')],
   '<< /ColorSpace << /CUSTOM-PRIVATE /DeviceRGB >> /XObject << /First-PRIVATE 5 0 R /SameImage 5 0 R /Gray 6 0 R >> >>'),
 image('/CUSTOM-PRIVATE',13),image('/DeviceGray',7),
 '<< /Type /Annot /Subtype /Text /Rect [1 1 12 12] /Contents (NOTE-PRIVATE) /F 4 >>',
]);
const a=inspect(shared);
assert.deepEqual(a.images,[
 {resource:1,pages:[1,2],declarations:[{space:'Device RGB',components:3,pages:[1]},{space:'Device CMYK',components:4,pages:[2]}]},
 {resource:2,pages:[1],declarations:[{space:'Device gray',components:1,pages:[1]}]},
]);
assert.deepEqual(a.counts,[{space:'Device RGB',resources:1},{space:'Device CMYK',resources:1},{space:'Device gray',resources:1}]);
assert.equal(a.uniqueImageResources,2);
assert.equal(a.pageCount,2);
assert.doesNotMatch(JSON.stringify(a),/PRIVATE|CUSTOM|SameImage/);
assert.deepEqual(dimensions(shared).images,[
 {resource:1,width:13,height:1,bitsPerComponent:8,pages:[1,2]},
 {resource:2,width:7,height:1,bitsPerComponent:8,pages:[1]},
]);

const annotation=await inspectPdfAnnotations(new File([shared],'shared-colors.pdf'));
assert.deepEqual(annotation,{pageCount:2,total:1,annotatedPages:1,pages:[
 {page:1,annotations:1,types:[{type:'Sticky note',count:1,printFlag:1,noViewFlag:0,hiddenFlag:0}]},
]});
assert.doesNotMatch(JSON.stringify(annotation),/NOTE-PRIVATE/);

const printer=pdf([
 ...root([page('<< /XObject << /Group 4 0 R /Unspecified 5 0 R /Empty 6 0 R >> >>')]),
 stream('/Type /XObject /Subtype /Form /BBox [0 0 12 10] /Resources 7 0 R',''),
 image(),image('[/ICCBased 5 0 R]'),
 '<< /ColorSpace << /Local-PRIVATE [/ICCBased 12 0 R] >> /XObject << /GroupLoop 4 0 R /Profile 8 0 R /Palette 9 0 R /Mask 10 0 R /Spot 11 0 R /Cal 13 0 R /NChannels 14 0 R >> >>',
 image('/Local-PRIVATE'),
 image('[/Indexed /DeviceRGB 1 <000000FFFFFF>]'),
 stream('/Type /XObject /Subtype /Image /Width 1 /Height 1 /BitsPerComponent 1 /ImageMask true'),
 image('[/Separation /CLIENT-PRIVATE /DeviceCMYK 15 0 R]'),
 stream('/N 4','SIMULATED-PRIVATE-PROFILE'),
 image('[/CalGray << /WhitePoint [0.95 1 1.09] >>]'),
 image('[/DeviceN [/Custom1-PRIVATE /Custom2-PRIVATE] /DeviceCMYK 15 0 R]'),
 '<< /FunctionType 2 /Domain [0 1] /C0 [0 0 0 0] /C1 [1 0 0 0] /N 1 >>',
]);
const b=inspect(printer);
assert.equal(b.uniqueImageResources,8);
assert.deepEqual(b.images.map(row=>row.declarations),[
 [{space:'ICC profile',components:4,pages:[1]}],
 [{space:'Indexed palette',components:1,baseSpace:'Device RGB',pages:[1]}],
 [{space:'Image mask',components:null,pages:[1]}],
 [{space:'Spot color',components:1,pages:[1]}],
 [{space:'Calibrated gray',components:1,pages:[1]}],
 [{space:'DeviceN',components:2,pages:[1]}],
 [{space:'Not declared',components:null,pages:[1]}],
 [{space:'Unresolved',components:null,pages:[1]}],
]);
assert.doesNotMatch(JSON.stringify(b),/PRIVATE|PROFILE|Custom1|GroupLoop/);
assert.deepEqual(dimensions(printer).images.map(x=>x.resource),[1,2],'existing dimensions still report direct page images only');

const aliases=pdf([...root([page('<< /ColorSpace << /A /B /B /A >> /XObject << /Rev 4 0 R /Broken 5 0 R >> >>')]),image('/A'),image('[/CalRGB 99 0 R]')]);
assert.deepEqual(inspect(aliases).counts,[{space:'Unresolved',resources:2}]);
const empty=inspect(pdf(root([page()])));
assert.equal(empty.uniqueImageResources,0);
assert.deepEqual(empty.images,[]);
assert.throws(()=>inspect(new Uint8Array(8*1024*1024+1)),/8 MiB/);
assert.throws(()=>inspect(pdf([...root([page('<< /XObject << /Missing 99 0 R >> >>')])])),/XObject stream/);
if(process.argv[2]&&process.argv[3]){writeFileSync(process.argv[2],shared);writeFileSync(process.argv[3],printer);}
console.log('PASS PDF image color declarations: inherited and form resources, shared aliases, RGB/CMYK/gray, ICC, Indexed, masks, spot, DeviceN, bounded invalid cases and no source names.');
