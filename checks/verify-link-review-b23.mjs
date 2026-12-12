import assert from 'node:assert/strict';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
import {linkReviewB23Guides} from '../lib/link-review-b23-guides.ts';
for(const guide of linkReviewB23Guides)assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
for(const [slug, value] of [
 ['share-composer-link-maker','javascript:alert(1)'],
 ['share-composer-link-maker','https://user:pass@www.example.test'],
 ['share-composer-link-maker','https://www.example.test?token=private'],
 ['share-composer-link-maker','https://e.invalid/\n'+'a'.repeat(241)],
 ['canonical-map-review','https://e.invalid/a\thttps://e.invalid/a\nhttps://e.invalid/a\thttps://e.invalid/c'],
 ['canonical-map-review','https://e.invalid/a\thttps://e.invalid/a#fragment'],
 ['canonical-map-review',Array(501).fill('https://e.invalid/a\thttps://e.invalid/a').join('\n')],
 ['hreflang-return-link-check','https://e.invalid/a\tanythingelse\thttps://e.invalid/b'],
 ['hreflang-return-link-check','https://e.invalid/a\ten-GB\thttps://e.invalid/b\nhttps://e.invalid/a\ten-gb\thttps://e.invalid/b'],
])await assert.rejects(()=>run(slug,value),undefined,slug);
console.log('PASS 6 exact link workflow guides; absolute URL, limits, credential/private link and invalid-shape guards.');
