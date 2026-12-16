import {sitemapPath} from './sitemap-path.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const coverage=readFileSync('docs/toolsadda-tool-parity.tsv','utf8').trimEnd().split('\n');
const header=coverage.shift();
assert.equal(header,'reference_url\tpdf_studio_path\tstatus');
const canonical=new Set(Array.from(readFileSync(sitemapPath(),'utf8').matchAll(/<loc>([^<]+)<\/loc>/g),m=>new URL(m[1]).pathname));
const hosts=new Map([['toolsadda.com',0],['tooladda.online',0]]);
const seen=new Set();
const mapped=new Set(['slug-match-needs-review','partially-matched-staged','partially-matched-live','live-needs-parity-review','verified-live']);
for(const line of coverage){
 const [ref,target,status,...rest]=line.split('\t');
 const url=new URL(ref);
 assert.ok(url.protocol==='https:'&&hosts.has(url.hostname)&&!url.search&&!url.hash&&!url.username&&!url.password,ref);
 assert.ok(!seen.has(ref)&&rest.length===0&&!url.pathname.startsWith('/blog/'),ref);
 seen.add(ref);
 hosts.set(url.hostname,hosts.get(url.hostname)+1);
 if(status==='needs-review')assert.equal(target,'',ref);
 else assert.ok(mapped.has(status)&&canonical.has(target)&&!/\/(guides|blog)\//.test(target),line);
}
for(const [site,count] of hosts)assert.ok(count>=150,'Unexpectedly small snapshot: '+site);
console.log('PASS: ToolsAdda reference inventory (audit candidates, not parity counts): '+JSON.stringify(Object.fromEntries(hosts)));
