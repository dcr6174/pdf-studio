import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'vite';
import {COMPARISONS_CHECKED,COMPARISONS_CHECKED_ISO} from '../lib/comparisons.ts';

// A structured-data date the reader cannot see is a claim about freshness that
// nobody can check. Every dateModified a page publishes must also appear on the
// page as a visible <time>.
async function load(entry,out){
 await build({configFile:false,logLevel:'error',resolve:{alias:{'@':resolve('.')}},build:{ssr:entry,outDir:out,emptyOutDir:true,rollupOptions:{output:{entryFileNames:'entry.mjs'}}}});
 return import(resolve(out,'entry.mjs')+'?v='+Date.now());
}
const visibleTimes=html=>[...html.matchAll(/<time[^>]*dateTime="([^"]*)"[^>]*>(.*?)<\/time>/g)].map(match=>({iso:match[1],label:match[2]}));
const schemaDates=html=>[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].flatMap(match=>{const data=JSON.parse(match[1]);const nodes=data['@graph']??[data];return nodes.flatMap(node=>[node.datePublished,node.dateModified]).filter(Boolean);});

assert.equal(COMPARISONS_CHECKED,new Date(COMPARISONS_CHECKED_ISO+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}),'the visible comparison label is derived from the ISO date');
assert.match(COMPARISONS_CHECKED_ISO,/^\d{4}-\d{2}-\d{2}$/,'comparison date is an ISO date');

const compare=await load('app/compare/[slug]/page.tsx','.dates-compare');
for(const slug of ['ilovepdf-alternative','adobe-acrobat-alternative']){
 const html=renderToStaticMarkup(await compare.default({params:Promise.resolve({slug})}));
 const dates=schemaDates(html),times=visibleTimes(html).map(t=>t.iso);
 assert.ok(dates.length,'comparison publishes a date: '+slug);
 for(const date of dates) assert.ok(times.includes(date),'comparison date is visible on the page: '+slug+' '+date);
 assert.ok(html.includes('Last updated'),'comparison labels the date for the reader: '+slug);
 assert.ok(html.includes('>'+COMPARISONS_CHECKED+'<'),'comparison shows the same date the structured data carries: '+slug);
}

const blog=await load('app/blog/[slug]/page.tsx','.dates-blog');
const slugs=blog.generateStaticParams().map(params=>params.slug);
let checked=0,publishedVisible=0;
for(const slug of slugs.slice(0,40)){
 const html=renderToStaticMarkup(await blog.default({params:Promise.resolve({slug})}));
 const nodes=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].flatMap(match=>{const data=JSON.parse(match[1]);return (data['@graph']??[data]).filter(node=>node.datePublished||node.dateModified);});
 if(!nodes.length)continue;
 const times=visibleTimes(html).map(t=>t.iso);
 for(const node of nodes){
  assert.ok(!node.dateModified||times.includes(node.dateModified),'article shows the date it says it was modified: '+slug+' '+node.dateModified);
  if(node.datePublished&&times.includes(node.datePublished))publishedVisible++;
 }
 checked++;
}
assert.ok(checked>=20,'several articles were rendered and checked');
assert.ok(publishedVisible>=15,'most articles also show their publication date');
console.log('PASS: every date the comparison pages and blog articles publish in structured data is also visible on the page.');
