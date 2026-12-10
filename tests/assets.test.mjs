import test from 'node:test';
import assert from 'node:assert/strict';
import {ensureSpreadAssets} from '../generated-assets.js';

test('later character atlas is deferred until needed and reused on subsequent visits',async()=>{
 const requested=[];
 globalThis.Image=class{set src(value){requested.push(value);queueMicrotask(()=>this.onload())}};
 try{
  const assets={images:{}};
  await ensureSpreadAssets(assets,0);assert.deepEqual(requested,[]);
  await ensureSpreadAssets(assets,1);assert.equal(requested.length,1);assert.match(requested[0],/en-actions\.webp$/);
  await ensureSpreadAssets(assets,1);assert.equal(requested.length,1);
 }finally{delete globalThis.Image}
});
