import test from 'node:test';import assert from 'node:assert/strict';import{GardenState,spreads,words,tokenize}from'../data.js';
test('only valid planting sequence advances; all six unique leaves emerge in pairs',()=>{const g=new GardenState(()=>.3);assert.equal(g.act('water'),false);for(const key of ['pot','soil','seed'])assert.equal(g.act(key),true);for(let r=0;r<3;r++){for(const key of ['fertilizer','water','sun']){assert.equal(g.act('seed'),false);assert.equal(g.act(key),true)}assert.equal(g.count,(r+1)*2)}assert.equal(g.done,true);assert.equal(new Set(g.order).size,6);assert.equal(g.act('sun'),false)});
test('busy state rejects duplicate operations and a new game resets',()=>{const g=new GardenState();g.busy=true;assert.equal(g.act('pot'),false);assert.equal(g.step,0);g.busy=false;assert.equal(g.act('pot'),true);assert.equal(new GardenState().step,0)});
test('clickable word segmentation preserves every source character',()=>{assert.equal(spreads.length,10);for(const s of spreads)for(const x of s.sentences)assert.equal(tokenize(x.text).join(''),x.text);assert.deepEqual(Object.keys(words),['花','草','葉','苗','芽','藏'])});

test('book-page game starts with an empty pot and completes all three growing rounds',()=>{
 const g=new GardenState(()=>.3,{potPlaced:true});
 assert.equal(g.step,1);assert.equal(g.expected,'soil');assert.equal(g.count,0);
 assert.equal(g.act('pot'),false);assert.equal(g.act('water'),false);
 for(const action of ['soil','seed','fertilizer','water','sun','fertilizer','water','sun','fertilizer','water','sun']) assert.equal(g.act(action),true);
 assert.equal(g.done,true);assert.equal(g.count,6);
 const fresh=new GardenState(undefined,{potPlaced:true});assert.equal(fresh.expected,'soil');assert.equal(fresh.count,0);
});

test('skip reveals all six unique words from any planting stage, including a running animation',()=>{
 for(const step of [1,2,5,9,12]){
  const g=new GardenState(()=>.3,{potPlaced:true});g.step=step;g.busy=true;
  const order=[...g.order];g.revealAll();
  assert.equal(g.done,true);assert.equal(g.count,6);assert.equal(g.busy,false);
  assert.deepEqual(g.order,order);assert.equal(new Set(g.order).size,6);
  assert.equal(g.act('water'),false);
 }
});
