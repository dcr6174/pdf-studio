import ts from 'typescript';import fs from 'node:fs';import path from 'node:path';
const root='/tmp/repo';const hits=[];
function resolve(spec,from){if(spec.startsWith('@/'))return path.join(root,spec.slice(2));if(spec.startsWith('.'))return path.resolve(path.dirname(from),spec);return null;}
function pick(base){const c=[base,base+'.ts',base+'.tsx',base+'.js',base+'.jsx',path.join(base,'index.ts'),path.join(base,'index.tsx')];return c.find(p=>fs.existsSync(p)&&fs.statSync(p).isFile());}
function walk(file,chain,seen){
  const real=pick(file);if(!real||seen.has(real))return;seen.add(real);
  const src=fs.readFileSync(real,'utf8');
  const sf=ts.createSourceFile(real,src,ts.ScriptTarget.Latest,true,real.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  for(const st of sf.statements){
    if(!ts.isImportDeclaration(st)&&!ts.isExportDeclaration(st))continue;
    const spec=st.moduleSpecifier&&ts.isStringLiteral(st.moduleSpecifier)?st.moduleSpecifier.text:null;if(!spec)continue;
    const typeOnly=(ts.isImportDeclaration(st)&&st.importClause?.isTypeOnly)||(ts.isExportDeclaration(st)&&st.isTypeOnly);
    const target=process.argv[3];
    if((target?spec.includes(target):spec==='pdf-lib')&&!typeOnly){hits.push([...chain,path.relative(root,real)]);continue;}
    if(typeOnly)continue;
    const t=resolve(spec,real);if(t)walk(t,[...chain,path.relative(root,real)],seen);
  }
}
walk(path.join(root,process.argv[2]||'app/page.tsx'),[],new Set());
hits.sort((a,b)=>a.length-b.length);
console.log(hits.length+' chains');hits.slice(0,6).forEach(h=>console.log(' -',h.join(' > ')));
