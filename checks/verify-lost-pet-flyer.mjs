import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import {blankFlyer,flyerDetails,flyerSample} from '../lib/lost-pet-flyer.ts';
import {makeLostPetFlyer} from '../lib/lost-pet-flyer-pdf.ts';
import {flyerPhotoDimensions} from '../lib/lost-pet-flyer-photo.ts';
import {lostPetFlyerGuides} from '../lib/lost-pet-flyer-guides.ts';

const photo=flyerSample('photo');
const text=flyerSample('private-contact');
assert.equal(flyerDetails(photo).publicContact,'sightings@example.com');
assert.equal(flyerDetails(text).publicContact,null);
assert.equal(flyerDetails(text).dateLabel,'November 24, 2026');
assert.throws(()=>flyerDetails(blankFlyer),/pet name/);
assert.throws(()=>flyerDetails({...photo,seen:'2027-02-29'}),/valid last-seen date/);
assert.equal(flyerDetails({...photo,seen:'2028-02-29'}).dateLabel,'February 29, 2028');
assert.throws(()=>flyerDetails({...photo,contact:'   '}),/contact/);
assert.throws(()=>flyerDetails({...photo,description:'x'.repeat(221)}),/220/);
await assert.rejects(()=>makeLostPetFlyer({...text,name:'పెప్పర్'},null),/print font/);
for(const [d,w,h] of [[photo,595.28,841.89],[text,612,792]]){
 const one=await PDFDocument.load(await makeLostPetFlyer(d,null));
 assert.equal(one.getPageCount(),1);
 assert.equal(one.getPage(0).getWidth(),w);assert.equal(one.getPage(0).getHeight(),h);
}
const sample=new Uint8Array(await readFile(new URL('../public/samples/lost-pet-flyer/illustration.png',import.meta.url)));
assert.deepEqual(flyerPhotoDimensions(sample),{width:840,height:600});
const big=sample.slice();new DataView(big.buffer).setUint32(16,99999);
assert.throws(()=>flyerPhotoDimensions(big),/too large/);
assert.throws(()=>flyerPhotoDimensions(new Uint8Array([71,73,70,56,0,0,1,2,3,4,5,6])),/valid JPEG or PNG/);
assert.equal(lostPetFlyerGuides.length,2);
console.log('Lost Pet Flyer: scope, print sizes, private contact selection, text guards and image bounds passed.');
