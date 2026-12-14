export type FlyerPaper='A4'|'Letter';
export type FlyerKind='Cat'|'Dog'|'Pet';
export type FlyerDraft={kind:FlyerKind;name:string;seen:string;area:string;description:string;publishContact:boolean;contact:string;paper:FlyerPaper};
export type FlyerDetails=Omit<FlyerDraft,'publishContact'|'contact'|'seen'> & {dateLabel:string;publicContact:string|null};
export const blankFlyer:FlyerDraft={kind:'Pet',name:'',seen:'',area:'',description:'',publishContact:false,contact:'',paper:'A4'};

export function flyerSample(example:'photo'|'private-contact'):FlyerDraft{
 return example==='photo'?{
  kind:'Cat',name:'Miso',seen:'2026-11-22',area:'Near the north gate of Maple Gardens',
  description:'Orange tabby with a white chest and a green breakaway collar.',
  publishContact:true,contact:'sightings@example.com',paper:'A4',
 }:{
  kind:'Dog',name:'Pepper',seen:'2026-11-24',area:'Around the library and Birch Square',
  description:'Small black dog with a white left paw. Please note the location and time if spotted.',
  publishContact:false,contact:'private@example.com',paper:'Letter',
 };
}

const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
function textField(raw:string,label:string,max:number){
 if(typeof raw!=='string'||raw.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw))throw Error(label+' must be plain text, up to '+max+' characters.');
 const v=raw.trim().replace(/\s+/gu,' ').normalize('NFC');
 if(!v)throw Error('Enter '+label.toLowerCase()+'.');
 return v;
}
export function flyerDetails(draft:FlyerDraft):FlyerDetails{
 if(!['Cat','Dog','Pet'].includes(draft.kind))throw Error('Choose a pet type.');
 if(draft.paper!=='A4'&&draft.paper!=='Letter')throw Error('Choose A4 or US Letter.');
 const name=textField(draft.name,'The pet name',38);
 const area=textField(draft.area,'A nearby public landmark or area',96);
 const description=textField(draft.description,'A short description',220);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(draft.seen))throw Error('Choose a last-seen date.');
 const date=new Date(draft.seen+'T00:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==draft.seen||date.getUTCFullYear()<1900||date.getUTCFullYear()>2199)throw Error('Choose a valid last-seen date from 1900 to 2199.');
 return {kind:draft.kind,paper:draft.paper,name,area,description,dateLabel:months[date.getUTCMonth()]+' '+date.getUTCDate()+', '+date.getUTCFullYear(),
  publicContact:draft.publishContact===true?textField(draft.contact,'The contact to publish',80):null};
}
