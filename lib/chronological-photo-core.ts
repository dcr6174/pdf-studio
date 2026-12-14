export const photoLimits={count:40,each:6*1024*1024,total:48*1024*1024} as const;
export type PhotoInspection={index:number;name:string;size:number;capture:string|null;reason?:string};
export type OrderedPhoto=PhotoInspection & {capture:string;target:string};

export function storedCaptureDate(raw:string|undefined):string|null{
  const m=/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(raw??'');
  if(!m)return null;
  const [y,month,d,h,min,s]=m.slice(1).map(Number);
  if(y<1000||y>9999||month<1||month>12||d<1||h>23||min>59||s>59)return null;
  const leap=(y%4===0&&y%100!==0)||y%400===0;
  if(d>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1])return null;
  return m[1]+'-'+m[2]+'-'+m[3]+' '+m[4]+':'+m[5]+':'+m[6];
}
export function photoOrder(photos:PhotoInspection[]){
  const sorted=photos.filter((p):p is PhotoInspection&{capture:string}=>p.capture!==null)
    .sort((a,b)=>a.capture<b.capture?-1:a.capture>b.capture?1:a.index-b.index);
  const ordered:OrderedPhoto[]=sorted.map((p,i)=>({...p,target:String(i+1).padStart(4,'0')+'_'+p.capture.replace(' ','_').replaceAll(':','-')+'.jpg'}));
  const skipped=photos.filter(p=>p.capture===null);
  return {ordered,skipped};
}
export function checkPhotoBatch(files:Pick<File,'size'>[]){
  if(!files.length||files.length>photoLimits.count)throw Error('Choose between 1 and 40 files.');
  if(files.some(file=>file.size>photoLimits.each))throw Error('Each file must be 6 MB or smaller.');
  if(files.reduce((sum,file)=>sum+file.size,0)>photoLimits.total)throw Error('Choose up to 48 MB total.');
}
