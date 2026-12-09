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
