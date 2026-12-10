import qrcode from 'qrcode-generator';

export type QrMode='link'|'text'|'wifi'|'contact';
export type QrValues=Record<string,string>;
export const QR_MARGIN=4;
const escapedWifi=(s:string)=>Array.from(s,c=>'\\;,:"'.includes(c)?'\\'+c:c).join('');
const escapedCard=(s:string)=>s.replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[;,]/g,part=>'\\'+part);
const cleanLine=(s:string)=>s.replace(/[\u0000-\u001f\u007f]/g,'').trim();
export function qrPayload(mode:QrMode,v:QrValues) {
 let payload:string;
 if(mode==='text')payload=v.text??'';
 else if(mode==='link'){
  const raw=(v.link??'').trim();
  if(!/^https?:\/\//i.test(raw))throw Error('Enter a link starting with https:// or http://.');
  let url:URL;try{url=new URL(raw);}catch{throw Error('Enter a complete web address.');}
  if(url.username||url.password)throw Error('Use a link without a username or password.');
  payload=url.href;
 }else if(mode==='wifi'){
  const ssid=v.ssid??'',password=v.password??'';
  if(!ssid||new TextEncoder().encode(ssid).length>32||/[\u0000-\u001f\u007f]/.test(ssid+password))throw Error('Enter a network name up to 32 bytes, without line breaks.');
  if(v.security==='WPA'&&!(/^[a-f0-9]{64}$/i.test(password)||/^[ -~]{8,63}$/.test(password)))throw Error('Use an 8–63 character WPA password, or a 64-digit hexadecimal key.');
  if(v.security!=='WPA'&&v.security!=='nopass')throw Error('Choose WPA/WPA2 or a network without a password.');
  payload='WIFI:T:'+v.security+';S:'+escapedWifi(ssid)+';'+(v.security==='WPA'?'P:'+escapedWifi(password)+';':'')+(v.hidden==='yes'?'H:true;':'')+';';
 }else {
  const given=cleanLine(v.given??''),family=cleanLine(v.family??''),phone=cleanLine(v.phone??''),email=cleanLine(v.email??'');
  if(!given&&!family)throw Error('Enter a given name or family name.');
  if(phone&&!/^[+0-9(). -]{3,35}$/.test(phone))throw Error('Enter a phone number with no extension.');
  if(email&&!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))throw Error('Enter a valid email address or leave it blank.');
  payload=['BEGIN:VCARD','VERSION:3.0','N:'+escapedCard(family)+';'+escapedCard(given)+';;;','FN:'+escapedCard([given,family].filter(Boolean).join(' ')),...(phone?['TEL;TYPE=VOICE:'+phone]:[]),...(email?['EMAIL:'+escapedCard(email)]:[]),'END:VCARD',''].join('\r\n');
 }
 if(!payload.trim())throw Error('Enter something to encode.');
 if(new TextEncoder().encode(payload).length>420)throw Error('Use a shorter value, up to 420 UTF-8 bytes.');
 return payload;
}
export function makeQr(payload:string,correction:'M'|'Q'='M') {
 if(!payload.trim()||new TextEncoder().encode(payload).length>420)throw Error('Enter up to 420 UTF-8 bytes.');
 qrcode.stringToBytes=(s:string)=>Array.from(new TextEncoder().encode(s));
 const code=qrcode(0,correction);
 code.addData(payload,'Byte');
 code.make();
 const size=code.getModuleCount();
 return Array.from({length:size},(_,row)=>Array.from({length:size},(_,col)=>code.isDark(row,col)));
}
export function qrPath(grid:boolean[][]) {
 return grid.map((row,y)=>row.map((on,x)=>on?'M'+(x+QR_MARGIN)+' '+(y+QR_MARGIN)+'h1v1h-1z':'').join('')).join('');
}
export function qrSvg(grid:boolean[][]) {
 const size=grid.length+2*QR_MARGIN,path=qrPath(grid);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h'+size+'v'+size+'H0z"/><path fill="#111827" d="'+path+'"/></svg>';
}
