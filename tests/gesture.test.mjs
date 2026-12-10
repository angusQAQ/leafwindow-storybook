import test from 'node:test';
import assert from 'node:assert/strict';
import {Garden} from '../garden.js';
import {GardenState} from '../data.js';

function fixture(){
 const node=()=>({dataset:{},children:[],classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(...items){this.children.push(...items)},setPointerCapture(){}});
 globalThis.document={createElement:node,querySelector(){return null}};
 const g=Object.create(Garden.prototype);
 g.state=new GardenState(()=>.3,{potPlaced:true});
 g.target=node();g.target.getBoundingClientRect=()=>({left:200,right:300,top:150,bottom:230});
 g.stage={getBoundingClientRect:()=>({left:0,top:0})};g.toolbox=node();g.prompt={};g.toast=()=>{};g.update=()=>{};
 const button=g.toolButton('soil');g.toolbox.children.push(button);
 const event=(id,x,y)=>({pointerId:id,button:0,clientX:x,clientY:y});
 return {g,button,event};
}

test('dragging a tool to the pot advances once and locks input during the pour',()=>{
 const {g,button,event}=fixture();
 button.onpointerdown(event(1,30,40));button.onpointermove(event(1,250,180));button.onpointerup(event(1,250,180));
 assert.equal(g.state.step,2);assert.equal(g.state.busy,true);assert.equal(g.effect.key,'soil');assert.equal(g.drag,null);
 g.act('seed');assert.equal(g.state.step,2);
});
test('dropping outside the pot keeps the same planting step',()=>{
 const {g,button,event}=fixture();
 button.onpointerdown(event(1,30,40));button.onpointerup(event(1,90,90));
 assert.equal(g.state.step,1);assert.equal(g.drag,null);assert.equal(g.state.busy,false);
});
test('cancelled and lost pointer capture allow the next drag to work',()=>{
 for(const cancel of ['onpointercancel','onlostpointercapture']){
  const {g,button,event}=fixture();
  button.onpointerdown(event(1,30,40));button[cancel](event(1,60,60));assert.equal(g.drag,null);
  button.onpointerdown(event(2,30,40));button.onpointerup(event(2,250,180));assert.equal(g.state.step,2);
 }
});
test('a second pointer cannot replace or cancel the first active drag',()=>{
 const {g,button,event}=fixture();
 button.onpointerdown(event(1,30,40));button.onpointerdown(event(2,60,80));
 button.onpointermove(event(2,250,180));button.onpointercancel(event(2,250,180));
 assert.equal(g.drag.id,1);assert.equal(g.drag.x,30);
 button.onpointerup(event(1,250,180));assert.equal(g.state.step,2);
});

test('reduced-motion opening applies the open cover pose before entering the garden',async()=>{
 const {PaperScene}=await import('../scene.js');
 const scene={coverProgress:0,fold:{target:0,reset(x){this.target=x;this.x=x}},setCoverPose(){this.appliedProgress=this.coverProgress}};
 await PaperScene.prototype.openCover.call(scene,true);
 assert.equal(scene.appliedProgress,1);assert.equal(scene.fold.target,1);
});

test('skip cancels an in-flight planting effect and clears the drag and selected tool',()=>{
 const {g}=fixture();
 globalThis.requestAnimationFrame=callback=>callback();g.leaves={querySelector(){return null}};
 g.effect={key:'water',start:performance.now()};g.drag={id:1};g.selected='water';g.state.busy=true;
 g.skipPlanting();
 assert.equal(g.effect,null);assert.equal(g.drag,null);assert.equal(g.selected,null);
 assert.equal(g.state.done,true);assert.equal(g.state.busy,false);assert.equal(g.state.count,6);
 assert.equal(g.frame(performance.now()+2000),null);
});

test('only an accepted planting action starts a sound, and skip cancels it',()=>{
 const {g}=fixture();globalThis.matchMedia=()=>({matches:false});
 const played=[];let stopped=0;
 g.sounds={play(key){played.push(key)},stop(){stopped++}};
 g.act('water');assert.deepEqual(played,[]);
 g.act('soil');g.act('seed');assert.deepEqual(played,['soil']);
 globalThis.requestAnimationFrame=callback=>callback();g.leaves={querySelector(){return null}};
 g.skipPlanting();assert.equal(stopped,1);
});

test('first pointer press begins a drag and pointer clicks do not require tool selection',()=>{
 const {g,button,event}=fixture();let prevented=false;
 const down={...event(1,30,40),preventDefault(){prevented=true}};
 button.onpointerdown(down);assert.ok(prevented);assert.equal(g.drag.key,'soil');assert.equal(g.selected,undefined);
 button.onpointermove(event(1,250,180));button.onpointerup(event(1,250,180));
 button.onclick({detail:1});assert.equal(g.state.step,2);assert.equal(g.selected,null);
 let nativePrevented=false;button.ondragstart({preventDefault(){nativePrevented=true}});assert.ok(nativePrevented);
});
