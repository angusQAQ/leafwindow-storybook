import test from 'node:test';
import assert from 'node:assert/strict';
import {VoicePlayer} from '../audio.js';
class FakeAudio{
 constructor(){this.paused=true;this.currentTime=0;this.duration=4;this.readyState=1}
 pause(){this.paused=true}
 async play(){this.paused=false}
}
globalThis.Audio=FakeAudio;
test('speech playback selects the requested character audio and seeks to the resume point',async()=>{
 const p=new VoicePlayer(()=>assert.fail('unexpected missing clip'));p.manifest.line={file:'girl.mp3'};
 assert.equal(await p.play('line',null,1.2),true);assert.equal(p.audio.src,'girl.mp3');assert.equal(p.time,1.2);assert.equal(p.playing,true);
});
test('an obsolete speech ended event cannot advance after a page turn',async()=>{
 const p=new VoicePlayer(()=>{});p.manifest.line={file:'girl.mp3'};let ended=0;
 await p.play('line',()=>ended++);const oldCallback=p.audio.onended;p.stop();oldCallback();assert.equal(ended,0);assert.equal(p.playing,false);
});
test('browser autoplay denial is distinguished from missing audio',async()=>{
 const reasons=[];const p=new VoicePlayer(reason=>reasons.push(reason));p.manifest.line={file:'narrator.mp3'};
 p.audio.play=async()=>{const e=new Error('gesture required');e.name='NotAllowedError';throw e};
 assert.equal(await p.play('line'),false);assert.deepEqual(reasons,['blocked']);
});
