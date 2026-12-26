// Microsoft Clarity loads its tag from www.clarity.ms and the recorder itself
// from scripts.clarity.ms. Both hosts must be allowed by the policy the site
// actually sends, or the tag loads and records nothing.
import assert from 'node:assert/strict';
import {build} from 'vite';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/security-headers.ts',outDir:'.csp-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'headers.mjs'}}}});
const {withSecurityHeaders} = await import('../.csp-check/headers.mjs');

const policy = (path) => {
  const response = withSecurityHeaders(new Response('', {status: 200}), path);
  return response.headers.get('Content-Security-Policy') ?? '';
};
const directives = (csp) => new Map(csp.split(';').map((part) => part.trim()).filter(Boolean).map((part) => {
  const [name, ...values] = part.split(/\s+/);
  return [name, values];
}));
const allows = (values, host) => values.includes(host) || values.includes(host.replace(/^https:\/\/([^.]+)\./, 'https://*.'));

// The recorder is a script, so script-src must name its host.
for (const path of ['/', '/tools', '/tools/merge-pdf']) {
  const csp = policy(path);
  const map = directives(csp);
  assert.ok(map.has('script-src'), path + ' sends a script-src directive');
  assert.ok(allows(map.get('script-src'), 'https://www.clarity.ms'), path + ' allows the Clarity tag host in script-src');
  assert.ok(allows(map.get('script-src'), 'https://scripts.clarity.ms'), path + ' allows the Clarity recorder host in script-src');
  assert.ok(allows(map.get('connect-src'), 'https://c.clarity.ms'), path + ' allows Clarity to post its data');
  assert.ok(allows(map.get('img-src'), 'https://c.clarity.ms'), path + ' allows the Clarity beacon image');
  assert.ok(allows(map.get('img-src'), 'https://c.bing.com'), path + ' allows the Clarity ad-sync pixel');
}

// The tag the consent gate injects must point at a host the policy allows.
const loader = await (await import('node:fs/promises')).readFile('lib/analytics-tags.ts', 'utf8');
const tagHost = /https:\/\/([a-z.]*clarity\.ms)\/tag\//.exec(loader)?.[1];
assert.ok(tagHost, 'the consent gate injects a Clarity tag URL');
assert.ok(allows(directives(policy('/')).get('script-src'), 'https://' + tagHost), 'the injected tag host ' + tagHost + ' is allowed by script-src');

// The strict policy on the reader and converter still blocks third-party scripts.
const strict = directives(policy('/read')).get('script-src');
assert.ok(!allows(strict, 'https://scripts.clarity.ms'), 'the reader keeps its strict policy');

console.log('PASS: the Clarity tag and recorder hosts are allowed by the policy the site sends, and the reader stays strict.');
