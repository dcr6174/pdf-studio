import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
import {createCanvas} from '@napi-rs/canvas';
import JSZip from 'jszip';

const dir=await mkdtemp('.app-icon-test-');
try{
 await build({configFile:false,logLevel:'error',build:{ssr:'lib/app-icon-pack.ts',outDir:dir,emptyOutDir:false,rollupOptions:{output:{entryFileNames:'test.mjs'}}}});
 const {defaultIconOptions,iconGeometry,iconColor,paintIcon,exportIconPack}=await import(pathToFileURL(dir+'/test.mjs'));
 const fake=createCanvas(400,200),ctx=fake.getContext('2d');ctx.fillStyle='#1ad3a5';ctx.fillRect(0,0,400,200);
 const art={source:fake,width:400,height:200},options={...defaultIconOptions,color:'#142c4f'};
 const draw=async(size,kind)=>{const output=createCanvas(size,size);paintIcon(output,art,size,options,kind);return new Blob([new Uint8Array(output.toBuffer('image/png'))],{type:'image/png'});};
 assert.equal(iconColor('#abcdef'),'#ABCDEF');
 assert.throws(()=>iconColor('x"><resources/>'),/background color/);
 assert.throws(()=>iconGeometry(0,400,432,16,'flat'),/dimensions/);
 assert.deepEqual(iconGeometry(400,200,100,16,'flat'),{x:16,y:33,width:68,height:34});
 const b=iconGeometry(400,200,432,16,'foreground');
 assert.equal(b.width,b.height*2);assert(b.x>=84&&b.x+b.width<=348,'Art remains inside center 66/108 region');
 const pack=await JSZip.loadAsync(await(await exportIconPack(options,draw)).arrayBuffer());
 const apple='iOS/Assets.xcassets/AppIcon.appiconset/';
 const meta=JSON.parse(await pack.file(apple+'Contents.json').async('string'));
 assert.deepEqual(meta.images,[{filename:'AppIcon.png',idiom:'universal',platform:'ios',size:'1024x1024'}]);
 async function checkSize(zip,path,width){const file=zip.file(path);assert(file,path);const data=await file.async('nodebuffer');assert.equal(data.readUInt32BE(16),width);assert.equal(data.readUInt32BE(20),width);}
 await checkSize(pack,apple+'AppIcon.png',1024);
 for(const [density,classic,adaptive] of [['mdpi',48,108],['hdpi',72,162],['xhdpi',96,216],['xxhdpi',144,324],['xxxhdpi',192,432]]){
  await checkSize(pack,`Android/res/mipmap-${density}/ic_launcher.png`,classic);
  await checkSize(pack,`Android/res/mipmap-${density}/ic_launcher_foreground.png`,adaptive);
 }
 assert.match(await pack.file('Android/res/mipmap-anydpi-v26/ic_launcher.xml').async('string'),/@mipmap\/ic_launcher_foreground/);
 assert.match(await pack.file('Android/res/values/pdf_studio_launcher_colors.xml').async('string'),/#142C4F/);
 const ios=await JSZip.loadAsync(await(await exportIconPack({...options,pack:'ios'},draw)).arrayBuffer());
 assert.equal(Object.values(ios.files).filter(f=>!f.dir).length,3);
 assert(Object.keys(ios.files).every(f=>!f.startsWith('Android/')));
 const ac=new AbortController();ac.abort();await assert.rejects(()=>exportIconPack(options,draw,ac.signal),/abort/i);
 await assert.rejects(()=>exportIconPack({...options,pack:'other'},draw),/platform/);
 console.log('PASS App Icon Generator: file integrity, iOS manifest, classic and adaptive Android dimensions, platform isolation, safe framing and cancellation.');
}finally{await rm(dir,{recursive:true,force:true});}
