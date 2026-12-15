import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';import {build} from 'vite';import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';
await build({configFile:false,logLevel:'error',resolve:{alias:{'@':resolve('.')}},build:{ssr:true,outDir:'.nav-check',emptyOutDir:true,rollupOptions:{input:{policy:'lib/install-state.ts',menu:'components/tools-menu.tsx'},output:{entryFileNames:'[name].mjs'}}}});
const {isStudioInstalled}=await import('../.nav-check/policy.mjs');
const origin='https://pdf-studio.in';assert.equal(isStudioInstalled([{platform:'webapp',url:origin+'/manifest.webmanifest'}],origin),true);assert.equal(isStudioInstalled([{platform:'webapp',id:origin+'/'}],origin),true);assert.equal(isStudioInstalled([{platform:'webapp',url:'/manifest.webmanifest'}],origin),true);for(const apps of [[],[{platform:'play',id:'other'}],[{platform:'webapp',url:'https://other.test/manifest.webmanifest'}],[{platform:'webapp',url:'/different.webmanifest'}],[{platform:'webapp'}]])assert.equal(isStudioInstalled(apps,origin),false);
const {ToolsMenu}=await import('../.nav-check/menu.mjs');
const html=renderToStaticMarkup(createElement(ToolsMenu,{onSelect:()=>{}}));
assert(html.includes('aria-expanded="false"') && html.includes('aria-controls="all-tools-panel"'));
assert(!html.includes('id="all-tools-panel"'),'closed menu defers its links until opened');
const manifest=JSON.parse(await readFile('public/manifest.webmanifest','utf8'));assert.equal(manifest.id,'/');assert.equal(manifest.related_applications[0].id,origin+'/');assert.equal(manifest.prefer_related_applications,false);for(const icon of manifest.icons){const bytes=await readFile('public'+icon.src);assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');const size=Number(icon.sizes.split('x')[0]);assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);}assert.ok(manifest.icons.some(x=>x.purpose==='maskable'));
assert.equal(manifest.start_url,'/');
assert.equal(manifest.scope,'/');
assert.equal(manifest.display,'standalone');
assert.deepEqual(manifest.related_applications.map(app=>app.platform),['webapp']);
for(const size of ['192x192','512x512'])assert(manifest.icons.some(icon=>icon.sizes===size&&icon.purpose==='any'));
const header=await readFile('components/studio-header.tsx','utf8');
for(const name of ['pdf-studio-lockup-light-v9.svg','pdf-studio-lockup-v9.svg']){
 assert(header.includes('/brand/'+name));
 assert((await readFile('public/brand/'+name,'utf8')).includes('PDF Studio'));
}
const layout=await readFile('app/layout.tsx','utf8');
assert(layout.includes('manifest: "/manifest.webmanifest"'));
assert(layout.includes('<head><script id="studio-install"'));
for(const file of ['app/sitemap/page.tsx','components/tools-drawer.tsx']){
 assert((await readFile(file,'utf8')).includes('<InstallApp'),file);
}
console.log('PASS menu disclosure, web app identity, launch settings, icons, brand and installation entry points.');
