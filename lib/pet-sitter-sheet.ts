export const servingUnits=['cup','g','scoop','can','portion'] as const;
export type PetRow={name:string;times:string;amount:string;unit:typeof servingUnits[number];food:string;routine:string};
export type SheetContact={name:string;reach:string;included:boolean};
export type PetSheet={paper:'A4'|'Letter';visit:string;next:string;pets:PetRow[];owner:SheetContact;backup:SheetContact};
const blankContact=():SheetContact=>({name:'',reach:'',included:false});
export const blankPet=():PetRow=>({name:'',times:'',amount:'',unit:'cup',food:'',routine:''});
export const blankPetSheet=():PetSheet=>({paper:'A4',visit:'',next:'',pets:[blankPet()],owner:blankContact(),backup:blankContact()});
const text=(input:string)=>input.replace(/\s+/gu,' ').trim();
function positiveAmount(value:string){
  const m=/^(?:(\d{1,3})(?:\.(\d{1,3}))?|(?:(\d{1,3}) )?(\d{1,3})\/(\d{1,3}))$/.exec(value);
  return !!m&&(m[4]?Number(m[4])>0&&Number(m[5])>0:Number(m[1]+'.'+(m[2]??'0'))>0);
}
export function petSheetDetails(sheet:PetSheet){
  const pets=sheet.pets.map(p=>({...p,name:text(p.name),times:text(p.times),food:text(p.food),amount:text(p.amount),routine:text(p.routine)}));
  const contacts=([
    {label:'Owner',...sheet.owner},
    {label:'Backup',...sheet.backup}
  ]).filter(c=>c.included).map(({label,name,reach})=>({label,name:text(name),reach:text(reach)}));
  return {paper:sheet.paper,visit:text(sheet.visit),next:text(sheet.next),pets,contacts};
}
export function verifyPetSheet(sheet:PetSheet){
  const details=petSheetDetails(sheet);
  if(!['A4','Letter'].includes(details.paper)||!details.pets.length||details.pets.length>3)throw Error('Use an A4 or Letter sheet with one to three pets.');
  const bounded=(value:string,max:number,label:string)=>{
    if(value.length>max||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value))throw Error(label+' is too long or contains an unsupported control character.');
  };
  bounded(details.visit,80,'Visit dates');bounded(details.next,130,'Next handoff');
  for(const [i,p] of details.pets.entries()){
    const label='Pet '+(i+1);
    bounded(p.name,35,label+' name');bounded(p.times,40,label+' feeding times');
    bounded(p.food,85,label+' food');bounded(p.amount,10,label+' amount');bounded(p.routine,130,label+' routine');
    if(!p.name||!p.food||!p.times||!positiveAmount(p.amount)||!servingUnits.includes(p.unit))throw Error(label+': enter a name, feeding times, food and a positive amount such as 0.5 or 1/2.');
  }
  const names=details.pets.map(p=>p.name.normalize('NFC').toLowerCase());
  if(new Set(names).size!==names.length)throw Error('Give each pet a distinct name or nickname so the sitter can tell the rows apart.');
  for(const c of details.contacts){
    bounded(c.name,35,c.label+' name');bounded(c.reach,72,c.label+' contact');
    if(!c.name||!c.reach)throw Error('Add both a name and a way to reach the '+c.label.toLowerCase()+', or uncheck inclusion.');
  }
  return details;
}
export function petSheetExample(kind:'meals'|'contact'):PetSheet{
  const common:PetRow={name:'Milo',times:'08:00 and 18:00',amount:'1/2',unit:'cup',food:'Dry food in the blue bin',routine:'Use the blue bowl near the kitchen door.'};
  const bean:PetRow={name:'Bean',times:'08:00 and 18:00',amount:'1/4',unit:'cup',food:'Dry food in the green bin',routine:'Serve in a separate room, using the green bowl.'};
  return {
    paper:kind==='meals'?'A4':'Letter',
    visit:'Friday evening to Sunday noon',
    next:(kind==='meals'?'Sam':'Ari')+' takes over Sunday at noon and handles the next meal.',
    pets:kind==='meals'?[common,bean]:[bean],
    owner:{name:'Sam Owner',reach:'owner@example.test',included:kind==='meals'},
    backup:{name:'Ari Backup',reach:'backup@example.test',included:true}
  };
}
