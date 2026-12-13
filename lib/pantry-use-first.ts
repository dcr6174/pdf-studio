export const pantryStorageKey='pdf-studio.pantry-use-first.v1';
export const pantryLimits={items:200,backupBytes:128*1024};
export type PantryItem={id:string;name:string;quantity:number;unit:string;location:string;date:string};
export type PantryFilter='all'|'use-first'|'out';
export type PantryDraft=Omit<PantryItem,'id'|'quantity'>&{quantity:string};
export const emptyPantryDraft:PantryDraft={name:'',quantity:'1',unit:'',location:'',date:''};
const dayMs=86_400_000;
function plainText(raw:unknown,max:number,label:string,required=false){
 if(typeof raw!=='string'||raw.length>max||/[\u0000-\u001f\u007f]/u.test(raw)||required&&!raw.trim())throw new Error(label+' must '+(required?'contain 1–':'contain up to ')+max+' characters on one line.');
 return raw.trim();
}
export function pantryDay(s:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'1900-01-01'||s>'2199-12-31')throw new Error('Enter a real date between 1900 and 2199.');
 const d=Date.parse(s+'T00:00:00Z');
 if(!Number.isFinite(d)||new Date(d).toISOString().slice(0,10)!==s)throw new Error('Enter a real date between 1900 and 2199.');
 return d/dayMs;
}
export function pantryToday(now=new Date()){
 const pad=(n:number)=>String(n).padStart(2,'0');
 return now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
}
export function pantryDateLabel(date:string,today:string){
 const n=pantryDay(date)-pantryDay(today);
 return n===0?'Today':n===1?'Tomorrow':n===-1?'Yesterday':n>0?'In '+n+' days':Math.abs(n)+' days ago';
}
export function pantryRecord(id:string,draft:PantryDraft):PantryItem{
 if(!/^[\da-f-]{36}$/i.test(id))throw new Error('Invalid item identifier.');
 const name=plainText(draft.name,64,'Item name',true),unit=plainText(draft.unit,20,'Unit'),location=plainText(draft.location,40,'Location');
 if(typeof draft.quantity!=='string'||!/^\d{1,4}(?:\.\d{1,2})?$/.test(draft.quantity))throw new Error('Quantity must be 0–9,999.99, with up to two decimal places.');
 if(typeof draft.date!=='string')throw new Error('Invalid use-first date.');
 if(draft.date)pantryDay(draft.date);
 return {id,name,quantity:Number(draft.quantity),unit,location,date:draft.date};
}
export function pantryLists(items:readonly PantryItem[],mode:PantryFilter,q=''){
 const needle=q.trim().toLocaleLowerCase();
 const results=items.filter(x=>(mode==='all'||mode==='out'&&x.quantity===0||mode==='use-first'&&x.quantity>0&&!!x.date)&&(!needle||(x.name+' '+x.location).toLocaleLowerCase().includes(needle)));
 const date=(x:PantryItem)=>x.date||'9999-12-31';
 return results.sort((a,b)=>+(a.quantity===0)-+(b.quantity===0)||date(a).localeCompare(date(b))||a.name.localeCompare(b.name));
}
export function pantryBackup(items:readonly PantryItem[]){
 return JSON.stringify({format:'pdf-studio-pantry',version:1,items},null,2)+'\n';
}
export function parsePantryBackup(source:string):PantryItem[]{
 if(source.length>pantryLimits.backupBytes||new TextEncoder().encode(source).length>pantryLimits.backupBytes)throw new Error('Choose a pantry backup no larger than 128 KB.');
 let value:unknown;
 try{value=JSON.parse(source);}catch{throw new Error('Choose a valid pantry JSON backup.');}
 if(!value||typeof value!=='object'||!('format' in value)||value.format!=='pdf-studio-pantry'||!('version' in value)||value.version!==1||!('items' in value)||!Array.isArray(value.items)||value.items.length>pantryLimits.items)throw new Error('This is not a supported pantry backup (maximum 200 items).');
 const seen=new Set<string>();
 return value.items.map(item=>{
  if(!item||typeof item!=='object'||typeof item.id!=='string'||seen.has(item.id.toLowerCase())||typeof item.quantity!=='number'||!Number.isFinite(item.quantity))throw new Error('The backup has invalid or duplicate items. Nothing was imported.');
  seen.add(item.id.toLowerCase());
  return pantryRecord(item.id,{name:item.name,quantity:String(item.quantity),unit:item.unit,location:item.location,date:item.date});
 });
}
export const pantrySample:PantryItem[]=[
 {id:'8fc0110e-3d99-41bb-9df9-e968f3587d1e',name:'Lentils',quantity:2,unit:'bags',location:'Top shelf',date:'2027-02-09'},
 {id:'fff015ac-4a8d-4d45-ae1f-22a39dcd0650',name:'Yogurt',quantity:1,unit:'tub',location:'Fridge',date:'2027-02-07'},
 {id:'ef26784f-57ed-49d9-a490-95f68dc7f459',name:'Rice',quantity:0,unit:'bag',location:'Bottom shelf',date:''},
];
