import {cp,mkdir,access,readdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
await mkdir(new URL('public/',root),{recursive:true});
for(const name of ['cmaps','standard_fonts']) await cp(new URL('node_modules/pdfjs-dist/'+name,root),new URL('public/'+name,root),{recursive:true});
await cp(new URL('node_modules/pdfjs-dist/build/pdf.worker.min.mjs',root),new URL('public/pdf.worker.min.mjs',root));
console.log('PDF.js worker, CMaps and standard fonts are ready.');

await mkdir(new URL('public/vendor/ocr/',root),{recursive:true});
await cp(new URL('node_modules/tesseract.js/dist/worker.min.js',root),new URL('public/vendor/ocr/worker.min.js',root));
for(const file of await readdir(new URL('node_modules/tesseract.js-core/',root))){
 if(/^tesseract-core.*\.wasm(?:\.js)?$/.test(file))await cp(new URL('node_modules/tesseract.js-core/'+file,root),new URL('public/vendor/ocr/'+file,root));
}

// Reader OCR is entirely same-origin. Only the chosen language is fetched.
for(const lang of ['eng','hin','tel','tam','kan','mal','spa','fra']){
 await cp(new URL('node_modules/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz',root),new URL('public/vendor/ocr/'+lang+'.traineddata.gz',root));
}

// Allow a fresh checkout to run locally before a real D1 ID is configured.
try { await access(new URL('wrangler.public.json',root)); } catch { await cp(new URL('wrangler.public.example.json',root),new URL('wrangler.public.json',root)); }
await mkdir(new URL('public/vendor/',root),{recursive:true});
await cp(new URL('node_modules/@embedpdf/pdfium/dist/pdfium.wasm',root),new URL('public/vendor/pdfium.wasm',root));
await cp(new URL('node_modules/@embedpdf/pdfium/LICENSE',root),new URL('public/vendor/PDFIUM-WRAPPER-LICENSE.txt',root));
await cp(new URL('node_modules/@embedpdf/pdfium/LICENSE.pdfium',root),new URL('public/vendor/PDFIUM-LICENSE.txt',root));


// Self-host Excalidraw fonts; no document data or text goes to a font CDN.
await mkdir(new URL('public/excalidraw/',root),{recursive:true});
await cp(new URL('node_modules/@excalidraw/excalidraw/dist/prod/fonts',root),new URL('public/excalidraw/fonts',root),{recursive:true,filter:source=>!source.includes('/Liberation')});


// This optional converter codec is requested only for extended image formats.
// Include the upstream license and all bundled third-party notices with each build.
const codec=new URL('node_modules/@imagemagick/magick-wasm/',root);
const output=new URL('public/vendor/convert/magick-0.0.47/',root);
await mkdir(output,{recursive:true});
for(const name of ['NOTICE','LICENSE'])await cp(new URL(name,codec),new URL(name+'.txt',output));
await cp(new URL('dist/x86/magick.wasm',codec),new URL('magick.wasm',output));
await import('./prepare-transcode.mjs');
