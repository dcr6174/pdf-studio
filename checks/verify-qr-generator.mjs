import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import {makeQr,qrPayload,qrSvg,QR_MARGIN} from '../lib/qr-generate.ts';
const cases=[
 ['text',{text:'Hello, తెలుగు! 👋'},'Hello, తెలుగు! 👋'],
 ['link',{link:' https://example.invalid/bookings?day=1 '},'https://example.invalid/bookings?day=1'],
 ['wifi',{ssid:'Guest;East',password:'Password;12',security:'WPA',hidden:'yes'},String.raw`WIFI:T:WPA;S:Guest\;East;P:Password\;12;H:true;;`],
 ['wifi',{ssid:'Library Guest',security:'nopass'},'WIFI:T:nopass;S:Library Guest;;'],
 ['contact',{given:'Ravi',family:'Kumar, Jr',email:'ravi@example.invalid',phone:'+91 555 0100'},['BEGIN:VCARD','VERSION:3.0',String.raw`N:Kumar\, Jr;Ravi;;;`,String.raw`FN:Ravi Kumar\, Jr`,'TEL;TYPE=VOICE:+91 555 0100','EMAIL:ravi@example.invalid','END:VCARD',''].join('\r\n')],
];
for(const [mode,fields,expected] of cases){
 const payload=qrPayload(mode,fields);assert.equal(payload,expected);
 const grid=makeQr(payload),scale=6,w=(grid.length+QR_MARGIN*2)*scale;
 const data=new Uint8ClampedArray(w*w*4).fill(255);
 for(const [y,row] of grid.entries())for(const [x,on] of row.entries())if(on)for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){
  const a=4*((QR_MARGIN*scale+y*scale+dy)*w+QR_MARGIN*scale+x*scale+dx);data.fill(0,a,a+3);
 }
 assert.equal(jsQR(data,w,w)?.data,payload);
 assert.match(qrSvg(grid),/^<svg/);
 assert.ok(!qrSvg(grid).includes(payload));
}
assert.throws(()=>qrPayload('link',{link:'javascript:alert(1)'}),/http/);
assert.throws(()=>qrPayload('link',{link:'https://user:pass@example.invalid'}),/password/);
assert.throws(()=>qrPayload('wifi',{ssid:'Guest',security:'WPA',password:'short'}),/WPA/);
assert.throws(()=>qrPayload('text',{text:'総'.repeat(141)}),/420/);
assert.throws(()=>qrPayload('contact',{}),/name/);
console.log('PASS: QR round trips for Unicode, links, escaped Wi-Fi, open Wi-Fi and vCard.');
