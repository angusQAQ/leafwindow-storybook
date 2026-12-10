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

test('duplicate image requests share their work and failed requests can be retried',async()=>{
 const {loadImage}=await import('../generated-assets.js');let calls=0,fail=true;
 globalThis.Image=class{set src(value){calls++;queueMicrotask(()=>fail?this.onerror():this.onload())}};
 try{
  const a=loadImage('retry-fixture.webp'),b=loadImage('retry-fixture.webp');assert.equal(a,b);
  await assert.rejects(a);assert.equal(calls,1);fail=false;await loadImage('retry-fixture.webp');assert.equal(calls,2);
 }finally{delete globalThis.Image}
});
