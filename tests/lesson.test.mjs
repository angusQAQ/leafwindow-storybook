import test from 'node:test';
import assert from 'node:assert/strict';
import {GrassLesson} from '../lesson.js';
import {lessonSteps} from '../lesson-data.js';
function fixture(){
 const lesson=Object.create(GrassLesson.prototype);
 Object.assign(lesson,{step:2,time:3,playing:true,epoch:0,setButton(){},voice:{manifest:{},playing:false,pause(){},stop(){this.stopped=true}}});
 return lesson;
}
test('lesson animation stops at the end and waits for a manual next step',()=>{
 const lesson=fixture();lesson.frame(100);
 assert.equal(lesson.time,lessonSteps[2].duration);assert.equal(lesson.playing,false);assert.equal(lesson.step,2);
});
test('pausing a lesson preserves animation time and invalidates pending speech',()=>{
 const lesson=fixture();lesson.pause();assert.equal(lesson.time,3);assert.equal(lesson.playing,false);assert.equal(lesson.voice.stopped,true);assert.equal(lesson.epoch,1);
});
test('resuming lesson narration seeks to the matching audio position',async()=>{
 const lesson=fixture();const id=lessonSteps[2].id;lesson.voice.manifest[id]={duration:18};
 lesson.voice.play=async(clip,done,offset)=>{assert.equal(clip,id);assert.equal(offset,6);return true;};
 await lesson.play();assert.equal(lesson.playing,true);
});
test('a late speech result cannot restart a paused lesson',async()=>{
 const lesson=fixture();const id=lessonSteps[2].id;lesson.voice.manifest[id]={duration:18};let resolve;
 lesson.voice.play=()=>new Promise(r=>{resolve=r});const pending=lesson.play();lesson.pause();resolve(false);await pending;assert.equal(lesson.playing,false);
});

test('a completed lesson turn restores upright content and reopens its hinges',async()=>{
 const {PaperScene}=await import('../scene.js');
 const {Spring}=await import('../vendor/paper-motion.js');
 const scene=Object.create(PaperScene.prototype);
 scene.lessonPaper={rotation:{z:Math.PI},visible:true};
 scene.fold=new Spring({value:0,hz:1.9,zeta:.58});
 let removed=false,geometryDisposed=false,materialDisposed=false;
 scene.turnLeaf={geometry:{dispose(){geometryDisposed=true}},material:{dispose(){materialDisposed=true}}};
 scene.book={remove(){removed=true}};
 scene.finishLessonTurn();
 assert.equal(scene.lessonPaper.rotation.z,0);
 assert.equal(scene.fold.target,1);
 assert.equal(scene.turnLeaf,null);
 assert.ok(removed&&geometryDisposed&&materialDisposed);
});

test('lesson glyphs start upright even at narration time zero',async()=>{
 const {LessonPaper}=await import('../lesson-paper.js');
 const paper=Object.create(LessonPaper.prototype);
 const mesh=()=>({rotation:{x:-1.35,y:0},position:{y:0}});
 Object.assign(paper,{groups:Array.from({length:5},()=>({rotation:{x:0}})),seal:mesh(),kaishu:mesh(),oldRadical:mesh(),newRadical:mesh(),cards:Array.from({length:6},mesh)});
 paper.update(1,0,1,false);assert.equal(paper.kaishu.rotation.x,0);
 paper.update(3,0,1,false);assert.equal(paper.newRadical.rotation.x,0);assert.equal(paper.oldRadical.rotation.x,0);
 paper.update(4,0,1,false);assert.ok(paper.cards.every(c=>c.rotation.x===0));
});

test('an outgoing garden page cannot turn newly mounted lesson content upside down',async()=>{
 const {PaperScene}=await import('../scene.js');
 const scene=Object.create(PaperScene.prototype);
 scene.lessonPaper={visible:false,rotation:{z:0}};
 scene.sheets=[{z:0,lift:0},{z:0,lift:0}];scene.assets={mat:null};scene.book={add(){},remove(){}};
 scene.beginTurn(1);assert.equal(scene.turnContent,null);
 scene.lessonPaper.visible=true;scene.turnStart=performance.now()-700;
 scene.animateTurn();assert.equal(scene.lessonPaper.rotation.z,0);
});

test('closing is available only after the final narration has completed',()=>{
 const lesson=fixture();assert.equal(lesson.finished,false);
 lesson.step=4;lesson.time=lessonSteps[4].duration-1;lesson.playing=false;assert.equal(lesson.finished,false);
 lesson.time=lessonSteps[4].duration;lesson.playing=true;assert.equal(lesson.finished,false);
 lesson.playing=false;assert.equal(lesson.finished,true);
});

test('paper spring advances consistently at low frame rates instead of freezing closed',async()=>{
 const {PaperScene}=await import('../scene.js');const {Spring}=await import('../vendor/paper-motion.js');
 const setup=()=>{const s=Object.create(PaperScene.prototype);s.fold=new Spring({value:0,hz:1.9,zeta:.58});s.fold.target=1;return s};
 const slow=setup(),fast=setup();slow.stepFold(.5);for(let i=0;i<30;i++)fast.stepFold(1/60);
 assert.ok(slow.fold.x>.9);assert.ok(Math.abs(slow.fold.x-fast.fold.x)<1e-8);
});

test('story framing keeps complete character cards inside the viewport',async()=>{
 const T=await import('../vendor/three.module.js');const {PaperScene}=await import('../scene.js');
 const s=Object.create(PaperScene.prototype);s.scene=new T.Scene();s.camera=new T.PerspectiveCamera(32,1,.1,100);s.camera.position.set(0,2,15);s.camera.lookAt(0,2,0);s.camera.zoom=4;s.camera.updateProjectionMatrix();s.projected=new T.Vector3();
 s.en=new T.Group();s.en.position.x=4;s.en.currentMesh=new T.Mesh(new T.BoxGeometry(2,5,.04));s.en.add(s.en.currentMesh);s.scene.add(s.en);
 s.fitVisibleCharacters();assert.ok(s.camera.zoom<4);
 const b=s.en.currentMesh.geometry.boundingBox;
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y]){const p=new T.Vector3(x,y,0);s.en.currentMesh.localToWorld(p);p.project(s.camera);assert.ok(Math.abs(p.x)<=.921&&Math.abs(p.y)<=.921);}
});

test('paused scenes stop repainting but resume immediately for resizing and changed content',async()=>{
 const {PaperScene}=await import('../scene.js');const s=Object.create(PaperScene.prototype);let draws=0;
 Object.assign(s,{fold:{x:1,target:1,v:0},sheets:[],drawFrame(){draws++}});
 s.render(0,.04,null,0);assert.equal(draws,1);s.lastVisualChange=performance.now()-1000;
 s.render(0,.04,null,0);assert.equal(draws,1);
 s.needsCoverDraw=true;s.render(0,.04,null,0);assert.equal(draws,2);
 s.render(1,.04,null,0);assert.equal(draws,3);
});
