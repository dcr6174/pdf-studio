const romanPairs = [
 [1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],
 [40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I'],
] as const;
const romanDigits: Readonly<Record<string,number>>={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};

function linesList(source:string, maximum:number, bound:number){
 if(source.length>maximum||source.includes('\0'))throw Error('Input is too large or contains a null character.');
 const rows=source.trim().split(/\r\n|[\n\r]/u).map(line=>line.trim());
 if(rows.length>bound)throw Error('Use up to '+bound+' lines.');
 if(!rows[0])throw Error('Enter one value per line.');
 return rows;
}
function romanize(value:number){
 let result='';
 for(const [amount,spelling] of romanPairs)while(value>=amount){result+=spelling;value-=amount;}
 return result;
}
export function convertRomanNumerals(source:string){
 return linesList(source,16000,300).map((original,i)=>{
  const fail=()=>new Error('Line '+(i+1)+': enter a whole number from 1 to 3,999 or a standard Roman numeral.');
  if(/^[1-9][0-9]{0,3}$/u.test(original)){
   const value=Number(original);
   if(value>3999)throw fail();
   return romanize(value);
  }
  if(!/^[IVXLCDMivxlcdm]{1,15}$/u.test(original))throw fail();
  const numeral=original.toUpperCase();
  let total=0;
  for(let j=0;j<numeral.length;j++){
   const current=romanDigits[numeral[j]];
   total+=current<(romanDigits[numeral[j+1]]??0)?-current:current;
  }
  if(total<1||total>3999||romanize(total)!==numeral)throw fail();
  return String(total);
 }).join('\n');
}

const versionPattern=/^(0|[1-9][0-9]{0,31})\.(0|[1-9][0-9]{0,31})\.(0|[1-9][0-9]{0,31})(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/u;
const decimal=/^[0-9]+$/u;
function parseVersion(version:string,line:number){
 const match=version.length<=240&&versionPattern.exec(version);
 if(!match)throw Error('Line '+line+': enter a strict MAJOR.MINOR.PATCH version, with optional prerelease and build identifiers.');
 const prerelease=match[4]?.split('.')??[],build=match[5]?.split('.')??[];
 if(prerelease.length>24||build.length>24)throw Error('Line '+line+': use at most 24 identifiers in each suffix.');
 if(prerelease.some(part=>decimal.test(part)&&part.length>1&&part.startsWith('0')))
  throw Error('Line '+line+': numeric prerelease identifiers cannot have leading zeros.');
 return {version,core:[match[1],match[2],match[3]],prerelease,build};
}
const asciiOrder=(left:string,right:string)=>left<right?-1:left>right?1:0;
const numericOrder=(left:string,right:string)=>left.length-right.length||asciiOrder(left,right);
function compareVersion(left:ReturnType<typeof parseVersion>,right:ReturnType<typeof parseVersion>){
 for(let i=0;i<3;i++){
  const result=numericOrder(left.core[i],right.core[i]);
  if(result)return result;
 }
 const a=left.prerelease,b=right.prerelease;
 if(!a.length||!b.length)return b.length-a.length;
 for(let i=0;i<Math.min(a.length,b.length);i++){
  const an=decimal.test(a[i]),bn=decimal.test(b[i]);
  const result=an&&bn?numericOrder(a[i],b[i]):an!==bn?(an?-1:1):asciiOrder(a[i],b[i]);
  if(result)return result;
 }
 return a.length-b.length;
}
export function semverWorkbench(source:string){
 const versions=linesList(source,50000,150).map((value,i)=>parseVersion(value,i+1)).sort(compareVersion);
 const groups:string[][]=[];
 const counts={release:0,prerelease:0};
 for(const [i,version] of versions.entries()){
  if(i&&compareVersion(versions[i-1],version)===0)groups[groups.length-1].push(version.version);
  else groups.push([version.version]);
  if(version.prerelease.length)counts.prerelease++;else counts.release++;
 }
 const highest=versions[versions.length-1];
 const [major,minor,patch]=highest.core;
 const bump=(value:string)=>(BigInt(value)+BigInt(1)).toString();
 return JSON.stringify({counts,precedenceGroups:groups,highestCore:highest.core.join('.'),
  nextCore:{major:bump(major)+'.0.0',minor:major+'.'+bump(minor)+'.0',patch:major+'.'+minor+'.'+bump(patch)}},null,2);
}

const githubAlertTypes = new Set(['NOTE','TIP','IMPORTANT','WARNING','CAUTION']);
const marker=/^ {0,3}>[ \t]+\[!([A-Za-z][A-Za-z0-9_-]{0,29})\][ \t]*$/u;
const quotedContent=/^ {0,3}>[ \t]*(.*)$/u;
export function markdownCalloutAudit(source:string){
 if(!source.trim())throw Error('Enter Markdown containing a callout marker on its own quote line.');
 if(source.length>80000||source.includes('\0'))throw Error('Use up to 80,000 characters of plain Markdown.');
 const lines=source.split(/\r\n|[\r\n]/u);
 if(lines.length>4000)throw Error('Use up to 4,000 Markdown lines.');
 const alerts:{line:number;type:string;typeStatus:'supported'|'check-case'|'unsupported';hasQuotedBody:boolean}[]=[];
 let current:typeof alerts[number]|undefined, fence:{mark:string;width:number}|undefined, comment=false;
 for(const [idx,line] of lines.entries()){
  const f=/^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(line);
  if(fence){
   if(f&&f[1][0]===fence.mark&&f[1].length>=fence.width&&!f[2].trim())fence=undefined;
   continue;
  }
  if(comment){if(line.includes('-->'))comment=false;continue;}
  if(/^ {0,3}<!--/u.test(line)){current=undefined;comment=!line.includes('-->');continue;}
  if(f){current=undefined;fence={mark:f[1][0],width:f[1].length};continue;}
  const candidate=marker.exec(line);
  if(candidate){
   if(alerts.length>=250)throw Error('Use up to 250 callout markers per check.');
   const type=candidate[1],upper=type.toUpperCase();
   const typeStatus=githubAlertTypes.has(upper)?(type===upper?'supported':'check-case'):'unsupported';
   current={line:idx+1,type,typeStatus,hasQuotedBody:false};
   alerts.push(current);
  }else if(current){
   const body=quotedContent.exec(line);
   if(!body)current=undefined;
   else if(body[1].trim())current.hasQuotedBody=true;
  }
 }
 if(!alerts.length)throw Error('No supported callout marker pattern found. Put > [!NOTE] on its own line.');
 return JSON.stringify({alerts},null,2);
}
