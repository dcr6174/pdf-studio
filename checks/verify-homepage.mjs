import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {build} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
await build({configFile:false,publicDir:false,logLevel:'error',resolve:{alias:{'@':resolve('.')}},build:{ssr:true,outDir:'.home-check',emptyOutDir:true,rollupOptions:{input:{page:'app/page.tsx',directory:'app/sitemap/page.tsx',catalog:'lib/home-catalog.ts'},output:{entryFileNames:'[name].mjs'}}}});
const {default:Home}=await import('../.home-check/page.mjs');
const html=renderToStaticMarkup(createElement(Home));
assert.equal((html.match(/<h1\b/g)||[]).length,1,'exactly one H1');
assert.ok(html.replace(/<[^>]+>/g,'').includes('Make more of your files.'),'hero headline is server-rendered');
assert.ok(html.includes('Choose a file'),'universal file intake is available');
assert.ok(!/buddy/i.test(html),'no buddy mascot on the homepage');
assert.ok(!/arcade/i.test(html),'no games on the homepage');
assert.doesNotMatch(html, /studio-sponsors|made with love/i);
const highlights=html.slice(html.indexOf('class="home-spotlight"'),html.indexOf('<dialog class="welcome-panel"'));
for (const href of ['/read','/convert']) assert.ok(highlights.includes('href="'+href+'"'), 'direct featured link '+href);
assert.ok(html.includes('aria-labelledby="welcome-title"') && !html.includes('welcome-panel" open'));
assert.equal((html.match(/data-sponsor-slot=/g)||[]).length,1);
// The first twelve links are server-rendered. The remainder are behind Show more tools.
for(const href of ['/tools/edit-pdf-text','/tools/merge-pdf','/tools/compress-pdf','/convert','/tools/pdf-to-word','/read','/tools/add-text-and-images','/tools/sign-pdf','/tools/images-to-pdf','/lab/image-resizer','/tools/split-pdf','/utilities/json-formatter']) {
 assert.ok(html.includes('href="'+href+'"'),'featured tool is crawlable: '+href);
}
assert.ok(html.includes('Show more tools') && html.includes('href="/sitemap"'));
const {findHomeTools,findSavedTool,savedToolKey}=await import('../.home-check/catalog.mjs');
for (const term of ['compress photo to 100 kb','compress jpg to 47kb','image size reducer','exact image size'])
 assert.equal(findHomeTools(term)[0]?.href,'/lab/image-size-reducer',term);
for (const term of ['deskew scanned pdf','straighten a crooked scan'])
 assert.equal(findHomeTools(term)[0]?.href,'/tools/deskew-pdf',term);
for (const [term, slug, page] of [['bits to kb','bits-to-kb','mb-to-kb'],['json to go','json-to-go','json-to-yaml']]) {
 const old='/utilities/'+slug, saved=findSavedTool(old);
 assert.equal(saved.href,'/utilities/'+page+'#mode-'+slug);
 assert.equal(findHomeTools(term)[0]?.href,saved.href);
 assert.equal(savedToolKey(saved),old);
}
const {default:Directory}=await import('../.home-check/directory.mjs');
const directory=renderToStaticMarkup(createElement(Directory));
for(const href of ['/media/video-to-gif','/planning/weighted-grade','/convert','/utilities/regex-tester','/utilities/json-to-yaml','/tools/deskew-pdf','/lab/image-size-reducer']) {
 assert.ok(directory.includes('href="'+href+'"'),'tool is crawlable from the complete directory: '+href);
}
assert.ok(html.includes('href="/tools"'),'full directory is linked');
assert.ok(html.includes('href="/guides"'),'guide hub remains linked');
const size=Number(html.match(/data-catalog-size="(\d+)"/)?.[1]);
assert.equal((directory.match(/href="\/utilities\/[a-z0-9-]+"/g)??[]).length,150);
assert(!directory.includes('href="/utilities/json-to-go"'));
assert(size>=150&&size<1000&&html.includes(Math.floor(size/100)*100+'+'),'display rounded public catalogue size');
for (const name of ['ZIP &amp; archive tools','Business documents']) assert.ok(html.includes(name),'category discoverable '+name);
assert.ok(html.includes('href="/privacy"')&&html.includes('href="/about"'));
assert.ok(html.includes('aria-label="More tool categories"') && !html.includes('desk-sitemap'),'one main catalog without a second menu');
assert.ok(!html.includes('Browse by collection'),'avoid showing a second home catalogue');
assert.ok(html.includes('Can I edit existing PDF text?'),'FAQ is server-rendered');
assert.ok(!/Actual processing limits|161\.3 MB|50 MB|400 pages|22 megapixels|20 files/.test(html),'no upfront limit table or numbers');
assert.ok(!html.includes('60+ free tools')&&!html.includes('Search 60+ PDF tools'),'no hardcoded tool counts');
const tools=await readFile('lib/tools.ts','utf8'),readme=await readFile('README.md','utf8');
const names=[...tools.matchAll(/^\['[^']+','([^']+)'/gm)].map(m=>m[1]);
assert.ok(names.length>=60,'catalogue intact');
assert.ok(!/arcade|game/i.test(readme),'README carries no games');
assert.ok(readme.includes('PDF_TOOL_COUNT'),'README explains the live catalogue count');
console.log(`PASS: homepage SSR (one H1, hero, crawlable routes, FAQ, no buddy/games, no hardcoded counts) and README consistency for ${names.length} tools.`);
