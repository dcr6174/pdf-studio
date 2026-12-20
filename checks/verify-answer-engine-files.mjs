import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Guards the files that answer engines read before they ever render a page:
// robots.txt, llms.txt, and the FAQPage markup the site publishes.
const robots=await readFile('public/robots.txt','utf8');
const llms=await readFile('public/llms.txt','utf8');
const faq=await readFile('app/faq/page.tsx','utf8');
const blog=await readFile('app/blog/[slug]/page.tsx','utf8');

const groups=robots.split(/\n\s*\n/).map(group=>group.split('\n').map(line=>line.trim()).filter(line=>line&&!line.startsWith('#')));
const agents=groups.flatMap(lines=>lines.filter(line=>/^User-agent:/i.test(line)).map(line=>line.split(':').slice(1).join(':').trim().toLowerCase()));
for(const crawler of ['gptbot','oai-searchbot','chatgpt-user','perplexitybot','perplexity-user','claudebot','claude-searchbot','claude-user','google-extended','applebot-extended','bingbot','ccbot','amazonbot','meta-externalagent'])
 assert.ok(agents.includes(crawler),'robots.txt names the AI crawler: '+crawler);
const aiGroup=groups.find(lines=>lines.some(line=>/^User-agent:\s*OAI-SearchBot$/i.test(line)));
assert.ok(aiGroup,'robots.txt keeps an explicit AI crawler group');
for(const rule of ['Allow: /','Disallow: /api/','Disallow: /analytics'])
 assert.ok(aiGroup.includes(rule),'AI crawler group repeats: '+rule);
for(const lines of groups){
 const named=lines.some(line=>/^User-agent:/i.test(line));
 assert.ok(!named||!lines.includes('Disallow: /'),'no group blocks the whole site');
 assert.ok(!named||lines.includes('Disallow: /api/'),'every group keeps /api/ private');
}
assert.match(robots,/^Sitemap: https:\/\/pdf-studio\.in\/sitemap\.xml$/m,'robots.txt points at the XML sitemap');

assert.match(llms,/^# PDF Studio$/m,'llms.txt names the site');
assert.match(llms,/^> /m,'llms.txt opens with a summary');
for(const path of ['/tools','/guides','/utilities','/convert','/read','/faq','/about','/contact','/privacy','/check-it-yourself','/sitemap','/sitemap.xml','/compare/ilovepdf-alternative'])
 assert.ok(llms.includes('https://pdf-studio.in'+path),'llms.txt links '+path);
const links=[...llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map(match=>match[1]);
assert.ok(links.length>=15,'llms.txt carries the key pages');
for(const link of links) assert.ok(link.startsWith('https://pdf-studio.in'),'llms.txt only links the canonical domain: '+link);
assert.match(llms,/^Last updated: \d{4}-\d{2}-\d{2}$/m,'llms.txt is dated');
assert.ok(!/\b\d+\+?\s+(PDF|free)\s+tools\b/i.test(llms),'llms.txt never hardcodes a drifting tool count');

assert.ok(faq.includes("'@type':'FAQPage'"),'the FAQ page publishes FAQPage markup');
assert.ok(faq.includes('PDF_TOOL_COUNT'),'the FAQ page takes its tool count from the registry');
assert.ok(!/\b\d+\+\s+tools\b/.test(faq),'the FAQ page never types a tool count');
assert.ok(blog.includes("'@type':'FAQPage'"),'blog articles publish the questions they show');
assert.ok(blog.includes("a.kind!=='story'")&&blog.includes("'how-to-alternate-and-mix'"),'articles whose layout does not render article.faq are excluded');
console.log('PASS: robots.txt names the AI crawlers and keeps private paths closed, llms.txt describes the product on the canonical domain, and FAQPage markup is published where the questions are visible.');
