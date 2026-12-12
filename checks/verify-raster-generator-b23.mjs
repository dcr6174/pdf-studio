import assert from 'node:assert/strict';
import {rasterGeneratorSamples,readRasterRecipe,rasterPixels} from '../lib/raster-generator-b23.ts';
import {rasterGeneratorB23Guides} from '../lib/raster-generator-b23-guides.ts';
import {runEverydayTool} from '../lib/everyday-tools.ts';
const counts=new Map();
for(const guide of rasterGeneratorB23Guides){
 const {tool,settings,probes}=guide;
 const recipe=readRasterRecipe(tool,JSON.stringify(settings));
 const bytes=rasterPixels(recipe);
 assert.equal(bytes.length,recipe.width*recipe.height*4);
 assert.deepEqual(JSON.parse(await runEverydayTool(tool,JSON.stringify(settings))),recipe);
 for(const [x,y,...rgba] of probes){
  const i=(y*recipe.width+x)*4;
  assert.deepEqual([...bytes.slice(i,i+4)],rgba,guide.slug);
 }
 if(recipe.kind==='noise'){
  assert.deepEqual(bytes,rasterPixels(recipe));
  if(recipe.transparent)for(let i=3;i<bytes.length;i+=4)assert.ok(bytes[i]<=102);
 }
 counts.set(tool,(counts.get(tool)??0)+1);
}
assert.deepEqual([...counts.values()],[2,2,2]);
for(const [tool,sample] of Object.entries(rasterGeneratorSamples)){
 const p=JSON.parse(sample);
 for(const bad of [{...p,width:'0'},{...p,height:'2e3'},{...p,width:'2048',height:'2048'},{...p,width:'10000000001'}])assert.throws(()=>readRasterRecipe(tool,JSON.stringify(bad)));
 assert.throws(()=>readRasterRecipe(tool,'x'.repeat(1501)));
}
assert.throws(()=>readRasterRecipe('placeholder-image-maker',JSON.stringify({...JSON.parse(rasterGeneratorSamples['placeholder-image-maker']),background:'url(https://example.test)'})),/hex digits/);
assert.throws(()=>readRasterRecipe('placeholder-image-maker',JSON.stringify({...JSON.parse(rasterGeneratorSamples['placeholder-image-maker']),label:'first\nsecond'})),/one-line/);
assert.throws(()=>readRasterRecipe('seeded-noise-texture',JSON.stringify({...JSON.parse(rasterGeneratorSamples['seeded-noise-texture']),seed:'0'})),/Seed/);
assert.throws(()=>readRasterRecipe('mesh-gradient-image',JSON.stringify({...JSON.parse(rasterGeneratorSamples['mesh-gradient-image']),points:'1 1 #000000\n1 1 #ffffff'})),/different position/);
console.log('PASS six raster generator guides, exact pixels, repeated seed and invalid settings.');
