import { createRequire } from 'node:module';
import { mkdir, readFile, copyFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const require = createRequire(import.meta.url);
const core = require.resolve('@ffmpeg/core');
const dir = new URL('../public/vendor/transcode-0.12.10/', import.meta.url);
await mkdir(dir, { recursive: true });
await copyFile(core, new URL('core.js', dir));
// The raw WASM exceeds the per-asset size limit. Serve opaque gzip bytes.
const wasm = await readFile(join(dirname(core), 'ffmpeg-core.wasm'));
await writeFile(new URL('core.bin', dir), gzipSync(wasm, { level: 9 }));
