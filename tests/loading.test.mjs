import test from 'node:test';
import assert from 'node:assert/strict';
import {loadBook} from '../loading.js';
function fixture(load){return {load,root:{hidden:true,setAttribute(){}},areas:[{inert:false},{inert:false}],cover:{disabled:false},message:{textContent:''},retry:{hidden:false}};}
test('slow startup locks all navigation until the first frame is ready',async()=>{
 let finish;
 const ui=fixture(()=>new Promise(resolve=>{finish=resolve}));
 const pending=loadBook(ui);
 assert.equal(ui.cover.disabled,true);assert.ok(ui.areas.every(a=>a.inert));assert.equal(ui.root.hidden,false);
 finish();assert.equal(await pending,true);
 assert.equal(ui.cover.disabled,false);assert.ok(ui.areas.every(a=>!a.inert));assert.equal(ui.root.hidden,true);
});
test('failed startup keeps the book locked and offers a visible retry',async()=>{
 const ui=fixture(()=>Promise.reject(new Error('missing asset')));
 assert.equal(await loadBook(ui),false);
 assert.equal(ui.cover.disabled,true);assert.ok(ui.areas.every(a=>a.inert));
 assert.equal(ui.root.hidden,false);assert.equal(ui.retry.hidden,false);assert.match(ui.message.textContent,/未能載入/);
});

test('a stalled startup exits waiting with retry instead of unlocking a blank reader',async()=>{
 const ui=fixture(()=>new Promise(()=>{}));ui.timeoutMs=5;
 assert.equal(await loadBook(ui),false);assert.equal(ui.cover.disabled,true);assert.equal(ui.retry.hidden,false);assert.equal(ui.root.hidden,false);
});
