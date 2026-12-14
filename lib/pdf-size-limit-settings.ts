export const pdfSizeLimit={input:48*1024*1024,output:64*1024*1024,pages:40,attempts:180,timeout:45_000};
export type PdfSizeUnit='KB'|'MiB';
export type SizeLimitExample='packet'|'large-page';
export type PdfSizePart={start:number;end:number;bytes:number;name:string};
export type PdfSizeResult={parts:PdfSizePart[];pages:number;cap:number;archive:Uint8Array<ArrayBuffer>};
export type PdfSizeEvent={type:'progress';done:number;total:number}|{type:'done';result:PdfSizeResult}|{type:'error';message:string};
export const sizeLimitExamples={
 packet:{name:'sample-application-packet.pdf',limit:'8',unit:'KB'},
 'large-page':{name:'sample-one-large-page.pdf',limit:'4',unit:'KB'},
} as const;
export function sizeLimitBytes(text:string,unit:PdfSizeUnit){
 const value=text.trim();
 if((unit!=='KB'&&unit!=='MiB')||!/^\d{1,5}(?:\.\d{1,6})?$/.test(value))throw Error('Enter a positive size, using a decimal point if needed.');
 const [whole,decimal='']=value.split('.');
 const denominator=10**decimal.length;
 const multiplier=unit==='KB'?1000:1048576;
 if(Number(whole)>Math.floor(pdfSizeLimit.input/multiplier))throw Error('Set a limit from 1,000 bytes to 48 MiB.');
 const limit=Math.floor((Number(whole)*denominator+Number(decimal))*multiplier/denominator);
 if(limit<1000||limit>pdfSizeLimit.input)throw Error('Set a limit from 1,000 bytes to 48 MiB.');
 return limit;
}
