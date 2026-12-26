import assert from 'node:assert/strict';
import {build} from 'vite';
await build({configFile:false,logLevel:'error',build:{ssr:'lib/hash-text.ts',outDir:'.hash-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'h.mjs'}}}});
const {toHex,fileSize,digestFileName,digestText,ALGORITHMS} = await import('../.hash-check/h.mjs');

// Hex is lower case, two characters per byte, and keeps a leading zero.
assert.equal(toHex(new Uint8Array([0,15,255]).buffer), '000fff', 'bytes become two hex characters each');
assert.equal(toHex(new Uint8Array([]).buffer), '', 'no bytes means no hex');
// Sizes read the way a file manager shows them.
assert.equal(fileSize(0), '0 B', 'zero bytes');
assert.equal(fileSize(431), '431 B', 'bytes under a kilobyte stay in bytes');
assert.equal(fileSize(1024), '1 KB', 'a kilobyte is 1024 bytes');
assert.equal(fileSize(1536), '1.5 KB', 'a fraction of a unit keeps one decimal');
assert.equal(fileSize(1048576), '1 MB', 'a megabyte');
assert.equal(fileSize(10.4*1024*1024), '10 MB', 'ten units and up round to a whole number');
assert.equal(fileSize(10.5*1024*1024), '11 MB', 'a half rounds up');
assert.equal(fileSize(-1), '', 'a negative size gives nothing');
// Names carry the source, the algorithm and the site, and never a path.
assert.equal(digestFileName('report.pdf','SHA-256'), 'report - SHA-256 - pdf-studio.in.txt', 'the name carries the algorithm');
assert.equal(digestFileName('../../etc/passwd','SHA-512'), 'passwd - SHA-512 - pdf-studio.in.txt', 'a path never reaches the name');
assert.equal(digestFileName('','SHA-1'), 'hash - SHA-1 - pdf-studio.in.txt', 'a nameless source still gets a name');
// The copied line is the hex plus the algorithm, which is what a download page wants.
assert.equal(digestText('SHA-256','abc'), 'abc  (SHA-256)', 'the copied line names the algorithm');
assert.equal(digestText('SHA-256','abc','report.pdf'), 'report.pdf  abc  (SHA-256)', 'the copied line names the file when there is one');
// The algorithm list is the four the browser can actually produce.
assert.deepEqual(ALGORITHMS, ['SHA-256','SHA-512','SHA-384','SHA-1'], 'the list holds the four available digests');
console.log('PASS: hex is lower-case and padded, sizes read like a file manager, names carry the algorithm and never a path, and the copied line names what it belongs to.');
