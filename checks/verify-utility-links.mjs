import {readFile,readdir} from 'node:fs/promises';
import {audit,inventory,extract} from './migration-audit.mjs';
const root='dist/client/_pages',docs=new Map();
const paths=inventory(await readFile('dist/client/sitemap.xml','utf8'));
for(const file of await readdir(root,{recursive:true})){
 if(!file.endsWith('.bin'))continue;
 docs.set('/'+file.slice(0,-4).replaceAll('\\','/'),extract(await readFile(root+'/'+file,'utf8')));
}
const result=audit(paths,docs);
console.log(JSON.stringify(result,null,2));
if(result.issues.length)process.exitCode=1;
