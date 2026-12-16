import {sitemapPath} from './sitemap-path.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const [header,...lines]=read('docs/jellykit-tool-parity.tsv').trimEnd().split(/\r?\n/);
assert.equal(header,'reference_url\tcategories\tpdf_studio_path\tstatus','the column header must be first');
const categories=new Set('business data design developer files images media pdf security social text utilities'.split(' '));
const statuses=new Set(['needs-review','partial','partial-text-only','slug-match-needs-review','source-match','split-across-existing-utilities','staged-not-live','partially-matched-staged','partially-matched-live','live-needs-parity-review','verified-live']);
const seen=new Set();
const sitemap=read(sitemapPath());
const paths=new Set([...sitemap.matchAll(/<loc>https:\/\/pdf-studio\.in([^<]*)<\/loc>/g)].map(m=>m[1]));
assert.ok(paths.size>0,'run the site asset generator before checking routes');
let previous='';
for(const line of lines){
 const cols=line.split('\t');
 assert.equal(cols.length,4,line);
 const [url,tags,path,status]=cols;
 assert.match(url,/^https:\/\/jellykit\.site\/tools\/[a-z0-9-]+\/$/);
 assert.ok(!seen.has(url)&&url>previous,`duplicate or out-of-order URL: ${url}`);
 seen.add(url);previous=url;
 const flags=tags.split(',');
 assert.ok(flags.every(tag=>categories.has(tag))&&flags.length===new Set(flags).size,`bad category: ${line}`);
 assert.ok(statuses.has(status),`unknown status: ${line}`);
 if(path)assert.match(path,/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+$/);
 else assert.ok(status==='needs-review'||status==='split-across-existing-utilities',`missing destination: ${line}`);
 if(['staged-not-live','partially-matched-staged','partially-matched-live','live-needs-parity-review','verified-live'].includes(status))assert.ok(paths.has(path),`missing canonical tool route: ${path}`);
}
console.log(`PASS: ${seen.size} unique reference rows, valid statuses and canonical links for staged/live claims.`);
