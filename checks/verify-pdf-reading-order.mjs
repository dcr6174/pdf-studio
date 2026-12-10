import assert from 'node:assert/strict'
import path from 'node:path'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { compareReadingOrder } from '../lib/pdf-reading-order.mjs'
import { readingOrderFixture } from './pdf-reading-order-fixture.mjs'

const fields = { standardFontDataUrl: path.resolve('node_modules/pdfjs-dist/standard_fonts') + '/', isEvalSupported: false }
async function read(options) {
  const task = getDocument({ ...fields, data: readingOrderFixture(options) })
  try {
    const page = await (await task.promise).getPage(1)
    const { items } = await page.getTextContent({ includeMarkedContent: true })
    return compareReadingOrder(items, await page.getStructTree())
  } finally { await task.destroy() }
}
const tagged = await read()
assert.deepEqual(tagged.extraction.map(item => item.text), ['Second paragraph', 'Running header', 'First paragraph'])
assert.deepEqual(tagged.extraction.map(item => item.artifact), [false,true,false])
assert.deepEqual(tagged.tags.flatMap(tag => tag.indexes), [2,0])
assert.equal(tagged.inversion,true)
assert.equal(tagged.unlinked,0)
assert.equal((await read({reordered:false})).inversion,false)
const untagged = await read({tagged:false})
assert.equal(untagged.treeAvailable,false)
assert.equal(untagged.linked,0)
assert.equal((await read({tagged:false,text:false})).extraction.length,0)
const content = [{type:'beginMarkedContentProps',id:'p3R_mc0'}, {str:'A'}, {type:'endMarkedContent'}]
const partial = compareReadingOrder(content,{
  role:'Root',children:[
    {type:'content',id:'p4R_mc0'},{type:'content',id:'p3R_mc0'},
    {type:'content',id:'p3R_mc0'},{type:'annotation',id:'pdfjs_internal_id_1'}, {type:'object',id:'p3R_obj1'}
  ]
})
assert.deepEqual(partial.tags.map(row=>row.kind),['unresolved','ambiguous','ambiguous','annotation','object'])
assert.equal(partial.unlinked,1)
console.log('PDF reading order: tagged mismatch/control, artifact, untagged, text-free and unresolved/ambiguous link fixtures passed')
