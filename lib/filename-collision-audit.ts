export const filenameAudit={slug:'filename-collision-audit',title:'Filename Collision Audit',category:'Files',description:'Catch names that could clash when files are copied into one folder. Compare filenames only, not file contents.'} as const;
export const maxNames=5000;
export const maxNameInput=250000;
const encoder=new TextEncoder();
const reserved=/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])$/i;
const safeName=(name:string)=>name.replace(/[<>:"/\\|?*]/gu,'_').replace(/\p{Cc}/gu,'_').replace(/[ .]+$/u,'');
export function auditFilenames(source:string){
 if(source.length>maxNameInput)throw Error('Use up to 250,000 characters.');
 const names=source.split(/\r\n|\n|\r/).map((name,i)=>({name,line:i+1})).filter(item=>item.name!=='');
 if(!names.length)throw Error('Enter or select at least one filename.');
 if(names.length>maxNames)throw Error('Use up to 5,000 filenames.');
 const groups=new Map<string,{name:string;line:number}[]>();
 const warnings:{name:string;line:number;reasons:string[]}[]=[];
 for(const item of names){
  const {name}=item;
  const reasons:string[]=[];
  if(/[\\/]/.test(name))reasons.push('Contains a path separator; enter just the filename.');
  else if(/[<>:"|?*]/.test(name)||/\p{Cc}/u.test(name))reasons.push('Contains characters restricted by Windows.');
  if(/[ .]$/.test(name))reasons.push('Ends in a space or dot.');
  if(reserved.test(name.split('.')[0].trimEnd()))reasons.push('Uses a reserved Windows device name.');
  if(name.length>255||encoder.encode(name).length>255)reasons.push('Exceeds 255 characters or UTF-8 bytes; some destinations use shorter limits.');
  const cleaned=safeName(name);
  if(!cleaned)reasons.push('No usable name remains after trimming.');
  if(reasons.length)warnings.push({...item,reasons});
  if(cleaned&&!/[\\/]/.test(name)){
   const key=cleaned.normalize('NFC').toLowerCase().normalize('NFC');
   const members=groups.get(key)??[];
   members.push(item);groups.set(key,members);
  }
 }
 const collisions=Array.from(groups,([key,members])=>({key,members})).filter(group=>group.members.length>1);
 return {checked:names.length,collisions,warnings};
}
export const filenameGuides=[
 {slug:'flatten-a-folder-list',title:'Catch case-only collisions before a flat project export',source:'Draft.pdf\ndraft.PDF\nCover.png',expect:'3 names checked. Draft.pdf and draft.PDF share one comparison key (draft.pdf); Cover.png is separate.',advice:'Decide which file gets a unique project or revision suffix. The detector does not compare contents, so don’t delete either file based on this result. Run it again with the final names.'},
 {slug:'review-windows-export-names',title:'Check names before delivering a Windows-compatible package',source:'Q1:final.pdf\nQ1_final.pdf\nNUL.txt\nminutes.txt.',expect:'4 names checked, 1 collision group and 3 names with warnings. The colon version can become Q1_final.pdf after replacement. NUL.txt is reserved and minutes.txt. has a trailing dot.',advice:'Pick distinct final names such as Q1-draft.pdf and Q1_final.pdf, replace NUL.txt with notes.txt, and remove the last dot from minutes.txt. Rerun the audit and test the real target app, which may use different cleanup rules.'},
];
